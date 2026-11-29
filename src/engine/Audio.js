/**
 * Web Audio API sound & streaming music manager compatible with Deltarune's
 * snd_* and mus_* GML wrappers.
 * Handles browser autoplay policies cleanly by prefetching raw audio bytes
 * before user gesture and creating/resuming AudioContext on click/keydown.
 */

const DEFAULT_FPS = 30;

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

function normalizeMusicKey(input) {
  if (!input) return '';
  if (typeof input === 'object' && input.__isStream) {
    return String(input.key || input.name || '');
  }
  let s = String(input).trim();
  s = s.replace(/^\.\//, '');
  s = s.replace(/^assets\//i, '');
  s = s.replace(/^mus\//i, '');
  return s;
}

export class AudioManager {
  constructor(manifest = null, options = {}) {
    this._ctx = null;
    this._masterGain = null;
    this._musicGain = null;
    this._sfxGain = null;

    this._masterVolume = typeof options.masterVolume === 'number' ? options.masterVolume : 1.0;
    this._musicVolume = typeof options.musicVolume === 'number' ? options.musicVolume : 1.0;
    this._sfxVolume = typeof options.sfxVolume === 'number' ? options.sfxVolume : 1.0;
    this._manifestUrl = options.manifestUrl || './assets/manifest.json';

    this._soundMeta = new Map();
    this._musicMeta = new Map();
    this._rawBuffers = new Map();
    this._prefetchPromises = new Map();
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

      this._musicGain = this._ctx.createGain();
      this._musicGain.gain.value = this._musicVolume;
      this._musicGain.connect(this._masterGain);

      this._sfxGain = this._ctx.createGain();
      this._sfxGain.gain.value = this._sfxVolume;
      this._sfxGain.connect(this._masterGain);

      if (this._ctx.state === 'running') {
        this._unlocked = true;
      }
    } catch {
      this._ctx = null;
      this._masterGain = null;
      this._musicGain = null;
      this._sfxGain = null;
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
    this._musicMeta.clear();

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
        isMusic: false,
      });
    }

    const music = manifest?.music || {};
    for (const [rawKey, entry] of Object.entries(music)) {
      if (!entry) continue;
      const key = normalizeMusicKey(rawKey);
      const rawUrl = typeof entry === 'string' ? entry : (entry.url || entry.src || entry.file || entry.path || `mus/${key}`);
      const url = resolveAssetUrl(rawUrl, manifestUrl);
      const meta = {
        name: key,
        url,
        volume: typeof entry.volume === 'number' && entry.volume >= 0 ? entry.volume : 1.0,
        pitch: typeof entry.pitch === 'number' && entry.pitch > 0 ? entry.pitch : 1.0,
        isMusic: true,
      };
      this._musicMeta.set(key, meta);
      const noExt = key.replace(/\.[^.]+$/, '');
      if (noExt && !this._musicMeta.has(noExt)) {
        this._musicMeta.set(noExt, meta);
      }
    }
  }

  _resolveMeta(nameOrStream) {
    if (!nameOrStream) return null;
    if (typeof nameOrStream === 'object' && nameOrStream.__isStream) {
      const key = normalizeMusicKey(nameOrStream.key || nameOrStream.name);
      return this._musicMeta.get(key) || {
        name: key,
        url: nameOrStream.url || resolveAssetUrl(`mus/${key}`, this._manifestUrl),
        volume: 1.0,
        pitch: 1.0,
        isMusic: true,
      };
    }
    const raw = String(nameOrStream);
    if (this._soundMeta.has(raw)) {
      return this._soundMeta.get(raw);
    }
    const musKey = normalizeMusicKey(raw);
    if (this._musicMeta.has(musKey)) {
      return this._musicMeta.get(musKey);
    }
    const noExt = musKey.replace(/\.[^.]+$/, '');
    if (noExt && this._musicMeta.has(noExt)) {
      return this._musicMeta.get(noExt);
    }
    return null;
  }

  /**
   * Downloads raw audio bytes without constructing AudioContext yet (ideal during loading screen).
   */
  async prefetch(nameOrStream) {
    const meta = this._resolveMeta(nameOrStream);
    if (!meta || !meta.url) return null;
    const cacheKey = meta.isMusic ? `mus:${meta.name}` : `snd:${meta.name}`;
    if (this._rawBuffers.has(cacheKey)) return this._rawBuffers.get(cacheKey);
    if (this._prefetchPromises.has(cacheKey)) return this._prefetchPromises.get(cacheKey);

    const promise = (async () => {
      try {
        const res = await fetch(meta.url);
        if (!res.ok) return null;
        const arrayBuf = await res.arrayBuffer();
        this._rawBuffers.set(cacheKey, arrayBuf);
        return arrayBuf;
      } catch {
        return null;
      } finally {
        this._prefetchPromises.delete(cacheKey);
      }
    })();

    this._prefetchPromises.set(cacheKey, promise);
    return promise;
  }

  async ensureLoaded(nameOrStream) {
    const meta = this._resolveMeta(nameOrStream);
    if (!meta || !meta.url) return null;
    const cacheKey = meta.isMusic ? `mus:${meta.name}` : `snd:${meta.name}`;

    if (this._buffers.has(cacheKey)) return this._buffers.get(cacheKey);
    if (this._loadingPromises.has(cacheKey)) return this._loadingPromises.get(cacheKey);

    const promise = (async () => {
      try {
        let arrayBuf = this._rawBuffers.get(cacheKey);
        if (!arrayBuf) {
          arrayBuf = await this.prefetch(nameOrStream);
        }
        if (!arrayBuf) return null;
        const ctx = this._ensureContext();
        if (!ctx) return null;
        // Slice copy in case decodeAudioData detaches the ArrayBuffer
        const copy = arrayBuf.slice(0);
        const audioBuffer = await ctx.decodeAudioData(copy);
        this._buffers.set(cacheKey, audioBuffer);
        return audioBuffer;
      } catch {
        return null;
      } finally {
        this._loadingPromises.delete(cacheKey);
      }
    })();

    this._loadingPromises.set(cacheKey, promise);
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

  setMusicVolume(volume) {
    this._musicVolume = Math.max(0, Math.min(1, Number(volume) || 0));
    if (this._musicGain && this._ctx) {
      this._musicGain.gain.setValueAtTime(this._musicVolume, this._ctx.currentTime);
    }
  }

  getMusicVolume() {
    return this._musicVolume;
  }

  setSfxVolume(volume) {
    this._sfxVolume = Math.max(0, Math.min(1, Number(volume) || 0));
    if (this._sfxGain && this._ctx) {
      this._sfxGain.gain.setValueAtTime(this._sfxVolume, this._ctx.currentTime);
    }
  }

  getSfxVolume() {
    return this._sfxVolume;
  }

  /**
   * Syncs audio channel gains from Deltarune global.flag[15] (SFX), [16] (Music), [17] (Master).
   */
  syncVolumeFlags(globals, { applyMusicFlag = false } = {}) {
    const flags = globals?.flag;
    if (!flags) return;
    if (typeof flags[17] === 'number') {
      this.setMasterVolume(flags[17]);
    }
    if (typeof flags[15] === 'number') {
      this.setSfxVolume(flags[15]);
    }
    if (applyMusicFlag && typeof flags[16] === 'number') {
      this.setMusicVolume(flags[16]);
    }
  }

  /**
   * 1:1 equivalent of GM's `snd_init(filename)` -> returns stream descriptor for mus/ files.
   */
  snd_init(filename) {
    const key = normalizeMusicKey(filename);
    if (!key) return null;

    let meta = this._musicMeta.get(key);
    if (!meta) {
      const noExt = key.replace(/\.[^.]+$/, '');
      meta = this._musicMeta.get(noExt);
    }
    if (!meta) {
      const url = resolveAssetUrl(`mus/${key}`, this._manifestUrl);
      meta = {
        name: key,
        url,
        volume: 1.0,
        pitch: 1.0,
        isMusic: true,
      };
      this._musicMeta.set(key, meta);
    }

    const streamDesc = {
      __isStream: true,
      key: meta.name,
      name: meta.name,
      url: meta.url,
      volume: 1.0,
      pitch: 1.0,
    };

    // Start prefetching immediately if in a browser environment
    if (typeof fetch === 'function') {
      this.prefetch(streamDesc).catch(() => {});
    }

    return streamDesc;
  }

  _playInternal(nameOrStream, volume = 1, pitch = 1, loop = false, isMusicOverride = null) {
    const id = this._nextHandleId++;
    const meta = this._resolveMeta(nameOrStream);
    const isStream = Boolean(nameOrStream && typeof nameOrStream === 'object' && nameOrStream.__isStream);
    const isMusic = isMusicOverride !== null ? Boolean(isMusicOverride) : Boolean(meta?.isMusic || isStream);

    const streamVol = isStream && typeof nameOrStream.volume === 'number' ? nameOrStream.volume : 1.0;
    const streamPitch = isStream && typeof nameOrStream.pitch === 'number' ? nameOrStream.pitch : 1.0;
    const baseVolume = meta ? meta.volume : 1.0;
    const basePitch = meta ? meta.pitch : 1.0;

    const state = {
      id,
      name: meta ? meta.name : normalizeMusicKey(nameOrStream),
      streamKey: isStream ? nameOrStream.key : null,
      isMusic,
      playing: false,
      stopped: false,
      loop: Boolean(loop),
      volume: Math.max(0, (volume !== null && volume !== undefined ? Number(volume) : streamVol) * baseVolume),
      pitch: Math.max(0.01, (pitch !== null && pitch !== undefined ? Number(pitch) : streamPitch) * basePitch),
      source: null,
      gainNode: null,
      fadeTimer: null,
      pendingFade: null,
    };

    const clearFadeTimer = () => {
      if (state.fadeTimer !== null) {
        clearTimeout(state.fadeTimer);
        state.fadeTimer = null;
      }
      state.pendingFade = null;
    };

    const handle = {
      id,
      name: state.name,
      isMusic: state.isMusic,
      get isPlaying() {
        return state.playing && !state.stopped;
      },
      stop: () => {
        if (state.stopped) return;
        clearFadeTimer();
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
      setVolume: (newVol, timeMs = 0, { stopAtZero = false } = {}) => {
        clearFadeTimer();
        const v = Math.max(0, Number(newVol) * baseVolume);
        const ms = Math.max(0, Number(timeMs) || 0);
        state.volume = v;

        if (state.gainNode && this._ctx) {
          const now = this._ctx.currentTime;
          state.gainNode.gain.cancelScheduledValues(now);
          if (ms > 0) {
            state.gainNode.gain.setValueAtTime(state.gainNode.gain.value, now);
            state.gainNode.gain.linearRampToValueAtTime(v, now + ms / 1000);
          } else {
            state.gainNode.gain.setValueAtTime(v, now);
          }
        } else if (ms > 0) {
          state.pendingFade = { target: v, timeMs: ms, stopAtZero };
        }

        if (stopAtZero && v <= 0) {
          if (ms > 0) {
            state.fadeTimer = setTimeout(() => {
              state.fadeTimer = null;
              handle.stop();
            }, ms);
          } else {
            handle.stop();
          }
        }
      },
      _state: state,
    };

    if (!nameOrStream || !meta) {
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

        const targetBus = state.isMusic
          ? (this._musicGain || this._masterGain)
          : (this._sfxGain || this._masterGain);
        source.connect(gainNode);
        gainNode.connect(targetBus);

        state.source = source;
        state.gainNode = gainNode;
        state.playing = true;

        if (state.pendingFade) {
          const pf = state.pendingFade;
          state.pendingFade = null;
          const now = ctx.currentTime;
          gainNode.gain.cancelScheduledValues(now);
          gainNode.gain.setValueAtTime(gainNode.gain.value, now);
          gainNode.gain.linearRampToValueAtTime(pf.target, now + pf.timeMs / 1000);
        }

        source.onended = () => {
          if (!state.loop || state.stopped) {
            clearFadeTimer();
            state.playing = false;
            state.stopped = true;
            this._activeHandles.delete(handle);
          }
        };

        source.start(0);
      } catch {
        clearFadeTimer();
        state.playing = false;
        this._activeHandles.delete(handle);
      }
    };

    this._activeHandles.add(handle);
    const cacheKey = meta.isMusic ? `mus:${meta.name}` : `snd:${meta.name}`;
    const cached = this._buffers.get(cacheKey);
    if (cached) {
      startPlayback(cached);
    } else {
      state.playing = true; // Pending decode until buffer arrives or stopped
      this.ensureLoaded(nameOrStream).then((buf) => {
        if (!buf) {
          clearFadeTimer();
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
    return this._playInternal(name, 1, 1, false, false);
  }

  snd_play_x(name, volume = 1, pitch = 1) {
    return this._playInternal(name, volume, pitch, false, false);
  }

  snd_loop(name, volume = 1, pitch = 1) {
    return this._playInternal(name, volume, pitch, true, null);
  }

  mus_play(snd, volume = null, pitch = null) {
    return this._playInternal(snd, volume, pitch, false, true);
  }

  mus_loop(snd, volume = null, pitch = null) {
    return this._playInternal(snd, volume, pitch, true, true);
  }

  mus_loop_ext(snd, volume = 1, pitch = 1) {
    return this._playInternal(snd, volume, pitch, true, true);
  }

  audio_play_sound(nameOrStream, _priority = 0, loop = false) {
    return this._playInternal(nameOrStream, null, null, Boolean(loop), null);
  }

  /**
   * Fades a music handle over `frames` steps at 30 FPS.
   * Supports both GM 2-arg `mus_fade(handle, frames)` (fades to 0 and stops)
   * and 3-arg `mus_fade(handle, targetVol, frames)` (stops when targetVol <= 0).
   */
  mus_fade(handleOrFrames, targetVolOrFrames = 0, maybeFrames = undefined) {
    let targetHandle = handleOrFrames;
    let targetVol = 0;
    let frames = 15;

    if (typeof handleOrFrames === 'number') {
      // Shorthand mus_fade(frames): fade all active music handles to 0
      frames = handleOrFrames;
      for (const active of [...this._activeHandles]) {
        if (active.isMusic) {
          this.mus_fade(active, 0, frames);
        }
      }
      return;
    }

    if (maybeFrames !== undefined) {
      targetVol = Number(targetVolOrFrames) || 0;
      frames = Number(maybeFrames) || 0;
    } else {
      targetVol = 0;
      frames = Number(targetVolOrFrames) || 0;
    }

    const timeMs = Math.max(0, (frames * 1000) / DEFAULT_FPS);
    this._applyVolume(targetHandle, targetVol, timeMs, { stopAtZero: targetVol <= 0 });
  }

  mus_volume(handle, vol, frames = 0) {
    const timeMs = Math.max(0, ((Number(frames) || 0) * 1000) / DEFAULT_FPS);
    this._applyVolume(handle, vol, timeMs, { stopAtZero: false });
  }

  snd_stop(nameOrHandle) {
    if (!nameOrHandle) return;
    if (typeof nameOrHandle === 'object' && typeof nameOrHandle.stop === 'function') {
      nameOrHandle.stop();
      return;
    }
    const targetKey = normalizeMusicKey(nameOrHandle);
    for (const handle of [...this._activeHandles]) {
      if (handle.name === nameOrHandle || handle.name === targetKey || handle._state.streamKey === targetKey) {
        handle.stop();
      }
    }
  }

  snd_stop_all() {
    for (const handle of [...this._activeHandles]) {
      handle.stop();
    }
  }

  snd_free_all() {
    for (const handle of [...this._activeHandles]) {
      if (handle.isMusic) {
        handle.stop();
      }
    }
  }

  snd_is_playing(nameOrHandle) {
    if (!nameOrHandle) return false;
    if (typeof nameOrHandle === 'object' && '_state' in nameOrHandle) {
      return nameOrHandle._state.playing && !nameOrHandle._state.stopped;
    }
    const targetKey = normalizeMusicKey(nameOrHandle);
    for (const handle of this._activeHandles) {
      if (
        (handle.name === nameOrHandle || handle.name === targetKey || handle._state.streamKey === targetKey)
        && handle._state.playing
        && !handle._state.stopped
      ) {
        return true;
      }
    }
    return false;
  }

  snd_pitch(handle, pitch) {
    if (!handle) return;
    if (typeof handle === 'object' && handle.__isStream) {
      handle.pitch = Math.max(0.01, Number(pitch) || 1);
      for (const active of this._activeHandles) {
        if (active._state.streamKey === handle.key) {
          active.setPitch(pitch);
        }
      }
      return;
    }
    if (typeof handle === 'object' && typeof handle.setPitch === 'function') {
      handle.setPitch(pitch);
      return;
    }
    if (typeof handle === 'string') {
      const targetKey = normalizeMusicKey(handle);
      for (const active of this._activeHandles) {
        if (active.name === handle || active.name === targetKey) {
          active.setPitch(pitch);
        }
      }
    }
  }

  _applyVolume(handle, vol, timeMs = 0, options = {}) {
    if (!handle) return;
    if (typeof handle === 'object' && handle.__isStream) {
      handle.volume = Math.max(0, Number(vol) || 0);
      for (const active of this._activeHandles) {
        if (active._state.streamKey === handle.key) {
          active.setVolume(vol, timeMs, options);
        }
      }
      return;
    }
    if (typeof handle === 'object' && typeof handle.setVolume === 'function') {
      handle.setVolume(vol, timeMs, options);
      return;
    }
    if (typeof handle === 'string') {
      const targetKey = normalizeMusicKey(handle);
      for (const active of this._activeHandles) {
        if (active.name === handle || active.name === targetKey) {
          active.setVolume(vol, timeMs, options);
        }
      }
    }
  }

  snd_volume(handle, vol, frames = 0) {
    const timeMs = Math.max(0, ((Number(frames) || 0) * 1000) / DEFAULT_FPS);
    this._applyVolume(handle, vol, timeMs, { stopAtZero: false });
  }
}
