/**
 * Fixed 30 FPS GameMaker Studio 2 compatible game loop.
 * Uses a delta-time accumulator clamped to avoid tab-switch spiral-of-death,
 * and follows GM2's exact event order:
 * Input -> xprevious/yprevious -> Begin Step -> Alarms -> Step -> Physics/Animation
 * -> End Step -> Prune -> Pending Room -> Draw (depth desc) -> Draw GUI (depth desc).
 */

export const ROOM_SPEED = 30;
export const STEP_MS = 1000 / ROOM_SPEED;

export class GameLoop {
  constructor({
    renderer = null,
    input = null,
    instances = null,
    roomManager = null,
    audio = null,
    manifest = null,
    maxDeltaMs = 250,
    maxCatchupSteps = 8,
    onError = null,
    pauseOnError = true,
  } = {}) {
    this.renderer = renderer;
    this.input = input;
    this.instances = instances;
    this.roomManager = roomManager;
    this.audio = audio;
    this.manifest = manifest || renderer?.manifest || instances?.manifest || null;

    if (this.roomManager && !this.roomManager.gameLoop) {
      this.roomManager.gameLoop = this;
    }
    if (this.instances && !this.instances.manifest && this.manifest) {
      this.instances.setManifest(this.manifest);
    }

    this.room_speed = ROOM_SPEED;
    this.stepMs = STEP_MS;
    this.maxDeltaMs = Number(maxDeltaMs) || 250;
    this.maxCatchupSteps = Math.max(1, Number(maxCatchupSteps) || 8);
    this.onError = typeof onError === 'function' ? onError : null;
    this.pauseOnError = Boolean(pauseOnError);

    this.stepCount = 0;
    this.paused = false;
    this.running = false;
    this.isStepping = false;
    this.lastError = null;
    this.errorCount = 0;

    this._accumulator = 0;
    this._lastTime = 0;
    this._rafId = null;

    this._onFrame = this._frame.bind(this);
  }

  start() {
    if (this.running) return;
    this.running = true;
    this._accumulator = 0;
    this._lastTime = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (typeof requestAnimationFrame === 'function') {
      this._rafId = requestAnimationFrame(this._onFrame);
    }
  }

  stop() {
    this.running = false;
    if (this._rafId !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
  }

  pause() {
    this.paused = true;
  }

  resume() {
    if (!this.paused) return;
    this.paused = false;
    this._accumulator = 0;
    this._lastTime = typeof performance !== 'undefined' ? performance.now() : Date.now();
  }

  togglePause() {
    if (this.paused) this.resume();
    else this.pause();
    return this.paused;
  }

  _reportError(err, phase) {
    this.lastError = err;
    this.errorCount += 1;
    console.error(`[GameLoop:${phase}]`, err);
    if (this.onError) {
      try {
        this.onError(err, phase);
      } catch (handlerErr) {
        console.error('[GameLoop:onError]', handlerErr);
      }
    }
    if (this.pauseOnError) {
      this.paused = true;
    }
  }

  _frame(now) {
    if (!this.running) return;
    const rawDelta = Math.max(0, now - this._lastTime);
    this._lastTime = now;
    const clampedDelta = Math.min(rawDelta, this.maxDeltaMs);

    if (!this.paused) {
      this._accumulator += clampedDelta;
      let steps = 0;
      while (this._accumulator >= this.stepMs && steps < this.maxCatchupSteps) {
        this._accumulator -= this.stepMs;
        this.stepOnce();
        steps += 1;
        if (this.paused) break;
      }
      if (steps >= this.maxCatchupSteps && this._accumulator >= this.stepMs) {
        this._accumulator = 0;
      }
    }

    this.render();

    if (this.running && typeof requestAnimationFrame === 'function') {
      this._rafId = requestAnimationFrame(this._onFrame);
    }
  }

  _advanceSpriteAnimation(inst) {
    if (!inst.sprite_index || inst.image_speed === 0) return;
    const sprites = this.manifest?.sprites || this.renderer?.manifest?.sprites || this.instances?.manifest?.sprites;
    const spr = sprites?.[inst.sprite_index];
    const frameCount = Array.isArray(spr?.frames) ? spr.frames.length : 0;
    if (frameCount <= 0) return;

    let framesPerStep = 1;
    const pbSpeed = spr.playbackSpeed;
    const pbType = spr.playbackSpeedType;

    if (typeof pbSpeed === 'number') {
      // GMS2 AnimSpeedType: 0 / 'FramesPerSecond', 1 / 'FramesPerGameFrame'
      const isPerGameFrame = pbType === 1 || pbType === 'FramesPerGameFrame';
      framesPerStep = isPerGameFrame ? pbSpeed : pbSpeed / this.room_speed;
    }

    const nextIdx = inst.image_index + inst.image_speed * framesPerStep;
    inst.image_index = ((nextIdx % frameCount) + frameCount) % frameCount;
  }

  /**
   * Executes one exact 30 FPS GM2 simulation step.
   */
  stepOnce() {
    this.isStepping = true;
    try {
      // 1. Latch per-tick keyboard/virtual input
      if (this.input) {
        this.input.update();
      }

      const active = this.instances ? this.instances.getActive() : [];

      // 2. Snapshot xprevious / yprevious
      for (let i = 0; i < active.length; i++) {
        const inst = active[i];
        inst.xprevious = inst.x;
        inst.yprevious = inst.y;
      }

      // 3. Begin Step
      for (let i = 0; i < active.length; i++) {
        const inst = active[i];
        if (!inst.destroyed) {
          inst.beginStep();
        }
      }

      // 4. Alarms [0..11]
      for (let i = 0; i < active.length; i++) {
        const inst = active[i];
        if (inst.destroyed) continue;
        for (let a = 0; a < 12; a++) {
          if (inst.destroyed) break;
          const val = inst.alarm[a];
          if (val >= 0) {
            const nextVal = val - 1;
            if (nextVal === 0) {
              inst.alarm[a] = -1;
              inst.onAlarm(a);
              const namedHandler = inst[`alarm${a}`];
              if (typeof namedHandler === 'function') {
                namedHandler.call(inst);
              }
            } else {
              inst.alarm[a] = nextVal;
            }
          }
        }
      }

      // 5. Step
      for (let i = 0; i < active.length; i++) {
        const inst = active[i];
        if (!inst.destroyed) {
          inst.step();
        }
      }

      // 6. Physics/speed movement & sprite image_index auto-advance
      const postStepActive = this.instances ? this.instances.getActive() : active;
      for (let i = 0; i < postStepActive.length; i++) {
        const inst = postStepActive[i];
        if (inst.destroyed) continue;
        if (inst.hspeed !== 0 || inst.vspeed !== 0) {
          inst.x += inst.hspeed;
          inst.y += inst.vspeed;
        }
        this._advanceSpriteAnimation(inst);
      }

      // 7. End Step
      for (let i = 0; i < postStepActive.length; i++) {
        const inst = postStepActive[i];
        if (!inst.destroyed) {
          inst.endStep();
        }
      }

      // 8. Prune destroyed instances
      if (this.instances) {
        this.instances.prune();
      }

      // 9. Apply deferred room_goto transition (if queued during step) and update camera
      if (this.roomManager) {
        this.roomManager.applyPendingRoom();
        this.roomManager.updateCamera();
      }

      this.stepCount += 1;
    } catch (err) {
      this._reportError(err, 'step');
    } finally {
      this.isStepping = false;
    }
  }

  /**
   * Executes the GM2 Draw (world) and Draw GUI (screen) passes sorted by depth descending.
   */
  render() {
    if (!this.renderer) return;
    try {
      const drawBg = this.roomManager ? this.roomManager.drawBackgroundColor : true;
      if (drawBg) {
        const bgColor = this.roomManager ? this.roomManager.backgroundColor : 0x000000;
        this.renderer.draw_clear(bgColor);
      }

      const sorted = this.instances ? this.instances.getDrawSorted() : [];
      const camera = this.roomManager ? this.roomManager.camera : { x: 0, y: 0, width: 320, height: 240 };

      // World Draw pass (320x240 scaled 2x -> 640x480)
      this.renderer.resetDrawState();
      this.renderer.beginWorld(camera);
      for (let i = 0; i < sorted.length; i++) {
        const inst = sorted[i];
        if (!inst.destroyed && inst.visible) {
          inst.draw(this.renderer);
        }
      }

      // Draw GUI pass (native 640x480)
      this.renderer.resetDrawState();
      this.renderer.beginGUI();
      for (let i = 0; i < sorted.length; i++) {
        const inst = sorted[i];
        if (!inst.destroyed && inst.visible && typeof inst.drawGUI === 'function') {
          inst.drawGUI(this.renderer);
        }
      }
    } catch (err) {
      this._reportError(err, 'render');
    }
  }
}
