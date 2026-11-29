/**
 * Web Audio API sound manager compatible with Deltarune's snd_* GML wrappers.
 * Handles browser autoplay policies safely by unlocking/resuming on user gestures.
 */

function resolveAssetUrl(assetPath, manifestUrl = './assets/manifest.json') {
  if (!assetPath || typeof assetPath !== 'string') return '';
  if (/^(https?:|data:|blob:|\/)/i.test(assetPath)) return assetPath;
  const cleanAsset = assetPath.replace(/^\.\//, '');
  const cleanManifest = String(manifestUrl || './assets/manifest.json').replace(/^\.\//, '');
  const lastSlash = cleanManifest.lastIndexOf('/');
  const baseDir = lastSlash >= 0 ? cleanManifest.slice(0, lastSlash + 1) : '';
  if (baseDir && cleanAsset.startsWith(baseDir)) {
    return `./${cleanAsset}`;
  }
  return `./${baseDir}${cleanAsset}`;
}

export class AudioManager {
  constructor(manifest = null, options = {}) {
    this._ctx = null;
    this._masterGain = null;
    this._masterVolume = typeof options.masterVolume === 'number' ? options.masterVolume : 1.0;
    this._manifestUrl = options.manifestUrl || './assets/manifest.json';

    this._soundMeta = new Map();
    this._buffers = new Map();
    this._loadingPromises = new Map();
    this._activeHandles = new Set();
    this._nextHandleId = 1;
    this._unlocked = false;

    this._onUserGesture = this._handleUserGesture.bind(this);
    this._bindUnlockListeners();

    if (manifest) {
      this.loadFromManifest(manifest, this._manifestUrl);
    }
  }

  _bindUnlockListeners() {
    if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') return;
    const events = ['pointerdown', 'mousedown', 'keydown', 'touchstart'];
    for (const ev of events) {
      window.addEventListener(ev, this._onUserGesture, { passive: true });
    }
  }

  _unbindUnlockListeners() {
    if (typeof window === 'undefined' || typeof window.removeEventListener !== 'function') return;
    const events = ['pointerdown', 'mousedown', 'keydown', 'touchstart'];
    for (const ev of events) {
      window.removeEventListener(ev, this._onUserGesture);
    }
  }

  _handleUserGesture() {
    this.unlock();
  }

  _ensureContext() {
    if (this._ctx) return this._ctx;
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;

    try {
      this._ctx = new AudioCtx();
      this._masterGain = this._ctx.createGain();
      this._masterGain.gain.value = this._masterVolume;
      this._masterGain.connect(this._ctx.destination);
      if (this._ctx.state === 'running') {
        this._unlocked = true;
      }
    } catch {
      this._ctx = null;
      this._masterGain = null;
    }
    return this._ctx;
  }

  async unlock() {
    const ctx = this._ensureContext();
    if (!ctx) return false;
    if (ctx.state === 'suspended') {
      try {
        await ctx.resume();
      } catch {
        return false;
      }
    }
    if (ctx.state === 'running') {
      this._unlocked = true;
      this._unbindUnlockListeners();
      return true;
    }
    return false;
  }

  loadFromManifest(manifest, manifestUrl = this._manifestUrl) {
    this._manifestUrl = manifestUrl;
    this._soundMeta.clear();
    const sounds = manifest?.sounds || {};
    for (const [name, entry] of Object.entries(sounds)) {
      if (!entry) continue;
      const rawUrl = typeof entry === 'string' ? entry : (entry.url || entry.src || entry.file || entry.path || '');
      const url = resolveAssetUrl(rawUrl, manifestUrl);
      this._soundMeta.set(name, {
        name,
        url,
        volume: typeof entry.volume === 'number' && entry.volume >= 0 ? entry.volume : 1.0,
        // GameMaker data.win stores 0.0 when sound pitch is unset (meaning 1.0x normal speed)
        pitch: typeof entry.pitch === 'number' && entry.pitch > 0 ? entry.pitch : 1.0,
      });
    }
  }

  async ensureLoaded(name) {
    if (!name || typeof name !== 'string') return null;
    if (this._buffers.has(name)) return this._buffers.get(name);
    if (this._loadingPromises.has(name)) return this._loadingPromises.get(name);

    const meta = this._soundMeta.get(name);
    if (!meta || !meta.url) return null;

    const promise = (async () => {
      try {
        const res = await fetch(meta.url);
        if (!res.ok) return null;
        const arrayBuf = await res.arrayBuffer();
        const ctx = this._ensureContext();
        if (!ctx) return null;
        const audioBuffer = await ctx.decodeAudioData(arrayBuf);
        this._buffers.set(name, audioBuffer);
        return audioBuffer;
      } catch {
        return null;
      } finally {
        this._loadingPromises.delete(name);
      }
    })();

    this._loadingPromises.set(name, promise);
    return promise;
  }

  async preloadAll(concurrency = 8) {
    const names = Array.from(this._soundMeta.keys());
    let idx = 0;
    const workers = Array.from({ length: Math.min(concurrency, names.length) }, async () => {
      while (idx < names.length) {
        const current = names[idx++];
        await this.ensureLoaded(current);
      }
    });
    await Promise.all(workers);
  }

  setMasterVolume(volume) {
    this._masterVolume = Math.max(0, Math.min(1, Number(volume) || 0));
    if (this._masterGain && this._ctx) {
      this._masterGain.gain.setValueAtTime(this._masterVolume, this._ctx.currentTime);
    }
  }

  getMasterVolume() {
    return this._masterVolume;
  }

  _playInternal(name, volume = 1, pitch = 1, loop = false) {
    const id = this._nextHandleId++;
    const meta = this._soundMeta.get(name);
    const baseVolume = meta ? meta.volume : 1.0;
    const basePitch = meta ? meta.pitch : 1.0;

    const state = {
      id,
      name: String(name || ''),
      playing: false,
      stopped: false,
      loop: Boolean(loop),
      volume: Math.max(0, Number(volume) * baseVolume),
      pitch: Math.max(0.01, Number(pitch) * basePitch),
      source: null,
      gainNode: null,
    };

    const handle = {
      id,
      name: state.name,
      get isPlaying() {
        return state.playing && !state.stopped;
      },
      stop: () => {
        if (state.stopped) return;
        state.stopped = true;
        state.playing = false;
        if (state.source) {
          try {
            state.source.stop();
          } catch {
            // Already stopped
          }
          state.source.disconnect();
          state.source = null;
        }
        if (state.gainNode) {
          state.gainNode.disconnect();
          state.gainNode = null;
        }
        this._activeHandles.delete(handle);
      },
      setPitch: (newPitch) => {
        const p = Math.max(0.01, Number(newPitch) * basePitch);
        state.pitch = p;
        if (state.source && this._ctx) {
          state.source.playbackRate.setValueAtTime(p, this._ctx.currentTime);
        }
      },
      setVolume: (newVol, timeMs = 0) => {
        const v = Math.max(0, Number(newVol) * baseVolume);
        state.volume = v;
        if (state.gainNode && this._ctx) {
          const now = this._ctx.currentTime;
          state.gainNode.gain.cancelScheduledValues(now);
          if (timeMs > 0) {
            state.gainNode.gain.setValueAtTime(state.gainNode.gain.value, now);
            state.gainNode.gain.linearRampToValueAtTime(v, now + timeMs / 1000);
          } else {
            state.gainNode.gain.setValueAtTime(v, now);
          }
        }
      },
      _state: state,
    };

    if (!name || !meta) {
      return handle;
    }

    const startPlayback = (buffer) => {
      if (state.stopped || !buffer) {
        this._activeHandles.delete(handle);
        return;
      }
      const ctx = this._ensureContext();
      if (!ctx || !this._masterGain) {
        this._activeHandles.delete(handle);
        return;
      }
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }

      try {
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.loop = state.loop;
        source.playbackRate.value = state.pitch;

        const gainNode = ctx.createGain();
        gainNode.gain.value = state.volume;

        source.connect(gainNode);
        gainNode.connect(this._masterGain);

        state.source = source;
        state.gainNode = gainNode;
        state.playing = true;

        source.onended = () => {
          if (!state.loop || state.stopped) {
            state.playing = false;
            state.stopped = true;
            this._activeHandles.delete(handle);
          }
        };

        source.start(0);
      } catch {
        state.playing = false;
        this._activeHandles.delete(handle);
      }
    };

    this._activeHandles.add(handle);
    const cached = this._buffers.get(name);
    if (cached) {
      startPlayback(cached);
    } else {
      state.playing = true; // Pending decode until buffer arrives or stopped
      this.ensureLoaded(name).then((buf) => {
        if (!buf) {
          state.playing = false;
          state.stopped = true;
          this._activeHandles.delete(handle);
          return;
        }
        startPlayback(buf);
      });
    }

    return handle;
  }

  snd_play(name) {
    return this._playInternal(name, 1, 1, false);
  }

  snd_play_x(name, volume = 1, pitch = 1) {
    return this._playInternal(name, volume, pitch, false);
  }

  snd_loop(name, volume = 1, pitch = 1) {
    return this._playInternal(name, volume, pitch, true);
  }

  audio_play_sound(name, _priority = 0, loop = false) {
    return this._playInternal(name, 1, 1, Boolean(loop));
  }

  snd_stop(nameOrHandle) {
    if (!nameOrHandle) return;
    if (typeof nameOrHandle === 'object' && typeof nameOrHandle.stop === 'function') {
      nameOrHandle.stop();
      return;
    }
    if (typeof nameOrHandle === 'string') {
      for (const handle of [...this._activeHandles]) {
        if (handle.name === nameOrHandle) {
          handle.stop();
        }
      }
    }
  }

  snd_stop_all() {
    for (const handle of [...this._activeHandles]) {
      handle.stop();
    }
  }

  snd_is_playing(nameOrHandle) {
    if (!nameOrHandle) return false;
    if (typeof nameOrHandle === 'object' && '_state' in nameOrHandle) {
      return nameOrHandle._state.playing && !nameOrHandle._state.stopped;
    }
    if (typeof nameOrHandle === 'string') {
      for (const handle of this._activeHandles) {
        if (handle.name === nameOrHandle && handle._state.playing && !handle._state.stopped) {
          return true;
        }
      }
    }
    return false;
  }

  snd_pitch(handle, pitch) {
    if (!handle) return;
    if (typeof handle === 'object' && typeof handle.setPitch === 'function') {
      handle.setPitch(pitch);
      return;
    }
    if (typeof handle === 'string') {
      for (const active of this._activeHandles) {
        if (active.name === handle) {
          active.setPitch(pitch);
        }
      }
    }
  }

  snd_volume(handle, vol, timeMs = 0) {
    if (!handle) return;
    if (typeof handle === 'object' && typeof handle.setVolume === 'function') {
      handle.setVolume(vol, timeMs);
      return;
    }
    if (typeof handle === 'string') {
      for (const active of this._activeHandles) {
        if (active.name === handle) {
          active.setVolume(vol, timeMs);
        }
      }
    }
  }
}
