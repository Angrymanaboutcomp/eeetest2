/**
 * Deltarune Chapter 2 `DEVICE_NAMER` (New Game Name Entry).
 * 1:1 port of:
 * - gml_Object_DEVICE_NAMER_Create_0.gml
 * - gml_Object_DEVICE_NAMER_Draw_0.gml
 * - gml_Object_DEVICE_NAMER_Other_10.gml
 * - gml_Object_DEVICE_NAMER_Alarm_4.gml
 * - gml_Object_DEVICE_NAMER_Other_5.gml
 */

import { GMObject } from '../../engine/Instance.js';
import { c_white, fa_center, fa_left } from '../../engine/Renderer.js';
import { global, scr_initialize_charnames, initDarkWorldTestParty } from '../globals.js';
import {
  camerax,
  cameray,
  i_ex,
  random,
  room_goto,
  snd_play,
  snd_stop_all,
} from '../scripts/gml_helpers.js';
import { stringsetloc, scr_84_set_draw_font, msgsetloc } from '../scripts/scr_lang.js';
import { snd_free_all } from '../scripts/scr_music.js';
import { scr_fadeout, registerDoorObjects } from './obj_door.js';
import { scr_save } from '../scripts/scr_save.js';

export class DEVICE_NAMER extends GMObject {
  static objectName = 'DEVICE_NAMER';

  create() {
    this.sprite_index = 'spr_heart';
    this.depth = -10000;

    this.EVENT = 0;
    this.TIMER = 0;
    this.HEARTMADE = 0;
    this.HSINER = 0;
    this.OBMADE = 0;
    global.flag[20] = 0;
    global.flag[6] = 0;
    global.typer = 666;
    this.ALREADY = 1;
    this.TRUE_ALREADY = global.tempflag?.[10] === 1 ? 1 : 0;
    this.SKIPBUFFER = 10;
    this.FADED = 0;
    this.FADEFACTOR = 0.4;
    this.FADEUP = 0;
    this.OB_DEPTH = 0;
    this.obacktimer = 0;
    this.OBM = 0.5;
    if (global.lang === 'ja') {
      global.flag[912] = 1;
    }

    this.DRAWNAME = 0;
    this.FOUND = 0;
    this.FN = '';
    this.FIXY = 0;
    this.JA_XOFF = -12;
    this.JA_YOFF = 0;
    this.W = null;
    this.CHOICE = null;
    this.REMMENU = 0;
  }

  onAlarm(index) {
    if (index === 4) {
      this.EVENT += 1;
    }
  }

  roomEnd() {
    snd_stop_all();
    snd_free_all();
  }

  other10() {
    const fn = String(this.FN ?? '').toUpperCase();
    const specialLevel2 = [
      stringsetloc('SUSIE', 'DEVICE_NAMER_slash_Other_10_gml_3_0'),
      stringsetloc('NOELLE', 'DEVICE_NAMER_slash_Other_10_gml_4_0'),
      stringsetloc('KRIS', 'DEVICE_NAMER_slash_Other_10_gml_5_0'),
    ];
    const specialLevel1 = [
      stringsetloc('TORIEL', 'DEVICE_NAMER_slash_Other_10_gml_6_0'),
      stringsetloc('ASRIEL', 'DEVICE_NAMER_slash_Other_10_gml_7_0'),
      stringsetloc('ASGORE', 'DEVICE_NAMER_slash_Other_10_gml_8_0'),
      stringsetloc('SANS', 'DEVICE_NAMER_slash_Other_10_gml_9_0'),
      stringsetloc('PAPYRUS', 'DEVICE_NAMER_slash_Other_10_gml_10_0'),
      stringsetloc('ALPHYS', 'DEVICE_NAMER_slash_Other_10_gml_11_0'),
      stringsetloc('UNDYNE', 'DEVICE_NAMER_slash_Other_10_gml_12_0'),
      stringsetloc('RUDY', 'DEVICE_NAMER_slash_Other_10_gml_13_0'),
      stringsetloc('BERDLY', 'DEVICE_NAMER_slash_Other_10_gml_14_0'),
      stringsetloc('CATTY', 'DEVICE_NAMER_slash_Other_10_gml_15_0'),
      stringsetloc('CATTI', 'DEVICE_NAMER_slash_Other_10_gml_16_0'),
      stringsetloc('BRATTY', 'DEVICE_NAMER_slash_Other_10_gml_17_0'),
      stringsetloc('GERSON', 'DEVICE_NAMER_slash_Other_10_gml_18_0'),
      stringsetloc('JOCKINGTON', 'DEVICE_NAMER_slash_Other_10_gml_19_0'),
      stringsetloc('QC', 'DEVICE_NAMER_slash_Other_10_gml_20_0'),
    ];

    if (specialLevel2.includes(fn)) {
      this.FOUND = 2;
    } else if (specialLevel1.includes(fn)) {
      this.FOUND = 1;
    }
  }

  _spawnObackLayer() {
    this.OB_DEPTH += 1;
    const dv = this.instance_create(0, 0, 'DEVICE_OBACK_4');
    if (dv) {
      // Keep layers between DEVICE_MENU (depth 5) and DEVICE_CHOICE (depth -100)
      dv.depth = 4 + ((this.OB_DEPTH % 1000) * 0.0001);
      dv.OBSPEED = 0.01 * this.OBM;
    }
    if (this.OB_DEPTH >= 60000) {
      this.OB_DEPTH = 0;
    }
  }

  step() {
    if (this.OBMADE === 1) {
      this.obacktimer += this.OBM;
      if (this.obacktimer >= 20) {
        this._spawnObackLayer();
        this.obacktimer = 0;
      }
    }
  }

  draw(renderer) {
    if (!renderer) return;

    if (this.EVENT === 0) {
      this.DRAWNAME = 0;
      this.OBMADE = 1;
      this.obacktimer = 0;
      this._spawnObackLayer();
      this.EVENT = 70;
    }

    let CANCELMENU = 0;

    if (this.EVENT === 70 && !this.instance_exists('obj_writer')) {
      this.JA_XOFF = -12;
      this.JA_YOFF = 0;
      if (global.lang === 'ja') {
        this.JA_XOFF = -50;
        this.JA_YOFF = 10;
      }
      this.withInstances('obj_writer', (inst) => inst.instance_destroy());
      global.typer = 666;
      msgsetloc(0, 'ENTER YOUR OWN NAME.', 'DEVICE_NAMER_slash_Draw_0_gml_18_0');
      this.W = this.instance_create(80 + this.JA_XOFF, 20 + this.JA_YOFF, 'obj_writer');
      if (this.W) {
        this.W.hspace *= 0.8;
        this.W.skipme = 1;
      }
      this.CHOICE = this.instance_create(0, 0, 'DEVICE_CHOICE');
      this.EVENT = 71;
      if (this.CHOICE) {
        this.CHOICE.event_user(0);
        this.CHOICE.depth = -100;
        if (global.lang === 'ja') {
          this.CHOICE.STRINGMAX = 7;
        }
      }
    }

    if (this.EVENT === 71) {
      if (i_ex(this.CHOICE)) {
        global.truename = this.CHOICE.NAMESTRING;
        const FN_3 = global.truename;
        if (FN_3 === 'GASTER' || FN_3 === 'がすたー' || FN_3 === 'ガスター') {
          snd_free_all();
          this.withInstances('obj_writer', (inst) => inst.instance_destroy());
          this.withInstances('DEVICE_CHOICE', (inst) => inst.instance_destroy());
          room_goto('PLACE_MENU');
          return;
        }
        if (this.CHOICE.backout === 1) {
          CANCELMENU = 1;
          this.CHOICE.instance_destroy();
        }
      } else {
        this.EVENT = 73;
      }
    }

    if (this.EVENT === 73) {
      this.withInstances('obj_writer', (inst) => inst.instance_destroy());
      this.FOUND = 0;
      this.FN = global.truename;
      this.other10();
      msgsetloc(0, 'THIS IS YOUR NAME.', 'DEVICE_NAMER_slash_Draw_0_gml_84_0');
      if (global.lang === 'ja') {
        this.JA_XOFF = -30;
      }
      this.W = this.instance_create(78 + this.JA_XOFF, 20 + this.JA_YOFF, 'obj_writer');
      if (this.W) {
        this.W.hspace *= 0.8;
        this.W.skipme = 1;
      }
      this.DRAWNAME = 1;
      this.FIXY = 0;
      this.EVENT = 74;
      global.choice = -1;
      this.CHOICE = this.instance_create(100, 100, 'DEVICE_CHOICE');
      if (this.CHOICE) {
        this.CHOICE.depth = -100;
      }
    }

    if (this.EVENT === 74) {
      if (this.FIXY < 100) {
        this.FIXY += 2;
      }
      if (global.choice === 0) {
        CANCELMENU = 1;
      }
      if (global.choice === 1) {
        registerDoorObjects(this._manager);
        snd_free_all();
        snd_play('snd_dtrans_lw');
        const fade = scr_fadeout(80);
        if (fade) {
          fade.depth = -1;
          fade.image_blend = c_white;
        }
        this.EVENT = 75;
        this.TIMER = 0;
      }
    }

    if (CANCELMENU === 1) {
      if (this.EVENT === 74) {
        this.DRAWNAME = 0;
        this.EVENT = 70;
        this.withInstances('DEVICE_MENU', (m) => {
          m.ONEBUFFER = 3;
          m.TWOBUFFER = 3;
        });
        this.withInstances('obj_writer', (inst) => inst.instance_destroy());
        this.withInstances('DEVICE_CHOICE', (inst) => inst.instance_destroy());
      } else {
        this.DRAWNAME = 0;
        this.OBMADE = 0;
        let keepOback = false;
        this.withInstances('DEVICE_MENU', (m) => {
          m.MENU_NO = 0;
          m.ONEBUFFER = 3;
          m.TWOBUFFER = 3;
          if (m.OBMADE === 1) keepOback = true;
        });
        if (!keepOback) {
          this.withInstances('DEVICE_OBACK_4', (inst) => inst.instance_destroy());
        }
        this.withInstances('obj_writer', (inst) => inst.instance_destroy());
        this.instance_destroy();
        return;
      }
    }

    if (this.EVENT === 75) {
      this.TIMER += 1;
      if (this.TIMER >= 130) {
        this.EVENT = 76;
      }
    }

    if (this.EVENT === 76) {
      const chosenSlot = Number(global.filechoice) || 0;
      const chosenName = String(global.truename || 'Kris');
      initDarkWorldTestParty(global, { force: true });
      global.filechoice = chosenSlot;
      global.truename = chosenName;
      global.othername[0] = chosenName;
      global.flag[20] = 0;
      global.plot = 0;
      scr_initialize_charnames();
      global.currentroom = 20900;
      global.room_name = 'rm_white_test';
      global.playerX = 340;
      global.playerY = 210;
      global.playerFacing = 0;
      scr_save(chosenSlot);
      room_goto('rm_white_test');
      this.EVENT = 77;
    }

    if (this.DRAWNAME) {
      scr_84_set_draw_font(renderer, 'main');
      renderer.draw_set_color(c_white);
      renderer.draw_set_halign(fa_center);
      renderer.draw_text_transformed(
        camerax() + 160,
        cameray() + 40 + (this.FIXY / 2),
        global.truename,
        1 + (this.FIXY / 100),
        1 + (this.FIXY / 100),
        1 + random(4),
      );
      renderer.draw_set_halign(fa_left);
    }
  }
}

export default DEVICE_NAMER;
