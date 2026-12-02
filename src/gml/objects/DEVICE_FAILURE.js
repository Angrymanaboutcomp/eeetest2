/**
 * Deltarune Chapter 2 & Chapter 1 `DEVICE_FAILURE` Game Over screen controller.
 * 1:1 port of:
 * - raw_dump/gml/gml_Object_DEVICE_FAILURE_Create_0.gml
 * - raw_dump/gml/gml_Object_DEVICE_FAILURE_Step_0.gml
 * - raw_dump/gml/gml_Object_DEVICE_FAILURE_Draw_0.gml
 * - raw_dump/gml/gml_Object_DEVICE_FAILURE_Alarm_4.gml
 * - raw_dump/ch1/raw_dump/gml/gml_Object_DEVICE_FAILURE_Create_0.gml & Step_0.gml
 * - raw_dump/gml/gml_GlobalScript_scr_windowcaption.gml
 * - raw_dump/gml/gml_GlobalScript_ossafe_game_end.gml
 */

import { GMObject } from '../../engine/Instance.js';
import { c_black, c_white } from '../../engine/Renderer.js';
import { getEngineSettings } from '../../engine/EngineConfig.js';
import { global, getRuntimeRefs, scr_gamestart } from '../globals.js';
import { initItemDatabases } from '../scripts/scr_darkmenu_ui.js';
import {
  choose,
  room_goto,
  scr_depth,
  scr_havechar,
  snd_play,
  snd_stop_all,
} from '../scripts/gml_helpers.js';
import { button2_h } from '../scripts/scr_controls.js';
import {
  langopt,
  msgnextloc,
  msgsetloc,
  stringsetloc,
} from '../scripts/scr_lang.js';
import {
  mus_loop,
  mus_play,
  snd_free_all,
  snd_init,
  snd_is_playing,
} from '../scripts/scr_music.js';
import { scr_speaker } from '../scripts/scr_texttype.js';
import { scr_tempload } from '../scripts/scr_save.js';
import { DEVICE_CHOICE } from './DEVICE_CHOICE.js';
import { registerDialogueObjects } from './obj_dialoguer.js';
import { obj_gameoverbg, registerGameOverObjects } from './obj_gameover_init.js';

/**
 * 1:1 port of GML `scr_windowcaption(caption)`.
 * Source: raw_dump/gml/gml_GlobalScript_scr_windowcaption.gml
 */
export function scr_windowcaption(caption) {
  if (typeof document === 'undefined') return;
  if ((global.tempflag?.[10] ?? 0) !== 1 && Number(global.chapter) === 1) {
    document.title = String(caption ?? '');
  } else {
    document.title = `DELTARUNE Chapter ${Number(global.chapter) || 2}`;
  }
}

/**
 * Web-port safe equivalent of `ossafe_game_end()` (`game_end()` / `game_restart_true()`).
 * Resets runtime state cleanly and returns to `PLACE_MENU` (or `rm_white_test` if Save Select is disabled).
 * Source: raw_dump/gml/gml_GlobalScript_ossafe_game_end.gml
 */
export function ossafe_game_end() {
  snd_free_all();
  snd_stop_all();
  const settings = getEngineSettings();
  scr_gamestart();
  initItemDatabases(global);
  global._gameoverPending = false;
  global._loadedFromSave = false;
  global._loadedSpawn = null;
  global._darkWorldTestPartyInitialized = false;
  global._savedParty = null;
  scr_windowcaption('DELTARUNE');

  const rm = getRuntimeRefs().roomManager;
  if (rm) {
    const target = settings.enableSaveSelect && rm.getRoomDef('PLACE_MENU')
      ? 'PLACE_MENU'
      : (rm.getRoomDef('rm_white_test') ? 'rm_white_test' : 'PLACE_MENU');
    room_goto(target);
  }
}

export class DEVICE_FAILURE extends GMObject {
  static objectName = 'DEVICE_FAILURE';

  create() {
    const mgr = this._manager || getRuntimeRefs().instances;
    registerGameOverObjects(mgr);
    registerDialogueObjects(mgr);
    if (mgr && !mgr.resolveClass(DEVICE_CHOICE.objectName)) {
      mgr.registerObjectClass(DEVICE_CHOICE.objectName, DEVICE_CHOICE);
    }

    this.EVENT = 0;
    this.TIMER = 0;
    this.HEARTMADE = 0;
    this.HSINER = 0;
    this.OBMADE = 0;
    global.flag[20] = 0;
    global.flag[6] = 1;
    global.typer = 667;
    scr_windowcaption(stringsetloc('THE DEATH', 'DEVICE_FAILURE_slash_Create_0_gml_12_0'));

    this.FADEFACTOR = 0;
    this.WHITEFADE = 0;
    this.FADEUP = 0;
    this.DARK_WAIT = 0;
    this.text_timer = 30;
    this.restart = false;
    this.restart_timer = 0;
    this.W = null;
    this.choice = null;

    if ((Number(global.chapter) || 2) > 1) {
      const gameoverBg = this.instance_create(0, 20, obj_gameoverbg);
      if (gameoverBg) {
        scr_depth(gameoverBg);
      }
    }
  }

  onAlarm(index) {
    if (index === 4) {
      this.EVENT += 1;
    }
  }

  step() {
    const ch = Number(global.chapter) || 2;

    if (this.EVENT === 1) {
      snd_free_all();
      if (ch === 1) {
        global.currentsong[0] = snd_init('AUDIO_DRONE.ogg');
        global.currentsong[1] = mus_loop(global.currentsong[0]);
        global.typer = 667;
        global.fc = 0;
        global.msg[0] = stringsetloc('\\M0 IT APPEARS YOU& HAVE REACHED^6& &    AN END./%', 'DEVICE_FAILURE_slash_Step_0_gml_10_0');
        this.EVENT = 2;
        this.W = this.instance_create(70, 80, 'obj_writer');
        if ((global.tempflag?.[3] ?? 0) >= 1) {
          this.withInstances('obj_writer', (w) => w.instance_destroy());
        }
      } else if (this.text_timer > 0) {
        this.text_timer -= 1;
      } else {
        this.EVENT = 3;
        this.alarm[4] = 30;
        global.currentsong[0] = snd_init('AUDIO_DEFEAT.ogg');
        global.currentsong[1] = mus_loop(global.currentsong[0]);

        let voice = choose(0, 1);
        if (!scr_havechar(2)) {
          voice = 1;
        } else if (!scr_havechar(3)) {
          voice = 0;
        }

        if (scr_havechar(2) || scr_havechar(3)) {
          if (voice === 0) {
            scr_speaker('no_name');
            msgsetloc(0, '  Come on^1,&  that all you got!?/', 'DEVICE_FAILURE_slash_Step_0_gml_39_0');
            msgnextloc('  Kris^1,&  get up...!/%', 'DEVICE_FAILURE_slash_Step_0_gml_40_0');
            global.typer = 61;
            global.fc = 0;
          } else {
            scr_speaker('no_name');
            msgsetloc(0, '  This is not&  your fate...!/', 'DEVICE_FAILURE_slash_Step_0_gml_47_0');
            msgnextloc("  Please^1,&  don't give up!/%", 'DEVICE_FAILURE_slash_Step_0_gml_48_0');
            global.typer = 60;
            global.fc = 0;
          }
          const xx = global.lang === 'ja' ? 44 : 50;
          this.W = this.instance_create(xx, 150, 'obj_writer');
        }
      }
    }

    if (this.EVENT === 0) {
      this.EVENT = 1;
    }

    if (this.EVENT === 2 && !this.instance_exists('obj_writer')) {
      this.EVENT = 3;
      this.alarm[4] = 30;
      global.msg[0] = stringsetloc('\\M0 WILL YOU TRY AGAIN?', 'DEVICE_FAILURE_slash_Step_0_gml_28_0');
      if ((global.tempflag?.[3] ?? 0) >= 1) {
        global.msg[0] = stringsetloc('\\M0 WILL YOU PERSIST?', 'DEVICE_FAILURE_slash_Step_0_gml_32_0');
        this.alarm[4] = 15;
      }
      this.W = this.instance_create(langopt(40, 84), 80, 'obj_writer');
    }

    if (this.EVENT === 4 && (ch === 1 || !this.instance_exists('obj_writer'))) {
      this.choice = this.instance_create(100, 120, DEVICE_CHOICE);
      if (this.choice && ch > 1) {
        this.choice.NAME[0][0] = stringsetloc('CONTINUE', 'DEVICE_FAILURE_slash_Step_0_gml_103_0_b');
        this.choice.NAME[1][0] = stringsetloc('GIVE UP', 'DEVICE_FAILURE_slash_Step_0_gml_104_0');
        this.choice.NAMEX[0][0] = 80;
        this.choice.NAMEX[1][0] = 190;
        this.choice.NAMEY[0][0] = 180;
        this.choice.NAMEY[1][0] = 180;
        this.choice.XMAX = 1;
        this.choice.CURX = -1;
        this.choice.IDEALX = 190;
        this.choice.IDEALY = 180;
      }
      this.EVENT = 5;
    }

    if (this.EVENT === 5) {
      if (global.choice === 0) {
        this.withInstances('obj_writer', (w) => w.instance_destroy());
        this.EVENT = 6;
      } else if (global.choice === 1) {
        this.withInstances('obj_writer', (w) => w.instance_destroy());
        this.EVENT = 26;
      }
    }

    if (this.EVENT === 6) {
      snd_free_all();
      this.EVENT = 7;
      this.alarm[4] = 30;
      if (ch === 1) {
        global.flag[6] = 1;
        global.msg[0] = stringsetloc(' THEN, THE FUTURE& IS IN YOUR HANDS.', 'DEVICE_FAILURE_slash_Step_0_gml_68_0');
        this.W = this.instance_create(50, 80, 'obj_writer');
        if ((global.tempflag?.[3] ?? 0) >= 1) {
          this.withInstances('obj_writer', (w) => w.instance_destroy());
          this.alarm[4] = 1;
        }
      }
    }

    if (this.EVENT === 8) {
      this.WHITEFADE = 1;
      this.FADEUP = 0.01;
      this.EVENT = 9;
      this.alarm[4] = 120;
      if ((global.tempflag?.[3] ?? 0) >= 1) {
        this.FADEUP = 0.03;
        this.alarm[4] = 45;
      } else if (ch > 1) {
        snd_play('snd_dtrans_lw');
      }
      global.tempflag[3] = (global.tempflag[3] || 0) + 1;
    }

    if (this.EVENT === 10) {
      scr_windowcaption(stringsetloc('THE DARK', 'DEVICE_FAILURE_slash_Step_0_gml_172_0'));
      this.EVENT = 11;
      scr_tempload();
      return;
    }

    if (this.EVENT === 26) {
      snd_free_all();
      if (ch > 1) {
        this.withInstances('obj_gameoverbg', (bg) => bg.instance_destroy());
      }
      global.typer = 667;
      global.msg[0] = stringsetloc('\\M0 THEN THE WORLD^5 & WAS COVERED^5 & IN DARKNESS./%', 'DEVICE_FAILURE_slash_Step_0_gml_103_0');
      this.EVENT = 27;
      this.W = this.instance_create(60, 80, 'obj_writer');
    }

    if (this.EVENT === 27 && !this.instance_exists('obj_writer')) {
      global.currentsong[0] = snd_init('AUDIO_DARKNESS.ogg');
      global.currentsong[1] = mus_play(global.currentsong[0]);
      this.EVENT = 28;
      this.DARK_WAIT = 0;
    }

    if (this.EVENT === 28) {
      this.DARK_WAIT += 1;
      if (this.DARK_WAIT >= 2040) {
        ossafe_game_end();
        return;
      }
      if (!snd_is_playing(global.currentsong?.[1])) {
        ossafe_game_end();
        return;
      }
    }

    if (this.EVENT >= 0 && this.EVENT <= 4) {
      if (button2_h()) {
        this.withInstances('obj_writer', (w) => {
          if (w.pos < (w.length - 3)) {
            w.pos += 2;
          }
          if (w.specfade <= 0.9) {
            w.specfade -= 0.1;
          }
          if (w.rate <= 1) {
            w.rate = 1;
          }
        });
      }
    }
  }

  draw(renderer) {
    if (!renderer) return;
    if (this.FADEFACTOR > 0) {
      renderer.draw_set_alpha(this.FADEFACTOR);
      renderer.draw_set_color(this.WHITEFADE === 0 ? c_black : c_white);
      renderer.draw_rectangle(-10, -10, 999, 999, false);
      renderer.draw_set_alpha(1);
    }
    if (this.FADEUP > 0) {
      if (this.FADEFACTOR < 1) {
        this.FADEFACTOR += this.FADEUP;
      }
    }
  }
}

export function registerFailureObjects(instances = getRuntimeRefs().instances) {
  if (!instances || typeof instances.registerObjectClass !== 'function') return;
  registerGameOverObjects(instances);
  registerDialogueObjects(instances);
  if (!instances.resolveClass(DEVICE_CHOICE.objectName)) {
    instances.registerObjectClass(DEVICE_CHOICE.objectName, DEVICE_CHOICE);
  }
  if (!instances.resolveClass(DEVICE_FAILURE.objectName)) {
    instances.registerObjectClass(DEVICE_FAILURE.objectName, DEVICE_FAILURE);
  }
}

export default DEVICE_FAILURE;
