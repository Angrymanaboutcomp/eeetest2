/**
 * Deltarune Chapter 2 Save Point (`obj_savepoint`).
 * 1:1 port of:
 * - gml_Object_obj_savepoint_Create_0.gml
 * - gml_Object_obj_savepoint_Step_0.gml
 * - gml_Object_obj_savepoint_Other_10.gml
 */

import { global } from '../globals.js';
import {
  i_ex,
  scr_depth,
  scr_havechar,
  snd_play,
} from '../scripts/gml_helpers.js';
import { msgnext, msgnextloc, msgset, msgsetloc } from '../scripts/scr_lang.js';
import { scr_speaker } from '../scripts/scr_texttype.js';
import { _getCurrentRoomName } from '../scripts/scr_save.js';
import { obj_interactablesolid } from './obj_solidblock.js';
import { obj_dialoguer } from './obj_dialoguer.js';
import { obj_savemenu } from './obj_savemenu.js';

export class obj_savepoint extends obj_interactablesolid {
  static objectName = 'obj_savepoint';

  create() {
    super.create();
    this.sprite_index = 'spr_savepoint';
    this.visible = true;
    this.solid = true;
    this.image_speed = 0.2;
    this.myinteract = 0;
    this.talked = 0;
    this.mydialoguer = null;
    scr_depth(this);
    if (global.darkzone === 1) {
      this.image_speed = 0.2;
      this.image_xscale = 2;
      this.image_yscale = 2;
    }
  }

  step() {
    if (this.myinteract === 3) {
      if (!i_ex(this.mydialoguer)) {
        this.instance_create(0, 0, obj_savemenu);
        this.myinteract = 0;
      }
    }
  }

  event_user(num) {
    if (num === 0) {
      this.other10();
    }
  }

  other10() {
    if (global.interact !== 0) return;

    global.msc = 0;
    global.typer = 5;
    if (global.darkzone === 1) {
      global.typer = 6;
    }
    global.fc = 0;
    global.fe = 0;
    global.interact = 1;

    let nodialogue = 0;
    const room = _getCurrentRoomName();

    if (Array.isArray(this.messages) && this.messages.length > 0) {
      scr_speaker('no_name');
      msgset(0, this.messages[0]);
      for (let i = 1; i < this.messages.length; i += 1) {
        msgnext(this.messages[i]);
      }
    } else if (room === 'rm_white_test') {
      scr_speaker('no_name');
      if (this.talked === 0) {
        msgset(0, '* A faint star shines inside the endless white room./');
        msgnext('* You are filled with the power of a test environment./%');
      } else {
        msgset(0, '* The gentle light of the star illuminates the blank floor./');
        msgnext('* You are filled with a certain power./%');
      }
    } else if (room === 'rm_black_test') {
      scr_speaker('no_name');
      msgset(0, '* Even in pitch darkness^1, a lone star glimmers./');
      msgnext('* You are filled with a certain power./%');
    } else if (room === 'rm_man_tree') {
      scr_speaker('no_name');
      msgset(0, '* The trees whisper softly around you./');
      msgnext('* You are filled with a certain power./%');
    } else if (room === 'room_castle_town') {
      if (scr_havechar(3)) {
        global.msg[0] = '* Ralsei^1, the lonely prince^1, is now your ally./';
        global.msg[1] = '* The power of fluffy boys shines within you./%';
      } else {
        global.msg[0] = '* In front of you^1, a castle looms beneath the empty town./';
        global.msg[1] = '* A black geyser emerges from it^1, piercing endlessly into the sky./';
        global.msg[2] = '* The power of this place shines within you./%';
      }
    } else if (room === 'room_dw_castle_area_2') {
      scr_speaker('no_name');
      msgsetloc(0, '* You look upon the castle you first saw yesterday.../', 'obj_savepoint_slash_Other_10_gml_30_0');
      msgnextloc('* You are filled with the power of immediate nostalgia./%', 'obj_savepoint_slash_Other_10_gml_31_0');
    } else if (room === 'room_dw_cyber_savepoint') {
      scr_speaker('no_name');
      if ((Number(global.plot) || 0) < 65) {
        msgsetloc(0, '* A green field extends before you..^1. And^1, in the distance^1, a city shines brightly./', 'obj_savepoint_slash_Other_10_gml_60_0');
        msgnextloc('* You are filled with the power of a new adventure./%', 'obj_savepoint_slash_Other_10_gml_61_0');
      } else {
        msgsetloc(0, "* A green field extends before you..^1. You've seen this already./", 'obj_savepoint_slash_Other_10_gml_65_0');
        msgnextloc('* You are filled with the power of pointless backtracking./%', 'obj_savepoint_slash_Other_10_gml_66_0');
      }
    } else if (room === 'room_dw_city_savepoint') {
      scr_speaker('no_name');
      if ((Number(global.plot) || 0) < 100) {
        msgsetloc(0, '* Energetic music wafts from the boxes./', 'obj_savepoint_slash_Other_10_gml_123_0');
        msgnextloc('* You are filled with the power of musical bagels./%', 'obj_savepoint_slash_Other_10_gml_124_0');
      } else {
        msgsetloc(0, '* You are filled with the power of silence./%', 'obj_savepoint_slash_Other_10_gml_128_0');
      }
    } else if (room === 'room_dw_mansion_b_central') {
      nodialogue = 1;
    } else {
      scr_speaker('no_name');
      msgset(0, '* You are filled with a certain power./%');
    }

    this.myinteract = 3;
    if (nodialogue === 0) {
      this.mydialoguer = this.instance_create(0, 0, obj_dialoguer);
    } else {
      this.mydialoguer = null;
    }

    this.talked += 1;
    snd_play('snd_power');
    for (let i = 0; i < 5; i += 1) {
      if ((global.hp?.[i] ?? 0) < (global.maxhp?.[i] ?? 0)) {
        global.hp[i] = global.maxhp[i];
      }
    }
  }
}

export function registerSaveObjects(instances) {
  if (!instances || typeof instances.registerObjectClass !== 'function') return;
  for (const cls of [obj_savepoint, obj_savemenu]) {
    if (!instances.resolveClass(cls.objectName)) {
      instances.registerObjectClass(cls.objectName, cls);
    }
  }
}

export const registerSavepointObjects = registerSaveObjects;
