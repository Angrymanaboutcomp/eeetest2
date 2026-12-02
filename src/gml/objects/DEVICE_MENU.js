/**
 * Deltarune Chapter 2 `DEVICE_MENU` (Save File Select) + `obj_fadein`.
 * 1:1 port of:
 * - gml_Object_DEVICE_MENU_Create_0.gml
 * - gml_Object_DEVICE_MENU_Step_0.gml
 * - gml_Object_DEVICE_MENU_Draw_0.gml
 * - gml_Object_DEVICE_MENU_Alarm_0.gml
 * - gml_Object_DEVICE_MENU_Alarm_1.gml
 * - gml_Object_DEVICE_MENU_Other_15.gml
 * - gml_Object_obj_fadein_*.gml
 * Plus the browser "DELETE EVERYTHING" option below the menu row.
 */

import { GMObject } from '../../engine/Instance.js';
import {
  c_black,
  c_green,
  c_lime,
  c_ltgray,
  c_maroon,
  c_navy,
  c_red,
  c_white,
  c_yellow,
  fa_center,
  fa_left,
  fa_right,
  merge_color,
} from '../../engine/Renderer.js';
import { global, getRuntimeRefs, initDarkWorldTestParty } from '../globals.js';
import {
  camerax,
  cameray,
  getRoomWidth,
  getRoomHeight,
  room_goto,
  snd_play,
  string_hash_to_newline,
} from '../scripts/gml_helpers.js';
import {
  left_p,
  right_p,
  up_p,
  down_p,
  button1_p,
  button2_p,
} from '../scripts/scr_controls.js';
import {
  stringset,
  stringsetloc,
  stringsetsubloc,
  scr_84_set_draw_font,
  scr_change_language,
} from '../scripts/scr_lang.js';
import {
  snd_init,
  mus_loop,
  mus_loop_ext,
  snd_free_all,
} from '../scripts/scr_music.js';
import {
  ossafe_file_exists,
  ossafe_ini_open,
  ossafe_ini_close,
  ini_read_real,
  ini_read_string,
  ossafe_savedata_save,
  scr_ini_chapter,
  scr_timedisp,
  scr_get_file_summary,
  scr_copy_save,
  scr_erase_save,
  scr_delete_everything,
  scr_load,
  scr_tempsave,
} from '../scripts/scr_save.js';
import { obj_persistentfadein, registerDoorObjects } from './obj_door.js';

function scrKanaCheck(str) {
  const s = String(str ?? '');
  for (let i = 0; i < s.length; i += 1) {
    if (s.charCodeAt(i) >= 12352) return 1;
  }
  return 0;
}

function drawTextShadow(renderer, x, y, text) {
  const txt = string_hash_to_newline(text);
  const col = renderer.draw_get_color();
  renderer.draw_set_color(c_black);
  renderer.draw_text(x + 1, y + 1, txt);
  renderer.draw_set_color(col);
  renderer.draw_text(x, y, txt);
}

function drawTextShadowWidth(renderer, x, y, text, maxW) {
  const txt = string_hash_to_newline(text);
  const w = renderer.string_width(txt);
  const xscale = w >= maxW && w > 0 ? maxW / w : 1;
  const col = renderer.draw_get_color();
  renderer.draw_set_color(c_black);
  renderer.draw_text_transformed(x + 1, y + 1, txt, xscale, 1, 0);
  renderer.draw_set_color(col);
  renderer.draw_text_transformed(x, y, txt, xscale, 1, 0);
}

export class obj_fadein extends GMObject {
  static objectName = 'obj_fadein';

  create() {
    this.sprite_index = 'spr_pixel_white';
    this.image_blend = c_black;
    this.fadespeed = -0.08;
    this.image_alpha = 1;
    this.length = 10 + (getRoomWidth() / 4);
    this.height = 10 + (getRoomHeight() / 4);
    this.x = -20;
    this.y = -20;
    this.depth = -99999;
    this.persistent = false;
    this.visible = true;
  }

  drawGUI(renderer) {
    this.image_alpha += this.fadespeed;
    const alpha = Math.max(0, Math.min(1, Number(this.image_alpha) || 0));
    if (renderer && alpha > 0) {
      const prevColor = renderer.draw_get_color();
      const prevAlpha = renderer.draw_get_alpha();
      renderer.draw_set_color(this.image_blend ?? c_black);
      renderer.draw_set_alpha(alpha);
      const w = typeof renderer.display_get_gui_width === 'function' ? renderer.display_get_gui_width() : 640;
      const h = typeof renderer.display_get_gui_height === 'function' ? renderer.display_get_gui_height() : 480;
      renderer.draw_rectangle(-20, -20, w + 20, h + 20, false);
      renderer.draw_set_alpha(prevAlpha);
      renderer.draw_set_color(prevColor);
    }
    if (this.image_alpha <= 0) {
      this.instance_destroy();
    }
  }
}

export class DEVICE_MENU extends GMObject {
  static objectName = 'DEVICE_MENU';

  create() {
    registerDoorObjects(this._manager);
    if (this._manager && !this._manager.resolveClass('obj_fadein')) {
      this._manager.registerObjectClass('obj_fadein', obj_fadein);
    }

    this.TYPE = 1;
    this.SUBTYPE = 0;
    const ch = String(global.chapter || 2);
    if (ossafe_file_exists(`filech${ch}_3`) || ossafe_file_exists(`filech${ch}_4`) || ossafe_file_exists(`filech${ch}_5`)) {
      this.SUBTYPE = 1;
    }

    this.COMPLETEFILE_PREV = [
      ossafe_file_exists(`filech${(Number(global.chapter) || 2) - 1}_3`) ? 1 : 0,
      ossafe_file_exists(`filech${(Number(global.chapter) || 2) - 1}_4`) ? 1 : 0,
      ossafe_file_exists(`filech${(Number(global.chapter) || 2) - 1}_5`) ? 1 : 0,
    ];
    this.INCOMPLETEFILE_PREV = [
      ossafe_file_exists(`filech${(Number(global.chapter) || 2) - 1}_0`) ? 1 : 0,
      ossafe_file_exists(`filech${(Number(global.chapter) || 2) - 1}_1`) ? 1 : 0,
      ossafe_file_exists(`filech${(Number(global.chapter) || 2) - 1}_2`) ? 1 : 0,
    ];
    this.INCOMPLETE_LOAD = 0;

    if (this.TYPE === 0) {
      global.currentsong[0] = snd_init('AUDIO_DRONE.ogg');
      global.currentsong[1] = mus_loop(global.currentsong[0]);
    } else if (this.TYPE === 1) {
      this.instance_create(0, 0, obj_fadein);
      global.tempflag[10] = 1;
      if (typeof document !== 'undefined') {
        document.title = stringsetloc('DELTARUNE', 'DEVICE_MENU_slash_Create_0_gml_17_0');
      }
      snd_free_all();
      if (this.SUBTYPE === 0) {
        global.currentsong[0] = snd_init('menu.ogg');
      } else if (this.SUBTYPE >= 1) {
        global.currentsong[0] = snd_init('AUDIO_STORY.ogg');
        global.tempflag[39] = 1;
      }
      global.currentsong[1] = mus_loop_ext(global.currentsong[0], 1, 0.95);
    }

    this.BGMADE = 0;
    this.BG_ALPHA = 0;
    this.BG_SINER = 0;
    this.OBMADE = 0;
    this.OB_DEPTH = 0;
    this.obacktimer = 0;
    this.OBM = 0.5;
    this.COL_A = c_green;
    this.COL_B = c_lime;
    this.COL_PLUS = merge_color(c_lime, c_white, 0.5);
    this.jamod = 0;

    this.BGSINER = 0;
    this.BGMAGNITUDE = 6;
    this.ANIM_SINER = 0;
    this.ANIM_SINER_B = 0;
    this.TRUE_ANIM_SINER = 0;

    if (this.TYPE === 1) {
      this.COL_A = merge_color(c_ltgray, c_navy, 0.2);
      this.COL_B = c_white;
      this.COL_PLUS = merge_color(c_yellow, c_white, 0.5);
      this.BGMADE = 1;
      this.BG_ALPHA = 0;
      if (this.SUBTYPE === 0) {
        this.COL_A = merge_color(c_ltgray, c_maroon, 0.2);
        this.COL_B = c_white;
        this.COL_PLUS = merge_color(c_yellow, c_white, 0.4);
        this.BGMADE = 0;
      }
    }

    this.MENU_NO = 0;
    this.MENUCOORD = new Array(24).fill(0);
    this.XL = 210;
    this.YL = 40;
    this.YS = 5;
    this.HEARTX = 75;
    this.HEARTY = 110;
    this.HEARTXCUR = 75;
    this.HEARTYCUR = 75;
    this.MOVENOISE = 0;
    this.SELNOISE = 0;
    this.BACKNOISE = 0;
    this.DEATHNOISE = 0;
    this.STARTGAME = 0;
    this.REMMENU = 0;
    this.CANQUIT = 0;
    this.ONEBUFFER = 2;
    this.TWOBUFFER = 0;
    this.THREAT = 0;
    this.TEMPMESSAGE = ' ';
    this.TEMPCOMMENT = ' ';
    this.MESSAGETIMER = 0;
    this.version_text = global.version || '1.52';

    this.FILE = [0, 0, 0];
    this.NAME = ['', '', ''];
    this.TIME = [0, 0, 0];
    this.PLACE = ['', '', ''];
    this.LEVEL = [0, 0, 0];
    this.TIME_STRING = ['', '', ''];
    this.INITLANG = [0, 0, 0];
    this.COMPLETEFILE_PREV_NAME = ['', '', ''];
    this.COMPLETEFILE_PREV_TIME = [0, 0, 0];
    this.COMPLETEFILE_PREV_PLACE = ['', '', ''];
    this.COMPLETETIME_STRING = ['--:--', '--:--', '--:--'];
    this.INCOMPLETEFILE_PREV_NAME = ['', '', ''];
    this.INCOMPLETEFILE_PREV_TIME = [0, 0, 0];

    this._loadIniSummaries();

    let INITMENU = 0;
    if (ossafe_file_exists('dr.ini')) {
      if (this.FILE[0] === 0 && this.FILE[1] === 0 && this.FILE[2] === 0) {
        if (this.COMPLETEFILE_PREV[0] === 1 || this.COMPLETEFILE_PREV[1] === 1 || this.COMPLETEFILE_PREV[2] === 1) {
          INITMENU = 10;
        }
        if (this.INCOMPLETE_LOAD === 1) {
          INITMENU = 10;
        }
      }
    }

    this.MENU_NO = INITMENU;
    this.depth = 5;
    this.input_enabled = true;
    this._resettingEverything = false;
    this._resetTimer = 0;
  }

  _loadIniSummaries() {
    const ch = Number(global.chapter) || 2;
    for (let i = 0; i < 3; i += 1) {
      const summary = scr_get_file_summary(i, ch);
      this.FILE[i] = summary.exists ? 1 : 0;
      this.NAME[i] = summary.name;
      this.TIME[i] = summary.time;
      this.PLACE[i] = summary.place;
      this.LEVEL[i] = summary.level;
      this.TIME_STRING[i] = summary.timeString;
      this.INITLANG[i] = summary.initLang;
    }

    if (ossafe_file_exists('dr.ini')) {
      ossafe_ini_open('dr.ini');
      const cadd = this.INCOMPLETE_LOAD ? 0 : 3;
      for (let i = 0; i < 3; i += 1) {
        this.COMPLETEFILE_PREV_NAME[i] = stringsetloc('NO DATA', 'DEVICE_MENU_slash_Create_0_gml_182_0');
        this.COMPLETEFILE_PREV_TIME[i] = 0;
        this.COMPLETEFILE_PREV_PLACE[i] = stringsetloc('CHAPTER 1', 'DEVICE_MENU_slash_Create_0_gml_221_0');
        this.INCOMPLETEFILE_PREV_NAME[i] = stringsetloc('NO DATA', 'DEVICE_MENU_slash_Create_0_gml_185_0');
        this.INCOMPLETEFILE_PREV_TIME[i] = 0;
        let loadcompletion = 0;
        if (this.COMPLETEFILE_PREV[i] === 1 && this.INCOMPLETE_LOAD === 0) loadcompletion = 1;
        if (this.INCOMPLETEFILE_PREV[i] === 1 && this.INCOMPLETE_LOAD === 1) loadcompletion = 1;
        if (loadcompletion) {
          this.COMPLETEFILE_PREV_NAME[i] = ini_read_string(scr_ini_chapter(ch - 1, i + cadd), 'Name', '------');
          this.COMPLETEFILE_PREV_TIME[i] = ini_read_real(scr_ini_chapter(ch - 1, i + cadd), 'Time', 0);
          this.COMPLETEFILE_PREV_PLACE[i] = stringsetloc('CHAPTER 1', 'DEVICE_MENU_slash_Create_0_gml_237_0');
          this.COMPLETETIME_STRING[i] = scr_timedisp(this.COMPLETEFILE_PREV_TIME[i]);
        }
        if (this.INCOMPLETEFILE_PREV[i]) {
          this.INCOMPLETEFILE_PREV_NAME[i] = ini_read_string(scr_ini_chapter(ch - 1, i), 'Name', '------');
          this.INCOMPLETEFILE_PREV_TIME[i] = ini_read_real(scr_ini_chapter(ch - 1, i), 'Time', 0);
        }
      }
      ossafe_ini_close();
      ossafe_savedata_save();
    }
  }

  onAlarm(index) {
    if (index === 0) {
      this.input_enabled = true;
      this.TEMPCOMMENT = 'Chapter 2 is active.';
      this.MESSAGETIMER = 90;
    }
  }

  event_user(num) {
    if (num === 5) {
      const src = this.MENUCOORD[2];
      const dst = this.MENUCOORD[3];
      scr_copy_save(src, dst, global.chapter);
      const copied = scr_get_file_summary(dst, global.chapter);
      this.FILE[dst] = copied.exists ? 1 : 0;
      this.PLACE[dst] = copied.place;
      this.TIME[dst] = copied.time;
      this.NAME[dst] = copied.name;
      this.LEVEL[dst] = copied.level;
      this.INITLANG[dst] = copied.initLang;
      this.TIME_STRING[dst] = copied.timeString;
    }
  }

  step() {
    if (this._resettingEverything) {
      this._resetTimer += 1;
      if (this._resetTimer >= 24) {
        this._resettingEverything = false;
        room_goto('PLACE_MENU');
      }
      return;
    }

    if (!this.input_enabled) {
      return;
    }

    // Confirmation dialog for DELETE EVERYTHING (MENU_NO === 20)
    if (this.MENU_NO === 20) {
      if (left_p()) {
        if (this.MENUCOORD[20] === 1) {
          this.MENUCOORD[20] = 0;
          this.MOVENOISE = 1;
        }
      }
      if (right_p()) {
        if (this.MENUCOORD[20] === 0) {
          this.MENUCOORD[20] = 1;
          this.MOVENOISE = 1;
        }
      }
      if (button1_p() && this.ONEBUFFER < 0) {
        this.ONEBUFFER = 2;
        this.TWOBUFFER = 2;
        if (this.MENUCOORD[20] === 0) {
          snd_free_all();
          scr_delete_everything();
          snd_play('AUDIO_APPEARANCE');
          this.instance_create(0, 0, obj_fadein);
          this._resettingEverything = true;
          this._resetTimer = 0;
          this.input_enabled = false;
          return;
        }
        this.SELNOISE = 1;
        this.MENU_NO = 0;
      }
      if (button2_p() && this.TWOBUFFER < 0) {
        this.ONEBUFFER = 2;
        this.TWOBUFFER = 2;
        this.BACKNOISE = 1;
        this.MENU_NO = 0;
      }
      this.ONEBUFFER -= 1;
      this.TWOBUFFER -= 1;
      this._flushSounds();
      return;
    }

    if (this.MENU_NO === 1 || this.MENU_NO === 4 || this.MENU_NO === 6 || this.MENU_NO === 7 || this.MENU_NO === 11) {
      if (left_p()) {
        if (this.MENUCOORD[this.MENU_NO] === 1) {
          this.MENUCOORD[this.MENU_NO] = 0;
          this.MOVENOISE = 1;
        }
      }
      if (right_p()) {
        if (this.MENUCOORD[this.MENU_NO] === 0) {
          this.MENUCOORD[this.MENU_NO] = 1;
          this.MOVENOISE = 1;
        }
      }

      if (button1_p() && this.ONEBUFFER < 0) {
        this.ONEBUFFER = 2;
        this.TWOBUFFER = 2;
        this.SELNOISE = 1;

        if (this.MENUCOORD[this.MENU_NO] === 0) {
          if (this.MENU_NO === 1 || this.MENU_NO === 11) {
            let FILECHECK = 0;
            let FILESLOT = 0;
            if (this.MENU_NO === 1) {
              FILESLOT = this.MENUCOORD[0];
            }
            if (this.MENU_NO === 11) {
              FILESLOT = this.MENUCOORD[10];
            }
            if (this.MENU_NO === 1 && this.FILE[this.MENUCOORD[0]] === 1) {
              FILECHECK = 1;
            }
            if (this.MENU_NO === 11) {
              if (this.INCOMPLETE_LOAD) {
                FILECHECK = this.INCOMPLETEFILE_PREV[FILESLOT] === 1 ? 1 : -1;
              } else {
                FILECHECK = this.COMPLETEFILE_PREV[FILESLOT] === 1 ? 1 : -1;
              }
            }

            if (FILECHECK === 1) {
              global.filechoice = FILESLOT;
              snd_free_all();
              const f = this.instance_create(0, 0, obj_persistentfadein);
              if (f) {
                f.image_xscale = 1000;
                f.image_yscale = 1000;
              }
              if (this.MENU_NO === 1) {
                scr_load(FILESLOT);
                return;
              }
              if (this.MENU_NO === 11) {
                if (global.flag[914] === 0) {
                  global.flag[914] = (Number(global.chapter) || 2) - 1;
                }
                FILECHECK = -2;
                this.STARTGAME = 1;
              }
            }
            if (FILECHECK === 0) {
              global.filechoice = FILESLOT;
              const namer = this.instance_create(0, 0, 'DEVICE_NAMER');
              if (namer) {
                namer.REMMENU = this.MENU_NO;
              }
              this.REMMENU = this.MENU_NO;
              this.MENU_NO = -1;
            }
            if (FILECHECK === -1) {
              snd_play('snd_error');
            }
          }

          if (this.MENU_NO === 4) {
            let tempCommentIsInteresting = false;
            if (this.TYPE === 0) {
              this.TEMPCOMMENT = stringsetloc('IT CONFORMED TO THE REFLECTION.', 'DEVICE_MENU_slash_Step_0_gml_74_0');
              if (this.NAME[0] === this.NAME[1] && this.NAME[1] === this.NAME[2]) {
                if (this.TIME[0] === this.TIME[1] && this.TIME[1] === this.TIME[2]) {
                  if (this.PLACE[0] === this.PLACE[1] && this.PLACE[1] === this.PLACE[2]) {
                    tempCommentIsInteresting = true;
                    this.TEMPCOMMENT = stringsetloc('WHAT AN INTERESTING BEHAVIOR.', 'DEVICE_MENU_slash_Step_0_gml_77_0');
                  }
                }
              }
            }
            this.event_user(5);
            if (this.TYPE === 0) {
              if (this.NAME[0] === this.NAME[1] && this.NAME[1] === this.NAME[2]) {
                if (this.TIME[0] === this.TIME[1] && this.TIME[1] === this.TIME[2]) {
                  if (this.PLACE[0] === this.PLACE[1] && this.PLACE[1] === this.PLACE[2] && !tempCommentIsInteresting) {
                    this.TEMPCOMMENT = stringsetloc('PREPARATIONS ARE COMPLETE.', 'DEVICE_MENU_slash_Step_0_gml_86_0');
                  }
                }
              }
            }
            if (this.TYPE === 1) {
              this.TEMPCOMMENT = stringsetloc('Copy complete.', 'DEVICE_MENU_slash_Step_0_gml_91_0');
            }
            this.MESSAGETIMER = 90;
            this.SELNOISE = 0;
            this.DEATHNOISE = 1;
            this.MENU_NO = 0;
          }

          if (this.MENU_NO === 7) {
            const targetSlot = this.MENUCOORD[5];
            scr_erase_save(targetSlot, global.chapter);
            this.FILE[targetSlot] = 0;
            this.NAME[targetSlot] = stringsetloc('[EMPTY]', 'DEVICE_MENU_slash_Step_0_gml_105_0');
            this.TIME[targetSlot] = 0;
            this.PLACE[targetSlot] = '------------';
            this.LEVEL[targetSlot] = 0;
            this.TIME_STRING[targetSlot] = '--:--';
            this.TEMPCOMMENT = stringsetloc('IT WAS AS IF IT WAS NEVER THERE AT ALL.', 'DEVICE_MENU_slash_Step_0_gml_126_0');
            if (this.TYPE === 1) {
              this.TEMPCOMMENT = stringsetloc('Erase complete.', 'DEVICE_MENU_slash_Step_0_gml_127_0');
            }
            this.MESSAGETIMER = 90;
            this.SELNOISE = 0;
            this.DEATHNOISE = 1;
            this.MENU_NO = 0;
          }

          if (this.MENU_NO === 6) {
            this.THREAT += 1;
            this.MENU_NO = 7;
            this.MENUCOORD[7] = 0;
          }
        }

        if (this.MENU_NO >= 0 && this.MENUCOORD[this.MENU_NO] === 1) {
          if (this.MENU_NO === 4 && this.TYPE === 0) {
            this.TEMPCOMMENT = stringsetloc('IT RETAINED ITS ORIGINAL SHAPE.', 'DEVICE_MENU_slash_Step_0_gml_149_0');
            this.MESSAGETIMER = 90;
          }
          if ((this.MENU_NO === 6 || this.MENU_NO === 7) && this.TYPE === 0) {
            this.TEMPCOMMENT = stringsetloc('THEN IT WAS SPARED.', 'DEVICE_MENU_slash_Step_0_gml_156_0');
            if (this.THREAT >= 10) {
              this.TEMPCOMMENT = stringsetloc('VERY INTERESTING.', 'DEVICE_MENU_slash_Step_0_gml_159_0');
              this.THREAT = 0;
            }
            this.MESSAGETIMER = 90;
          }
          this.MENU_NO = this.MENU_NO === 11 ? 10 : 0;
        }
      }

      if (button2_p() && this.TWOBUFFER < 0) {
        this.ONEBUFFER = 1;
        this.TWOBUFFER = 1;
        if (this.MENU_NO !== 0) {
          this.BACKNOISE = 1;
        }
        if (this.MENU_NO === 1) {
          this.MENU_NO = 0;
        } else if (this.MENU_NO === 4) {
          this.MENU_NO = 2;
        } else if (this.MENU_NO === 6 || this.MENU_NO === 7) {
          this.MENU_NO = 5;
        } else if (this.MENU_NO === 11) {
          this.MENU_NO = 10;
        }
      }
    }

    if (this.MENU_NO === 2 || this.MENU_NO === 3 || this.MENU_NO === 5) {
      if (down_p()) {
        if (this.MENUCOORD[this.MENU_NO] < 3) {
          this.MENUCOORD[this.MENU_NO] += 1;
          this.MOVENOISE = 1;
        }
      }
      if (up_p()) {
        if (this.MENUCOORD[this.MENU_NO] > 0) {
          this.MENUCOORD[this.MENU_NO] -= 1;
          this.MOVENOISE = 1;
        }
      }

      if (button1_p() && this.ONEBUFFER < 0) {
        if (this.MENUCOORD[this.MENU_NO] < 3) {
          if (this.MENU_NO === 3) {
            if (this.MENUCOORD[2] !== this.MENUCOORD[3]) {
              if (this.FILE[this.MENUCOORD[this.MENU_NO]] === 1) {
                this.TWOBUFFER = 2;
                this.ONEBUFFER = 2;
                this.SELNOISE = 1;
                this.MENUCOORD[4] = 0;
                this.MENU_NO = 4;
              } else {
                this.TEMPCOMMENT = stringsetloc('THE DIVISION IS COMPLETE.', 'DEVICE_MENU_slash_Step_0_gml_225_0');
                this.MESSAGETIMER = 90;
                if (this.TYPE === 1) {
                  this.TEMPCOMMENT = stringsetloc('Copy complete.', 'DEVICE_MENU_slash_Step_0_gml_227_0');
                }
                this.DEATHNOISE = 1;
                this.MENU_NO = 0;
                this.ONEBUFFER = 2;
                this.TWOBUFFER = 2;
                this.event_user(5);
              }
            } else {
              this.TEMPCOMMENT = stringsetloc('IT IS IMMUNE TO ITS OWN IMAGE.', 'DEVICE_MENU_slash_Step_0_gml_238_0');
              if (this.TYPE === 1) {
                this.TEMPCOMMENT = stringsetloc("You can't copy there.", 'DEVICE_MENU_slash_Step_0_gml_239_0');
              }
              this.MESSAGETIMER = 90;
              this.TWOBUFFER = 2;
              this.ONEBUFFER = 2;
              this.BACKNOISE = 1;
            }
          }

          if (this.MENU_NO === 2) {
            if (this.FILE[this.MENUCOORD[this.MENU_NO]] === 1) {
              this.TWOBUFFER = 2;
              this.ONEBUFFER = 2;
              this.SELNOISE = 1;
              this.MENUCOORD[3] = 0;
              this.MENU_NO = 3;
            } else {
              this.TEMPCOMMENT = stringsetloc('IT IS BARREN AND CANNOT BE COPIED.', 'DEVICE_MENU_slash_Step_0_gml_261_0');
              if (this.FILE[0] === 0 && this.FILE[1] === 0 && this.FILE[2] === 0) {
                this.TEMPCOMMENT = stringsetloc('BUT THERE WAS NOTHING LEFT TO COPY.', 'DEVICE_MENU_slash_Step_0_gml_264_0');
              }
              if (this.TYPE === 1) {
                this.TEMPCOMMENT = stringsetloc("It can't be copied.", 'DEVICE_MENU_slash_Step_0_gml_266_0');
              }
              this.MESSAGETIMER = 90;
              this.BACKNOISE = 1;
              this.TWOBUFFER = 2;
              this.ONEBUFFER = 2;
            }
          }

          if (this.MENU_NO === 5) {
            if (this.FILE[this.MENUCOORD[this.MENU_NO]] === 1) {
              this.TWOBUFFER = 2;
              this.ONEBUFFER = 2;
              this.SELNOISE = 1;
              this.MENUCOORD[6] = 0;
              this.MENU_NO = 6;
            } else {
              this.TEMPCOMMENT = stringsetloc('BUT IT WAS ALREADY GONE.', 'DEVICE_MENU_slash_Step_0_gml_289_0');
              if (this.FILE[0] === 0 && this.FILE[1] === 0 && this.FILE[2] === 0) {
                this.TEMPCOMMENT = stringsetloc('BUT THERE WAS NOTHING LEFT TO ERASE.', 'DEVICE_MENU_slash_Step_0_gml_292_0');
              }
              if (this.TYPE === 1) {
                this.TEMPCOMMENT = stringsetloc("There's nothing to erase.", 'DEVICE_MENU_slash_Step_0_gml_294_0');
              }
              this.MESSAGETIMER = 90;
              this.TWOBUFFER = 2;
              this.ONEBUFFER = 2;
              this.BACKNOISE = 1;
            }
          }
        }

        if (this.MENUCOORD[this.MENU_NO] === 3) {
          this.TWOBUFFER = 2;
          this.ONEBUFFER = 2;
          this.SELNOISE = 1;
          this.MENU_NO = 0;
        }
      }

      if (button2_p() && this.TWOBUFFER < 0) {
        this.TWOBUFFER = 2;
        this.ONEBUFFER = 2;
        this.BACKNOISE = 1;
        if (this.MENU_NO === 2 || this.MENU_NO === 5) {
          this.MENU_NO = 0;
        }
        if (this.MENU_NO === 3) {
          this.MENU_NO = 2;
        }
      }
    }

    if (this.MENU_NO === 10) {
      const M = this.MENU_NO;
      if (down_p() && this.MENUCOORD[M] < 3) {
        this.MENUCOORD[M] += 1;
        this.MOVENOISE = 1;
      }
      if (up_p() && this.MENUCOORD[M] > 0) {
        this.MENUCOORD[M] -= 1;
        this.MOVENOISE = 1;
      }

      if (button1_p() && this.ONEBUFFER < 0) {
        this.MESSAGETIMER = -1;
        if (this.MENUCOORD[M] <= 2) {
          let FILECHECK = 1;
          if (this.INCOMPLETE_LOAD === 0 && this.COMPLETEFILE_PREV[this.MENUCOORD[M]] !== 1) {
            FILECHECK = 0;
          }
          if (this.INCOMPLETE_LOAD === 1 && this.INCOMPLETEFILE_PREV[this.MENUCOORD[M]] !== 1) {
            FILECHECK = 0;
          }
          if (FILECHECK) {
            this.MENUCOORD[M + 1] = 0;
            this.ONEBUFFER = 1;
            this.TWOBUFFER = 1;
            this.MENU_NO = M + 1;
            this.SELNOISE = 1;
          } else {
            this.ONEBUFFER = 4;
            snd_play('snd_error');
          }
        }
        if (this.MENUCOORD[M] === 3) {
          this.TWOBUFFER = 2;
          this.ONEBUFFER = 2;
          this.SELNOISE = 1;
          this.MENU_NO = 0;
        }
      }

      if (button2_p() && this.TWOBUFFER < 0) {
        this.TWOBUFFER = 2;
        this.ONEBUFFER = 2;
        this.BACKNOISE = 1;
        this.MENU_NO = 0;
      }
    }

    if (this.MENU_NO === 0) {
      const M = 0;
      if (down_p()) {
        if (this.MENUCOORD[M] < 3) {
          this.MENUCOORD[M] += 1;
          this.MOVENOISE = 1;
        } else if (this.MENUCOORD[M] === 3) {
          this.MENUCOORD[M] = 5;
          this.MOVENOISE = 1;
        } else if (this.MENUCOORD[M] === 4) {
          this.MENUCOORD[M] = 6;
          this.MOVENOISE = 1;
        } else if (this.MENUCOORD[M] === 7) {
          this.MENUCOORD[M] = this.CANQUIT === 1 ? 8 : 9;
          this.MOVENOISE = 1;
        } else if (this.MENUCOORD[M] === 5 || this.MENUCOORD[M] === 6 || this.MENUCOORD[M] === 8) {
          this.MENUCOORD[M] = 9;
          this.MOVENOISE = 1;
        }
      }

      if (up_p()) {
        if (this.MENUCOORD[M] > 0) {
          if (this.MENUCOORD[M] < 3) {
            this.MENUCOORD[M] -= 1;
          } else if (this.MENUCOORD[M] === 3 || this.MENUCOORD[M] === 4 || this.MENUCOORD[M] === 7) {
            this.MENUCOORD[M] = 2;
          } else if (this.MENUCOORD[M] === 5 || this.MENUCOORD[M] === 6) {
            this.MENUCOORD[M] -= 2;
          } else if (this.MENUCOORD[M] === 8) {
            this.MENUCOORD[M] = 7;
          } else if (this.MENUCOORD[M] === 9) {
            this.MENUCOORD[M] = 5;
          }
          this.MOVENOISE = 1;
        }
      }

      if (right_p()) {
        if (this.MENUCOORD[M] >= 3 && this.MENUCOORD[M] < 7) {
          this.MOVENOISE = 1;
          if (this.MENUCOORD[M] === 4) {
            this.MENUCOORD[M] = 7;
          } else if (this.MENUCOORD[M] === 6 && this.CANQUIT === 1) {
            this.MENUCOORD[M] = 8;
          } else {
            this.MENUCOORD[M] += 1;
          }
        }
      }

      if (left_p()) {
        if (this.MENUCOORD[M] >= 4 && this.MENUCOORD[M] !== 5 && this.MENUCOORD[M] !== 9) {
          if (this.MENUCOORD[M] === 7) {
            this.MENUCOORD[M] = 4;
          } else if (this.MENUCOORD[M] === 8) {
            this.MENUCOORD[M] = 6;
          } else {
            this.MENUCOORD[M] -= 1;
          }
          this.MOVENOISE = 1;
        }
      }

      if (button1_p() && this.ONEBUFFER < 0) {
        this.MESSAGETIMER = -1;
        if (this.MENUCOORD[M] <= 2) {
          this.MENUCOORD[M + 1] = 0;
          this.ONEBUFFER = 1;
          this.TWOBUFFER = 1;
          this.MENU_NO = M + 1;
          this.SELNOISE = 1;
        } else if (this.MENUCOORD[M] === 3) {
          this.MENUCOORD[2] = 0;
          this.ONEBUFFER = 1;
          this.TWOBUFFER = 1;
          this.MENU_NO = 2;
          this.SELNOISE = 1;
        } else if (this.MENUCOORD[M] === 4) {
          this.MENUCOORD[5] = 0;
          this.ONEBUFFER = 1;
          this.TWOBUFFER = 1;
          this.MENU_NO = 5;
          this.SELNOISE = 1;
        } else if (this.MENUCOORD[M] === 5) {
          this.MENUCOORD[10] = 0;
          this.ONEBUFFER = 1;
          this.TWOBUFFER = 1;
          this.MENU_NO = 10;
          this.SELNOISE = 1;
        } else if (this.MENUCOORD[M] === 6) {
          this.SELNOISE = 1;
          scr_change_language().then(() => {
            this._loadIniSummaries();
          }).catch(() => {});
        } else if (this.MENUCOORD[M] === 7) {
          this.SELNOISE = 1;
          this.TEMPCOMMENT = 'Chapter 2 is active.';
          this.MESSAGETIMER = 90;
        } else if (this.MENUCOORD[M] === 8 && this.CANQUIT) {
          this.SELNOISE = 1;
        } else if (this.MENUCOORD[M] === 9) {
          this.SELNOISE = 1;
          this.ONEBUFFER = 2;
          this.TWOBUFFER = 2;
          this.MENUCOORD[20] = 1;
          this.MENU_NO = 20;
        }
      }

      if (button2_p() && this.TWOBUFFER < 0) {
        this.ONEBUFFER = 1;
        this.TWOBUFFER = 1;
        this.BACKNOISE = 1;
      }
    }

    if (this.OBMADE === 1) {
      this.OB_DEPTH += 1;
      this.obacktimer += this.OBM;
      if (this.obacktimer >= 20) {
        const DV = this.instance_create(0, 0, 'DEVICE_OBACK_4');
        if (DV) {
          DV.depth = 5 + this.OB_DEPTH;
          DV.OBSPEED = 0.01 * this.OBM;
        }
        if (this.OB_DEPTH >= 60000) {
          this.OB_DEPTH = 0;
        }
        this.obacktimer = 0;
      }
    }

    this._flushSounds();
    this.ONEBUFFER -= 1;
    this.TWOBUFFER -= 1;

    if (this.STARTGAME === 1) {
      const ch1ContinueFlag = global.flag?.[914] ?? 0;
      initDarkWorldTestParty(global);
      if (ch1ContinueFlag !== 0) {
        global.flag[914] = ch1ContinueFlag;
      }
      scr_tempsave({
        roomName: 'rm_white_test',
        playerX: 340,
        playerY: 210,
        playerFacing: 0,
      });
      snd_free_all();
      room_goto('rm_white_test');
    }
  }

  _flushSounds() {
    if (this.MOVENOISE === 1) {
      snd_play('snd_menumove');
      this.MOVENOISE = 0;
    }
    if (this.SELNOISE === 1) {
      snd_play('snd_select');
      this.SELNOISE = 0;
    }
    if (this.BACKNOISE === 1) {
      snd_play('snd_swing');
      this.BACKNOISE = 0;
    }
    if (this.DEATHNOISE === 1) {
      snd_play('AUDIO_APPEARANCE');
      this.DEATHNOISE = 0;
    }
  }

  draw(renderer) {
    if (!renderer) return;

    scr_84_set_draw_font(renderer, 'main');

    if (this.TYPE === 1 && this.SUBTYPE === 0) {
      const glowAlpha = 0.03 + (Math.sin(this.BG_SINER / 20) * 0.04);
      renderer.draw_sprite_ext('spr_giantdarkdoor', 1, 43, 48, 2, 2, 0, c_white, glowAlpha);
      renderer.draw_sprite_ext('spr_giantdarkdoor', 1, 47, 48, 2, 2, 0, c_white, glowAlpha);
      renderer.draw_sprite_ext('spr_giantdarkdoor', 1, 43, 52, 2, 2, 0, c_white, glowAlpha);
      renderer.draw_sprite_ext('spr_giantdarkdoor', 1, 47, 52, 2, 2, 0, c_white, glowAlpha);
      renderer.draw_sprite_ext('spr_giantdarkdoor', 1, 45, 50, 2, 2, 0, c_white, 0.25);
      this.BG_SINER += 1;
    }

    if (this.BGMADE === 1 && this.SUBTYPE === 1) {
      this.ANIM_SINER += 1;
      this.ANIM_SINER_B += 1;
      this.BG_SINER += 1;
      if (this.BG_ALPHA < 0.5) {
        this.BG_ALPHA += (0.04 - (this.BG_ALPHA / 14));
      }
      if (this.BG_ALPHA > 0.5) {
        this.BG_ALPHA = 0.5;
      }

      const waveHeight = 240;
      const waveWidth = 320;
      if (renderer.getSpriteInfo('IMAGE_MENU')) {
        for (let i = 0; i < (waveHeight - 50); i += 1) {
          const waveMinus = this.BGMAGNITUDE * (i / waveHeight) * 1.3;
          const waveMag = waveMinus > this.BGMAGNITUDE ? 0 : (this.BGMAGNITUDE - waveMinus);
          const waveOff = Math.sin((i / 8) + (this.BG_SINER / 30)) * waveMag;
          const waveY = (-10 + i) - (this.BG_ALPHA * 20);
          renderer.draw_background_part_ext('IMAGE_MENU', 0, i, waveWidth, 1, waveOff, waveY, 1, 1, this.image_blend, this.BG_ALPHA * 0.8);
          renderer.draw_background_part_ext('IMAGE_MENU', 0, i, waveWidth, 1, -waveOff, waveY, 1, 1, this.image_blend, this.BG_ALPHA * 0.8);
        }
      }

      const tSinerAdd = (Math.sin(this.ANIM_SINER_B / 10) * 0.6) - 0.25;
      if (tSinerAdd >= 0) {
        this.TRUE_ANIM_SINER += tSinerAdd;
      }

      if (renderer.getSpriteInfo('IMAGE_MENU_ANIMATION')) {
        const animY = ((10 - (this.BG_ALPHA * 20)) + waveHeight) - 70;
        renderer.draw_sprite_ext('IMAGE_MENU_ANIMATION', this.ANIM_SINER / 12, 0, animY, 1, 1, 0, this.image_blend, this.BG_ALPHA * 0.46);
        renderer.draw_sprite_ext('IMAGE_MENU_ANIMATION', (this.ANIM_SINER / 12) + 0.4, 0, animY, 1, 1, 0, this.image_blend, this.BG_ALPHA * 0.56);
        renderer.draw_sprite_ext('IMAGE_MENU_ANIMATION', (this.ANIM_SINER / 12) + 0.8, 0, animY, 1, 1, 0, this.image_blend, this.BG_ALPHA * 0.7);
      }
    }

    let PREV_MENU = this.MENU_NO;
    if (this.MENU_NO === 1) PREV_MENU = 0;
    if (this.MENU_NO === 4) PREV_MENU = 3;
    if (this.MENU_NO === 6 || this.MENU_NO === 7) PREV_MENU = 5;
    if (this.MENU_NO === 11) PREV_MENU = 10;

    if (this.MENU_NO >= 0) {
      for (let i = 0; i < 3; i += 1) {
        let CONT_THIS = 0;
        if (this.MENUCOORD[0] === i && this.MENU_NO === 1) CONT_THIS = 1;
        if (this.MENUCOORD[3] === i && this.MENU_NO === 4) CONT_THIS = 4;
        if (this.MENUCOORD[5] === i && this.MENU_NO === 6) CONT_THIS = 6;
        if (this.MENUCOORD[5] === i && this.MENU_NO === 7) CONT_THIS = 7;
        if (this.MENUCOORD[10] === i && this.MENU_NO === 11) CONT_THIS = 11;

        const BOX_X1 = 55;
        const BOX_Y1 = 55 + ((this.YL + this.YS) * i);
        const BOX_X2 = 55 + this.XL;
        const BOX_Y2 = (55 + ((this.YL + this.YS) * i) + this.YL) - 1;

        renderer.draw_sprite_ext('spr_pxwhite', 0, BOX_X1, BOX_Y1, this.XL, this.YL, 0, c_black, 0.5);

        renderer.draw_set_color(this.COL_A);
        if (this.MENU_NO < 20 && this.MENUCOORD[PREV_MENU] === i) {
          renderer.draw_set_color(this.COL_B);
        }
        if ((this.MENU_NO === 3 || this.MENU_NO === 4) && this.MENUCOORD[2] === i) {
          renderer.draw_set_color(this.COL_PLUS);
        }
        if (this.MENU_NO === 7 && this.MENUCOORD[5] === i) {
          renderer.draw_set_color(c_red);
        }

        if (this.TYPE === 1) {
          const col = renderer.draw_get_color();
          const alf = renderer.draw_get_alpha();
          renderer.draw_sprite_ext('spr_pxwhite', 0, BOX_X1 - 2, BOX_Y1 - 2, (BOX_X2 - BOX_X1) + 4, 2, 0, col, alf);
          renderer.draw_sprite_ext('spr_pxwhite', 0, BOX_X1 - 2, BOX_Y2, (BOX_X2 - BOX_X1) + 4, 2, 0, col, alf);
          renderer.draw_sprite_ext('spr_pxwhite', 0, BOX_X1 - 2, BOX_Y1 - 2, 2, (BOX_Y2 - BOX_Y1) + 4, 0, col, alf);
          renderer.draw_sprite_ext('spr_pxwhite', 0, BOX_X2, BOX_Y1 - 2, 2, (BOX_Y2 - BOX_Y1) + 4, 0, col, alf);
        }

        if (CONT_THIS < 4 || CONT_THIS === 11) {
          let NOWNAME = this.NAME[i];
          let NOWTIME = this.TIME_STRING[i];
          if (this.MENU_NO === 10 || this.MENU_NO === 11) {
            let filefound = 0;
            if (this.INCOMPLETE_LOAD === 0 && this.COMPLETEFILE_PREV[i] === 1) filefound = 1;
            if (this.INCOMPLETE_LOAD === 1 && this.INCOMPLETEFILE_PREV[i] === 1) filefound = 1;
            if (filefound) {
              NOWNAME = this.COMPLETEFILE_PREV_NAME[i];
              NOWTIME = this.COMPLETETIME_STRING[i];
            } else if (this.INCOMPLETE_LOAD) {
              NOWNAME = stringsetloc('FILE not found.', 'DEVICE_MENU_slash_Draw_0_gml_130_0');
            } else {
              NOWNAME = stringsetloc('Completion FILE not found.', 'DEVICE_MENU_slash_Draw_0_gml_125_0');
              NOWTIME = ' ';
            }
          }

          if ((global.lang || 'en') === 'en') {
            renderer.draw_set_font(scrKanaCheck(NOWNAME) ? 'fnt_ja_main' : 'fnt_main');
          } else {
            renderer.draw_set_font('fnt_ja_main');
          }
          drawTextShadow(renderer, BOX_X1 + 25, BOX_Y1 + 5, NOWNAME);
          scr_84_set_draw_font(renderer, 'main');
          renderer.draw_set_halign(fa_right);
          drawTextShadow(renderer, BOX_X1 + 180, BOX_Y1 + 5, NOWTIME);
          renderer.draw_set_halign(fa_left);
        }

        if (CONT_THIS >= 1) {
          let SELTEXT_A = '';
          let SELTEXT_B = '';
          let SELTEXT_C = ' ';
          if (this.TYPE === 0) {
            if (this.MENU_NO === 1) {
              SELTEXT_C = stringsetloc(' ', 'DEVICE_MENU_slash_Draw_0_gml_115_0');
              SELTEXT_A = stringsetloc('CONTINUE', 'DEVICE_MENU_slash_Draw_0_gml_116_0');
              SELTEXT_B = stringsetloc('BACK', 'DEVICE_MENU_slash_Draw_0_gml_116_1');
              if (this.FILE[this.MENUCOORD[0]] === 0) {
                SELTEXT_A = stringsetloc('BEGIN', 'DEVICE_MENU_slash_Draw_0_gml_117_0');
                SELTEXT_B = stringsetloc('BACK', 'DEVICE_MENU_slash_Draw_0_gml_117_1');
              }
            } else if (this.MENU_NO === 4) {
              SELTEXT_A = stringsetloc('OVERWRITE', 'DEVICE_MENU_slash_Draw_0_gml_119_0');
              SELTEXT_B = stringsetloc('DO NOT', 'DEVICE_MENU_slash_Draw_0_gml_119_1');
              SELTEXT_C = stringsetloc('IT WILL BE SUBSUMED.', 'DEVICE_MENU_slash_Draw_0_gml_119_2');
            } else if (this.MENU_NO === 6) {
              SELTEXT_A = stringsetloc('YES', 'DEVICE_MENU_slash_Draw_0_gml_120_0');
              SELTEXT_B = stringsetloc('NO', 'DEVICE_MENU_slash_Draw_0_gml_120_1');
              SELTEXT_C = stringsetloc('TRULY ERASE IT?', 'DEVICE_MENU_slash_Draw_0_gml_120_2');
            } else if (this.MENU_NO === 7) {
              SELTEXT_A = stringsetloc('ERASE', 'DEVICE_MENU_slash_Draw_0_gml_121_0');
              SELTEXT_B = stringsetloc('DO NOT', 'DEVICE_MENU_slash_Draw_0_gml_121_1');
              SELTEXT_C = stringsetloc('THEN IT WILL BE DESTROYED.', 'DEVICE_MENU_slash_Draw_0_gml_121_2');
            }
          } else {
            if (this.MENU_NO === 1) {
              SELTEXT_C = stringsetloc(' ', 'DEVICE_MENU_slash_Draw_0_gml_127_0');
              SELTEXT_A = stringsetloc('Continue', 'DEVICE_MENU_slash_Draw_0_gml_128_0');
              SELTEXT_B = stringsetloc('Back', 'DEVICE_MENU_slash_Draw_0_gml_128_1');
              if (this.FILE[this.MENUCOORD[0]] === 0) {
                SELTEXT_A = stringsetloc('Start', 'DEVICE_MENU_slash_Draw_0_gml_129_0');
                SELTEXT_B = stringsetloc('Back', 'DEVICE_MENU_slash_Draw_0_gml_129_1');
              }
            } else if (this.MENU_NO === 4) {
              SELTEXT_A = stringsetloc('Yes', 'DEVICE_MENU_slash_Draw_0_gml_131_0');
              SELTEXT_B = stringsetloc('No', 'DEVICE_MENU_slash_Draw_0_gml_131_1');
              SELTEXT_C = stringsetloc('Copy over this file?', 'DEVICE_MENU_slash_Draw_0_gml_131_2');
            } else if (this.MENU_NO === 6) {
              SELTEXT_A = stringsetloc('Yes', 'DEVICE_MENU_slash_Draw_0_gml_132_0');
              SELTEXT_B = stringsetloc('No', 'DEVICE_MENU_slash_Draw_0_gml_132_1');
              SELTEXT_C = stringsetloc('Erase this file?', 'DEVICE_MENU_slash_Draw_0_gml_132_2');
            } else if (this.MENU_NO === 7) {
              SELTEXT_A = stringsetloc('Yes!', 'DEVICE_MENU_slash_Draw_0_gml_133_0');
              SELTEXT_B = stringsetloc('No!', 'DEVICE_MENU_slash_Draw_0_gml_133_1');
              SELTEXT_C = stringsetloc('Really erase it?', 'DEVICE_MENU_slash_Draw_0_gml_133_2');
            } else if (this.MENU_NO === 11) {
              SELTEXT_A = stringsetloc('Start', 'DEVICE_MENU_slash_Draw_0_gml_164_0');
              SELTEXT_B = stringsetloc('Back', 'DEVICE_MENU_slash_Draw_0_gml_165_0');
              SELTEXT_C = stringsetloc(' ', 'DEVICE_MENU_slash_Draw_0_gml_166_0');
            }
          }

          renderer.draw_set_color(this.MENU_NO === 7 ? c_red : this.COL_B);
          drawTextShadow(renderer, BOX_X1 + 25, BOX_Y1 + 5, SELTEXT_C);

          renderer.draw_set_color(this.COL_A);
          if (this.MENUCOORD[this.MENU_NO] === 0) {
            renderer.draw_set_color(this.COL_B);
            this.HEARTX = 75;
            this.HEARTY = 81 + ((this.YL + this.YS) * this.MENUCOORD[PREV_MENU]);
          }
          drawTextShadow(renderer, BOX_X1 + 35, BOX_Y1 + 22, SELTEXT_A);

          renderer.draw_set_color(this.COL_A);
          if (this.MENUCOORD[this.MENU_NO] === 1) {
            renderer.draw_set_color(this.COL_B);
            this.HEARTX = 165;
            this.HEARTY = 81 + ((this.YL + this.YS) * this.MENUCOORD[PREV_MENU]);
          }
          drawTextShadow(renderer, BOX_X1 + 125, BOX_Y1 + 22, SELTEXT_B);
        } else {
          let NOWPLACE = this.PLACE[i];
          if (this.MENU_NO === 10 || this.MENU_NO === 11) {
            if (this.COMPLETEFILE_PREV[i] === 1) {
              NOWPLACE = stringsetloc('Your Room [Chapter 1 END]', 'DEVICE_MENU_slash_Draw_0_gml_194_0');
            } else {
              NOWPLACE = stringsetloc('[Made on seeing credits.]', 'DEVICE_MENU_slash_Draw_0_gml_195_0');
            }
            if (this.INCOMPLETE_LOAD) {
              NOWPLACE = this.COMPLETEFILE_PREV_PLACE[i];
            }
          }
          drawTextShadowWidth(renderer, BOX_X1 + 25, BOX_Y1 + 22, NOWPLACE, 180);
        }
      }

      if (this.MENU_NO === 0 || this.MENU_NO === 2 || this.MENU_NO === 3 || this.MENU_NO === 5 || this.MENU_NO === 10) {
        const mc = this.MENUCOORD[this.MENU_NO];
        if (mc >= 0 && mc <= 2) {
          this.HEARTX = 65;
          this.HEARTY = 72 + ((this.YL + this.YS) * mc);
        } else if (mc === 3) {
          this.HEARTX = 40 - this.jamod;
          this.HEARTY = 193;
        } else if (mc === 4) {
          this.HEARTX = 125;
          this.HEARTY = 193;
        } else if (mc === 5) {
          this.HEARTX = 40 - this.jamod;
          this.HEARTY = 209;
        } else if (mc === 6) {
          this.HEARTX = 125;
          this.HEARTY = 209;
        } else if (mc === 7) {
          this.HEARTX = 190;
          this.HEARTY = 193;
        } else if (mc === 8) {
          this.HEARTX = 190;
          this.HEARTY = 209;
        } else if (mc === 9) {
          this.HEARTX = 40 - this.jamod;
          this.HEARTY = 225;
        }
      }

      if (this.MENU_NO >= 2 && this.MENU_NO < 20) {
        let CANCELTEXT = stringsetloc('CANCEL', 'DEVICE_MENU_slash_Draw_0_gml_189_0');
        if (this.TYPE === 1) {
          CANCELTEXT = stringsetloc('Cancel', 'DEVICE_MENU_slash_Draw_0_gml_190_0');
        }
        if (this.MENU_NO === 10 || this.MENU_NO === 11) {
          CANCELTEXT = stringsetloc("Don't Use Chapter 1 FILE", 'DEVICE_MENU_slash_Draw_0_gml_242_0');
        }
        renderer.draw_set_color(this.MENUCOORD[PREV_MENU] === 3 ? this.COL_B : this.COL_A);
        drawTextShadow(renderer, 55, 190, CANCELTEXT);
      }

      if (this.MENU_NO === 0 || this.MENU_NO === 1) {
        this.jamod = global.lang === 'ja' ? 10 : 0;
        let COPYTEXT = stringsetloc('COPY', 'DEVICE_MENU_slash_Draw_0_gml_199_0');
        let ERASETEXT = stringsetloc('ERASE', 'DEVICE_MENU_slash_Draw_0_gml_200_0');
        const CH1TEXT = stringsetloc('Ch 1 Files', 'DEVICE_MENU_slash_Draw_0_gml_253_0');
        const CHSELECTTEXT = stringsetloc('Chapter Select', 'DEVICE_MENU_slash_Draw_0_gml_284_0');
        const QUITTEXT = stringsetloc('End Program', 'DEVICE_MENU_slash_Draw_0_gml_285_0');
        const LANGUAGETEXT = (global.lang || 'en') === 'en' ? stringset('日本語') : stringset('English');
        if (this.TYPE === 1) {
          COPYTEXT = stringsetloc('Copy', 'DEVICE_MENU_slash_Draw_0_gml_201_0');
          ERASETEXT = stringsetloc('Erase', 'DEVICE_MENU_slash_Draw_0_gml_201_1');
        }

        renderer.draw_set_color(this.MENUCOORD[0] === 3 ? this.COL_B : this.COL_A);
        drawTextShadow(renderer, 54 - this.jamod, 188, COPYTEXT);

        renderer.draw_set_color(this.MENUCOORD[0] === 4 ? this.COL_B : this.COL_A);
        drawTextShadow(renderer, 140, 188, ERASETEXT);

        renderer.draw_set_color(this.MENUCOORD[0] === 5 ? this.COL_B : this.COL_A);
        drawTextShadow(renderer, 54 - this.jamod, 204, CH1TEXT);

        renderer.draw_set_color(this.MENUCOORD[0] === 7 ? this.COL_B : this.COL_A);
        drawTextShadow(renderer, 204, 188, CHSELECTTEXT);

        if (this.CANQUIT) {
          renderer.draw_set_color(this.MENUCOORD[0] === 8 ? this.COL_B : this.COL_A);
          drawTextShadow(renderer, 204, 204, QUITTEXT);
        }

        renderer.draw_set_font((global.lang || 'en') === 'en' ? 'fnt_ja_main' : 'fnt_main');
        renderer.draw_set_color(this.MENUCOORD[0] === 6 ? this.COL_B : this.COL_A);
        const languagex = (global.lang || 'en') === 'en' ? 136 : 140;
        drawTextShadow(renderer, languagex, 204, LANGUAGETEXT);
        scr_84_set_draw_font(renderer, 'main');

        // DELETE EVERYTHING button cleanly below the bottom menu row
        const deleteSelected = this.MENU_NO === 0 && this.MENUCOORD[0] === 9;
        renderer.draw_set_color(deleteSelected ? c_red : merge_color(this.COL_A, c_maroon, 0.35));
        drawTextShadow(renderer, 54 - this.jamod, 220, 'DELETE EVERYTHING');
      }

      // Confirmation modal for DELETE EVERYTHING (MENU_NO === 20)
      if (this.MENU_NO === 20) {
        const mx1 = 44;
        const my1 = 84;
        const mw = 232;
        const mh = 76;
        const mx2 = mx1 + mw;
        const my2 = my1 + mh;

        renderer.draw_sprite_ext('spr_pxwhite', 0, mx1, my1, mw, mh, 0, c_black, 0.92);
        renderer.draw_sprite_ext('spr_pxwhite', 0, mx1 - 2, my1 - 2, mw + 4, 2, 0, c_red, 1);
        renderer.draw_sprite_ext('spr_pxwhite', 0, mx1 - 2, my2, mw + 4, 2, 0, c_red, 1);
        renderer.draw_sprite_ext('spr_pxwhite', 0, mx1 - 2, my1 - 2, 2, mh + 4, 0, c_red, 1);
        renderer.draw_sprite_ext('spr_pxwhite', 0, mx2, my1 - 2, 2, mh + 4, 0, c_red, 1);

        scr_84_set_draw_font(renderer, 'main');
        renderer.draw_set_halign(fa_center);
        renderer.draw_set_color(c_red);
        drawTextShadow(renderer, 160, my1 + 10, 'DELETE EVERYTHING?');
        renderer.draw_set_color(c_white);
        drawTextShadow(renderer, 160, my1 + 28, 'ALL DATA WILL BE ERASED.');
        renderer.draw_set_halign(fa_left);

        const yesSelected = this.MENUCOORD[20] === 0;
        const noSelected = this.MENUCOORD[20] === 1;
        renderer.draw_set_color(yesSelected ? c_red : this.COL_A);
        drawTextShadow(renderer, 100, my1 + 52, 'YES');
        renderer.draw_set_color(noSelected ? c_yellow : this.COL_A);
        drawTextShadow(renderer, 198, my1 + 52, 'NO');

        this.HEARTX = yesSelected ? 84 : 182;
        this.HEARTY = my1 + 56;
      }

      renderer.draw_set_font('fnt_main');
      if (this.TYPE === 1) {
        renderer.draw_set_alpha(0.4);
        renderer.draw_set_color(c_white);
        renderer.draw_text_transformed(195, 230, `DELTARUNE ${this.version_text} (C) Toby Fox 2018-2026 `, 0.5, 0.5, 0);
      } else {
        renderer.draw_set_color(this.COL_A);
        renderer.draw_text_transformed(248, 230, this.version_text, 0.5, 0.5, 0);
        renderer.draw_set_color(c_white);
      }
      scr_84_set_draw_font(renderer, 'main');
      renderer.draw_set_alpha(1);

      if (this.MESSAGETIMER <= 0) {
        if (this.TYPE === 0) {
          if (this.MENU_NO === 0 || this.MENU_NO === 1) this.TEMPCOMMENT = stringsetloc(' ', 'DEVICE_MENU_slash_Draw_0_gml_215_0');
          if (this.MENU_NO === 2) this.TEMPCOMMENT = stringsetloc('CHOOSE THE ONE TO COPY.', 'DEVICE_MENU_slash_Draw_0_gml_216_0');
          if (this.MENU_NO === 3) this.TEMPCOMMENT = stringsetloc('CHOOSE THE TARGET FOR THE REFLECTION.', 'DEVICE_MENU_slash_Draw_0_gml_217_0');
          if (this.MENU_NO === 4) this.TEMPCOMMENT = stringsetloc('IT WILL BE SUBSUMED.', 'DEVICE_MENU_slash_Draw_0_gml_218_0');
          if (this.MENU_NO === 5 || this.MENU_NO === 6 || this.MENU_NO === 7) this.TEMPCOMMENT = stringsetloc('SELECT THE ONE TO ERASE.', 'DEVICE_MENU_slash_Draw_0_gml_219_0');
        } else {
          if (this.MENU_NO === 0 || this.MENU_NO === 1) this.TEMPCOMMENT = stringsetloc('Please select a file.', 'DEVICE_MENU_slash_Draw_0_gml_223_0');
          if (this.MENU_NO === 2) this.TEMPCOMMENT = stringsetloc('Choose a file to copy.', 'DEVICE_MENU_slash_Draw_0_gml_224_0');
          if (this.MENU_NO === 3) this.TEMPCOMMENT = stringsetloc('Choose a file to copy to.', 'DEVICE_MENU_slash_Draw_0_gml_225_0');
          if (this.MENU_NO === 4) this.TEMPCOMMENT = stringsetloc('The file will be overwritten.', 'DEVICE_MENU_slash_Draw_0_gml_226_0');
          if (this.MENU_NO === 5 || this.MENU_NO === 6 || this.MENU_NO === 7) this.TEMPCOMMENT = stringsetloc('Choose a file to erase.', 'DEVICE_MENU_slash_Draw_0_gml_227_0');
          if (this.MENU_NO === 10) this.TEMPCOMMENT = stringsetloc("Start Chapter 2 from Chapter 1's FILE.", 'DEVICE_MENU_slash_Draw_0_gml_291_0');
          if (this.MENU_NO === 11) this.TEMPCOMMENT = stringsetsubloc('This will start Chapter 2 in FILE Slot ~1.', this.MENUCOORD[10] + 1, 'DEVICE_MENU_slash_Draw_0_gml_292_0');
          if (this.MENU_NO === 20) this.TEMPCOMMENT = 'Erase all save files and settings?';
        }
      }

      renderer.draw_set_color(this.MENU_NO === 20 ? c_red : this.COL_B);
      if (global.lang === 'ja') {
        renderer.draw_set_halign(fa_center);
        drawTextShadow(renderer, camerax() + 160, 30, this.TEMPCOMMENT);
        renderer.draw_set_halign(fa_left);
      } else {
        drawTextShadow(renderer, 40, 30, this.TEMPCOMMENT);
      }
      this.MESSAGETIMER -= 1;
    }

    if (Math.abs(this.HEARTX - this.HEARTXCUR) <= 2) this.HEARTXCUR = this.HEARTX;
    if (Math.abs(this.HEARTY - this.HEARTYCUR) <= 2) this.HEARTYCUR = this.HEARTY;
    this.HEARTXCUR += (this.HEARTX - this.HEARTXCUR) / 2;
    this.HEARTYCUR += (this.HEARTY - this.HEARTYCUR) / 2;

    if (this.MENU_NO >= 0) {
      renderer.draw_sprite('spr_heartsmall', 0, this.HEARTXCUR, this.HEARTYCUR);
    }

    renderer.draw_set_font('fnt_main');
    renderer.draw_set_color(c_white);
    drawTextShadow(renderer, camerax() + 8, cameray() + 4, `CHAPTER ${global.chapter}`);
    scr_84_set_draw_font(renderer, 'main');
  }
}

export function registerDeviceObjects(instances) {
  if (!instances || typeof instances.registerObjectClass !== 'function') return;
  const classes = [
    obj_fadein,
    DEVICE_MENU,
  ];
  for (const cls of classes) {
    if (!instances.resolveClass(cls.objectName)) {
      instances.registerObjectClass(cls.objectName, cls);
    }
  }
}

export default DEVICE_MENU;
