/**
 * Deltarune Chapter 2 `DEVICE_CHOICE` & `scr_84_name_input_setup`.
 * 1:1 port of:
 * - gml_GlobalScript_scr_84_name_input_setup.gml
 * - gml_Object_DEVICE_CHOICE_Create_0.gml
 * - gml_Object_DEVICE_CHOICE_Step_0.gml
 * - gml_Object_DEVICE_CHOICE_Draw_0.gml
 * - gml_Object_DEVICE_CHOICE_Other_10.gml
 */

import { GMObject } from '../../engine/Instance.js';
import { c_white, c_yellow } from '../../engine/Renderer.js';
import { global } from '../globals.js';
import {
  snd_play,
  string_width,
  string_length,
  string_char_at,
  string_copy,
  string_hash_to_newline,
  real,
} from '../scripts/gml_helpers.js';
import {
  left_p,
  right_p,
  up_p,
  down_p,
  left_h,
  right_h,
  up_h,
  down_h,
  button1_p,
  button2_p,
  keyboard_check_pressed,
  vk_backspace,
} from '../scripts/scr_controls.js';
import { stringsetloc, scr_84_set_draw_font } from '../scripts/scr_lang.js';

function stringDelete(str, oneBasedPos, count) {
  const s = String(str ?? '');
  const idx = Math.max(0, (Number(oneBasedPos) || 1) - 1);
  const cnt = Math.max(0, Number(count) || 0);
  return s.slice(0, idx) + s.slice(idx + cnt);
}

function ensure2DGrid(cols, rows, defaultVal = ' ') {
  const grid = new Array(cols);
  for (let i = 0; i < cols; i += 1) {
    grid[i] = new Array(rows).fill(defaultVal);
  }
  return grid;
}

/**
 * 1:1 port of `scr_84_name_input_setup()`.
 */
export function scr_84_name_input_setup(choiceInst) {
  if (!choiceInst) return;

  let menu = [];
  let xoff = 0;
  let yoff = 0;
  let xstep = 0;
  let ystep = 0;

  if (choiceInst.LANGSUBTYPE === 0) {
    xoff = 68;
    yoff = 70;
    xstep = 20;
    ystep = 20;
    choiceInst.PLAYERNAMEY = 40;
    menu[0] = 'ABCDEFGHIJ';
    menu[1] = 'KLMNOPQRST';
    menu[2] = 'UVWXYZ < <';
    choiceInst.CURX = 0;
    choiceInst.CURY = 0;
  } else if (choiceInst.LANGSUBTYPE === 1) {
    xoff = 28;
    yoff = 80;
    xstep = 16;
    ystep = 15;
    choiceInst.PLAYERNAMEY = 60;
    menu[0] = 'あいうえお　まみむめも　ぁぃぅぇぉ';
    menu[1] = 'かきくけこ　や　ゆ　よ　がぎぐげご';
    menu[2] = 'さしすせそ　らりるれろ　ざじずぜぞ';
    menu[3] = 'たちつてと　わをんー　　だぢづでど';
    menu[4] = 'なにぬねの　ゃゅょっゎ　ばびぶべぼ';
    menu[5] = 'はひふへほ　　　　　　　ぱぴぷぺぽ';
    menu[6] = '>> << >> << >> <<';
    menu[7] = '>>>> <<<>>>> <<<<';
  } else if (choiceInst.LANGSUBTYPE === 2) {
    xoff = 28;
    yoff = 80;
    xstep = 16;
    ystep = 15;
    choiceInst.PLAYERNAMEY = 60;
    menu[0] = 'アイウエオ　マミムメモ　ァィゥェォ';
    menu[1] = 'カキクケコ　ヤ　ユ　ヨ　ガギグゲゴ';
    menu[2] = 'サシスセソ　ラリルレロ　ザジズゼゾ';
    menu[3] = 'タチツテト　ワヲンー　　ダヂヅデド';
    menu[4] = 'ナニヌネノ　ャュョッヮ　バビブベボ';
    menu[5] = 'ハヒフヘホ　　　　　　　パピプペポ';
    menu[6] = '>> << >> << >> <<';
    menu[7] = '>>>> <<<>>>> <<<<';
  } else if (choiceInst.LANGSUBTYPE === 3) {
    xoff = 28;
    yoff = 80;
    xstep = 32;
    ystep = 15;
    choiceInst.PLAYERNAMEY = 60;
    menu[0] = 'ABCDEFGHI';
    menu[1] = 'JKLMNOPQR';
    menu[2] = 'STUVWXYZ ';
    menu[3] = '         ';
    menu[4] = '         ';
    menu[5] = '         ';
    menu[6] = '> <> <> <';
    menu[7] = '>> <>> <<';
  }

  const YMAX = menu.length - 1;
  const maxCols = menu.reduce((acc, s) => Math.max(acc, string_length(s)), 1);
  choiceInst.YMAX = YMAX;
  choiceInst.XMAX = maxCols - 1;
  choiceInst.NAME = ensure2DGrid(maxCols, YMAX + 1, ' ');
  choiceInst.NAMEX = ensure2DGrid(maxCols, YMAX + 1, 0);
  choiceInst.NAMEY = ensure2DGrid(maxCols, YMAX + 1, 0);

  for (let j = 0; j <= YMAX; j += 1) {
    const str = menu[j];
    const rowXMax = string_length(str) - 1;
    choiceInst.XMAX = rowXMax;
    for (let i = 0; i <= rowXMax; i += 1) {
      choiceInst.NAME[i][j] = string_char_at(str, i + 1);
      choiceInst.NAMEX[i][j] = xoff + (i * xstep);
      choiceInst.NAMEY[i][j] = yoff + (j * ystep);
    }
  }

  if (choiceInst.LANGSUBTYPE === 0) {
    choiceInst.NAME[6][2] = '(B)BACK';
    choiceInst.NAME[8][2] = '(E)END';
  } else if (choiceInst.LANGSUBTYPE === 1 || choiceInst.LANGSUBTYPE === 2) {
    choiceInst.NAME[2][6] = '(1)ひらがな';
    choiceInst.NAMEX[2][6] = (xoff + 32) - 20;
    choiceInst.NAMEY[2][6] = yoff + 90 + 8;
    choiceInst.NAME[8][6] = '(2)カタカナ';
    choiceInst.NAMEX[8][6] = (xoff + 128) - 24;
    choiceInst.NAMEY[8][6] = yoff + 90 + 8;
    choiceInst.NAME[14][6] = '(3)アルファベット';
    choiceInst.NAMEX[14][6] = (xoff + 224) - 40;
    choiceInst.NAMEY[14][6] = yoff + 90 + 8;
    choiceInst.NAME[4][7] = '(B)さくじょ';
    choiceInst.NAMEX[4][7] = (xoff + 64) - 8;
    choiceInst.NAMEY[4][7] = yoff + 105 + 16;
    choiceInst.NAME[12][7] = '(E)けってい';
    choiceInst.NAMEX[12][7] = (xoff + 180) - 32;
    choiceInst.NAMEY[12][7] = yoff + 105 + 16;
    if (choiceInst.LANGSUBTYPE === 1) {
      choiceInst.CURX = 2;
      choiceInst.CURY = 6;
    } else {
      choiceInst.CURX = 8;
      choiceInst.CURY = 6;
    }
  } else if (choiceInst.LANGSUBTYPE === 3) {
    choiceInst.NAME[1][6] = '(1)ひらがな';
    choiceInst.NAMEX[1][6] = (xoff + 32) - 20;
    choiceInst.NAMEY[1][6] = yoff + 90 + 8;
    choiceInst.NAME[4][6] = '(2)カタカナ';
    choiceInst.NAMEX[4][6] = (xoff + 128) - 24;
    choiceInst.NAMEY[4][6] = yoff + 90 + 8;
    choiceInst.NAME[7][6] = '(3)アルファベット';
    choiceInst.NAMEX[7][6] = (xoff + 224) - 40;
    choiceInst.NAMEY[7][6] = yoff + 90 + 8;
    choiceInst.NAME[2][7] = '(B)さくじょ';
    choiceInst.NAMEX[2][7] = (xoff + 64) - 8;
    choiceInst.NAMEY[2][7] = yoff + 105 + 16;
    choiceInst.NAME[6][7] = '(E)けってい';
    choiceInst.NAMEX[6][7] = (xoff + 180) - 32;
    choiceInst.NAMEY[6][7] = yoff + 105 + 16;
    choiceInst.CURX = 7;
    choiceInst.CURY = 6;
  }

  scr_84_set_draw_font('main');
  const curLabel = choiceInst.NAME[choiceInst.CURX]?.[choiceInst.CURY] ?? '';
  choiceInst.HEARTX = (choiceInst.NAMEX[choiceInst.CURX][choiceInst.CURY] + (string_width(curLabel) / 2)) - 10;
  choiceInst.HEARTY = choiceInst.NAMEY[choiceInst.CURX][choiceInst.CURY];
}

export class DEVICE_CHOICE extends GMObject {
  static objectName = 'DEVICE_CHOICE';

  create() {
    this.sprite_index = 'IMAGE_SOUL_BLUR';
    this.CURX = 0;
    this.CURY = 0;
    this.XMAX = 0;
    this.YMAX = 0;
    this.NAME = [[stringsetloc('EGG', 'DEVICE_CHOICE_slash_Create_0_gml_7_0')]];
    this.NAMEX = [[20]];
    this.NAMEY = [[20]];
    this.PLAYERNAMEY = 40;
    if (this.TYPE === undefined) this.TYPE = 0;
    this.NAMESTRING = '';
    this.STRINGMAX = 12;
    this.xoff = 0;
    this.yoff = 0;
    this.LANGSUBTYPE = 0;
    if (global.lang === 'ja') {
      this.LANGSUBTYPE = 1;
    }
    global.choice = -1;

    this.IDEALX = 0;
    this.IDEALY = 0;
    this.HEARTX = 0;
    this.HEARTY = 0;
    this.HEARTDIFF = 0;

    this._initTypeLayout();

    this.DRAWHEART = 1;
    this.ONEBUFFER = 0;
    this.TWOBUFFER = 0;
    this.FINISH = 0;
    this.fadebuffer = 10;
    this.PANASHIR = 0;
    this.PANASHIU = 0;
    this.PANASHID = 0;
    this.PANASHIL = 0;
    this.ERASE = 0;
    this.backout = 0;
  }

  _initTypeLayout() {
    if (this.TYPE === 0) {
      this.NAME = ensure2DGrid(2, 1, '');
      this.NAMEX = ensure2DGrid(2, 1, 0);
      this.NAMEY = ensure2DGrid(2, 1, 0);
      this.NAME[0][0] = stringsetloc('NO', 'DEVICE_CHOICE_slash_Create_0_gml_28_0');
      this.NAME[1][0] = stringsetloc('YES', 'DEVICE_CHOICE_slash_Create_0_gml_29_0');
      this.NAMEX[0][0] = 110;
      this.NAMEX[1][0] = 190;
      this.NAMEY[0][0] = 180;
      this.NAMEY[1][0] = 180;
      this.XMAX = 1;
      this.YMAX = 0;
      this.CURX = -1;
      this.CURY = 0;
      this.IDEALX = 150;
      this.IDEALY = 180;
    } else if (this.TYPE === 1) {
      this.NAME = ensure2DGrid(8, 1, '');
      this.NAMEX = ensure2DGrid(8, 1, 0);
      this.NAMEY = ensure2DGrid(8, 1, 0);
      for (let i = 0; i <= 7; i += 1) {
        this.NAME[i][0] = String(1 + i);
        this.NAMEX[i][0] = 80 + (i * 20);
        this.NAMEY[i][0] = 180;
      }
      this.XMAX = 7;
      this.YMAX = 0;
      this.CURX = 0;
      this.CURY = 0;
      this.xoff = -7;
    } else if (this.TYPE === 2) {
      this.NAME = ensure2DGrid(1, 7, '');
      this.NAMEX = ensure2DGrid(1, 7, 0);
      this.NAMEY = ensure2DGrid(1, 7, 0);
      for (let i = 0; i <= 6; i += 1) {
        this.NAME[0][i] = String(1 + i);
        this.NAMEX[0][i] = 80;
        this.NAMEY[0][i] = 100 + (i * 20);
      }
      this.NAME[0][0] = stringsetloc('GRAINS', 'DEVICE_CHOICE_slash_Create_0_gml_64_0');
      this.NAME[0][1] = stringsetloc('MEAT', 'DEVICE_CHOICE_slash_Create_0_gml_65_0');
      this.NAME[0][2] = stringsetloc('DAIRY', 'DEVICE_CHOICE_slash_Create_0_gml_66_0');
      this.NAME[0][3] = stringsetloc('SWEETS', 'DEVICE_CHOICE_slash_Create_0_gml_67_0');
      this.NAME[0][4] = stringsetloc('FRUIT', 'DEVICE_CHOICE_slash_Create_0_gml_68_0');
      this.NAME[0][5] = stringsetloc('VEGETABLE', 'DEVICE_CHOICE_slash_Create_0_gml_69_0');
      this.NAME[0][6] = stringsetloc('EGG', 'DEVICE_CHOICE_slash_Create_0_gml_70_0');
      this.CURX = 0;
      this.CURY = 0;
      this.XMAX = 0;
      this.YMAX = 6;
      this.xoff = -20;
    } else if (this.TYPE === 3) {
      scr_84_name_input_setup(this);
    }

    this.HEARTX = this.NAMEX[0][0];
    this.HEARTY = this.NAMEY[0][0];
    if (this.TYPE === 0) {
      this.HEARTX = 150;
    } else if (this.TYPE === 2) {
      this.HEARTX = this.NAMEX[0][0] - 20;
    }
  }

  event_user(num) {
    if (num === 0) {
      this.TYPE = 3;
      scr_84_name_input_setup(this);
    }
  }

  step() {
    if (this.fadebuffer > 0) {
      this.ONEBUFFER = 1;
    }

    if (this.TYPE > 0) {
      let OSUR = 0;
      let OSUL = 0;
      let OSUD = 0;
      let OSUU = 0;

      if (this.fadebuffer < 0 && this.FINISH === 0) {
        let dx = 0;
        let dy = 0;
        if (right_p()) OSUR = 1;
        if (left_p()) OSUL = 1;
        if (down_p()) OSUD = 1;
        if (up_p()) OSUU = 1;

        this.PANASHIR = right_h() ? this.PANASHIR + 1 : 0;
        this.PANASHIL = left_h() ? this.PANASHIL + 1 : 0;
        this.PANASHIU = up_h() ? this.PANASHIU + 1 : 0;
        this.PANASHID = down_h() ? this.PANASHID + 1 : 0;

        if (this.PANASHIR >= 6) {
          this.PANASHIR = 3;
          OSUR = 1;
        }
        if (this.PANASHIL >= 6) {
          this.PANASHIL = 3;
          OSUL = 1;
        }
        if (this.PANASHIU >= 6) {
          this.PANASHIU = 3;
          OSUU = 1;
        }
        if (this.PANASHID >= 6) {
          this.PANASHID = 3;
          OSUD = 1;
        }

        if (OSUR) dx = 1;
        if (OSUL) dx = -1;
        if (OSUD) dy = 1;
        if (OSUU) dy = -1;

        if (dx !== 0 && this.XMAX > 0) {
          const prevX = this.CURX;
          let found = false;
          let guard = 0;
          do {
            this.CURX = (this.CURX + (this.XMAX + 1) + dx) % (this.XMAX + 1);
            const ccc = this.NAME[this.CURX]?.[this.CURY] ?? ' ';
            if (ccc !== ' ' && ccc !== '　' && ccc !== '>' && ccc !== '<') {
              found = true;
            }
            guard += 1;
          } while (!found && guard < 64);
          if (this.CURX !== prevX) {
            snd_play('snd_menumove');
          }
        } else if (dy !== 0 && this.YMAX > 0) {
          const prevY = this.CURY;
          let found = false;
          let guard = 0;
          do {
            this.CURY = (this.CURY + (this.YMAX + 1) + dy) % (this.YMAX + 1);
            let move = true;
            let ccc = '';
            let moveGuard = 0;
            while (move && moveGuard < 64) {
              ccc = this.NAME[this.CURX]?.[this.CURY] ?? ' ';
              if (ccc === '>') {
                this.CURX = Math.min(this.XMAX, this.CURX + 1);
              } else if (ccc === '<') {
                this.CURX = Math.max(0, this.CURX - 1);
              } else {
                move = false;
              }
              moveGuard += 1;
            }
            if (ccc !== ' ' && ccc !== '　') {
              found = true;
            }
            guard += 1;
          } while (!found && guard < 64);
          if (this.CURY !== prevY) {
            snd_play('snd_menumove');
          }
        }
      }
    } else if (this.fadebuffer < 0 && this.FINISH === 0) {
      if (right_p()) {
        if (this.CURX !== 1) snd_play('snd_menumove');
        this.CURX = 1;
      }
      if (left_p()) {
        if (this.CURX !== 0) snd_play('snd_menumove');
        this.CURX = 0;
      }
    }

    if (this.TYPE >= 0 && this.TYPE <= 2) {
      this.DRAWHEART = 1;
      if (this.CURX >= 0) {
        this.IDEALX = this.NAMEX[this.CURX][this.CURY];
        this.IDEALY = this.NAMEY[this.CURX][this.CURY];
        if (this.TYPE === 0) {
          scr_84_set_draw_font('main');
          this.IDEALX += (string_width(this.NAME[this.CURX][this.CURY]) / 2) - 10;
        }
      } else {
        this.IDEALX = 150;
        this.IDEALY = 180;
      }

      if (Math.abs(this.HEARTX - this.IDEALX) <= 2) this.HEARTX = this.IDEALX;
      if (Math.abs(this.HEARTY - this.IDEALY) <= 2) this.HEARTY = this.IDEALY;

      this.HEARTDIFF = (this.IDEALX - this.HEARTX) * 0.3;
      this.HEARTX += this.HEARTDIFF;
      this.HEARTDIFF = (this.IDEALY - this.HEARTY) * 0.3;
      this.HEARTY += this.HEARTDIFF;

      if (this.FINISH === 0) {
        if (button1_p() && this.CURX >= 0 && this.ONEBUFFER < 0) {
          global.choice = this.CURX;
          if (this.TYPE === 2) {
            global.choice = this.CURY;
          }
          snd_play('snd_select');
          this.FINISH = 1;
          this.ONEBUFFER = 99;
        }
      }
    }

    if (this.TYPE === 3) {
      this.DRAWHEART = 1;
      let str = this.NAME[this.CURX]?.[this.CURY] ?? '';
      let cmd = '';
      if (string_length(str) > 1) {
        cmd = string_char_at(str, 2);
        str = string_copy(str, 4, string_length(str) - 3);
      }

      scr_84_set_draw_font('main');
      this.IDEALX = (this.NAMEX[this.CURX][this.CURY] + (string_width(str) / 2)) - 10;
      this.IDEALY = this.NAMEY[this.CURX][this.CURY] - 2;

      if (Math.abs(this.HEARTX - this.IDEALX) <= 2) this.HEARTX = this.IDEALX;
      if (Math.abs(this.HEARTY - this.IDEALY) <= 2) this.HEARTY = this.IDEALY;

      this.HEARTDIFF = (this.IDEALX - this.HEARTX) * 0.5;
      if (Math.abs(this.HEARTDIFF) > 60) {
        this.DRAWHEART = 0;
      }
      this.HEARTX += this.HEARTDIFF;
      if (this.DRAWHEART === 0) {
        this.HEARTX = this.IDEALX;
        this.DRAWHEART = 1;
      }

      this.HEARTDIFF = (this.IDEALY - this.HEARTY) * 0.5;
      if (Math.abs(this.HEARTDIFF) > 60) {
        this.DRAWHEART = 0;
      }
      this.HEARTY += this.HEARTDIFF;
      if (this.DRAWHEART === 0) {
        this.HEARTY = this.IDEALY;
        this.DRAWHEART = 1;
      }

      this.ERASE = 0;
      if (this.FINISH === 0 && this.fadebuffer < 0) {
        if (button2_p() || keyboard_check_pressed(vk_backspace)) {
          this.ERASE = 1;
        }
        if (button1_p() && this.ONEBUFFER < 0) {
          if (cmd === '') {
            if (string_length(this.NAMESTRING) < this.STRINGMAX) {
              this.NAMESTRING += this.NAME[this.CURX][this.CURY];
              snd_play('snd_select');
            }
          }
          if (cmd === 'B') {
            this.ERASE = 1;
          }
          if (cmd === '1' || cmd === '2' || cmd === '3') {
            const newType = real(cmd);
            if (this.LANGSUBTYPE !== newType) {
              this.LANGSUBTYPE = newType;
              scr_84_name_input_setup(this);
              snd_play('snd_select');
            }
          }
          if (cmd === 'E' && this.ONEBUFFER < 0 && string_length(this.NAMESTRING) >= 1) {
            this.ONEBUFFER = 99;
            this.FINISH = 1;
            global.choice = 1;
            snd_play('snd_select');
          }
        }
      }

      if (this.ERASE === 1 && string_length(this.NAMESTRING) === 0) {
        this.backout = 1;
      }
      if (this.ERASE === 1 && this.FINISH === 0) {
        if (string_length(this.NAMESTRING) > 0) {
          this.NAMESTRING = stringDelete(this.NAMESTRING, string_length(this.NAMESTRING), 1);
          snd_play('snd_menumove');
        }
      }
    }

    this.ONEBUFFER -= 1;
    if (this.FINISH === 0) {
      this.fadebuffer -= 1;
    }
    if (this.FINISH === 1) {
      global.flag[20] = 1;
      if (this.fadebuffer < 0) {
        this.fadebuffer = 0;
      }
      this.fadebuffer += 1;
      if (this.fadebuffer >= 10) {
        this.instance_destroy();
      }
    }
  }

  draw(renderer) {
    if (!renderer) return;
    scr_84_set_draw_font(renderer, 'main');
    let xfade = (10 - this.fadebuffer) / 10;
    if (xfade > 1) xfade = 1;
    if (xfade < 0) xfade = 0;

    const heartSprite = renderer.getSpriteInfo('IMAGE_SOUL_BLUR')
      ? 'IMAGE_SOUL_BLUR'
      : (renderer.getSpriteInfo('spr_heart') ? 'spr_heart' : 'spr_heartsmall');

    if (this.TYPE <= 2) {
      if (this.DRAWHEART === 1) {
        renderer.draw_sprite_ext(
          heartSprite,
          0,
          this.HEARTX + this.xoff,
          this.HEARTY + this.yoff,
          1,
          1,
          0,
          c_white,
          0.6 * xfade,
        );
      }
      renderer.draw_set_alpha(xfade);
      if (this.TYPE < 2) {
        for (let i = 0; i <= this.XMAX; i += 1) {
          renderer.draw_set_color(this.CURX === i ? c_yellow : c_white);
          renderer.draw_text(this.NAMEX[i][0], this.NAMEY[i][0], string_hash_to_newline(this.NAME[i][0]));
        }
      }
      if (this.TYPE === 2) {
        for (let i = 0; i <= this.YMAX; i += 1) {
          renderer.draw_set_color(this.CURY === i ? c_yellow : c_white);
          renderer.draw_text(this.NAMEX[0][i], this.NAMEY[0][i], string_hash_to_newline(this.NAME[0][i]));
        }
      }
      renderer.draw_set_alpha(1);
    }

    if (this.TYPE === 3) {
      if (this.DRAWHEART === 1) {
        renderer.draw_sprite_ext(heartSprite, 0, this.HEARTX, this.HEARTY, 1, 1, 0, c_white, 0.5 * xfade);
      }
      renderer.draw_set_alpha(xfade);
      for (let j = 0; j <= this.YMAX; j += 1) {
        for (let i = 0; i <= this.XMAX; i += 1) {
          renderer.draw_set_color(this.CURX === i && this.CURY === j ? c_yellow : c_white);
          let str = string_hash_to_newline(this.NAME[i][j]);
          if (string_char_at(str, 1) === '(' && string_length(str) > 3) {
            str = string_copy(str, 4, string_length(str) - 3);
          }
          if (str !== '<' && str !== '>') {
            renderer.draw_text(this.NAMEX[i][j], this.NAMEY[i][j], str);
          }
        }
      }

      renderer.draw_set_color(string_length(this.NAMESTRING) === this.STRINGMAX ? c_yellow : c_white);
      const width = renderer.string_width(this.NAMESTRING);
      renderer.draw_text((320 - width) / 2, this.PLAYERNAMEY, string_hash_to_newline(this.NAMESTRING));
      renderer.draw_set_alpha(1);
    }
  }
}

export default DEVICE_CHOICE;
