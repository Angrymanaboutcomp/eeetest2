/**
 * Deltarune Chapter 2 Save Menu (`obj_savemenu`).
 * 1:1 port of:
 * - gml_Object_obj_savemenu_Create_0.gml
 * - gml_Object_obj_savemenu_Step_0.gml
 * - gml_Object_obj_savemenu_Draw_0.gml
 */

import { GMObject } from '../../engine/Instance.js';
import {
  c_black,
  c_gray,
  c_white,
  c_yellow,
  fa_center,
  fa_left,
  fa_right,
} from '../../engine/Renderer.js';
import { global, getRuntimeRefs } from '../globals.js';
import {
  camerax,
  cameray,
  clamp,
  hexcolor,
  snd_play,
  string_hash_to_newline,
} from '../scripts/gml_helpers.js';
import {
  button1_p,
  button2_p,
  down_p,
  left_p,
  right_p,
  scr_controls,
  up_p,
} from '../scripts/scr_controls.js';
import {
  scr_84_set_draw_font,
  stringsetloc,
  stringsetsubloc,
} from '../scripts/scr_lang.js';
import { scr_darkbox, scr_darkbox_black } from '../scripts/scr_darkmenu_ui.js';
import {
  _getCurrentRoomName,
  ini_read_real,
  ini_read_string,
  ossafe_file_exists,
  ossafe_ini_close,
  ossafe_ini_open,
  scr_get_id_by_room_index,
  scr_get_valid_room,
  scr_ini_chapter,
  scr_roomname,
  scr_save,
  scr_timedisp,
} from '../scripts/scr_save.js';

function scr_kana_check(str) {
  const s = String(str ?? '');
  for (let i = 0; i < s.length; i += 1) {
    if (s.charCodeAt(i) >= 12352) return true;
  }
  return false;
}

function draw_text_width(renderer, x, y, text, maxWidth) {
  let xscale = 1;
  const w = renderer.string_width(text);
  if (w >= maxWidth && w > 0) {
    xscale = maxWidth / w;
  }
  renderer.draw_text_transformed(x, y, text, xscale, 1, 0);
}

const DIM_GRAY = hexcolor('#444444');

export class obj_savemenu extends GMObject {
  static objectName = 'obj_savemenu';

  create() {
    this.depth = -1000;
    this.persistent = false;
    this.visible = true;

    this.cur_jewel = 0;
    this.saved = 0;
    this.xcoord = 0;
    this.ycoord = 0;
    this.ini_ex = 0;
    this.buffer = 3;
    this.name = stringsetloc('Kris', 'obj_savemenu_slash_Create_0_gml_8_0');
    this.level = 1;
    this.love = 1;
    this.time = 0;
    this.roome = 0;
    this.endme = 0;
    this.menuno = 0;
    this.mpos = clamp(Number(global.filechoice) || 0, 0, 2);
    this.overwrite = 0;
    this.overcoord = 0;
    this.init = 0;
    this.type = 0;

    // Note: type=1 in Ch2 shows Storage/Recruits (obj_fusionmenu); keep type=0 unless fusionmenu is present
    if ((Number(global.chapter) || 2) >= 2 && global.darkzone === 1 && (Number(global.plot) || 0) >= 12) {
      if (this._manager?.resolveClass?.('obj_fusionmenu')) {
        this.type = 1;
      }
    }

    this.haverecruited = 1;
    this.recruitsubtype = 1;

    const currentRoomName = _getCurrentRoomName();
    global.currentroom = scr_get_id_by_room_index(currentRoomName);
    global.interact = 1;

    this.d = (Number(global.darkzone) || 0) + 1;
    this.minutes = Math.floor(this.time / 1800);
    let sec = Math.round(((this.time / 1800) - this.minutes) * 60);
    if (sec === 60) sec = 59;
    this.seconds = sec < 10 ? `0${sec}` : String(sec);

    if (this.d === 2) {
      this.heartsprite = 'spr_heart';
    } else {
      this.heartsprite = 'spr_heartsmall';
      this.name = stringsetloc('Kris', 'obj_savemenu_slash_Create_0_gml_75_0');
    }

    this.name_current = global.truename || 'Kris';
    this.love_current = global.llv ?? 1;
    this.room_current = scr_roomname(currentRoomName);
    this.level_current = global.lv ?? 1;
    this.time_current = Number(global.time) || 0;

    this._refreshSlotSummaries(currentRoomName);
  }

  _refreshSlotSummaries(currentRoomName) {
    const ch = Number(global.chapter) || 2;
    this.name_file = ['Kris', 'Kris', 'Kris'];
    this.level_file = [0, 0, 0];
    this.love_file = [1, 1, 1];
    this.time_file = [0, 0, 0];
    this.roome_file = [0, 0, 0];
    this.ini_ex_file = [0, 0, 0];

    const hasIni = ossafe_file_exists('dr.ini');
    for (let i = 0; i < 3; i += 1) {
      const slotExists = ossafe_file_exists(`filech${ch}_${i}`);
      if (hasIni && slotExists) {
        this.ini_ex_file[i] = 1;
        ossafe_ini_open('dr.ini');
        this.name_file[i] = ini_read_string(
          scr_ini_chapter(ch, i),
          'Name',
          stringsetloc('Kris', 'obj_savemenu_slash_Create_0_gml_8_0'),
        );
        this.level_file[i] = ini_read_real(scr_ini_chapter(ch, i), 'Level', 1);
        this.love_file[i] = ini_read_real(scr_ini_chapter(ch, i), 'Love', 1);
        this.time_file[i] = ini_read_real(scr_ini_chapter(ch, i), 'Time', 0);
        const roomId = ini_read_real(
          scr_ini_chapter(ch, i),
          'Room',
          scr_get_id_by_room_index(currentRoomName),
        );
        this.roome_file[i] = scr_get_valid_room(ch, roomId);
        ossafe_ini_close();
      }
    }
  }

  _closeMenu() {
    global.interact = 0;
    this.withInstances('obj_mainchara', (mc) => {
      mc.onebuffer = 3;
    });
    this.instance_destroy();
  }

  _commitSaveToSlot(slot) {
    this.menuno = 2;
    global.filechoice = slot;
    snd_play('snd_save');
    scr_save(slot);
    this.saved = 1;
    this.xcoord = 2;
    this.buffer = 3;
    if (this.d === 2) {
      this.name = global.truename || 'Kris';
      this.love = global.llv ?? 1;
    }
    const currentRoomName = _getCurrentRoomName();
    this.room_current = scr_roomname(currentRoomName);
    this.level = global.lv ?? 1;
    this.time = Number(global.time) || 0;
    this.minutes = Math.floor(this.time / 1800);
    let sec = Math.round(((this.time / 1800) - this.minutes) * 60);
    if (sec === 60) sec = 59;
    this.seconds = sec < 10 ? `0${sec}` : String(sec);
    this._refreshSlotSummaries(currentRoomName);
  }

  step() {
    scr_controls();
    this.buffer -= 1;

    if (this.menuno === 0) {
      if (this.xcoord === 2 && this.buffer < 0) {
        if (button1_p()) {
          this.xcoord = 99;
          this.endme = 1;
        }
      }
      if (this.xcoord < 2) {
        if (left_p() || right_p()) {
          this.xcoord = this.xcoord === 1 ? 0 : 1;
        }
      }
      if (this.type === 1) {
        if (up_p() || down_p()) {
          this.ycoord = this.ycoord === 1 ? 0 : 1;
        }
      }
      if (this.xcoord === 0 && this.ycoord === 0 && this.buffer < 0) {
        if (button1_p()) {
          this.menuno = 1;
          this.buffer = 3;
          snd_play('snd_select');
          return;
        }
      }
      if (button1_p() && this.xcoord === 1 && this.ycoord === 0 && this.buffer < 0) {
        this.endme = 1;
      }
      if (button2_p() && this.buffer < 0 && this.endme === 0) {
        this.endme = 1;
      }
      if (this.endme === 1) {
        this._closeMenu();
      }
      return;
    }

    if (this.menuno === 1) {
      if (this.overwrite === 0) {
        if (down_p()) {
          this.mpos += 1;
        }
        if (up_p()) {
          this.mpos -= 1;
        }
        this.mpos = clamp(this.mpos, 0, 3);

        if (button1_p() && this.buffer < 0) {
          if (this.mpos === 3) {
            this.menuno = 0;
            this.buffer = 3;
            this.mpos = clamp(Number(global.filechoice) || 0, 0, 2);
            snd_play('snd_select');
          } else if (this.level_file[this.mpos] !== 0 && this.mpos !== Number(global.filechoice)) {
            this.overwrite = 0.5;
            this.buffer = 3;
            this.overcoord = 0;
          } else {
            this._commitSaveToSlot(this.mpos);
          }
        } else if (button2_p() && this.buffer < 0) {
          this.menuno = 0;
          this.buffer = 3;
          this.mpos = clamp(Number(global.filechoice) || 0, 0, 2);
          snd_play('snd_select');
        }
      } else if (this.overwrite === 1) {
        if (left_p() || right_p()) {
          this.overcoord = 1 - this.overcoord;
        }
        if (button1_p() && this.buffer < 0) {
          if (this.overcoord === 0) {
            this._commitSaveToSlot(this.mpos);
          } else {
            this.overwrite = 0;
            this.buffer = 3;
            this.saved = 0;
          }
        } else if (button2_p() && this.buffer < 0) {
          this.overwrite = 0;
          this.buffer = 3;
          this.saved = 0;
        }
      }

      if (this.overwrite === 0.5) {
        this.overwrite = 1;
      }
      return;
    }

    if (this.menuno === 2) {
      if ((button1_p() || button2_p()) && this.buffer < 0) {
        this._closeMenu();
      }
    }
  }

  draw(renderer) {
    if (!renderer) return;

    const xx = camerax();
    const yy = cameray();
    const d = this.d;
    const ch = Number(global.chapter) || 2;
    const currentRoomName = _getCurrentRoomName();

    if (this.saved === 0) {
      this.time_current = Number(global.time) || 0;
    }

    scr_84_set_draw_font(renderer, 'main');
    if (d === 2) {
      scr_84_set_draw_font(renderer, 'mainbig');
    }

    if (this.menuno === 0) {
      if (d === 1) {
        renderer.draw_set_color(c_white);
        renderer.draw_rectangle(50 + xx, 49 + yy, 269 + xx, 135 + yy, false);
        renderer.draw_set_color(c_black);
        renderer.draw_rectangle((53 * d) + xx, (52 * d) + yy, (266 * d) + xx, (132 * d) + yy, false);
      } else {
        scr_darkbox(((54 * d) + xx) - 16, (49 * d) + yy, (265 * d) + xx + 16, (135 * d) + yy + (this.type * 45), this, renderer);
        renderer.draw_set_color(c_black);
        renderer.draw_rectangle(((64 * d) + xx) - 16, (59 * d) + yy, (255 * d) + xx + 16, (125 * d) + yy + (this.type * 45), false);
      }

      renderer.draw_set_color(this.xcoord === 2 ? c_yellow : c_white);
      renderer.draw_set_halign(fa_left);

      if (!scr_kana_check(this.name_current)) {
        renderer.draw_text((60 * d) + xx, (60 * d) + yy, string_hash_to_newline(this.name_current));
      } else {
        renderer.draw_set_font('fnt_ja_mainbig');
        renderer.draw_text((60 * d) + xx, (60 * d) + yy, string_hash_to_newline(this.name_current));
        if (global.lang !== 'ja') {
          renderer.draw_set_font('fnt_mainbig');
        }
      }

      renderer.draw_set_halign(fa_right);
      renderer.draw_text(
        (200 * d) + xx,
        (60 * d) + yy,
        string_hash_to_newline(stringsetsubloc('LV ~1', ch, 'obj_savemenu_slash_Draw_0_gml_34_0')),
      );
      renderer.draw_text((261 * d) + xx, (60 * d) + yy, scr_timedisp(this.time_current));

      renderer.draw_set_halign(fa_center);
      draw_text_width(
        renderer,
        (160 * d) + xx,
        (85 * d) + yy,
        string_hash_to_newline(scr_roomname(currentRoomName)),
        360,
      );
      renderer.draw_set_halign(fa_left);

      if (this.xcoord < 2) {
        renderer.draw_sprite(
          this.heartsprite,
          0,
          xx + (71 * d) + (this.xcoord * 90 * d),
          yy + (114 * d) + (this.ycoord * 42),
        );
        renderer.draw_text(
          xx + (85 * d),
          yy + (110 * d),
          string_hash_to_newline(stringsetloc('Save', 'obj_savemenu_slash_Draw_0_gml_47_0')),
        );
        renderer.draw_text(
          xx + (175 * d),
          yy + (110 * d),
          string_hash_to_newline(stringsetloc('Return', 'obj_savemenu_slash_Draw_0_gml_48_0')),
        );
        if (this.type === 1) {
          renderer.draw_text(
            xx + (85 * d),
            yy + (130 * d),
            stringsetloc('Storage', 'obj_savemenu_slash_Draw_0_gml_52_0_b'),
          );
          if (!this.haverecruited) {
            renderer.draw_set_color(c_gray);
          }
          renderer.draw_text(
            xx + (175 * d),
            yy + (130 * d),
            stringsetloc('Recruits', 'obj_savemenu_slash_Draw_0_gml_54_0'),
          );
        }
      } else {
        renderer.draw_text(
          xx + (85 * d),
          yy + (110 * d),
          string_hash_to_newline(stringsetloc('File saved.', 'obj_savemenu_slash_Draw_0_gml_52_0')),
        );
      }
      return;
    }

    if (this.menuno === 1) {
      if (this.overwrite === 0) {
        renderer.draw_set_color(c_black);
        renderer.draw_set_alpha(0.8);
        renderer.draw_rectangle(xx - 10, yy - 10, xx + 640 + 10, yy + 480 + 10, false);
        renderer.draw_set_alpha(1);
      }

      const yoff = 0;
      const mx = 60;
      let my = 12 + yoff;
      let mwidth = 520;
      let mheight = 105;
      scr_darkbox_black(xx + mx, yy + my, xx + mx + mwidth, yy + my + mheight, this, renderer);

      mwidth = 520;
      mheight = 321;
      my = 124 + yoff;
      scr_darkbox_black(xx + mx, yy + my, xx + mx + mwidth, yy + my + mheight, this, renderer);

      for (let i = 0; i < 3; i += 1) {
        renderer.draw_sprite_ext(
          'spr_textbox_top',
          0,
          xx + mx + 14,
          yy + 208 + (84 * i) + yoff,
          mwidth * 0.948,
          2,
          0,
          c_white,
          1,
        );
      }

      renderer.draw_set_color(c_white);
      renderer.draw_set_halign(fa_center);
      renderer.draw_text(xx + 320, yy + 32 + yoff, this.name_current);
      renderer.draw_set_halign(fa_left);
      renderer.draw_text(
        xx + mx + 40,
        yy + 32 + yoff,
        string_hash_to_newline(stringsetsubloc('LV ~1', ch, 'obj_savemenu_slash_Draw_0_gml_34_0')),
      );
      renderer.draw_set_halign(fa_right);
      renderer.draw_text(xx + mx + 483, yy + 32 + yoff, scr_timedisp(this.time_current));
      renderer.draw_set_halign(fa_center);
      renderer.draw_text(xx + 320, yy + 64 + yoff, this.room_current);
      renderer.draw_set_halign(fa_left);

      const newfile = stringsetloc('New File', 'obj_savemenu_slash_Draw_0_gml_115_0');
      const mspace = 84;
      for (let i = 0; i < 3; i += 1) {
        renderer.draw_set_color(this.mpos === i ? c_yellow : c_white);
        if (this.level_file[i] !== 0) {
          renderer.draw_set_halign(fa_left);
          renderer.draw_text(
            xx + mx + 40 + 24,
            yy + my + 20 + (i * mspace),
            string_hash_to_newline(stringsetsubloc('LV ~1', ch, 'obj_savemenu_slash_Draw_0_gml_34_0')),
          );
          renderer.draw_set_halign(fa_right);
          renderer.draw_text(xx + mx + 483, yy + my + 20 + (i * mspace), scr_timedisp(this.time_file[i]));
          renderer.draw_set_halign(fa_center);
          renderer.draw_text(xx + 320, yy + my + 52 + (i * mspace), scr_roomname(this.roome_file[i]));
          if (!scr_kana_check(this.name_file[i])) {
            renderer.draw_text(xx + 320, yy + my + 20 + (i * mspace), this.name_file[i]);
          } else {
            renderer.draw_set_font('fnt_ja_mainbig');
            renderer.draw_text(xx + 320, yy + my + 20 + (i * mspace), this.name_file[i]);
            if (global.lang !== 'ja') {
              renderer.draw_set_font('fnt_mainbig');
            }
          }
          renderer.draw_set_halign(fa_left);
          renderer.draw_set_color(c_white);
        } else {
          renderer.draw_set_halign(fa_center);
          renderer.draw_text(xx + 320, yy + my + 36 + (i * mspace), newfile);
          renderer.draw_set_halign(fa_left);
          renderer.draw_set_color(c_white);
        }
      }

      renderer.draw_set_halign(fa_center);
      renderer.draw_set_color(this.mpos === 3 ? c_yellow : c_white);
      const returntxt = stringsetloc('Return', 'obj_savemenu_slash_Draw_0_gml_48_0');
      renderer.draw_text(xx + 320, yy + my + 270, string_hash_to_newline(returntxt));
      renderer.draw_set_halign(fa_left);
      renderer.draw_set_color(c_white);

      if (this.overwrite === 0) {
        if (this.mpos < 3) {
          if (this.level_file[this.mpos] !== 0) {
            renderer.draw_sprite(
              this.heartsprite,
              0,
              xx + mx + 32,
              (yy + my + (mspace * this.mpos) + 62) - 34,
            );
          } else {
            renderer.draw_sprite(
              this.heartsprite,
              0,
              (xx + 320) - (renderer.string_width(newfile) / 2) - 32,
              yy + my + 36 + (this.mpos * mspace) + (renderer.string_height(newfile) / 4),
            );
          }
        } else {
          renderer.draw_sprite(
            this.heartsprite,
            0,
            (xx + 320) - renderer.string_width(returntxt),
            yy + my + 270 + (renderer.string_height(returntxt) / 4),
          );
        }
      }

      if (this.overwrite === 1) {
        renderer.draw_set_color(c_black);
        renderer.draw_set_alpha(0.8);
        renderer.draw_rectangle(xx - 10, yy - 10, xx + 640 + 10, yy + 480 + 10, false);
        renderer.draw_set_alpha(1);
        this.saved = 2;

        scr_darkbox_black(xx + 10, yy + 100, (xx + 640) - 10, (yy + 480) - 100, this, renderer);
        const overwritetext = stringsetsubloc('Overwrite Slot ~1?', this.mpos + 1, 'obj_savemenu_slash_Draw_0_gml_215_0');
        renderer.draw_set_color(c_white);
        renderer.draw_set_halign(fa_center);
        renderer.draw_text(xx + 320, (((yy + 120) - 4) + 19) - 12, string_hash_to_newline(overwritetext));

        // Current data preview (yellow)
        renderer.draw_set_color(c_yellow);
        const currentSpace = 70;
        const horzspace = 80;
        renderer.draw_set_halign(fa_left);
        renderer.draw_text(
          xx + horzspace,
          ((15 + yy + 180) - 30) + currentSpace,
          string_hash_to_newline(stringsetsubloc('LV ~1', ch, 'obj_savemenu_slash_Draw_0_gml_34_0')),
        );
        renderer.draw_set_halign(fa_right);
        renderer.draw_text((xx + 640) - horzspace, ((15 + yy + 180) - 30) + currentSpace, scr_timedisp(this.time_current));
        renderer.draw_set_halign(fa_center);
        renderer.draw_text(xx + 320, 15 + yy + 180 + currentSpace, this.room_current);
        if (scr_kana_check(this.name_current)) {
          renderer.draw_set_font('fnt_ja_mainbig');
        }
        renderer.draw_text(xx + 320, ((15 + yy + 180) - 30) + currentSpace, this.name_current);
        if (global.lang === 'en') {
          renderer.draw_set_font('fnt_mainbig');
        }

        // Existing slot preview (white)
        renderer.draw_set_color(c_white);
        renderer.draw_set_halign(fa_left);
        renderer.draw_text(
          xx + horzspace,
          (15 + yy + 180) - 30,
          string_hash_to_newline(stringsetsubloc('LV ~1', ch, 'obj_savemenu_slash_Draw_0_gml_34_0')),
        );
        renderer.draw_set_halign(fa_right);
        renderer.draw_text((xx + 640) - horzspace, (15 + yy + 180) - 30, scr_timedisp(this.time_file[this.mpos]));
        renderer.draw_set_halign(fa_center);
        renderer.draw_text(xx + 320, 15 + yy + 180, scr_roomname(this.roome_file[this.mpos]));
        if (scr_kana_check(this.name_file[this.mpos])) {
          renderer.draw_set_font('fnt_ja_mainbig');
        }
        renderer.draw_text(xx + 320, (15 + yy + 180) - 30, this.name_file[this.mpos]);
        if (global.lang === 'en') {
          renderer.draw_set_font('fnt_mainbig');
        }
        renderer.draw_set_halign(fa_left);

        const savetxt = stringsetloc('Save', 'obj_savemenu_slash_Draw_0_gml_47_0');
        const returntxt2 = stringsetloc('Return', 'obj_savemenu_slash_Draw_0_gml_48_0');
        renderer.draw_set_color(this.overcoord === 0 ? c_yellow : c_white);
        renderer.draw_text(xx + 170, yy + 300 + 24, string_hash_to_newline(savetxt));
        renderer.draw_set_color(this.overcoord === 1 ? c_yellow : c_white);
        renderer.draw_text(xx + 350, yy + 300 + 24, string_hash_to_newline(returntxt2));
        renderer.draw_set_color(c_white);

        if (this.overcoord === 0) {
          renderer.draw_sprite(
            this.heartsprite,
            0,
            ((xx + 170) - 32) + 4,
            yy + 300 + 24 + (renderer.string_height(savetxt) / 4),
          );
        } else {
          renderer.draw_sprite(
            this.heartsprite,
            0,
            ((xx + 350) - 32) + 4,
            yy + 300 + 24 + (renderer.string_height(returntxt2) / 4),
          );
        }
      }
      return;
    }

    if (this.menuno === 2) {
      renderer.draw_set_color(c_black);
      renderer.draw_set_alpha(0.8);
      renderer.draw_rectangle(xx - 10, yy - 10, xx + 640 + 10, yy + 480 + 10, false);
      renderer.draw_set_alpha(1);

      const yoff = 0;
      const mx = 60;
      let my = 12 + yoff;
      const mwidth = 520;
      let mheight = 105;
      scr_darkbox_black(xx + mx, yy + my, xx + mx + mwidth, yy + my + mheight, this, renderer);

      mheight = 273;
      my = 124 + yoff;
      scr_darkbox_black(xx + mx, yy + my, xx + mx + mwidth, yy + my + mheight, this, renderer);

      for (let i = 0; i < 2; i += 1) {
        renderer.draw_sprite_ext(
          'spr_textbox_top',
          0,
          xx + mx + 14,
          yy + 208 + (84 * i) + yoff,
          mwidth * 0.948,
          2,
          0,
          c_white,
          1,
        );
      }

      renderer.draw_set_color(c_yellow);
      renderer.draw_set_halign(fa_center);
      renderer.draw_text(xx + 320, yy + 32 + yoff, this.name_current);
      renderer.draw_set_halign(fa_left);
      renderer.draw_text(
        xx + mx + 40,
        yy + 32 + yoff,
        string_hash_to_newline(stringsetsubloc('LV ~1', ch, 'obj_savemenu_slash_Draw_0_gml_34_0')),
      );
      renderer.draw_set_halign(fa_right);
      renderer.draw_text(xx + mx + 483, yy + 32 + yoff, scr_timedisp(this.time_current));
      renderer.draw_set_halign(fa_center);
      renderer.draw_text(xx + 320, yy + 64 + yoff, this.room_current);
      renderer.draw_set_halign(fa_left);
      renderer.draw_set_color(c_white);

      const newfile = stringsetloc('New File', 'obj_savemenu_slash_Draw_0_gml_115_0');
      const mspace = 84;
      for (let i = 0; i < 3; i += 1) {
        if (this.mpos !== i) {
          renderer.draw_set_color(DIM_GRAY);
          if (this.level_file[i] !== 0) {
            renderer.draw_set_halign(fa_left);
            renderer.draw_text(
              xx + mx + 40,
              yy + my + 20 + (i * mspace),
              string_hash_to_newline(stringsetsubloc('LV ~1', ch, 'obj_savemenu_slash_Draw_0_gml_34_0')),
            );
            renderer.draw_set_halign(fa_right);
            renderer.draw_text(xx + mx + 483, yy + my + 20 + (i * mspace), scr_timedisp(this.time_file[i]));
            renderer.draw_set_halign(fa_center);
            renderer.draw_text(xx + 320, yy + my + 52 + (i * mspace), scr_roomname(this.roome_file[i]));
            if (scr_kana_check(this.name_file[i])) {
              renderer.draw_set_font('fnt_ja_mainbig');
            }
            renderer.draw_text(xx + 320, yy + my + 20 + (i * mspace), this.name_file[i]);
            if (global.lang === 'en') {
              renderer.draw_set_font('fnt_mainbig');
            }
            renderer.draw_set_halign(fa_left);
            renderer.draw_set_color(c_white);
          } else {
            renderer.draw_set_halign(fa_center);
            renderer.draw_text(xx + 320, yy + my + 36 + (i * mspace), newfile);
            renderer.draw_set_halign(fa_left);
            renderer.draw_set_color(c_white);
          }
        } else {
          renderer.draw_set_color(c_yellow);
          const filesaved = stringsetloc('File Saved', 'obj_savemenu_slash_Draw_0_gml_371_0');
          renderer.draw_set_halign(fa_center);
          renderer.draw_text(xx + 320, yy + my + 36 + (i * mspace), filesaved);
          renderer.draw_set_halign(fa_left);
          renderer.draw_set_color(c_white);
        }
      }
    }
  }
}
