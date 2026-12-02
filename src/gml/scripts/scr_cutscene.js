/**
 * Deltarune Chapter 2 cutscene script API (`scr_cutscene_*`, `scr_actor_*`, `c_*` queue helpers,
 * camera/easing/actor runtime scripts, and `registerCutsceneObjects`).
 * 1:1 port of:
 * - gml_GlobalScript_scr_cutscene_make.gml, scr_actor_setup.gml, scr_maincharacters_actors.gml
 * - gml_GlobalScript_scr_set_facing_sprites.gml, scr_actor_facing.gml, scr_findactor.gml
 * - gml_GlobalScript_scr_emote.gml, scr_afterimage.gml, scr_flip.gml, scr_halt.gml, scr_animate.gml
 * - gml_GlobalScript_scr_lerpvar_instance.gml, scr_pan.gml, scr_pan_lerp.gml, scr_pan_to_obj.gml
 * - gml_GlobalScript_scr_stickto.gml, scr_stickto_stop.gml, scr_shakeobj.gml
 * - gml_GlobalScript_scr_jump_to_point.gml, scr_jump_in_place.gml, scr_jump_to_point_sprite.gml
 * - gml_GlobalScript_scr_script_repeat.gml, snd_play_pitch.gml, snd_pause.gml, snd_resume.gml, snd_pitch_time.gml
 * - gml_GlobalScript_scr_doom.gml, scr_marker.gml
 * - gml_GlobalScript_lerp_ease_*, scr_ease_*, ease_*
 * - gml_GlobalScript_scr_instance_save_local_vars.gml, scr_instance_load_local_vars.gml
 * - All gml_GlobalScript_c_*.gml cutscene builder commands
 */

import { GMObject } from '../../engine/Instance.js';
import { global, getRuntimeRefs } from '../globals.js';
import {
  e__VW,
  __view_get,
  abs,
  camerax_set,
  cameray_set,
  floor,
  getRoomHeight,
  getRoomWidth,
  i_ex,
  instance_create,
  instance_create_depth,
  instance_exists,
  instance_find,
  is_string,
  lerp,
  scr_debug,
  scr_facing_letter_to_number,
  sign,
  snd_pitch,
  snd_play,
  string,
  withInstances,
} from './gml_helpers.js';
import { is_english, scr_84_get_lang_string, substringargs } from './scr_lang.js';
import { scr_text } from './scr_text.js';
import { scr_anyface, scr_anyface_next, scr_speaker } from './scr_texttype.js';
import {
  scr_caterpillar_facing,
  scr_caterpillar_facing_single,
  scr_caterpillar_interpolate,
} from './scr_caterpillar.js';
import { registerDialogueObjects } from '../objects/obj_dialoguer.js';
import { registerDoorObjects, scr_fadeout } from '../objects/obj_door.js';
import {
  obj_actor,
  obj_afterimage,
  obj_animator,
  obj_doom,
  obj_excblcon,
  obj_jump_to_point,
  obj_lerppitch,
  obj_lerpvar,
  obj_marker,
  obj_panner,
  obj_script_delayed,
  obj_shakeobj,
  obj_stickto,
  registerActorObjects,
} from '../objects/obj_actor.js';
import {
  obj_cutscene_master,
  registerCutsceneMasterObjects,
  scr_cutscene_master_commands_initialize,
} from '../objects/obj_cutscene_master.js';

export { camerax_set, cameray_set, scr_fadeout, scr_facing_letter_to_number };

const ROOM_SPEED = 30;

function isInstanceObj(val) {
  return Boolean(val && typeof val === 'object' && (val instanceof GMObject || 'x' in val));
}

function splitSelfAndArgs(thisVal, args) {
  if (isInstanceObj(thisVal)) {
    return [thisVal, args];
  }
  if (args.length > 0 && isInstanceObj(args[0])) {
    return [args[0], args.slice(1)];
  }
  return [null, args];
}

function getSpriteMeta(spriteName, inst = null) {
  if (!spriteName) return null;
  const sprites = inst?._manager?.manifest?.sprites || getRuntimeRefs().manifest?.sprites;
  return sprites?.[spriteName] || null;
}

function sprite_get_width(spriteName, inst = null) {
  return Number(getSpriteMeta(spriteName, inst)?.width) || 0;
}

function sprite_get_height(spriteName, inst = null) {
  return Number(getSpriteMeta(spriteName, inst)?.height) || 0;
}

function sprite_get_xoffset(spriteName, inst = null) {
  return Number(getSpriteMeta(spriteName, inst)?.xorigin) || 0;
}

function sprite_get_yoffset(spriteName, inst = null) {
  return Number(getSpriteMeta(spriteName, inst)?.yorigin) || 0;
}

function audio_sound_length(snd) {
  const audio = getRuntimeRefs().audio;
  if (audio && typeof audio.audio_sound_length === 'function') {
    return Number(audio.audio_sound_length(snd)) || 0;
  }
  if (audio?._buffers instanceof Map && typeof snd === 'string') {
    const buf = audio._buffers.get(`snd:${snd}`) || audio._buffers.get(`mus:${snd}`);
    if (buf && typeof buf.duration === 'number') {
      return buf.duration;
    }
  }
  const len = Number(getRuntimeRefs().manifest?.sounds?.[snd]?.audioLength);
  return Number.isFinite(len) && len > 0 ? len : 1;
}

function hasValidSprite(spr) {
  return (typeof spr === 'string' && spr.length > 0) || (typeof spr === 'number' && spr > 0);
}

// --- Script Registry for c_script_instance / scr_script_repeat ---

const _cutsceneScriptRegistry = new Map();

export function registerCutsceneScript(name, fn) {
  if (typeof name === 'string' && typeof fn === 'function') {
    _cutsceneScriptRegistry.set(name, fn);
  }
}

export function executeCutsceneScript(target, scriptOrName, ...args) {
  let fn = null;
  if (typeof scriptOrName === 'function') {
    fn = scriptOrName;
  } else if (typeof scriptOrName === 'string') {
    fn = _cutsceneScriptRegistry.get(scriptOrName)
      || (target && typeof target[scriptOrName] === 'function' ? target[scriptOrName] : null)
      || (typeof global[scriptOrName] === 'function' ? global[scriptOrName] : null);
  }
  if (typeof fn === 'function') {
    return fn.apply(target || null, args);
  }
  return undefined;
}

// --- Registration ---

export function registerCutsceneObjects(instances) {
  const mgr = instances || getRuntimeRefs().instances;
  if (!mgr) return;
  registerActorObjects(mgr);
  registerCutsceneMasterObjects(mgr);
  registerDialogueObjects(mgr);
  registerDoorObjects(mgr);
}

// --- Easing Functions ---
// Source: raw_dump/gml/gml_GlobalScript_ease_*.gml, scr_ease_*.gml, lerp_ease_*.gml

export function ease_out_bounce(arg0, arg1, arg2, arg3) {
  let t = arg0 / arg3;
  if (t < 0.36363636363636365) {
    return (arg2 * (7.5625 * t * t)) + arg1;
  }
  if (t < 0.7272727272727273) {
    t -= 0.5454545454545454;
    return (arg2 * ((7.5625 * t * t) + 0.75)) + arg1;
  }
  if (t < 0.9090909090909091) {
    t -= 0.8181818181818182;
    return (arg2 * ((7.5625 * t * t) + 0.9375)) + arg1;
  }
  t -= 0.9545454545454546;
  return (arg2 * ((7.5625 * t * t) + 0.984375)) + arg1;
}

export function ease_in_bounce(arg0, arg1, arg2, arg3) {
  return (arg2 - ease_out_bounce(arg3 - arg0, 0, arg2, arg3)) + arg1;
}

export function ease_inout_bounce(arg0, arg1, arg2, arg3) {
  if (arg0 < (arg3 * 0.5)) {
    return (ease_in_bounce(arg0 * 2, 0, arg2, arg3) * 0.5) + arg1;
  }
  return (ease_out_bounce((arg0 * 2) - arg3, 0, arg2, arg3) * 0.5) + (arg2 * 0.5) + arg1;
}

export function ease_in_elastic(arg0, arg1, arg2, arg3) {
  let _s = 1.70158;
  let _p = 0;
  let _a = arg2;
  let t = arg0;
  if (t === 0 || _a === 0) return arg1;
  t /= arg3;
  if (t === 1) return arg1 + arg2;
  if (_p === 0) _p = arg3 * 0.3;
  if (_a < abs(arg2)) {
    _a = arg2;
    _s = _p * 0.25;
  } else {
    _s = (_p / (2 * Math.PI)) * Math.asin(arg2 / _a);
  }
  t -= 1;
  return -(_a * Math.pow(2, 10 * t) * Math.sin((((t * arg3) - _s) * (2 * Math.PI)) / _p)) + arg1;
}

export function ease_out_elastic(arg0, arg1, arg2, arg3) {
  let _s = 1.70158;
  let _p = 0;
  let time = arg0;
  const start = arg1;
  let change = arg2;
  const duration = arg3;
  if (time === 0 || change === 0) return start;
  time /= duration;
  if (time === 1) return start + arg2;
  if (!_p) _p = duration * 0.3;
  if (change < abs(arg2)) {
    change = arg2;
    _s = _p * 0.25;
  } else {
    _s = (_p / (2 * Math.PI)) * Math.asin(arg2 / change);
  }
  return (change * Math.pow(2, -10 * time) * Math.sin((((time * duration) - _s) * (2 * Math.PI)) / _p)) + arg2 + start;
}

export function ease_inout_elastic(arg0, arg1, arg2, arg3) {
  let _s = 1.70158;
  let _p = 0;
  let _a = arg2;
  let t = arg0;
  if (t === 0 || _a === 0) return arg1;
  t /= (arg3 * 0.5);
  if (t === 2) return arg1 + arg2;
  if (!_p) _p = arg3 * 0.44999999999999996;
  if (_a < abs(arg2)) {
    _a = arg2;
    _s = _p * 0.25;
  } else {
    _s = (_p / (2 * Math.PI)) * Math.asin(arg2 / _a);
  }
  if (t < 1) {
    t -= 1;
    return (-0.5 * (_a * Math.pow(2, 10 * t) * Math.sin((((t * arg3) - _s) * (2 * Math.PI)) / _p))) + arg1;
  }
  t -= 1;
  return (_a * Math.pow(2, -10 * t) * Math.sin((((t * arg3) - _s) * (2 * Math.PI)) / _p) * 0.5) + arg2 + arg1;
}

export function ease_out_back(arg0, arg1, arg2, arg3) {
  const _s = 1.70158;
  const t = (arg0 / arg3) - 1;
  return (arg2 * ((t * t * (((_s + 1) * t) + _s)) + 1)) + arg1;
}

export function ease_inout_back(arg0, arg1, arg2, arg3) {
  let _s = 1.70158;
  let t = (arg0 / arg3) * 2;
  if (t < 1) {
    _s *= 1.525;
    return (arg2 * 0.5 * (t * t * (((_s + 1) * t) - _s))) + arg1;
  }
  t -= 2;
  _s *= 1.525;
  return (arg2 * 0.5 * ((t * t * (((_s + 1) * t) + _s)) + 2)) + arg1;
}

export function scr_ease_in(arg0, arg1) {
  if (arg1 < -3 || arg1 > 7) return arg0;
  switch (arg1) {
    case -3: return ease_in_bounce(arg0, 0, 1, 1);
    case -2: return ease_in_elastic(arg0, 0, 1, 1);
    case -1: {
      const _s = 1.70158;
      return arg0 * arg0 * (((_s + 1) * arg0) - _s);
    }
    case 0: return arg0;
    case 1: return -Math.cos(arg0 * 1.5707963267948966) + 1;
    case 6: return Math.pow(2, 10 * (arg0 - 1));
    case 7: return -(Math.sqrt(1 - (arg0 * arg0)) - 1);
    default: return Math.pow(arg0, arg1);
  }
}

export function scr_ease_out(arg0, arg1) {
  if (arg1 < -3 || arg1 > 7) return arg0;
  let t = arg0;
  switch (arg1) {
    case -3: return ease_out_bounce(t, 0, 1, 1);
    case -2: return ease_out_elastic(t, 0, 1, 1);
    case -1: return ease_out_back(t, 0, 1, 1);
    case 0: return t;
    case 1: return Math.sin(t * 1.5707963267948966);
    case 2: return -t * (t - 2);
    case 6: return -Math.pow(2, -10 * t) + 1;
    case 7:
      t -= 1;
      return Math.sqrt(1 - (t * t));
    default:
      t -= 1;
      if (arg1 === 4) {
        return -1 * (Math.pow(t, arg1) - 1);
      }
      return Math.pow(t, arg1) + 1;
  }
}

export function scr_ease_inout(arg0, arg1) {
  if (arg1 < -3 || arg1 > 7) return arg0;
  if (arg1 === -3) return ease_inout_bounce(arg0, 0, 1, 1);
  if (arg1 === -2) return ease_inout_elastic(arg0, 0, 1, 1);
  if (arg1 === -1) return ease_inout_back(arg0, 0, 1, 1);
  if (arg1 === 1) return -0.5 * Math.cos((Math.PI * arg0) - 1);
  if (arg1 === 0) return arg0;
  let t = arg0 * 2;
  if (t < 1) {
    return 0.5 * scr_ease_in(t, arg1);
  }
  t -= 1;
  return 0.5 * (scr_ease_out(t, arg1) + 1);
}

export function lerp_ease_in(arg0, arg1, arg2, arg3) {
  return lerp(arg0, arg1, scr_ease_in(arg2, arg3));
}

export function lerp_ease_out(arg0, arg1, arg2, arg3) {
  return lerp(arg0, arg1, scr_ease_out(arg2, arg3));
}

export function lerp_ease_inout(arg0, arg1, arg2, arg3) {
  return lerp(arg0, arg1, scr_ease_inout(arg2, arg3));
}

// --- Cutscene Setup & Actor Scripts ---

// Source: raw_dump/gml/gml_GlobalScript_scr_cutscene_make.gml
export function scr_cutscene_make(callerArg = null) {
  const self = isInstanceObj(this) ? this : callerArg;
  const mgr = self?._manager || getRuntimeRefs().instances;
  registerCutsceneObjects(mgr);
  const master = mgr
    ? mgr.instance_create(0, 0, obj_cutscene_master)
    : instance_create(0, 0, obj_cutscene_master);
  if (master) {
    master.master_object = self ?? null;
  }
  return master;
}

// Source: raw_dump/gml/gml_GlobalScript_scr_set_facing_sprites.gml
export function scr_set_facing_sprites(...args) {
  const [self, rest] = splitSelfAndArgs(this, args);
  if (!self) return;
  const arg0 = rest[0];
  let _actorname = arg0;
  self.name = arg0;

  if (!Array.isArray(self.specialsprite)) {
    self.specialsprite = new Array(10).fill(self.dsprite);
  }

  if (is_string(_actorname)) {
    if (_actorname === 'kris') {
      self.name = 'kris';
      _actorname = global.darkzone === 0 ? 'krislight' : 'krisdark';
    }
    if (_actorname === 'susie') {
      self.name = 'susie';
      if (global.darkzone === 0) {
        _actorname = global.chapter >= 2 ? 'susielighteyes' : 'susielight';
      } else if (global.darkzone === 1) {
        _actorname = global.chapter >= 2 ? 'susiedarkeyes' : 'susiedark';
      }
    }
    if (_actorname === 'ralsei') {
      self.name = 'ralsei';
      _actorname = global.chapter <= 1 ? 'ralseihat' : 'ralseinohat';
    }
    if (_actorname === 'noelle') {
      self.name = 'noelle';
      _actorname = global.darkzone === 0 ? 'noellelight' : 'noelledark';
    }
    if (_actorname === 'berdly') {
      self.name = 'berdly';
      _actorname = global.darkzone === 0 ? 'berdlylight' : 'berdlydark';
    }

    if (_actorname === 'krislight') {
      self.usprite = 'spr_krisu';
      self.rsprite = 'spr_krisr';
      self.dsprite = 'spr_krisd';
      self.lsprite = 'spr_krisl';
    }
    if (_actorname === 'krisdark') {
      self.usprite = 'spr_krisu_dark';
      self.rsprite = 'spr_krisr_dark';
      self.dsprite = 'spr_krisd_dark';
      self.lsprite = 'spr_krisl_dark';
    }
    if (_actorname === 'susielight') {
      self.usprite = 'spr_susieu';
      self.rsprite = 'spr_susier';
      self.dsprite = 'spr_susied';
      self.lsprite = 'spr_susiel';
    }
    if (_actorname === 'susielighteyes') {
      self.usprite = 'spr_susie_walk_up_lw';
      self.rsprite = 'spr_susie_walk_right_lw';
      self.dsprite = 'spr_susie_walk_down_lw';
      self.lsprite = 'spr_susie_walk_left_lw';
    }
    if (_actorname === 'susiedark') {
      self.usprite = 'spr_susieu_dark';
      self.rsprite = 'spr_susier_dark';
      self.dsprite = 'spr_susied_dark';
      self.lsprite = 'spr_susiel_dark';
      self.specialsprite[4] = 'spr_susie_shock_r';
      self.specialsprite[5] = 'spr_susie_shock';
    }
    if (_actorname === 'susiedarkeyes') {
      self.usprite = 'spr_susie_walk_up_dw';
      self.rsprite = 'spr_susie_walk_right_dw';
      self.dsprite = 'spr_susie_walk_down_dw';
      self.lsprite = 'spr_susie_walk_left_dw';
      self.specialsprite[4] = 'spr_susie_shock_r';
      self.specialsprite[5] = 'spr_susie_shock';
    }
    if (_actorname === 'susieunhappy') {
      self.name = 'susie';
      if (global.darkzone === 1) {
        self.usprite = 'spr_susie_walk_up_dw';
        self.rsprite = 'spr_susie_walk_right_dw_unhappy';
        self.dsprite = 'spr_susie_walk_down_dw_unhappy';
        self.lsprite = 'spr_susie_walk_left_dw_unhappy';
      } else {
        self.usprite = 'spr_susie_walk_up_lw';
        self.rsprite = 'spr_susie_walk_right_lw_unhappy';
        self.dsprite = 'spr_susie_walk_down_lw_unhappy';
        self.lsprite = 'spr_susie_walk_left_lw_unhappy';
      }
      self.specialsprite[4] = 'spr_susie_shock_r';
      self.specialsprite[5] = 'spr_susie_shock';
    }
    if (_actorname === 'noellelight') {
      self.usprite = 'spr_noelle_walk_up_lw';
      self.rsprite = 'spr_noelle_walk_right_lw';
      self.dsprite = 'spr_noelle_walk_down_lw';
      self.lsprite = 'spr_noelle_walk_left_lw';
    }
    if (_actorname === 'noelledark') {
      self.usprite = 'spr_noelle_walk_up_dw';
      self.lsprite = 'spr_noelle_walk_left_dw';
      self.rsprite = 'spr_noelle_walk_right_dw';
      self.dsprite = 'spr_noelle_walk_down_dw';
    }
    if (_actorname === 'berdlylight') {
      self.usprite = 'spr_berdly_walk_up_lw';
      self.rsprite = 'spr_berdly_walk_right_lw';
      self.dsprite = 'spr_berdly_walk_down_lw';
      self.lsprite = 'spr_berdly_walk_left_lw';
    }
    if (_actorname === 'berdlydark') {
      self.usprite = 'spr_berdly_walk_up_dw';
      self.lsprite = 'spr_berdly_walk_left_dw';
      self.rsprite = 'spr_berdly_walk_right_dw';
      self.dsprite = 'spr_berdly_walk_down_dw';
    }
    if (_actorname === 'berdlyunhappy') {
      self.usprite = 'spr_berdly_walk_up_dw';
      self.lsprite = 'spr_berdly_walk_left_dw_unhappy';
      self.rsprite = 'spr_berdly_walk_right_dw_unhappy';
      self.dsprite = 'spr_berdly_walk_down_dw_unhappy';
    }
    if (_actorname === 'ralseihat') {
      self.name = 'ralsei';
      self.usprite = 'spr_ralseiu';
      self.rsprite = 'spr_ralseir';
      self.dsprite = 'spr_ralseid';
      self.lsprite = 'spr_ralseil';
      self.specialsprite[5] = 'spr_ralsei_shock_overworld';
    }
    if (_actorname === 'ralseinohat') {
      self.name = 'ralsei';
      self.usprite = 'spr_ralsei_walk_up';
      self.rsprite = 'spr_ralsei_walk_right';
      self.dsprite = 'spr_ralsei_walk_down';
      self.lsprite = 'spr_ralsei_walk_left';
    }
    if (_actorname === 'ralseiunhappy') {
      self.name = 'ralsei';
      self.usprite = 'spr_ralsei_walk_up';
      self.rsprite = 'spr_ralsei_walk_right_unhappy';
      self.dsprite = 'spr_ralsei_walk_down_unhappy';
      self.lsprite = 'spr_ralsei_walk_left_unhappy';
    }
    if (_actorname === 'lancer') {
      self.name = 'lancer';
      self.usprite = 'spr_lancer_ut';
      self.rsprite = 'spr_lancer_rt';
      self.dsprite = 'spr_lancer_dt';
      self.lsprite = 'spr_lancer_lt';
    }
    if (_actorname === 'toriel') {
      self.name = 'toriel';
      self.usprite = 'spr_toriel_u';
      self.rsprite = 'spr_toriel_r';
      self.dsprite = 'spr_toriel_d';
      self.lsprite = 'spr_toriel_l';
    }
    if (_actorname === 'alphys') {
      self.name = 'alphys';
      self.usprite = 'spr_alphysu';
      self.rsprite = 'spr_alphysr';
      self.dsprite = 'spr_alphysd';
      self.lsprite = 'spr_alphysl';
    }
    if (_actorname === 'car') {
      self.usprite = 'spr_torcar_u';
      self.dsprite = 'spr_torcar_d';
      self.lsprite = 'spr_torcar_l';
      self.rsprite = 'spr_torcar_r';
    }
    if (_actorname === 'queen') {
      self.name = 'queen';
      self.usprite = 'spr_queen_walk_up';
      self.dsprite = 'spr_queen_walk_down';
      self.lsprite = 'spr_queen_walk_left';
      self.rsprite = 'spr_queen_walk_right';
    }
    if (_actorname === 'queenchair') {
      self.name = 'queen';
      self.usprite = 'spr_queen_chair_swish_wine';
      self.dsprite = 'spr_queen_chair_swish_wine';
      self.lsprite = 'spr_queen_chair_swish_wine';
      self.rsprite = 'spr_queen_chair_swish_wine';
      self.specialsprite[4] = 'spr_queen_chair_ohoho_2';
      self.specialsprite[5] = 'spr_queen_chair_ohoho_1';
    }
    if (_actorname === 'asgore') {
      self.name = 'asgore';
      self.usprite = 'spr_asgoreu';
      self.dsprite = 'spr_asgored';
      self.lsprite = 'spr_asgorel';
      self.rsprite = 'spr_asgorer';
    }
  } else {
    self.usprite = _actorname;
    self.dsprite = _actorname;
    self.rsprite = _actorname;
    self.lsprite = _actorname;
    self.sprite_index = _actorname;
  }

  self.specialsprite[0] = self.dsprite;
  self.specialsprite[1] = self.rsprite;
  self.specialsprite[2] = self.usprite;
  self.specialsprite[3] = self.lsprite;
  self.dtsprite = self.dsprite;
  self.rtsprite = self.rsprite;
  self.utsprite = self.usprite;
  self.ltsprite = self.lsprite;
}

// Source: raw_dump/gml/gml_GlobalScript_scr_actor_setup.gml
export function scr_actor_setup(actorId, actorInstance, actorName) {
  const master = instance_find(obj_cutscene_master, 0);
  if (master) {
    master.actor_id[actorId] = actorInstance;
    master.actor_name[actorId] = actorName;
  }
  if (actorInstance) {
    actorInstance.number = actorId;
    scr_set_facing_sprites(actorInstance, actorName);
  }
}

// Source: raw_dump/gml/gml_GlobalScript_scr_maincharacters_actors.gml
export function scr_maincharacters_actors(callerArg = null) {
  const self = isInstanceObj(this) ? this : (callerArg && typeof callerArg === 'object' ? callerArg : null);
  const mgr = self?._manager || getRuntimeRefs().instances;
  registerCutsceneObjects(mgr);

  const mc = instance_find('obj_mainchara', 0);
  const kr = 0;
  const kr_actor = instance_create(mc ? mc.x : 0, mc ? mc.y : 0, obj_actor);
  scr_actor_setup(kr, kr_actor, 'kris');
  if (kr_actor && mc) {
    kr_actor.sprite_index = mc.sprite_index;
    kr_actor.depth = mc.depth;
    mc.visible = 0;
  }

  let actor_count = 0;
  let su = null;
  let su_actor = null;
  let ra = null;
  let ra_actor = null;
  let no = null;
  let no_actor = null;

  const cinsts = Array.isArray(global.cinstance) ? global.cinstance : [];
  for (let jj = 0; jj < cinsts.length; jj += 1) {
    const cinst = cinsts[jj];
    if (!i_ex(cinst)) continue;

    if (cinst.name === 'susie') {
      actor_count += 1;
      su = jj + 1;
      su_actor = instance_create(cinst.x, cinst.y, obj_actor);
      scr_actor_setup(su, su_actor, 'susie');
      if (su_actor) {
        su_actor.sprite_index = cinst.sprite_index;
        su_actor.depth = cinst.depth;
      }
      cinst.visible = 0;
    }
    if (cinst.name === 'ralsei') {
      actor_count += 1;
      ra = jj + 1;
      ra_actor = instance_create(cinst.x, cinst.y, obj_actor);
      scr_actor_setup(ra, ra_actor, 'ralsei');
      if (ra_actor) {
        ra_actor.sprite_index = cinst.sprite_index;
        ra_actor.depth = cinst.depth;
      }
      cinst.visible = 0;
    }
    if (cinst.name === 'noelle') {
      actor_count += 1;
      no = jj + 1;
      no_actor = instance_create(cinst.x, cinst.y, obj_actor);
      scr_actor_setup(no, no_actor, 'noelle');
      if (no_actor) {
        no_actor.sprite_index = cinst.sprite_index;
        no_actor.depth = cinst.depth;
      }
      cinst.visible = 0;
    }
  }

  if (self) {
    self.actor_count = actor_count;
    self.kr = kr;
    self.kr_actor = kr_actor;
    if (su !== null) self.su = su;
    if (su_actor) self.su_actor = su_actor;
    if (ra !== null) self.ra = ra;
    if (ra_actor) self.ra_actor = ra_actor;
    if (no !== null) self.no = no;
    if (no_actor) self.no_actor = no_actor;
  }

  return { actor_count, kr, kr_actor, su, su_actor, ra, ra_actor, no, no_actor };
}

// Source: raw_dump/gml/gml_GlobalScript_scr_actor_facing.gml
export function scr_actor_facing(actor, facingDir) {
  if (!actor) return;
  actor.facing = facingDir;
  if (facingDir === 'd') actor.sprite_index = actor.dsprite;
  if (facingDir === 'r') actor.sprite_index = actor.rsprite;
  if (facingDir === 'l') actor.sprite_index = actor.lsprite;
  if (facingDir === 'u') actor.sprite_index = actor.usprite;
}

// Source: raw_dump/gml/gml_GlobalScript_scr_findactor.gml
export function scr_findactor(actorName) {
  const master = instance_find(obj_cutscene_master, 0);
  if (!master) return -1;
  let foundactor = -1;
  for (let jjj = 0; jjj < 20; jjj += 1) {
    if (master.actor_name[jjj] === actorName && i_ex(master.actor_id[jjj])) {
      foundactor = jjj;
    }
  }
  return foundactor;
}

// Source: raw_dump/gml/gml_GlobalScript_scr_emote.gml
export function scr_emote(...args) {
  const [self, rest] = splitSelfAndArgs(this, args);
  if (!self) return null;

  const emoteType = rest[0] ?? '!';
  const duration = rest[1] ?? 30;
  const __dmult = 1 + (Number(global.darkzone) || 0);
  const __emotebubble = self.instance_create(self.x, self.y - 15, obj_excblcon);
  if (!__emotebubble) return null;

  __emotebubble.alarm[0] = Math.max(1, Number(duration) || 30);
  __emotebubble.image_xscale = __dmult;
  __emotebubble.image_yscale = __dmult;

  let __emotexoff = 0;
  const __anchorx = sprite_get_xoffset(self.sprite_index, self);
  if (emoteType === '!') {
    __emotebubble.sprite_index = 'spr_exc';
    __emotebubble.y = self.y - (10 * __dmult);
    __emotexoff = 10 * __dmult;
  }
  if (emoteType === '?') {
    __emotebubble.sprite_index = 'spr_emote_questionmark';
    __emotebubble.y = self.y - (10 * __dmult);
    __emotexoff = 10 * __dmult;
  }
  if (emoteType === '...') {
    __emotebubble.sprite_index = 'spr_emote_ellipsis';
    __emotebubble.y = self.y - (10 * __dmult);
    __emotexoff = 10 * __dmult;
  }
  if (rest.length >= 3) {
    __emotexoff = Number(rest[2]) || 0;
  }

  if (self.image_xscale > 0) {
    __emotebubble.x = (((self.x - (__anchorx * self.image_xscale)) + ((self.sprite_width / 2) * sign(self.image_xscale))) - (__emotebubble.sprite_width / 2)) + __emotexoff;
  } else {
    __emotebubble.x = ((self.x + (__anchorx * self.image_xscale)) - ((self.sprite_width / 2) * sign(self.image_xscale)) - (__emotebubble.sprite_width / 2)) + __emotexoff;
  }
  return __emotebubble;
}

// Source: raw_dump/gml/gml_GlobalScript_scr_afterimage.gml
export function scr_afterimage(...args) {
  const [self] = splitSelfAndArgs(this, args);
  if (!self) return null;
  const afterimage = self.instance_create(self.x, self.y, obj_afterimage);
  if (afterimage) {
    afterimage.sprite_index = self.sprite_index;
    afterimage.image_index = self.image_index;
    afterimage.image_blend = self.image_blend;
    afterimage.image_speed = 0;
    afterimage.depth = self.depth;
    afterimage.image_xscale = self.image_xscale;
    afterimage.image_yscale = self.image_yscale;
    afterimage.image_angle = self.image_angle;
  }
  return afterimage;
}

// Source: raw_dump/gml/gml_GlobalScript_scr_flip.gml
export function scr_flip(...args) {
  const [self, rest] = splitSelfAndArgs(this, args);
  if (!self) return;
  const axis = rest[0];
  if (axis === 'h' || axis === 'x') {
    self.x += (sprite_get_width(self.sprite_index, self) - (sprite_get_xoffset(self.sprite_index, self) * 2)) * self.image_xscale;
    self.image_xscale = -self.image_xscale;
  } else {
    self.y += (sprite_get_height(self.sprite_index, self) - (sprite_get_yoffset(self.sprite_index, self) * 2)) * self.image_yscale;
    self.image_yscale = -self.image_yscale;
  }
}

// Source: raw_dump/gml/gml_GlobalScript_scr_halt.gml
export function scr_halt(...args) {
  const [self] = splitSelfAndArgs(this, args);
  if (!self) return;
  self.image_index = 0;
  self.image_speed = 0;
  self.speed = 0;
}

// Source: raw_dump/gml/gml_GlobalScript_scr_animate.gml
export function scr_animate(...args) {
  const [self, rest] = splitSelfAndArgs(this, args);
  if (!self) return null;
  const [initframe, endframe, fakeSpeed] = rest;
  const animator = self.instance_create(self.x, self.y, obj_animator);
  if (animator) {
    animator.target = self;
    animator.initframe = initframe;
    animator.endframe = endframe;
    animator.fake_image_speed = fakeSpeed;
  }
  return animator;
}

// Source: raw_dump/gml/gml_GlobalScript_scr_lerpvar_instance.gml
export function scr_lerpvar_instance(target, varname, pointa, pointb, maxtime, easetype = undefined, easeinout = undefined) {
  const lerpvar = instance_create(0, 0, obj_lerpvar);
  if (lerpvar) {
    lerpvar.target = target;
    lerpvar.varname = varname;
    lerpvar.pointa = pointa;
    lerpvar.pointb = pointb;
    lerpvar.maxtime = maxtime;
    if (easetype !== undefined) lerpvar.easetype = easetype;
    if (easeinout !== undefined) lerpvar.easeinout = easeinout;
  }
  return lerpvar;
}

// Source: raw_dump/gml/gml_GlobalScript_scr_pan.gml
export function scr_pan(panx, pany, panmax) {
  const panner = instance_create(0, 0, obj_panner);
  if (panner) {
    panner.panmax = panmax;
    panner.panx = panx;
    panner.pany = pany;
  }
  return panner;
}

// Source: raw_dump/gml/gml_GlobalScript_scr_pan_lerp.gml
export function scr_pan_lerp(targetX, targetY, panmax) {
  const panner = instance_create(targetX, targetY, obj_panner);
  if (panner) {
    panner.panmax = panmax;
    panner.type = 1;
  }
  return panner;
}

// Source: raw_dump/gml/gml_GlobalScript_scr_pan_to_obj.gml
export function scr_pan_to_obj(obj, panmax) {
  if (!obj) return null;
  let _panx = obj.x - floor((__view_get(e__VW.WView, 0) / 2) - ((obj.sprite_width || 0) / 2));
  let _pany = obj.y - floor((__view_get(e__VW.HView, 0) / 2) - ((obj.sprite_height || 0) / 2));
  const rw = getRoomWidth();
  const rh = getRoomHeight();
  const vw = __view_get(e__VW.WView, 0);
  const vh = __view_get(e__VW.HView, 0);
  if (_panx < 0) _panx = 0;
  if (_panx >= rw - vw) _panx = rw - vw;
  if (_pany < 0) _pany = 0;
  if (_pany >= rh - vh) _pany = rh - vh;
  return scr_pan_lerp(_panx, _pany, panmax);
}

// Source: raw_dump/gml/gml_GlobalScript_scr_stickto.gml
export function scr_stickto(...args) {
  const [self, rest] = splitSelfAndArgs(this, args);
  if (!self) return null;
  const [targetObj, relDepth] = rest;
  const stickto = self.instance_create(0, 0, obj_stickto);
  self._stickto = stickto;
  if (stickto) {
    stickto.stickingobj = self;
    stickto.stucktoobj = targetObj;
    stickto.relativedepth = relDepth;
    stickto.event_user(0);
  }
  return stickto;
}

// Source: raw_dump/gml/gml_GlobalScript_scr_stickto_stop.gml
export function scr_stickto_stop(...args) {
  const [self] = splitSelfAndArgs(this, args);
  if (!self) return;
  if (self._stickto && i_ex(self._stickto)) {
    self._stickto.instance_destroy();
  }
}

// Source: raw_dump/gml/gml_GlobalScript_scr_shakeobj.gml
export function scr_shakeobj(...args) {
  const [self] = splitSelfAndArgs(this, args);
  if (!self) return null;
  const shakeobj = self.instance_create(self.x, self.y, obj_shakeobj);
  if (shakeobj) {
    shakeobj.target = self;
    shakeobj.event_user(0);
  }
  return shakeobj;
}

// Source: raw_dump/gml/gml_GlobalScript_scr_jump_to_point_sprite.gml
export function scr_jump_to_point_sprite(...args) {
  const [self, rest] = splitSelfAndArgs(this, args);
  if (!self) return null;
  const [endx, endy, jumpspeed, jumptime, jumpsprite, landsprite] = rest;
  const jtp = self.instance_create(self.x, self.y, obj_jump_to_point);
  if (jtp) {
    jtp.target = self;
    jtp.startx = jtp.x;
    jtp.starty = jtp.y;
    jtp.endx = endx;
    jtp.endy = endy;
    jtp.jumpspeed = jumpspeed;
    jtp.jumptime = jumptime;
    jtp.jumpsprite = jumpsprite;
    jtp.landsprite = landsprite;
    if (hasValidSprite(jumpsprite)) {
      jtp.usesprites = 1;
    }
    jtp.drawshadow = 0;
  }
  return jtp;
}

// Source: raw_dump/gml/gml_GlobalScript_scr_jump_to_point.gml
export function scr_jump_to_point(...args) {
  const [self, rest] = splitSelfAndArgs(this, args);
  if (!self) return null;
  const [endx, endy, jumpspeed, jumptime] = rest;
  return scr_jump_to_point_sprite(self, endx, endy, jumpspeed, jumptime, 0, 0);
}

// Source: raw_dump/gml/gml_GlobalScript_scr_jump_in_place.gml
export function scr_jump_in_place(...args) {
  const [self, rest] = splitSelfAndArgs(this, args);
  if (!self) return null;
  const [jumpspeed, jumptime] = rest;
  return scr_jump_to_point(self, self.x, self.y, jumpspeed, jumptime);
}

// Source: raw_dump/gml/gml_GlobalScript_scr_script_repeat.gml
export function scr_script_repeat(...args) {
  const [self, rest] = splitSelfAndArgs(this, args);
  if (!self) return null;
  const [script, maxTime, rate, ...scriptArgs] = rest;
  const scriptdelay = self.instance_create(0, 0, obj_script_delayed);
  if (scriptdelay) {
    scriptdelay.script = script;
    scriptdelay.alarm[0] = -2;
    scriptdelay.max_time = maxTime;
    scriptdelay.rate = rate;
    scriptdelay.constant = 1;
    scriptdelay.target = self;
    for (let i = 0; i < scriptArgs.length; i += 1) {
      scriptdelay.script_arg[i] = scriptArgs[i];
    }
    scriptdelay.arg_count = scriptArgs.length;
  }
  return scriptdelay;
}

// Source: raw_dump/gml/gml_GlobalScript_snd_play_pitch.gml
export function snd_play_pitch(snd, pitch) {
  const audio = getRuntimeRefs().audio;
  let _mysnd = null;
  if (audio && typeof audio.audio_play_sound === 'function') {
    _mysnd = audio.audio_play_sound(snd, 50, 0);
  } else {
    _mysnd = snd_play(snd);
  }
  snd_pitch(_mysnd, pitch);
  return _mysnd;
}

// Source: raw_dump/gml/gml_GlobalScript_snd_pause.gml
export function snd_pause(handle) {
  if (!handle) return;
  const audio = getRuntimeRefs().audio;
  if (audio && typeof audio.snd_pause === 'function') {
    audio.snd_pause(handle);
  } else if (typeof handle === 'object' && typeof handle.pause === 'function') {
    handle.pause();
  }
}

// Source: raw_dump/gml/gml_GlobalScript_snd_resume.gml
export function snd_resume(handle) {
  if (!handle) return;
  const audio = getRuntimeRefs().audio;
  if (audio && typeof audio.snd_resume === 'function') {
    audio.snd_resume(handle);
  } else if (typeof handle === 'object' && typeof handle.resume === 'function') {
    handle.resume();
  }
}

// Source: raw_dump/gml/gml_GlobalScript_snd_pitch_time.gml
export function snd_pitch_time(snd, targetPitch, maxFrames) {
  withInstances(obj_lerppitch, (inst) => {
    if (inst.sndtarget === snd) {
      inst.instance_destroy();
    }
  });
  const pitchthing = instance_create(0, 0, obj_lerppitch);
  if (pitchthing) {
    pitchthing.sndtarget = snd;
    pitchthing.targetpitch = targetPitch;
    pitchthing.maxframes = maxFrames;
    pitchthing.event_user(0);
  }
  return pitchthing;
}

// Source: raw_dump/gml/gml_GlobalScript_scr_doom.gml
export function scr_doom(target, frames) {
  const doom = instance_create_depth(0, 0, 0, obj_doom);
  if (doom) {
    doom.alarm[0] = frames;
    doom.target = target;
  }
  return doom;
}

// Source: raw_dump/gml/gml_GlobalScript_scr_marker.gml
export function scr_marker(x, y, sprite) {
  const thismarker = instance_create(x, y, obj_marker);
  if (thismarker) {
    thismarker.sprite_index = sprite;
    thismarker.image_speed = 0;
  }
  return thismarker;
}

// Source: raw_dump/gml/gml_GlobalScript_scr_instance_save_local_vars.gml
export function scr_instance_save_local_vars(...args) {
  const [self] = splitSelfAndArgs(this, args);
  if (!self) return;

  const ignored = new Set([
    '_manager',
    '_engine',
    'id',
    'objectName',
    'destroyed',
    '__masterArray',
    '__myVar',
  ]);
  self.__quickSaved = 1;
  self.__masterArray = Object.keys(self).filter((k) => !ignored.has(k));
  self.___saveSpriteIndex = self.sprite_index;
  self.___saveImageIndex = self.image_index;
  self.___saveImageSpeed = self.image_speed;
  self.___saveXscale = self.image_xscale;
  self.___saveYscale = self.image_yscale;
  self.___saveAlpha = self.image_alpha;
  self.___saveBlend = self.image_blend;
  self.___saveAngle = self.image_angle;
  self.___saveX = self.x;
  self.___saveY = self.y;
  self.___saveSpeed = self.speed;
  self.___saveDirection = self.direction;
  self.___saveDepth = self.depth;
  self.___saveVisible = self.visible;
  self.___saveGravity = self.gravity ?? 0;
  self.___saveGravityDirection = self.gravity_direction ?? 0;
  self.___saveFriction = self.friction ?? 0;

  self.__myVar = self.__masterArray.map((name) => {
    const val = self[name];
    return Array.isArray(val) ? [...val] : val;
  });
}

// Source: raw_dump/gml/gml_GlobalScript_scr_instance_load_local_vars.gml
export function scr_instance_load_local_vars(...args) {
  const [self] = splitSelfAndArgs(this, args);
  if (!self || !Array.isArray(self.__masterArray)) return;

  self.sprite_index = self.___saveSpriteIndex;
  self.image_index = self.___saveImageIndex;
  self.image_speed = self.___saveImageSpeed;
  self.image_xscale = self.___saveXscale;
  self.image_yscale = self.___saveYscale;
  self.image_alpha = self.___saveAlpha;
  self.image_blend = self.___saveBlend;
  self.image_angle = self.___saveAngle;
  self.x = self.___saveX;
  self.y = self.___saveY;
  self.speed = self.___saveSpeed;
  self.direction = self.___saveDirection;
  self.depth = self.___saveDepth;
  self.visible = self.___saveVisible;
  self.gravity = self.___saveGravity;
  self.gravity_direction = self.___saveGravityDirection;
  self.friction = self.___saveFriction;

  for (let n = 0; n < self.__masterArray.length; n += 1) {
    const name = self.__masterArray[n];
    if (name !== '__myVar' && name !== '__masterArray') {
      const val = self.__myVar[n];
      self[name] = Array.isArray(val) ? [...val] : val;
    }
  }
}

// Register built-in cutscene scripts for string-based c_script_instance calls
registerCutsceneScript('scr_afterimage', scr_afterimage);
registerCutsceneScript('snd_play_pitch', snd_play_pitch);
registerCutsceneScript('scr_flip', scr_flip);
registerCutsceneScript('scr_halt', scr_halt);
registerCutsceneScript('scr_emote', scr_emote);
registerCutsceneScript('scr_animate', scr_animate);
registerCutsceneScript('scr_stickto', scr_stickto);
registerCutsceneScript('scr_stickto_stop', scr_stickto_stop);
registerCutsceneScript('scr_shakeobj', scr_shakeobj);
registerCutsceneScript('scr_jump_to_point', scr_jump_to_point);
registerCutsceneScript('scr_jump_in_place', scr_jump_in_place);
registerCutsceneScript('scr_jump_to_point_sprite', scr_jump_to_point_sprite);
registerCutsceneScript('scr_lerpvar_instance', scr_lerpvar_instance);
registerCutsceneScript('scr_pan', scr_pan);
registerCutsceneScript('scr_pan_lerp', scr_pan_lerp);
registerCutsceneScript('scr_pan_to_obj', scr_pan_to_obj);
registerCutsceneScript('scr_set_facing_sprites', scr_set_facing_sprites);
registerCutsceneScript('scr_speaker', scr_speaker);
registerCutsceneScript('scr_anyface', scr_anyface);
registerCutsceneScript('scr_anyface_next', scr_anyface_next);
registerCutsceneScript('scr_text', scr_text);
registerCutsceneScript('scr_caterpillar_interpolate', scr_caterpillar_interpolate);
registerCutsceneScript('scr_caterpillar_facing', scr_caterpillar_facing);
registerCutsceneScript('scr_caterpillar_facing_single', scr_caterpillar_facing_single);

// --- c_* Cutscene Queue Builder API ---

// Source: raw_dump/gml/gml_GlobalScript_c_cmd.gml
export function c_cmd(cmd, arg1 = 0, arg2 = 0, arg3 = 0, arg4 = 0) {
  const master = instance_find(obj_cutscene_master, 0);
  if (master) {
    const cs_i = master.maximum_command - 1;
    master.command[cs_i] = cmd;
    master.command_arg1[cs_i] = arg1;
    master.command_arg2[cs_i] = arg2;
    master.command_arg3[cs_i] = arg3;
    master.command_arg4[cs_i] = arg4;
    master.maximum_command += 1;
  }
}

// Source: raw_dump/gml/gml_GlobalScript_c_cmd_x.gml
export function c_cmd_x(cmd, arg1 = 0, arg2 = 0, arg3 = 0, arg4 = 0, arg5 = 0, arg6 = 0) {
  const master = instance_find(obj_cutscene_master, 0);
  if (master) {
    const cs_i = master.maximum_command - 1;
    master.command[cs_i] = cmd;
    master.command_arg1[cs_i] = arg1;
    master.command_arg2[cs_i] = arg2;
    master.command_arg3[cs_i] = arg3;
    master.command_arg4[cs_i] = arg4;
    master.command_arg5[cs_i] = arg5;
    master.command_arg6[cs_i] = arg6;
    master.maximum_command += 1;
  }
}

// Source: raw_dump/gml/gml_GlobalScript_c_sel.gml
export function c_sel(actorIndex) {
  c_cmd('select', actorIndex, 0, 0, 0);
}

// Source: raw_dump/gml/gml_GlobalScript_c_wait.gml
export function c_wait(frames) {
  c_cmd('wait', frames, 0, 0, 0);
}

// Source: raw_dump/gml/gml_GlobalScript_c_wait_box.gml
export function c_wait_box(boxIndex) {
  c_cmd('waitbox', boxIndex, 0, 0, 0);
}

// Source: raw_dump/gml/gml_GlobalScript_c_wait_talk.gml
export function c_wait_talk() {
  c_cmd('waitdialoguer', 0, 0, 0, 0);
}

// Source: raw_dump/gml/gml_GlobalScript_c_waittalk.gml
export function c_waittalk() {
  c_cmd('waitdialoguer', 0, 0, 0, 0);
}

// Source: raw_dump/gml/gml_GlobalScript_c_waitcustom.gml
export function c_waitcustom() {
  c_cmd('waitcustom', 0, 0, 0, 0);
}

// Source: raw_dump/gml/gml_GlobalScript_c_waitcustom_end.gml
export function c_waitcustom_end() {
  withInstances(obj_cutscene_master, (master) => {
    master.cs_wait_custom = 0;
    master.waiting = 0;
  });
}

// Source: raw_dump/gml/gml_GlobalScript_c_wait_soundlength.gml
export function c_wait_soundlength(snd) {
  c_wait(Math.round(audio_sound_length(snd) * ROOM_SPEED));
}

// Source: raw_dump/gml/gml_GlobalScript_c_talk.gml
export function c_talk() {
  c_cmd('talk', 0, 0, 0, 0);
}

// Source: raw_dump/gml/gml_GlobalScript_c_talk_wait.gml
export function c_talk_wait() {
  c_talk();
  c_waittalk();
}

// Source: raw_dump/gml/gml_GlobalScript_c_speaker.gml
export function c_speaker(speaker) {
  c_cmd('speaker', speaker, 0, 0, 0);
}

// Source: raw_dump/gml/gml_GlobalScript_c_msgset.gml
export function c_msgset(msgIndex, str) {
  c_cmd('msgset', msgIndex, str, 0, 0);
}

// Source: raw_dump/gml/gml_GlobalScript_c_msgsetloc.gml
export function c_msgsetloc(msgIndex, englishStr, localizedStringId) {
  let str = englishStr;
  if (!is_english()) {
    str = scr_84_get_lang_string(localizedStringId);
  }
  c_msgset(msgIndex, str);
}

// Source: raw_dump/gml/gml_GlobalScript_c_msgnext.gml
export function c_msgnext(str) {
  c_cmd('msgnext', str, 0, 0, 0);
}

// Source: raw_dump/gml/gml_GlobalScript_c_msgnextloc.gml
export function c_msgnextloc(englishStr, localizedStringId) {
  let str = englishStr;
  if (!is_english()) {
    str = scr_84_get_lang_string(localizedStringId);
  }
  c_msgnext(str);
}

// Source: raw_dump/gml/gml_GlobalScript_c_msgsetsub.gml
export function c_msgsetsub(...args) {
  const str = substringargs(args[1], 2, args);
  c_cmd('msgset', args[0], str, 0, 0);
}

// Source: raw_dump/gml/gml_GlobalScript_c_msgsetsubloc.gml
export function c_msgsetsubloc(...args) {
  const len = args.length;
  if (len < 2) return;
  const msgIndex = args[0];
  let formatString = args[1];
  const localizedFormatStringId = args[len - 1];
  if (!is_english()) {
    formatString = scr_84_get_lang_string(localizedFormatStringId);
  }
  const str = substringargs(formatString, 2, args);
  c_msgset(msgIndex, str);
}

// Source: raw_dump/gml/gml_GlobalScript_c_msgnextsub.gml
export function c_msgnextsub(...args) {
  const str = substringargs(args[0], 1, args);
  c_cmd('msgnext', str, 0, 0, 0);
}

// Source: raw_dump/gml/gml_GlobalScript_c_msgnextsubloc.gml
export function c_msgnextsubloc(...args) {
  const len = args.length;
  if (len === 0) return;
  let formatString = args[0];
  const localizedStringId = args[len - 1];
  if (!is_english()) {
    formatString = scr_84_get_lang_string(localizedStringId);
  }
  const str = substringargs(formatString, 1, args);
  c_msgnext(str);
}

// Source: raw_dump/gml/gml_GlobalScript_c_msgface.gml
export function c_msgface(speaker, msgno, emotion) {
  c_cmd('msgface', speaker, msgno, emotion, 0);
}

// Source: raw_dump/gml/gml_GlobalScript_c_facenext.gml
export function c_facenext(speaker, emotion) {
  c_cmd('msgfacenext', speaker, emotion, 0, 0);
}

// Source: raw_dump/gml/gml_GlobalScript_c_msgside.gml
export function c_msgside(side) {
  c_cmd('msgside', side, 0, 0, 0);
}

// Source: raw_dump/gml/gml_GlobalScript_c_msgzurasu.gml
export function c_msgzurasu(enabled) {
  if (enabled === 1) {
    c_cmd('msgside', 'zurasuon', 0, 0, 0);
  } else {
    c_cmd('msgside', 'zurasuoff', 0, 0, 0);
  }
}

// Source: raw_dump/gml/gml_GlobalScript_c_fe.gml
export function c_fe(emotion) {
  c_cmd('fe', emotion, -2, 0, 0);
}

// Source: raw_dump/gml/gml_GlobalScript_c_fefc.gml
export function c_fefc(emotion, fc) {
  c_cmd('fe', emotion, fc, 0, 0);
}

// Source: raw_dump/gml/gml_GlobalScript_c_msc.gml
export function c_msc(msc) {
  c_cmd('msc', msc, 0, 0, 0);
}

// Source: raw_dump/gml/gml_GlobalScript_c_walk.gml
export function c_walk(dir = 'nothing', speed = 0, time = 0) {
  c_cmd('walk', dir, speed, time, 0);
}

// Source: raw_dump/gml/gml_GlobalScript_c_walk_wait.gml
export function c_walk_wait(dir, speed, time) {
  c_walk(dir, speed, time);
  c_wait(time);
}

// Source: raw_dump/gml/gml_GlobalScript_c_walkdirect.gml
export function c_walkdirect(x, y, frames) {
  c_cmd('walkdirect', x, y, frames, 0);
}

// Source: raw_dump/gml/gml_GlobalScript_c_walkdirect_wait.gml
export function c_walkdirect_wait(x, y, frames) {
  c_walkdirect(x, y, frames);
  c_wait(frames);
}

// Source: raw_dump/gml/gml_GlobalScript_c_walktoobject.gml
export function c_walktoobject(obj, offX, offY, frames) {
  const _targetx = obj.x + offX;
  const _targety = obj.y + offY;
  c_cmd('walkdirect', _targetx, _targety, frames, 0);
  c_walk();
}

export function c_delaywalktoobject(delay, obj, offX, offY, frames) {
  const _targetx = obj.x + offX;
  const _targety = obj.y + offY;
  c_cmd_x('delaycmd', delay, 'walkdirect', _targetx, _targety, frames, 0);
}

export function c_walktoobject_wait(obj, offX, offY, frames) {
  c_walktoobject(obj, offX, offY, frames);
  c_wait(frames);
}

export function c_delaywalktoobject_wait(delay, obj, offX, offY, frames) {
  c_delaywalktoobject(delay, obj, offX, offY, frames);
  c_wait(delay + frames);
}

// Source: raw_dump/gml/gml_GlobalScript_c_delaycmd.gml
export function c_delaycmd(delay, cmd, arg1 = 0) {
  c_cmd_x('delaycmd', delay, cmd, arg1, 0, 0, 0);
}

// Source: raw_dump/gml/gml_GlobalScript_c_delaycmd4.gml
export function c_delaycmd4(delay, cmd, arg1 = 0, arg2 = 0, arg3 = 0, arg4 = 0) {
  c_cmd_x('delaycmd', delay, cmd, arg1, arg2, arg3, arg4);
}

// Source: raw_dump/gml/gml_GlobalScript_c_delayfacing.gml
export function c_delayfacing(delay, dir) {
  c_cmd_x('delaycmd', delay, 'facing', dir, 0, 0, 0);
}

// Source: raw_dump/gml/gml_GlobalScript_c_delaywalk.gml
export function c_delaywalk(delay, dir, speed, time) {
  c_cmd_x('delaycmd', delay, 'walk', dir, speed, time, 0);
}

// Source: raw_dump/gml/gml_GlobalScript_c_delaywalkdirect.gml
export function c_delaywalkdirect(delay, x, y, frames) {
  c_cmd_x('delaycmd', delay, 'walkdirect', x, y, frames, 0);
}

// Source: raw_dump/gml/gml_GlobalScript_c_facing.gml
export function c_facing(dirOrName) {
  c_cmd('facing', dirOrName, 0, 0, 0);
}

// Source: raw_dump/gml/gml_GlobalScript_c_autowalk.gml
export function c_autowalk(enabled) {
  c_cmd('autowalk', enabled, 0, 0, 0);
}

// Source: raw_dump/gml/gml_GlobalScript_c_autofacing.gml
export function c_autofacing(enabled) {
  c_cmd('autofacing', enabled, 0, 0, 0);
}

// Source: raw_dump/gml/gml_GlobalScript_c_autodepth.gml
export function c_autodepth(enabled) {
  c_cmd('autodepth', enabled, 0, 0, 0);
}

// Source: raw_dump/gml/gml_GlobalScript_c_depth.gml
export function c_depth(depthVal) {
  c_cmd('depth', depthVal, 0, 0, 0);
}

// Source: raw_dump/gml/gml_GlobalScript_c_depthobject.gml
export function c_depthobject(targetObj, offset) {
  c_cmd('depthobject', targetObj, offset, 0, 0);
}

// Source: raw_dump/gml/gml_GlobalScript_c_flip.gml
export function c_flip(axis) {
  c_cmd('flip', axis, 0, 0, 0);
}

// Source: raw_dump/gml/gml_GlobalScript_c_halt.gml
export function c_halt() {
  c_cmd('halt', 0, 0, 0, 0);
}

// Source: raw_dump/gml/gml_GlobalScript_c_spin.gml
export function c_spin(spinspeed) {
  c_cmd('spin', spinspeed, 0, 0, 0);
}

// Source: raw_dump/gml/gml_GlobalScript_c_stickto.gml
export function c_stickto(targetObj, relDepth) {
  c_cmd('stick', 'on', targetObj, relDepth, 0);
}

// Source: raw_dump/gml/gml_GlobalScript_c_stickto_stop.gml
export function c_stickto_stop() {
  c_cmd('stick', 'off', 0, 0, 0);
}

// Source: raw_dump/gml/gml_GlobalScript_c_sprite.gml
export function c_sprite(sprite) {
  c_cmd('sprite', sprite, 0, 0, 0);
}

// Source: raw_dump/gml/gml_GlobalScript_c_specialsprite.gml
export function c_specialsprite(slot) {
  c_cmd('specialsprite', slot, 0, 0, 0);
}

// Source: raw_dump/gml/gml_GlobalScript_c_visible.gml
export function c_visible(vis) {
  c_cmd('visible', vis, 0, 0, 0);
}

// Source: raw_dump/gml/gml_GlobalScript_c_imagespeed.gml
export function c_imagespeed(spd) {
  c_cmd('imagespeed', spd, 0, 0, 0);
}

// Source: raw_dump/gml/gml_GlobalScript_c_imageindex.gml
export function c_imageindex(idx) {
  c_cmd('imageindex', idx, 0, 0, 0);
}

// Source: raw_dump/gml/gml_GlobalScript_c_animate.gml
export function c_animate(initframe, endframe, fakeSpeed) {
  c_cmd('animate', initframe, endframe, fakeSpeed, 0);
}

// Source: raw_dump/gml/gml_GlobalScript_c_emote.gml
export function c_emote(...args) {
  if (args.length === 0) {
    c_cmd('emote', '!', 30, 0, 0);
  } else if (args.length === 1) {
    c_cmd('emote', args[0], 30, 0, 0);
  } else if (args.length === 2) {
    c_cmd('emote', args[0], args[1], 0, 0);
  } else {
    c_cmd('emote', args[0], args[1], args[2], 0);
  }
}

// Source: raw_dump/gml/gml_GlobalScript_c_soundplay.gml
export function c_soundplay(snd) {
  c_cmd('soundplay', snd, 0, 0, 0);
}

// Source: raw_dump/gml/gml_GlobalScript_c_soundplay_wait.gml
export function c_soundplay_wait(snd) {
  c_cmd('soundplay', snd, 0, 0, 0);
  c_wait(Math.round(audio_sound_length(snd) * ROOM_SPEED));
}

// Source: raw_dump/gml/gml_GlobalScript_c_soundplay_x.gml
export function c_soundplay_x(snd, vol, pitch) {
  c_cmd('soundplay', snd, vol, pitch, 0);
}

// Source: raw_dump/gml/gml_GlobalScript_c_mus.gml
export function c_mus(action) {
  c_cmd('mus', action, 0, 0, 0);
}

// Source: raw_dump/gml/gml_GlobalScript_c_mus2.gml
export function c_mus2(action, arg1, arg2 = 0) {
  c_cmd('mus', action, arg1, arg2, 0);
}

// Source: raw_dump/gml/gml_GlobalScript_c_fadeout.gml
export function c_fadeout(frames) {
  c_cmd('fadeout', frames, 0, 0, 0);
}

// Source: raw_dump/gml/gml_GlobalScript_c_fadeout_color.gml
export function c_fadeout_color(frames, color) {
  c_cmd('fadeout', frames, color, 0, 0);
}

// Source: raw_dump/gml/gml_GlobalScript_c_fadein.gml
export function c_fadein(frames) {
  c_cmd('fadeout', -frames, 0, 0, 0);
}

// Source: raw_dump/gml/gml_GlobalScript_c_pan.gml
export function c_pan(x, y, frames) {
  c_cmd('pan', x, y, frames, 0);
}

// Source: raw_dump/gml/gml_GlobalScript_c_pan_wait.gml
export function c_pan_wait(x, y, frames) {
  c_pan(x, y, frames);
  c_wait(frames);
}

// Source: raw_dump/gml/gml_GlobalScript_c_panspeed.gml
export function c_panspeed(px, py, frames) {
  c_cmd('panspeed', px, py, frames, 0);
}

// Source: raw_dump/gml/gml_GlobalScript_c_panspeed_wait.gml
export function c_panspeed_wait(px, py, frames) {
  c_cmd('panspeed', px, py, frames, 0);
  c_wait(frames);
}

// Source: raw_dump/gml/gml_GlobalScript_c_panobj.gml
export function c_panobj(obj, frames) {
  c_cmd('panobj', obj, frames, 0, 0);
}

// Source: raw_dump/gml/gml_GlobalScript_c_pannable.gml
export function c_pannable(enabled) {
  c_cmd('pannable', enabled, 0, 0, 0);
}

// Source: raw_dump/gml/gml_GlobalScript_c_shake.gml
export function c_shake() {
  c_cmd('shake', 0, 0, 0, 0);
}

// Source: raw_dump/gml/gml_GlobalScript_c_shakex.gml
export function c_shakex(shakex, shakey, shakespeed) {
  c_cmd('shakex', shakex, shakey, shakespeed, 0);
}

// Source: raw_dump/gml/gml_GlobalScript_c_shakestep.gml
export function c_shakestep(dx, dy) {
  c_autowalk(0);
  c_imageindex(1);
  c_addxy(dx, dy);
  c_var('stepsound', 1);
  c_delaycmd(15, 'imageindex', 0);
  c_shakeobj();
}

// Source: raw_dump/gml/gml_GlobalScript_c_shakestep_x.gml
export function c_shakestep_x(dx, dy, imgDelay, stepInterval, count, playStepSound) {
  c_autowalk(0);
  c_imageindex(1);
  c_addxy(dx, dy);
  if (playStepSound === 1) {
    c_var('stepsound', 1);
  }
  c_delaycmd(imgDelay, 'imageindex', 0);
  c_shakeobj();
  if (count > 1) {
    for (let argi = 1; argi < count; argi += 1) {
      c_delaycmd(argi * stepInterval, 'imageindex', 1);
      c_delaycmd4(argi * stepInterval, 'addxy', dx, dy, 0, 0);
      if (playStepSound === 1) {
        c_delaycmd4(argi * stepInterval, 'var', 0, 'stepsound', 1, 0);
      }
      c_delaycmd((argi * stepInterval) + imgDelay, 'imageindex', 0);
      c_delaycmd(argi * stepInterval, 'shakeobj', 0);
    }
  }
}

// Source: raw_dump/gml/gml_GlobalScript_c_shakeobj.gml
export function c_shakeobj() {
  c_cmd('shakeobj', 0, 0, 0, 0);
}

// Source: raw_dump/gml/gml_GlobalScript_c_jump.gml
export function c_jump(x, y, jumpspeed, jumptime) {
  c_cmd('jump', x, y, jumpspeed, jumptime);
}

// Source: raw_dump/gml/gml_GlobalScript_c_jump_in_place.gml
export function c_jump_in_place(jumpspeed, jumptime) {
  c_cmd('jumpinplace', jumpspeed, jumptime, 0, 0);
}

// Source: raw_dump/gml/gml_GlobalScript_c_jump_sprite.gml
export function c_jump_sprite(x, y, jumpspeed, jumptime, jumpsprite, landsprite) {
  c_cmd_x('jumpsprite', x, y, jumpspeed, jumptime, jumpsprite, landsprite);
}

// Source: raw_dump/gml/gml_GlobalScript_c_addxy.gml
export function c_addxy(dx, dy) {
  c_cmd('addxy', dx, dy, 0, 0);
}

// Source: raw_dump/gml/gml_GlobalScript_c_setxy.gml
export function c_setxy(x, y) {
  c_cmd('setxy', x, y, 0, 0);
}

// Source: raw_dump/gml/gml_GlobalScript_c_arg_objectxy.gml
export function c_arg_objectxy(obj, offX, offY) {
  c_cmd('arg_objectxy', obj, offX, offY, 0);
}

// Source: raw_dump/gml/gml_GlobalScript_c_actortoobject.gml
export function c_actortoobject(targetObjType) {
  c_cmd('actortoobject', targetObjType, 0, 0, 0);
}

// Source: raw_dump/gml/gml_GlobalScript_c_actortokris.gml
export function c_actortokris() {
  c_cmd('actortokris', 0, 0, 0, 0);
}

// Source: raw_dump/gml/gml_GlobalScript_c_actortocaterpillar.gml
export function c_actortocaterpillar() {
  c_cmd('actortocaterpillar', 0, 0, 0, 0);
}

// Source: raw_dump/gml/gml_GlobalScript_c_actormoveparty.gml
export function c_actormoveparty(frames) {
  const mc = instance_find('obj_mainchara', 0);
  const mcactor = scr_findactor('kris');
  if (mcactor >= 0 && mc) {
    c_sel(mcactor);
    c_walkdirect(mc.x, mc.y, frames);
  }
  for (let jj = 0; jj < 2; jj += 1) {
    const cinst = global.cinstance?.[jj];
    if (i_ex(cinst)) {
      const partyActor = scr_findactor(cinst.name);
      if (partyActor >= 0) {
        c_sel(partyActor);
        c_cmd('walkdirect', cinst.x, cinst.y, frames, 0);
      }
    }
  }
}

// Source: raw_dump/gml/gml_GlobalScript_c_actormoveparty_single.gml
export function c_actormoveparty_single(slot, frames) {
  if (slot === 0) {
    const mc = instance_find('obj_mainchara', 0);
    c_sel(slot);
    if (mc) {
      c_walkdirect(mc.x, mc.y, frames);
    }
  } else {
    const cinst = global.cinstance?.[slot - 1];
    if (i_ex(cinst)) {
      c_sel(slot);
      c_walkdirect(cinst.x, cinst.y, frames);
    }
  }
}

// Source: raw_dump/gml/gml_GlobalScript_c_actorsetsprites.gml
export function c_actorsetsprites(actorInst, u = 0, r = 0, d = 0, l = 0) {
  if (u !== 0) c_var_instance(actorInst, 'usprite', u);
  if (r !== 0) c_var_instance(actorInst, 'rsprite', r);
  if (d !== 0) c_var_instance(actorInst, 'dsprite', d);
  if (l !== 0) c_var_instance(actorInst, 'lsprite', l);
}

// Source: raw_dump/gml/gml_GlobalScript_c_saveload.gml
export function c_saveload(mode) {
  if (scr_debug()) {
    c_cmd('saveload', mode, 0, 0, 0);
    if (mode === 'save') {
      withInstances(obj_cutscene_master, (master) => {
        if (master.loadedState === 1) {
          master.loadedState = 0;
          scr_cutscene_master_commands_initialize(master);
        }
      });
    }
  }
}

// Source: raw_dump/gml/gml_GlobalScript_c_script_instance.gml
export function c_script_instance(...args) {
  if (args.length === 3) {
    c_cmd_x('script', args[0], args[1], args[2], -3.14, -3.14, -3.14);
  } else if (args.length === 4) {
    c_cmd_x('script', args[0], args[1], args[2], args[3], -3.14, -3.14);
  } else if (args.length === 5) {
    c_cmd_x('script', args[0], args[1], args[2], args[3], args[4], -3.14);
  } else if (args.length >= 6) {
    c_cmd_x('script', args[0], args[1], args[2], args[3], args[4], args[5]);
  }
}

// Source: raw_dump/gml/gml_GlobalScript_c_script_instance_stop.gml
export function c_script_instance_stop(target, script) {
  c_cmd_x('script', target, script, -10, 0, 0, 0);
}

// Source: raw_dump/gml/gml_GlobalScript_c_var.gml
export function c_var(varname, value) {
  c_cmd_x('var', 0, varname, value, 0, 0, 0);
}

// Source: raw_dump/gml/gml_GlobalScript_c_var_instance.gml
export function c_var_instance(target, varname, value) {
  c_cmd_x('var', target, varname, value, 0, 0, 0);
}

// Source: raw_dump/gml/gml_GlobalScript_c_var_lerp.gml
export function c_var_lerp(...args) {
  if (args.length < 5) {
    c_cmd_x('var', 0, args[0], args[1], args[2], args[3], 0);
  } else {
    c_cmd_x('var', 0, args[0], args[1], args[2], args[3], args[4]);
  }
}

// Source: raw_dump/gml/gml_GlobalScript_c_var_lerp_instance.gml
export function c_var_lerp_instance(...args) {
  if (args.length < 6) {
    c_cmd_x('var', args[0], args[1], args[2], args[3], args[4], 0);
  } else if (args.length === 6) {
    c_cmd_x('var', args[0], args[1], args[2], args[3], args[4], args[5]);
  } else {
    c_cmd_x('var', args[0], args[1], args[2], args[3], args[4], string(args[5]) + string(args[6]));
  }
}

// Source: raw_dump/gml/gml_GlobalScript_c_globalvar.gml
export function c_globalvar(varname, value) {
  c_cmd_x('globalvar', 0, varname, value, 0, 0, 0);
}

// Source: raw_dump/gml/gml_GlobalScript_c_instance.gml
export function c_instance(x, y, objectType) {
  c_cmd('instancecreate', x, y, objectType, 0);
}

// Source: raw_dump/gml/gml_GlobalScript_c_instant.gml
export function c_instant(enabled) {
  if (scr_debug()) {
    c_cmd_x('var', instance_find(obj_cutscene_master, 0), 'instant', enabled, 0, 0, 0);
  }
}

// Source: raw_dump/gml/gml_GlobalScript_c_terminatekillactors.gml
export function c_terminatekillactors() {
  c_cmd('terminatekillactors', 0, 0, 0, 0);
}
