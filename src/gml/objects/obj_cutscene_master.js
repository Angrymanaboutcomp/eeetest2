/**
 * Deltarune Chapter 2 cutscene sequencer master object (`obj_cutscene_master`),
 * command interpreter (`scr_cutscene_commands`), and debug savestate helpers.
 * 1:1 port of:
 * - gml_Object_obj_cutscene_master_Create_0.gml
 * - gml_Object_obj_cutscene_master_Step_0.gml
 * - gml_Object_obj_cutscene_master_Draw_0.gml
 * - gml_GlobalScript_scr_cutscene_commands.gml
 * - gml_GlobalScript_scr_cutscene_savestate.gml
 * - gml_GlobalScript_scr_cutscene_loadstate.gml
 * - gml_GlobalScript_scr_cutscene_master_commands_initialize.gml
 */

import { GMObject } from '../../engine/Instance.js';
import { global, getRuntimeRefs } from '../globals.js';
import {
  camerax,
  cameray,
  i_ex,
  instance_create,
  instance_destroy,
  instance_find,
  is_string,
  lengthdir_x,
  lengthdir_y,
  real,
  scr_facing_letter_to_number,
  snd_loop,
  snd_play,
  snd_stop,
  string_char_at,
  withInstances,
} from '../scripts/gml_helpers.js';
import { msgnext, msgset } from '../scripts/scr_lang.js';
import { scr_text } from '../scripts/scr_text.js';
import { scr_anyface, scr_anyface_next, scr_speaker } from '../scripts/scr_texttype.js';
import {
  mus_initloop,
  mus_initplay,
  mus_loop,
  mus_play,
  mus_volume,
  snd_free,
  snd_free_all,
  snd_init,
  snd_pitch,
  snd_volume,
} from '../scripts/scr_music.js';
import { scr_caterpillar_facing_single, scr_caterpillar_interpolate } from '../scripts/scr_caterpillar.js';
import { obj_dialoguer, registerDialogueObjects } from './obj_dialoguer.js';
import { obj_fadeout, registerDoorObjects, scr_fadeout } from './obj_door.js';
import {
  obj_cutscene_delaycmd,
  obj_move_actor,
  obj_move_to_point,
  obj_panner,
  obj_script_delayed,
  obj_shake,
} from './obj_actor.js';
import {
  camerax_set,
  cameray_set,
  executeCutsceneScript,
  scr_actor_facing,
  scr_animate,
  scr_emote,
  scr_flip,
  scr_halt,
  scr_instance_load_local_vars,
  scr_instance_save_local_vars,
  scr_jump_in_place,
  scr_jump_to_point,
  scr_jump_to_point_sprite,
  scr_lerpvar_instance,
  scr_pan,
  scr_pan_lerp,
  scr_pan_to_obj,
  scr_script_repeat,
  scr_set_facing_sprites,
  scr_shakeobj,
  scr_stickto,
  scr_stickto_stop,
  snd_pause,
  snd_pitch_time,
  snd_resume,
} from '../scripts/scr_cutscene.js';

function stringDigits(str) {
  return String(str ?? '').replace(/\D+/g, '');
}

function stringDelete(str, oneBasedIndex, count) {
  const s = String(str ?? '');
  const idx = Math.max(0, Math.floor(Number(oneBasedIndex) || 1) - 1);
  const len = Math.max(0, Math.floor(Number(count) || 0));
  return s.slice(0, idx) + s.slice(idx + len);
}

function createInContext(ctx, x, y, target) {
  if (ctx && typeof ctx.instance_create === 'function') {
    return ctx.instance_create(x, y, target);
  }
  return instance_create(x, y, target);
}

// Source: raw_dump/gml/gml_GlobalScript_scr_cutscene_master_commands_initialize.gml
export function scr_cutscene_master_commands_initialize(masterArg = null) {
  const self = masterArg || this;
  if (!self) return;
  for (let i = 0; i < 800; i += 1) {
    self.command[i] = 'terminate';
    self.command_actor[i] = 99999999;
    self.command_arg1[i] = 0;
    self.command_arg2[i] = 0;
    self.command_arg3[i] = 0;
    self.command_arg4[i] = 0;
    self.command_arg5[i] = 0;
    self.command_arg6[i] = 0;
  }
  self.current_command = 0;
  self.maximum_command = 1;
}

// Source: raw_dump/gml/gml_GlobalScript_scr_cutscene_savestate.gml
export function scr_cutscene_savestate(masterArg = null) {
  const self = masterArg || this;
  if (!self) return;

  const ignored = new Set([
    '_manager',
    '_engine',
    'id',
    'objectName',
    'destroyed',
    'masterArray',
    'myVar',
  ]);
  self.masterArray = Object.keys(self).filter((k) => !ignored.has(k));
  self.myVar = self.masterArray.map((name) => {
    const val = self[name];
    return Array.isArray(val) ? [...val] : val;
  });
  self.remCameraX = camerax();
  self.remCameraY = cameray();

  for (let i = 0; i < 20; i += 1) {
    self.actorSaved[i] = 0;
    if (i_ex(self.actor_id[i])) {
      self.actorSaved[i] = 1;
      scr_instance_save_local_vars(self.actor_id[i]);
    }
  }
  for (let i = 0; i < 10; i += 1) {
    self.objectSaved[i] = 0;
    if (i_ex(self.save_object[i])) {
      self.objectSaved[i] = 1;
      scr_instance_save_local_vars(self.save_object[i]);
    }
  }
}

// Source: raw_dump/gml/gml_GlobalScript_scr_cutscene_loadstate.gml
export function scr_cutscene_loadstate(masterArg = null) {
  const self = masterArg || this;
  if (!self) return;

  for (let i = 0; i < 20; i += 1) {
    if (i_ex(self.actor_id[i]) && self.actorSaved?.[i] === 1) {
      scr_instance_load_local_vars(self.actor_id[i]);
    }
  }
  for (let i = 0; i < 10; i += 1) {
    if (i_ex(self.save_object[i]) && self.objectSaved?.[i] === 1) {
      scr_instance_load_local_vars(self.save_object[i]);
    }
  }
  if (Array.isArray(self.masterArray) && Array.isArray(self.myVar)) {
    for (let i = 0; i < self.masterArray.length; i += 1) {
      const val = self.myVar[i];
      self[self.masterArray[i]] = Array.isArray(val) ? [...val] : val;
    }
  }
  camerax_set(self.remCameraX ?? 0);
  cameray_set(self.remCameraY ?? 0);

  const cleanupTargets = [
    'obj_panner',
    'obj_move_actor',
    'obj_move_to_point',
    'obj_shakeobj',
    'obj_shake',
    'obj_dialoguer',
    'obj_writer',
    'obj_face',
    'obj_cutscene_delaycmd',
    'obj_jump_to_point',
    'obj_stickto',
    'obj_lerpvar',
  ];
  for (const targetName of cleanupTargets) {
    withInstances(targetName, (inst) => inst.instance_destroy());
  }

  self.loadedState = 1;
  self.waiting = 0;
  scr_cutscene_master_commands_initialize(self);
}

// Source: raw_dump/gml/gml_GlobalScript_scr_cutscene_commands.gml
export function scr_cutscene_commands(masterArg = null) {
  const self = masterArg || this;
  if (!self) return;

  const idx = self.i ?? 0;
  const _c = self._c;
  const actor = self.command_actor[idx];
  const arg1 = self.command_arg1[idx];
  const arg2 = self.command_arg2[idx];
  const arg3 = self.command_arg3[idx];
  const arg4 = self.command_arg4[idx];
  const arg5 = self.command_arg5[idx];
  const arg6 = self.command_arg6[idx];
  const instant = Boolean(self.instant);

  if (_c === 'delaycmd') {
    const delaycmd = createInContext(self, 0, 0, obj_cutscene_delaycmd);
    if (delaycmd) {
      delaycmd.master_object = self.master_object;
      delaycmd.command_actor[0] = actor;
      delaycmd.alarm[0] = instant ? 0 : Math.max(1, Number(arg1) || 1);
      delaycmd._c = arg2;
      delaycmd.command_arg1[0] = arg3;
      delaycmd.command_arg2[0] = arg4;
      delaycmd.command_arg3[0] = arg5;
      delaycmd.command_arg4[0] = arg6;
      if (instant) {
        delaycmd.alarm[0] = -1;
        delaycmd.instant = 1;
        delaycmd.event_user(0);
      }
    }
  }

  if (_c === 'walk') {
    if (!instant) {
      const actorMove = createInContext(self, 0, 0, obj_move_actor);
      if (actorMove) {
        actorMove.target = actor;
        actorMove.direction_word = arg1;
        actorMove.speed = arg2;
        actorMove.time = arg3;
        actorMove.event_user(8);
      }
    } else if (i_ex(actor)) {
      const deg = (scr_facing_letter_to_number(arg1) * 90) - 90;
      actor.x += lengthdir_x((Number(arg2) || 0) * (Number(arg3) || 0), deg);
      actor.y += lengthdir_y((Number(arg2) || 0) * (Number(arg3) || 0), deg);
    }
  }

  if (_c === 'walkdirect') {
    if (!instant) {
      const actorMove = createInContext(self, 0, 0, obj_move_to_point);
      if (actorMove && i_ex(actor)) {
        actorMove.target = actor;
        actorMove.movex = arg1 === 0 ? actor.x : arg1;
        actorMove.movey = arg2 === 0 ? actor.y : arg2;
        actorMove.movemax = arg3;
      }
    } else if (i_ex(actor)) {
      actor.x = arg1;
      actor.y = arg2;
    }
  }

  if (_c === 'msgset') {
    msgset(arg1, arg2);
  }

  if (_c === 'msgnext') {
    msgnext(arg1);
  }

  if (_c === 'talk') {
    if (!instant) {
      registerDialogueObjects(self._manager || getRuntimeRefs().instances);
      const mydialoguer = createInContext(self, 0, 0, obj_dialoguer);
      self.mydialoguer = mydialoguer;
      if (mydialoguer) {
        if ((Number(self.msgside) ?? -1) >= 0) {
          mydialoguer.side = self.msgside;
        }
        mydialoguer.zurasu = self.zurasu;
      }
    }
  }

  if (_c === 'msgface') {
    scr_anyface(arg1, arg2, arg3);
  }

  if (_c === 'msgfacenext') {
    scr_anyface_next(arg1, arg2);
  }

  if (_c === 'msgside') {
    if (arg1 === 'any') self.msgside = -1;
    if (arg1 === 'top') self.msgside = 0;
    if (arg1 === 'bottom') self.msgside = 1;
    if (arg1 === 'zurasuon') self.zurasu = 1;
    if (arg1 === 'zurasuoff') self.zurasu = 0;
  }

  if (_c === 'emote') {
    if (!instant && i_ex(actor)) {
      actor.__arg0 = arg1;
      actor.__arg1 = arg2;
      actor.__arg2 = arg3;
      if (arg3 === 0) {
        scr_emote(actor, arg1, arg2);
      } else {
        scr_emote(actor, arg1, arg2, arg3);
      }
    }
  }

  if (_c === 'speaker') {
    scr_speaker(arg1);
  }

  if (_c === 'fe') {
    global.fe = arg1;
    if (arg2 !== -2) {
      global.fc = arg2;
    }
  }

  if (_c === 'msc') {
    global.msc = arg1;
    scr_text(global.msc);
  }

  if (_c === 'instancecreate') {
    const _instance = createInContext(self, arg1, arg2, arg3);
    if (i_ex(self.master_object)) {
      self.master_object.cutscene_instance = _instance;
    }
  }

  if (_c === 'var') {
    let valA = arg3;
    const valB = arg4;
    let duration = arg5;
    let easeParam = arg6;

    if (instant && duration !== 0) {
      valA = valB;
      duration = 0;
    }
    const chosenId = arg1 === 0 ? actor : arg1;
    if (i_ex(chosenId) || (chosenId && typeof chosenId === 'object')) {
      if (duration === 0) {
        chosenId[arg2] = valA;
      } else if (easeParam === 0) {
        scr_lerpvar_instance(chosenId, arg2, valA, valB, duration);
      } else if (!is_string(easeParam)) {
        scr_lerpvar_instance(chosenId, arg2, valA, valB, duration, easeParam, 'in');
      } else {
        let easeStr = String(easeParam);
        let easetype = real(stringDigits(easeStr));
        if (string_char_at(easeStr, 1) === '-') {
          easetype *= -1;
          easeStr = stringDelete(easeStr, 1, 1);
        }
        easeStr = stringDelete(easeStr, 1, 1);
        scr_lerpvar_instance(chosenId, arg2, valA, valB, duration, easetype, easeStr);
      }
    }
  }

  if (_c === 'script') {
    if (arg3 !== -10) {
      const sarg1 = arg2;
      const sarg2 = arg3;
      const sarg3 = arg4;
      const sarg4 = arg5;
      const sarg5 = arg6;
      let counted = 3;
      if (arg4 === -3.14) counted -= 1;
      if (arg5 === -3.14) counted -= 1;
      if (arg6 === -3.14) counted -= 1;

      const scriptArgs = [];
      if (counted >= 1) scriptArgs.push(sarg3);
      if (counted >= 2) scriptArgs.push(sarg4);
      if (counted >= 3) scriptArgs.push(sarg5);

      const runOnTarget = (targetInst) => {
        if (sarg2 === 0) {
          executeCutsceneScript(targetInst, sarg1, ...scriptArgs);
        } else {
          scr_script_repeat(targetInst, sarg1, -1, sarg2, ...scriptArgs);
        }
      };

      if (i_ex(arg1)) {
        runOnTarget(arg1);
      } else if (typeof arg1 === 'string' || typeof arg1 === 'function') {
        withInstances(arg1, runOnTarget);
      }
    } else {
      const commandTarget = arg1;
      const commandScript = arg2;
      withInstances(obj_script_delayed, (inst) => {
        if (inst.script === commandScript && inst.target === commandTarget) {
          inst.instance_destroy();
          inst.alarm[0] = -5;
          inst.max_time = -300;
        }
      });
    }
  }

  if (_c === 'globalvar') {
    global[arg1] = arg2;
  }

  if (_c === 'autowalk' && i_ex(actor)) {
    actor.auto_facing = arg1;
    actor.auto_walk = arg1;
  }

  if (_c === 'autofacing' && i_ex(actor)) {
    actor.auto_facing = arg1;
  }

  if (_c === 'autodepth' && i_ex(actor)) {
    actor.auto_depth = arg1;
  }

  if (_c === 'depth' && i_ex(actor)) {
    actor.depth = arg1;
  }

  if (_c === 'depthobject' && i_ex(actor) && i_ex(arg1)) {
    actor.depth = arg1.depth + arg2;
  }

  if (_c === 'flip' && i_ex(actor)) {
    actor.__flipvalue = arg1;
    scr_flip(actor, arg1);
  }

  if (_c === 'facing' && i_ex(actor)) {
    if (arg1 === 'l' || arg1 === 'd' || arg1 === 'r' || arg1 === 'u') {
      scr_actor_facing(actor, arg1);
    } else {
      actor._setfacing = arg1;
      scr_set_facing_sprites(actor, arg1);
    }
  }

  if (_c === 'halt' && i_ex(actor)) {
    scr_halt(actor);
  }

  if (_c === 'spin' && i_ex(actor)) {
    actor.spinspeed = arg1;
  }

  if (_c === 'stick' && i_ex(actor)) {
    if (arg1 === 'on') {
      scr_stickto(actor, arg2, arg3);
    } else {
      scr_stickto_stop(actor);
    }
  }

  if (_c === 'sprite' && i_ex(actor)) {
    actor.sprite_index = arg1;
  }

  if (_c === 'specialsprite' && i_ex(actor)) {
    if (Array.isArray(actor.specialsprite)) {
      actor.sprite_index = actor.specialsprite[arg1];
    }
    actor.specialspriteno = arg1;
  }

  if (_c === 'visible' && i_ex(actor)) {
    actor.visible = arg1;
  }

  if (_c === 'imagespeed' && i_ex(actor)) {
    actor.image_speed = arg1;
  }

  if (_c === 'imageindex' && i_ex(actor)) {
    actor.image_index = arg1;
  }

  if (_c === 'animate') {
    if (i_ex(actor) && !instant) {
      actor.__arg0 = arg1;
      actor.__arg1 = arg2;
      actor.__arg2 = arg3;
      scr_animate(actor, arg1, arg2, arg3);
    }
  }

  if (_c === 'soundplay') {
    if (!instant) {
      const _snd = snd_play(arg1);
      if (arg2 !== 0) {
        snd_volume(_snd, arg2, 0);
      }
      if (arg2 !== 0) {
        snd_pitch(_snd, arg3);
      }
    }
  }

  if (_c === 'mus' || _c === 'music') {
    if (arg1 === 'loop') mus_loop(global.currentsong?.[1]);
    if (arg1 === 'play') mus_play(global.currentsong?.[1]);
    if (arg1 === 'stop') snd_stop(global.currentsong?.[1]);
    if (arg1 === 'free_all') snd_free_all();
    if (arg1 === 'free') snd_free(global.currentsong?.[0]);
    if (arg1 === 'pause') snd_pause(global.currentsong?.[1]);
    if (arg1 === 'resume') snd_resume(global.currentsong?.[1]);
    if (arg1 === 'init') {
      global.currentsong[0] = snd_init(arg2);
    }
    if (arg1 === 'initplay') mus_initplay(arg2);
    if (arg1 === 'initloop') mus_initloop(arg2);
    if (arg1 === 'volume') mus_volume(global.currentsong?.[1], arg2, arg3);
    if (arg1 === 'pitch') snd_pitch(global.currentsong?.[1], arg2);
    if (arg1 === 'pitchtime') snd_pitch_time(global.currentsong?.[1], arg2, arg3);
    if (arg1 === 'loopsfx') self.mysound = snd_loop(arg2);
    if (arg1 === 'loopsfxpitch') snd_pitch(self.mysound, arg2);
    if (arg1 === 'loopsfxpitchtime') snd_pitch_time(self.mysound, arg2, arg3);
    if (arg1 === 'loopsfxstop') snd_stop(self.mysound);
    if (arg1 === 'loopsfxvolume') snd_volume(self.mysound, arg2, arg3);
  }

  if (_c === 'fadeout') {
    if (arg1 > 0) {
      registerDoorObjects(self._manager || getRuntimeRefs().instances);
      let fadeouter = scr_fadeout(arg1);
      if (!fadeouter) {
        fadeouter = createInContext(self, -20, -20, obj_fadeout);
        if (fadeouter) {
          const f = Math.max(1, Number(arg1) || 15);
          fadeouter.fadespeed = 1 / f;
          fadeouter.depth = -99999;
        }
      }
      if (fadeouter && arg2 !== 0 && arg2 !== undefined) {
        fadeouter.image_blend = arg2;
      }
    }
    if (arg1 < 0) {
      withInstances(obj_fadeout, (fade) => {
        fade.image_alpha = 1;
        fade.fadespeed = 1 / arg1;
        fade.fadein = 1;
      });
    }
  }

  if (_c === 'panspeed') {
    if (!instant) {
      scr_pan(arg1, arg2, arg3);
    } else {
      camerax_set(camerax() + (arg1 * arg3));
      cameray_set(cameray() + (arg2 * arg3));
    }
  }

  if (_c === 'pan') {
    if (!instant) {
      scr_pan_lerp(arg1, arg2, arg3);
    } else {
      camerax_set(arg1);
      cameray_set(arg2);
    }
  }

  if (_c === 'panobj') {
    scr_pan_to_obj(arg1, arg2);
    if (instant) {
      withInstances(obj_panner, (panner) => {
        camerax_set(panner.finalx);
        cameray_set(panner.finaly);
        panner.instance_destroy();
      });
    }
  }

  if (_c === 'pannable') {
    withInstances('obj_mainchara', (mc) => {
      mc.cutscene = arg1;
    });
  }

  if (_c === 'shake') {
    if (!instant) {
      createInContext(self, 0, 0, obj_shake);
    }
  }

  if (_c === 'shakex') {
    if (!instant) {
      const myshake = createInContext(self, 0, 0, obj_shake);
      if (myshake) {
        myshake.shakex = arg1;
        myshake.shakey = arg2;
        myshake.shakespeed = arg3;
      }
    }
  }

  if (_c === 'shakeobj') {
    if (!instant && i_ex(actor)) {
      scr_shakeobj(actor);
    }
  }

  if (_c === 'jump') {
    if (i_ex(actor)) {
      actor.__arg0 = arg1;
      actor.__arg1 = arg2;
      actor.__arg2 = arg3;
      actor.__arg3 = arg4;
      if (!instant) {
        scr_jump_to_point(actor, arg1, arg2, arg3, arg4);
      } else {
        actor.x = arg1;
        actor.y = arg2;
      }
    }
  }

  if (_c === 'jumpinplace') {
    if (i_ex(actor)) {
      actor.__arg0 = arg1;
      actor.__arg1 = arg2;
      if (!instant) {
        scr_jump_in_place(actor, arg1, arg2);
      }
    }
  }

  if (_c === 'jumpsprite') {
    if (i_ex(actor)) {
      actor.__arg0 = arg1;
      actor.__arg1 = arg2;
      actor.__arg2 = arg3;
      actor.__arg3 = arg4;
      actor.__arg4 = arg5;
      actor.__arg5 = arg6;
      if (!instant) {
        scr_jump_to_point_sprite(actor, arg1, arg2, arg3, arg4, arg5, arg6);
      } else {
        actor.x = arg1;
        actor.y = arg2;
      }
    }
  }

  if (_c === 'addxy' && i_ex(actor)) {
    actor.x += arg1;
    actor.y += arg2;
  }

  if (_c === 'setxy' && i_ex(actor)) {
    actor.x = arg1;
    actor.y = arg2;
  }

  if (_c === 'arg_objectxy') {
    if (i_ex(arg1)) {
      self.command_arg1[idx + 1] = arg1.x + arg2;
      self.command_arg2[idx + 1] = arg1.y + arg3;
    }
  }

  if (_c === 'actortoobject' && i_ex(actor)) {
    createInContext(self, actor.x, actor.y, arg1);
    actor.visible = 0;
  }

  if (_c === 'actortokris') {
    const mc = instance_find('obj_mainchara', 0);
    for (let jjj = 0; jjj < 20; jjj += 1) {
      if (self.actor_name[jjj] === 'kris' && i_ex(self.actor_id[jjj])) {
        const kActor = self.actor_id[jjj];
        if (mc) {
          mc.x = kActor.x;
          mc.y = kActor.y;
          mc.visible = 1;
        }
        kActor.visible = 0;
        if (kActor.facing === 'd') global.facing = 0;
        if (kActor.facing === 'r') global.facing = 1;
        if (kActor.facing === 'u') global.facing = 2;
        if (kActor.facing === 'l') global.facing = 3;
      }
    }
  }

  if (_c === 'actortocaterpillar') {
    let caterpillarMoved = 0;
    for (let lll = 0; lll < 2; lll += 1) {
      const cinst = global.cinstance?.[lll];
      if (i_ex(cinst)) {
        for (let jjj = 0; jjj < 20; jjj += 1) {
          if (self.actor_name[jjj] === cinst.name && i_ex(self.actor_id[jjj])) {
            const aInst = self.actor_id[jjj];
            if (cinst.x !== aInst.x) {
              cinst.x = aInst.x;
              caterpillarMoved = 1;
            }
            if (cinst.y !== aInst.y) {
              cinst.y = aInst.y;
              caterpillarMoved = 1;
            }
            scr_caterpillar_facing_single(self.actor_name[jjj], aInst.facing);
            cinst.visible = 1;
            aInst.visible = 0;
          }
        }
      }
    }
    if (caterpillarMoved === 1) {
      withInstances('obj_caterpillarchara', (inst) => {
        scr_caterpillar_interpolate(inst);
      });
    }
  }

  if (_c === 'saveload') {
    if (arg1 === 'save') scr_cutscene_savestate(self);
    if (arg1 === 'load') scr_cutscene_loadstate(self);
  }

  if (_c === 'select') {
    self.actor_selected = self.actor_name[arg1];
    self.actor_selected_id = self.actor_id[arg1];
  }

  if (_c === 'waitcustom') {
    if (i_ex(self.master_object)) {
      self.master_object.customcon = 1;
    }
    self.cs_wait_custom = 1;
    self.waiting = 1;
    self.breakme = 1;
  }

  if (_c === 'waitdialoguer') {
    if (!instant) {
      self.waiting = 1;
      self.cs_wait_dialogue = 1;
      self.breakme = 1;
    }
  }

  if (_c === 'waitbox') {
    if (!instant) {
      self.waiting = 1;
      self.cs_wait_box = arg1;
      self.breakme = 1;
    }
  }

  if (_c === 'wait') {
    self.cs_wait_amount = instant ? 1 : arg1;
    self.cs_wait_timer = 0;
    self.waiting = 1;
    self.breakme = 1;
  }

  if (_c === 'terminate') {
    self.terminate_this_frame = 1;
    self.breakme = 1;
  }

  if (_c === 'terminatekillactors') {
    self.kill_actors = 1;
    self.terminate_this_frame = 1;
    self.breakme = 1;
  }
}

// Source: raw_dump/gml/gml_Object_obj_cutscene_master_Create_0.gml, Step_0.gml, Draw_0.gml
export class obj_cutscene_master extends GMObject {
  static objectName = 'obj_cutscene_master';

  create() {
    this.waiting = 0;
    this.cs_wait_timer = 0;
    this.cs_wait_amount = 0;
    this.cs_wait_dialogue = 0;
    this.cs_wait_custom = 0;
    this.cs_wait_box = -1;
    this.mydialoguer = 438438943;
    this.kill_actors = 0;
    this.loadedState = 0;
    this.instant = 0;
    this.breakme = 0;
    this.current_command = 0;
    this.maximum_command = 1;
    this.master_object = 9999999;
    this.msgside = -1;
    this.zurasu = 0;
    this.mysound = -1;
    this.initialized = 0;
    this.actor_selected = 'noone';
    this.actor_selected_id = 99999999;
    this.actor_id = new Array(20).fill(99999999);
    this.actor_name = new Array(20).fill('noone');
    this.save_object = new Array(10).fill(99999999);
    this.command = new Array(800).fill('terminate');
    this.command_actor = new Array(800).fill(99999999);
    this.command_arg1 = new Array(800).fill(0);
    this.command_arg2 = new Array(800).fill(0);
    this.command_arg3 = new Array(800).fill(0);
    this.command_arg4 = new Array(800).fill(0);
    this.command_arg5 = new Array(800).fill(0);
    this.command_arg6 = new Array(800).fill(0);
    this.terminate_this_frame = 0;
    this.i = 0;
    this.masterArray = [];
    this.myVar = [];
    this.remCameraX = 0;
    this.remCameraY = 0;
    this.actorSaved = new Array(20).fill(0);
    this.objectSaved = new Array(10).fill(0);
  }

  step() {
    if (this.initialized === 0) {
      this.initialized = 1;
    }

    if (this.waiting === 0) {
      for (this.i = this.current_command; this.i < this.maximum_command; this.i += 1) {
        this.command_actor[this.i] = this.actor_selected_id;
        this._c = this.command[this.i];
        scr_cutscene_commands(this);
        if (this.breakme === 1) {
          this.breakme = 0;
          break;
        }
      }
    }
    this.current_command = this.i + 1;

    if (this.waiting === 1) {
      if (this.cs_wait_amount > 0) {
        this.cs_wait_timer += 1;
        if (this.cs_wait_timer >= this.cs_wait_amount) {
          this.cs_wait_amount = 0;
          this.cs_wait_timer = 0;
          this.waiting = 0;
        }
      }
      if (this.cs_wait_box >= 0) {
        if (!i_ex(this.mydialoguer)) {
          this.cs_wait_box = -1;
          this.waiting = 0;
        } else if (this.mydialoguer.active === 1) {
          if (i_ex(this.mydialoguer.writer)) {
            if (this.mydialoguer.writer.msgno >= this.cs_wait_box) {
              this.cs_wait_box = -1;
              this.waiting = 0;
            }
          }
        }
      }
      if (this.cs_wait_dialogue === 1) {
        if (!i_ex(this.mydialoguer)) {
          this.cs_wait_dialogue = 0;
          this.waiting = 0;
        }
      }
    }

    if (this.terminate_this_frame === 1) {
      if (this.kill_actors === 1) {
        for (let jj = 0; jj < 20; jj += 1) {
          if (i_ex(this.actor_id[jj])) {
            instance_destroy(this.actor_id[jj]);
          }
        }
      }
      this.instance_destroy();
    }
  }

  draw() {
    // Source: gml_Object_obj_cutscene_master_Draw_0.gml (exit;)
  }
}

export function registerCutsceneMasterObjects(instances) {
  if (!instances || typeof instances.registerObjectClass !== 'function') return;
  if (!instances.resolveClass(obj_cutscene_master.objectName)) {
    instances.registerObjectClass(obj_cutscene_master.objectName, obj_cutscene_master);
  }
}
