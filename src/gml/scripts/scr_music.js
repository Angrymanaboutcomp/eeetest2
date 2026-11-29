/**
 * Deltarune Chapter 2 music & audio stream scripts.
 * 1:1 port of:
 * - gml_GlobalScript_snd_init.gml
 * - gml_GlobalScript_snd_free.gml
 * - gml_GlobalScript_snd_free_all.gml
 * - gml_GlobalScript_mus_play.gml
 * - gml_GlobalScript_mus_loop.gml
 * - gml_GlobalScript_mus_loop_ext.gml
 * - gml_GlobalScript_mus_initplay.gml
 * - gml_GlobalScript_mus_initloop.gml
 * - gml_GlobalScript_mus_fade.gml
 * - gml_GlobalScript_mus_volume.gml
 * - gml_Object_obj_astream_*.gml
 */

import { GMObject } from '../../engine/Instance.js';
import { global, getRuntimeRefs } from '../globals.js';
import { instance_create, withInstances } from './gml_helpers.js';

const ROOM_FPS = 30;

function getMusicConfigVolume() {
  const v = global.flag?.[16];
  if (typeof v === 'number' && Number.isFinite(v)) {
    return Math.max(0, Math.min(1, v));
  }
  return 0.85;
}

export function getMusicTrackName(songRef) {
  if (!songRef || songRef === 'snd_nosound') return '';
  if (typeof songRef === 'string') {
    return songRef.replace(/^\.?\/?(?:assets\/)?mus\//i, '').trim();
  }
  if (typeof songRef === 'object') {
    return String(songRef.name || songRef.key || songRef.songname || '')
      .replace(/^\.?\/?(?:assets\/)?mus\//i, '')
      .trim();
  }
  return '';
}

function stopMatchingSongHandles(streamOrName) {
  const audio = getRuntimeRefs().audio;
  if (!audio || !streamOrName || streamOrName === 'snd_nosound') return;

  const targetName = getMusicTrackName(streamOrName);
  if (typeof audio.snd_stop === 'function') {
    if (typeof audio.snd_is_playing !== 'function' || audio.snd_is_playing(streamOrName)) {
      audio.snd_stop(streamOrName);
    } else if (targetName && targetName !== streamOrName && audio.snd_is_playing(targetName)) {
      audio.snd_stop(targetName);
    }
  }

  for (const songArr of [global.currentsong, global.currentsong2]) {
    if (!Array.isArray(songArr)) continue;
    const h = songArr[1];
    if (h && typeof h === 'object' && typeof h.stop === 'function' && !h._state?.stopped) {
      const hName = getMusicTrackName(h) || getMusicTrackName(songArr[0]);
      if (!targetName || hName === targetName) {
        h.stop();
      }
    }
  }
}

export class obj_astream extends GMObject {
  static objectName = 'obj_astream';

  create() {
    this.persistent = true;
    this.visible = false;
    this.mystream = 999;
    this.bstream = 0;
    this.songname = 'nosong.ogg';
  }

  destroy() {
    if (this.mystream && this.mystream !== 999) {
      stopMatchingSongHandles(this.mystream);
    } else if (this.songname && this.songname !== 'nosong.ogg') {
      stopMatchingSongHandles(this.songname);
    }
  }
}

export function registerMusicObjects(instances) {
  if (!instances || typeof instances.registerObjectClass !== 'function') return;
  if (!instances.resolveClass(obj_astream.objectName)) {
    instances.registerObjectClass(obj_astream.objectName, obj_astream);
  }
}

/**
 * 1:1 port of GML `snd_init(filename)`.
 * Resolves `mus/<filename>` (or `manifest.music[filename]`), spawns persistent `obj_astream`,
 * and returns the stream descriptor/key.
 */
export function snd_init(filename) {
  const cleanName = getMusicTrackName(filename);
  if (!cleanName || cleanName === 'snd_nosound') return 'snd_nosound';

  const refs = getRuntimeRefs();
  registerMusicObjects(refs.instances);

  const audio = refs.audio;
  let stream = cleanName;
  if (audio && typeof audio.snd_init === 'function') {
    stream = audio.snd_init(cleanName) || cleanName;
  }

  const astream = instance_create(0, 0, obj_astream);
  if (astream) {
    astream.mystream = stream;
    astream.songname = cleanName;
  }

  return stream;
}

/**
 * 1:1 port of GML `snd_free(stream)`.
 */
export function snd_free(streamOrName) {
  if (!streamOrName || streamOrName === 'snd_nosound') return;
  const targetName = getMusicTrackName(streamOrName);

  withInstances('obj_astream', (inst) => {
    if (
      inst.mystream === streamOrName ||
      (targetName && getMusicTrackName(inst.mystream) === targetName) ||
      (targetName && getMusicTrackName(inst.songname) === targetName)
    ) {
      inst.bstream = streamOrName;
      inst.instance_destroy();
    }
  });

  stopMatchingSongHandles(streamOrName);
}

/**
 * 1:1 port of GML `snd_free_all()`.
 * Destroys all `obj_astream` instances and stops active music handles.
 */
export function snd_free_all() {
  withInstances('obj_astream', (inst) => {
    inst.instance_destroy();
  });

  const audio = getRuntimeRefs().audio;
  if (audio) {
    if (typeof audio.snd_free_all === 'function') {
      audio.snd_free_all();
    } else {
      stopMatchingSongHandles(global.currentsong?.[1]);
      stopMatchingSongHandles(global.currentsong2?.[1]);
    }
  }
}

/**
 * 1:1 port of GML `mus_play(snd)`.
 */
export function mus_play(snd) {
  const audio = getRuntimeRefs().audio;
  if (!audio || !snd || snd === 'snd_nosound') return 'snd_nosound';

  const musVol = getMusicConfigVolume();
  if (typeof audio.mus_play === 'function') {
    return audio.mus_play(snd, musVol, 1) || 'snd_nosound';
  }
  if (typeof audio.snd_play_x === 'function') {
    return audio.snd_play_x(snd, musVol, 1) || 'snd_nosound';
  }
  return audio.snd_play(snd) || 'snd_nosound';
}

/**
 * 1:1 port of GML `mus_loop(snd)`.
 */
export function mus_loop(snd) {
  const audio = getRuntimeRefs().audio;
  if (!audio || !snd || snd === 'snd_nosound') return 'snd_nosound';

  const musVol = getMusicConfigVolume();
  if (typeof audio.mus_loop === 'function') {
    return audio.mus_loop(snd, musVol, 1) || 'snd_nosound';
  }
  return audio.snd_loop(snd, musVol, 1) || 'snd_nosound';
}

/**
 * 1:1 port of GML `mus_loop_ext(snd, vol, pitch)`.
 */
export function mus_loop_ext(snd, vol = 1, pitch = 1) {
  const audio = getRuntimeRefs().audio;
  if (!audio || !snd || snd === 'snd_nosound') return 'snd_nosound';

  const musVol = getMusicConfigVolume();
  const effectiveVol = Math.max(0, Number(vol) ?? 1) * musVol;
  const effectivePitch = Number(pitch) > 0 ? Number(pitch) : 1;

  if (typeof audio.mus_loop_ext === 'function') {
    return audio.mus_loop_ext(snd, effectiveVol, effectivePitch) || 'snd_nosound';
  }
  return audio.snd_loop(snd, effectiveVol, effectivePitch) || 'snd_nosound';
}

/**
 * 1:1 port of GML `mus_initplay(filename)`.
 */
export function mus_initplay(filename) {
  global.currentsong[0] = snd_init(filename);
  global.currentsong[1] = mus_play(global.currentsong[0]);
  return global.currentsong[1];
}

/**
 * 1:1 port of GML `mus_initloop(filename)`.
 */
export function mus_initloop(filename) {
  global.currentsong[0] = snd_init(filename);
  global.currentsong[1] = mus_loop(global.currentsong[0]);
  return global.currentsong[1];
}

/**
 * 1:1 port of GML `mus_fade(handle, frames)`.
 * Also accepts 1-arg `mus_fade(frames)` on `global.currentsong[1]`.
 */
export function mus_fade(handleOrFrames, maybeFrames = undefined) {
  let targetHandle = handleOrFrames;
  let frames = maybeFrames;
  if (maybeFrames === undefined && typeof handleOrFrames === 'number') {
    targetHandle = global.currentsong?.[1];
    frames = handleOrFrames;
  }

  const audio = getRuntimeRefs().audio;
  if (!audio || !targetHandle || targetHandle === 'snd_nosound') return;

  const fadeFrames = Math.max(0, Number(frames) || 0);
  if (typeof audio.mus_fade === 'function') {
    audio.mus_fade(targetHandle, 0, fadeFrames);
    return;
  }
  if (typeof audio.snd_volume === 'function') {
    const timeMs = (fadeFrames * 1000) / ROOM_FPS;
    audio.snd_volume(targetHandle, 0, timeMs);
  }
}

/**
 * 1:1 port of GML `mus_volume(handle, vol, frames)`.
 */
export function mus_volume(handle, vol = 1, frames = 0) {
  const audio = getRuntimeRefs().audio;
  if (!audio || !handle || handle === 'snd_nosound') return;

  const musVol = getMusicConfigVolume();
  const effectiveVol = Math.max(0, Number(vol) || 0) * musVol;
  const fadeFrames = Math.max(0, Number(frames) || 0);

  if (typeof audio.mus_volume === 'function') {
    audio.mus_volume(handle, effectiveVol, fadeFrames);
    return;
  }
  if (typeof audio.snd_volume === 'function') {
    const timeMs = (fadeFrames * 1000) / ROOM_FPS;
    audio.snd_volume(handle, effectiveVol, timeMs);
  }
}

export function snd_is_playing(handleOrName) {
  if (!handleOrName || handleOrName === 'snd_nosound') return false;
  const audio = getRuntimeRefs().audio;
  return audio && typeof audio.snd_is_playing === 'function'
    ? audio.snd_is_playing(handleOrName)
    : false;
}

export function snd_volume(handle, vol, frames = 0) {
  const audio = getRuntimeRefs().audio;
  if (!audio || !handle || handle === 'snd_nosound') return;
  const timeMs = (Math.max(0, Number(frames) || 0) * 1000) / ROOM_FPS;
  if (typeof audio.snd_volume === 'function') {
    audio.snd_volume(handle, Number(vol) || 0, timeMs);
  }
}

export function snd_pitch(handle, pitch) {
  const audio = getRuntimeRefs().audio;
  if (!audio || !handle || handle === 'snd_nosound') return;
  if (typeof audio.snd_pitch === 'function') {
    audio.snd_pitch(handle, Number(pitch) || 1);
  }
}
