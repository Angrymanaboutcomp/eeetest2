/**
 * Dialogue text presets, voice SFX, dialogue box drawing, and face helper scripts.
 * 1:1 port of Deltarune Chapter 2 GML scripts:
 * - scr_texttype, scr_textsetup, scr_textsound
 * - scr_dbox, scr_darkbox, scr_facechoice
 * - scr_speaker, scr_anyface, scr_anyface_next
 * - scr_susface, scr_ralface, scr_noeface, scr_noface, scr_lanface, scr_torface
 * - scr_asgface, scr_kingface, scr_rudface, scr_rurusface
 * - scr_smallface, scr_smallface_reset, scr_getbuttonsprite
 */

import { c_black, c_white } from '../../engine/Renderer.js';
import { getRuntimeRefs } from '../globals.js';
import {
  getLangGlobals,
  getLangRenderer,
  langopt,
  msgsetsubloc,
  msgsetsub,
  scr_84_get_font,
  scr_84_get_sprite,
  stringsetloc,
  stringsetsubloc,
} from './scr_lang.js';

function gmlCharAt(str, oneBasedPos) {
  if (!str || oneBasedPos < 1 || oneBasedPos > str.length) return '';
  return str.charAt(oneBasedPos - 1);
}

/**
 * GML scr_textsetup(myfont, mycolor, writingx, writingy, charline, shake, rate, textsound, hspace, vspace, special)
 * Supports both `scr_textsetup(writer, ...11 args)` and `scr_textsetup.call(writer, ...11 args)`.
 */
export function scr_textsetup(writerOrFont, ...rest) {
  let writer = this;
  let args;
  if (writerOrFont && typeof writerOrFont === 'object' && !Array.isArray(writerOrFont)) {
    writer = writerOrFont;
    args = rest;
  } else {
    args = [writerOrFont, ...rest];
  }
  if (!writer) return;

  const [
    myfont,
    mycolor,
    writingx,
    writingy,
    charline,
    shake,
    rate,
    textsound,
    hspace,
    vspace,
    special,
  ] = args;

  writer.myfont = myfont;
  writer.mycolor = mycolor;
  writer.writingx = writingx;
  writer.writingy = writingy;
  writer.charline = charline;
  writer.shake = shake;
  writer.rate = rate;
  writer.textsound = textsound;
  writer.hspace = hspace;
  writer.vspace = vspace;
  writer.special = special;
  writer.colorchange = 1;
  writer.xcolor = mycolor;
}

/**
 * GML scr_texttype()
 * Configures font, color, speed/rate, spacing, voice SFX, and special rendering per global.typer.
 */
export function scr_texttype(writerArg = null) {
  const writer = writerArg || this;
  if (!writer) return;
  const g = getLangGlobals();

  let fontSet = true;
  let extraJaVspace = 0;
  writer.textscale = 1;

  const wx = Number(writer.x) || 0;
  const wy = Number(writer.y) || 0;
  const typer = Number(g.typer ?? 5);

  switch (typer) {
    case 0:
      fontSet = false;
      break;
    case 1:
      scr_textsetup(writer, scr_84_get_font('main'), c_white, wx, wy, 33, 0, 1, 'snd_text', 8, 18, 0);
      break;
    case 2:
      scr_textsetup(writer, scr_84_get_font('main'), c_white, wx, wy, 33, 0, 2, 'snd_nosound', 8, 18, 0);
      break;
    case 3:
      scr_textsetup(writer, scr_84_get_font('main'), c_white, wx, wy, 33, 0, 2, 'snd_text', 8, 18, 1);
      break;
    case 4:
      scr_textsetup(writer, scr_84_get_font('mainbig'), c_white, wx, wy, 33, 0, 1, 'snd_text', 16, 28, 1);
      extraJaVspace = 2;
      break;
    case 5:
      scr_textsetup(writer, scr_84_get_font('main'), c_white, wx, wy, 33, 0, 1, 'snd_text', 8, 18, 0);
      break;
    case 6:
      scr_textsetup(writer, scr_84_get_font('mainbig'), c_white, wx, wy, 33, 0, 1, 'snd_text', 16, 36, 1);
      break;
    case 7:
      scr_textsetup(writer, scr_84_get_font('main'), c_white, wx, wy, 33, 0, 1, 'snd_txttor', 8, 18, 0);
      break;
    case 8:
      scr_textsetup(writer, scr_84_get_font('main'), c_white, wx, wy, 33, 0, 2, 'snd_txttor', 8, 18, 0);
      break;
    case 10:
      scr_textsetup(writer, scr_84_get_font('main'), c_white, wx, wy, 33, 0, 1, 'snd_txtsus', 8, 18, 0);
      break;
    case 11:
      scr_textsetup(writer, scr_84_get_font('main'), c_white, wx, wy, 33, 0, 1, 'snd_txtsus', 8, 18, 0);
      break;
    case 12:
      scr_textsetup(writer, scr_84_get_font('main'), c_white, wx, wy, 33, 0, 1, 'snd_txtnoe', 8, 18, 0);
      break;
    case 13:
      scr_textsetup(writer, scr_84_get_font('main'), c_white, wx, wy, 33, 0, 1, 'snd_txtber', 8, 18, 0);
      break;
    case 14:
      scr_textsetup(writer, scr_84_get_font('comicsans'), c_white, wx, wy, 33, 0, 1, 'snd_txtsans', 8, 18, 0);
      break;
    case 15:
      scr_textsetup(writer, scr_84_get_font('main'), c_white, wx, wy, 33, 0, 1, 'snd_text', 8, 18, 0);
      break;
    case 16:
      fontSet = false;
      break;
    case 17:
      scr_textsetup(writer, scr_84_get_font('main'), c_white, wx, wy, 33, 0, 1, 'snd_txtund', 8, 18, 0);
      break;
    case 18:
      scr_textsetup(writer, scr_84_get_font('main'), c_white, wx, wy, 33, 0, 1, 'snd_txtasg', 8, 18, 0);
      break;
    case 19:
      scr_textsetup(writer, scr_84_get_font('main'), c_white, wx, wy, 33, 0, 1, 'snd_text', 8, 18, 0);
      break;
    case 20:
      scr_textsetup(writer, scr_84_get_font('main'), c_white, wx, wy, 33, 0, 1, 'snd_txtal', 8, 18, 0);
      break;
    case 21:
      scr_textsetup(writer, scr_84_get_font('main'), c_white, wx, wy, 33, 0, 1, 'snd_txtal', 8, 18, 0);
      break;
    case 22:
      scr_textsetup(writer, scr_84_get_font('tinynoelle'), c_white, wx, wy + 7, 33, 0, 1, 'snd_txtal', 6, 18, 0);
      break;
    case 23:
      scr_textsetup(writer, scr_84_get_font('tinynoelle'), c_white, wx, wy + 7, 33, 0, 1, 'snd_txtnoe', 6, 18, 0);
      break;
    case 30:
      scr_textsetup(writer, scr_84_get_font('mainbig'), c_white, wx, wy, 33, 0, 1, 'snd_txtsus', 16, 36, 1);
      break;
    case 31:
      scr_textsetup(writer, scr_84_get_font('mainbig'), c_white, wx, wy, 33, 0, 1, 'snd_txtral', 16, 36, 1);
      break;
    case 32:
      scr_textsetup(writer, scr_84_get_font('mainbig'), c_white, wx, wy, 33, 0, 1, 'snd_txtlan', 16, 36, 1);
      break;
    case 33:
      scr_textsetup(writer, scr_84_get_font('mainbig'), c_white, wx, wy, 33, 0, 1, 'snd_dadtxt', 16, 36, 1);
      break;
    case 35:
      scr_textsetup(writer, scr_84_get_font('mainbig'), c_white, wx, wy, 33, 0, 1, 'snd_txtjok', 16, 36, 1);
      break;
    case 36:
      scr_textsetup(writer, scr_84_get_font('mainbig'), c_white, wx, wy, 33, 0, 1, 'snd_nosound', 16, 36, 1);
      break;
    case 37:
      scr_textsetup(writer, scr_84_get_font('mainbig'), c_white, wx, wy, 33, 0, 3, 'snd_txtsus', 18, 36, 1);
      break;
    case 40:
      scr_textsetup(writer, scr_84_get_font('main'), c_white, wx, wy, 33, 0, 2, 'snd_nosound', 8, 18, 0);
      break;
    case 41:
      scr_textsetup(writer, scr_84_get_font('main'), c_white, wx, wy, 33, 0, 3, 'snd_nosound', 8, 18, 0);
      break;
    case 42:
      scr_textsetup(writer, scr_84_get_font('mainbig'), c_white, wx, wy, 33, 0, 2, 'snd_nosound', 16, 36, 1);
      break;
    case 45:
      scr_textsetup(writer, scr_84_get_font('mainbig'), c_white, wx, wy, 33, 0, 1, 'snd_txtral', 16, 28, 1);
      extraJaVspace = 2;
      break;
    case 46:
      scr_textsetup(writer, scr_84_get_font('mainbig'), c_white, wx, wy, 33, 0, 1, 'snd_txtlan', 16, 28, 1);
      extraJaVspace = 2;
      break;
    case 47:
      scr_textsetup(writer, scr_84_get_font('mainbig'), c_white, wx, wy, 33, 0, 1, 'snd_txtsus', 16, 28, 1);
      extraJaVspace = 2;
      break;
    case 48:
      scr_textsetup(writer, scr_84_get_font('mainbig'), c_white, wx, wy, 33, 0, 1, 'snd_dadtxt', 16, 28, 1);
      extraJaVspace = 2;
      break;
    case 50:
      scr_textsetup(writer, scr_84_get_font('dotumche'), c_black, wx, wy, 33, 0, 1, 'snd_text', 9, 20, 0);
      break;
    case 51: {
      const rate = langopt(10, 14);
      scr_textsetup(writer, scr_84_get_font('mainbig'), c_white, wx, wy, 33, 0, rate, 'snd_text', 16, 36, 1);
      break;
    }
    case 52: {
      const rate = langopt(6, 4);
      scr_textsetup(writer, scr_84_get_font('mainbig'), c_white, wx, wy, 33, 0, rate, 'snd_text', 16, 36, 1);
      break;
    }
    case 53:
      scr_textsetup(writer, scr_84_get_font('dotumche'), c_black, wx, wy, 33, 0, 1, 'snd_txtsus', 9, 20, 0);
      break;
    case 54:
      scr_textsetup(writer, scr_84_get_font('dotumche'), c_black, wx, wy, 33, 0, 2, 'snd_txtsus', 9, 20, 0);
      break;
    case 55:
      scr_textsetup(writer, scr_84_get_font('main'), c_white, wx, wy, 33, 0, 1, 'snd_txtrud', 8, 18, 0);
      break;
    case 56:
      scr_textsetup(writer, scr_84_get_font('mainbig'), c_white, wx, wy, 33, 0, 1, 'snd_txtnoe', 16, 36, 1);
      break;
    case 57:
      scr_textsetup(writer, scr_84_get_font('mainbig'), c_white, wx, wy, 33, 0, 1, 'snd_txtber', 16, 36, 1);
      break;
    case 58:
      scr_textsetup(writer, scr_84_get_font('mainbig'), c_white, wx, wy, 33, 0, 1, 'snd_txtq', 16, 36, 1);
      break;
    case 59:
      scr_textsetup(writer, scr_84_get_font('mainbig'), c_white, wx, wy, 33, 0, 1, 'snd_txtnoe', 16, 28, 1);
      extraJaVspace = 2;
      break;
    case 60:
      scr_textsetup(writer, scr_84_get_font('main'), c_white, wx, wy, 33, 0, 2, 'snd_txtral', 12, 20, 0);
      break;
    case 61:
      scr_textsetup(writer, scr_84_get_font('main'), c_white, wx, wy, 33, 0, 2, 'snd_txtsus', 12, 20, 0);
      break;
    case 62:
      scr_textsetup(writer, scr_84_get_font('mainbig'), c_white, wx, wy, 33, 0, 1, 'snd_txtq_2', 16, 36, 1);
      break;
    case 63:
      scr_textsetup(writer, scr_84_get_font('main'), c_white, wx, wy, 33, 0, 2, 'snd_txtnoe', 8, 18, 0);
      break;
    case 64:
      scr_textsetup(writer, scr_84_get_font('main'), c_white, wx, wy, 33, 1, 2, 'snd_txtnoe', 8, 18, 0);
      break;
    case 65:
      scr_textsetup(writer, scr_84_get_font('mainbig'), c_white, wx, wy, 33, 0, 1, 'snd_txtrx1', 16, 36, 1);
      break;
    case 66:
      scr_textsetup(writer, scr_84_get_font('mainbig'), c_white, wx, wy, 33, 0, 1, 'snd_txtspam', 16, 36, 1);
      break;
    case 67:
      scr_textsetup(writer, scr_84_get_font('mainbig'), c_white, wx, wy, 33, 0, 1, 'snd_txtspam2', 16, 36, 1);
      break;
    case 68:
      scr_textsetup(writer, scr_84_get_font('dotumche'), c_black, wx, wy, 33, 0, 1, 'snd_txtspam', 9, 20, 0);
      break;
    case 69:
      scr_textsetup(writer, scr_84_get_font('dotumche'), c_black, wx, wy, 33, 0, 1, 'snd_txtber', 9, 20, 0);
      extraJaVspace = 2;
      break;
    case 70:
      scr_textsetup(writer, scr_84_get_font('dotumche'), c_black, wx, wy, 33, 0, 1, 'snd_txtq', 9, 20, 0);
      extraJaVspace = 2;
      break;
    case 71:
      scr_textsetup(writer, scr_84_get_font('dotumche'), c_black, wx, wy, 33, 0, 1, 'snd_txtq', 9, 20, 0);
      extraJaVspace = 2;
      break;
    case 72:
      scr_textsetup(writer, scr_84_get_font('dotumche'), c_black, wx, wy, 33, 0, 1, 'snd_txtspam2', 9, 20, 0);
      extraJaVspace = 2;
      break;
    case 74:
      scr_textsetup(writer, scr_84_get_font('dotumche'), c_black, wx, wy, 33, 0, 1, 'snd_txtral', 9, 20, 0);
      extraJaVspace = 2;
      break;
    case 75:
      scr_textsetup(writer, scr_84_get_font('dotumche'), c_black, wx, wy, 33, 0, 1, 'snd_txtsus', 9, 20, 0);
      extraJaVspace = 2;
      break;
    case 76:
      scr_textsetup(writer, scr_84_get_font('dotumche'), c_black, wx, wy, 33, 0, 1, 'snd_txtnoe', 9, 20, 0);
      extraJaVspace = 2;
      break;
    case 77:
      scr_textsetup(writer, scr_84_get_font('mainbig'), c_white, wx, wy, 33, 0, 1, 'snd_txtber', 16, 28, 1);
      extraJaVspace = 2;
      break;
    case 78:
      scr_textsetup(writer, scr_84_get_font('mainbig'), c_white, wx, wy, 36, 0, 1, 'snd_text', 16, 36, 1);
      break;
    case 666:
      scr_textsetup(writer, scr_84_get_font('main'), c_white, wx, wy, 33, 0, 4, 'snd_nosound', 12, 20, 2);
      break;
    case 667:
      scr_textsetup(writer, scr_84_get_font('main'), c_white, wx, wy, 33, 0, 2, 'snd_nosound', 12, 20, 2);
      break;
    case 999:
      scr_textsetup(writer, scr_84_get_font('main'), c_white, wx, wy, 33, 0, 4, 'snd_txtecho', 8, 18, 3);
      break;
    default:
      fontSet = false;
      break;
  }

  // Japanese font spacing overrides (matches Ch2 font IDs: 6=ja_comicsans, 7=ja_dotumche,
  // 8=ja_mainbig, 9=ja_small, 10=ja_tinynoelle, 11=ja_main)
  if (fontSet && g.lang === 'ja') {
    const f = writer.myfont;
    if (f === 'fnt_ja_main' || f === 11) {
      writer.hspace = ((writer.hspace * 26) / 16) + 1;
      if (writer.vspace === 32) {
        writer.vspace = 36;
      }
    } else if (f === 'fnt_ja_mainbig' || f === 8) {
      writer.hspace = ((writer.hspace * 13) / 8) + 1;
    } else if (f === 'fnt_ja_comicsans' || f === 6) {
      writer.textscale = 0.5;
      writer.hspace = ((writer.hspace * 13) / 8) + 3;
    } else if (f === 'fnt_ja_tinynoelle' || f === 10) {
      writer.textscale = 0.5;
      writer.hspace = ((writer.hspace * 13) / 8) + 1;
    } else if (f === 'fnt_ja_dotumche' || f === 7) {
      writer.hspace = ((writer.hspace * 26) / 16) + 1;
    } else if (f === 'fnt_ja_small' || f === 9) {
      writer.hspace = ((writer.hspace * 13) / 8) + 1;
    }
    writer.vspace += extraJaVspace;
  }
}

const SILENT_VOICE_CHARS = new Set([' ', '^', '!', '.', '?', ',', ':', '/', '\\', '|', '*']);

/**
 * GML scr_textsound()
 * Plays character voice blip and triggers mouth animation on obj_face_parent.
 */
export function scr_textsound(writerArg = null) {
  const writer = writerArg || this;
  if (!writer) return;

  const refs = getRuntimeRefs();
  const input = writer._engine?.input || refs.input || null;
  const audio = writer._engine?.audio || refs.audio || null;
  const manager = writer._manager || refs.instances || null;

  let playtextsound = 1;
  if (input && input.button2_h()) {
    playtextsound = 0;
  }
  if (writer.skippable === 0) {
    playtextsound = 1;
  }

  if (playtextsound === 1) {
    let getchar;
    if (writer.rate <= 2) {
      getchar = gmlCharAt(writer.mystring, writer.pos);
    } else {
      getchar = gmlCharAt(writer.mystring, writer.pos - 1);
    }

    let play = 1;
    writer.playcheck = 0;
    if (getchar === '&' || getchar === '\n') {
      if (writer.rate < 3) {
        writer.playcheck = 1;
        getchar = gmlCharAt(writer.mystring, writer.pos + 1);
      } else {
        play = 0;
      }
    }

    if (!getchar || SILENT_VOICE_CHARS.has(getchar)) {
      play = 0;
    }

    if (play === 1) {
      const textsound = writer.textsound;
      if (audio && textsound && textsound !== 'snd_nosound') {
        if (textsound === 'snd_txtq') {
          audio.snd_stop('snd_txtq_2');
          const qv = audio.snd_play('snd_txtq_2');
          const qp = 0.9 + Math.random() * 0.15;
          audio.snd_pitch(qv, qp);
          writer.sound_timer = 2;
        } else if (textsound === 'snd_txtspam') {
          audio.snd_stop('snd_txtspam2');
          audio.snd_play_x('snd_txtspam2', 0.8, 1.2);
          writer.sound_timer = 2;
        } else if (textsound === 'snd_txtsans') {
          audio.snd_stop('snd_txtsans');
          audio.snd_play('snd_txtsans');
          writer.sound_timer = 2;
        } else {
          audio.snd_play(textsound);
        }
      }

      if (manager && typeof manager.withInstances === 'function') {
        manager.withInstances('obj_face_parent', (faceInst) => {
          faceInst.mouthmove = 1;
        });
      }
      writer.miniface_pos = (writer.miniface_pos || 0) + 1;
    }
  }
}

/**
 * GML scr_darkbox(x1, y1, x2, y2)
 * Draws the Dark World bordered box using spr_textbox_top, spr_textbox_left, spr_textbox_topleft.
 * Can be called as `scr_darkbox(renderer, x1, y1, x2, y2, ctxObj)` or `scr_darkbox.call(inst, x1, y1, x2, y2, renderer)`.
 */
export function scr_darkbox(argA, argB, argC, argD, argE = null, argF = null) {
  let renderer;
  let ctxObj;
  let x1;
  let y1;
  let x2;
  let y2;

  if (argA && typeof argA === 'object' && typeof argA.draw_sprite_ext === 'function') {
    renderer = argA;
    x1 = Number(argB);
    y1 = Number(argC);
    x2 = Number(argD);
    y2 = Number(argE);
    ctxObj = argF || this || {};
  } else {
    ctxObj = this || {};
    renderer = (argE && typeof argE.draw_sprite_ext === 'function') ? argE : (ctxObj._engine?.renderer || getLangRenderer());
    x1 = Number(argA);
    y1 = Number(argB);
    x2 = Number(argC);
    y2 = Number(argD);
  }
  if (!renderer) return;

  const g = getLangGlobals();
  ctxObj.cur_jewel = (ctxObj.cur_jewel || 0) + 1;

  let textboxWidth = x2 - x1 - 63;
  if (textboxWidth < 0) textboxWidth = 0;

  let textboxHeight = y2 - y1 - 63;
  if (textboxHeight < 0) textboxHeight = 0;

  if (textboxWidth > 0) {
    if (typeof renderer.draw_sprite_stretched === 'function') {
      renderer.draw_sprite_stretched('spr_textbox_top', 0, x1 + 32, y1, textboxWidth, 32);
    } else {
      renderer.draw_sprite_ext('spr_textbox_top', 0, x1 + 32, y1, textboxWidth, 2, 0, c_white, 1);
    }
    renderer.draw_sprite_ext('spr_textbox_top', 0, x1 + 32, y2 + 1, textboxWidth, -2, 0, c_white, 1);
  }

  if (textboxHeight > 0) {
    renderer.draw_sprite_ext('spr_textbox_left', 0, x2 + 1, y1 + 32, -2, textboxHeight, 0, c_white, 1);
    renderer.draw_sprite_ext('spr_textbox_left', 0, x1, y1 + 32, 2, textboxHeight, 0, c_white, 1);
  }

  const jewelSubimg = (g.flag?.[8] ?? 0) === 0 ? ctxObj.cur_jewel / 10 : 0;
  renderer.draw_sprite_ext('spr_textbox_topleft', jewelSubimg, x1, y1, 2, 2, 0, c_white, 1);
  renderer.draw_sprite_ext('spr_textbox_topleft', jewelSubimg, x2 + 1, y1, -2, 2, 0, c_white, 1);
  renderer.draw_sprite_ext('spr_textbox_topleft', jewelSubimg, x1, y2 + 1, 2, -2, 0, c_white, 1);
  renderer.draw_sprite_ext('spr_textbox_topleft', jewelSubimg, x2 + 1, y2 + 1, -2, -2, 0, c_white, 1);
}

/**
 * GML scr_dbox()
 * Draws either Light World (`global.darkzone == 0`) or Dark World (`global.darkzone == 1`) dialogue box.
 */
export function scr_dbox(dialoguerArg = null, rendererArg = null) {
  const self = dialoguerArg || this;
  if (!self) return;
  const renderer = rendererArg || self._engine?.renderer || getRuntimeRefs().renderer || getLangRenderer();
  if (!renderer) return;

  const g = getLangGlobals();
  const roomMgr = self._engine?.roomManager || getRuntimeRefs().roomManager || null;
  const xxx = roomMgr ? roomMgr.camera_get_view_x() : 0;
  const yyy = roomMgr ? roomMgr.camera_get_view_y() : 0;
  self.xxx = xxx;
  self.yyy = yyy;

  const side = Number(self.side) || 0;
  const darkzone = Number(g.darkzone) || 0;

  if (darkzone === 0) {
    const off = side * 155;
    renderer.draw_sprite_ext('spr_pxwhite', 0, xxx + 16, yyy + 5 + off, 289, 76, 0, c_white, 1);
    renderer.draw_sprite_ext('spr_pxwhite', 0, xxx + 19, yyy + 8 + off, 283, 70, 0, c_black, 1);
  } else if (darkzone === 1) {
    renderer.draw_set_color(c_black);
    if (side === 0) {
      renderer.draw_rectangle(xxx + 38, yyy + 16, xxx + 602, yyy + 154, false);
      scr_darkbox(renderer, (xxx + 32) - 8, (yyy + 10) - 8, xxx + 608 + 8, yyy + 160 + 8, self);
    } else {
      renderer.draw_rectangle(xxx + 38, yyy + 326, xxx + 602, yyy + 464, false);
      scr_darkbox(renderer, (xxx + 32) - 8, (yyy + 320) - 8, xxx + 608 + 8, yyy + 470 + 8, self);
    }
  }
}

/**
 * GML scr_facechoice()
 */
export function scr_facechoice(dialoguerArg = null, faceTarget = 'obj_face') {
  const self = dialoguerArg || this;
  if (!self || !self.writer) return null;
  const f = Number(self.f) || 1;
  self.myface = self.instance_create(
    self.writer.x + (8 * f),
    self.writer.y + (5 * f),
    faceTarget,
  );
  return self.myface;
}

function encodeEmotionArg(emotion) {
  if (typeof emotion === 'number' && Number.isFinite(emotion)) {
    if (emotion >= 10) {
      if (emotion < 36) {
        return String.fromCharCode(55 + emotion);
      }
      return String.fromCharCode(61 + emotion);
    }
    return String(emotion);
  }
  return String(emotion ?? 0);
}

/**
 * GML scr_susface(msgno, emotion)
 */
export function scr_susface(msgno, emotion) {
  const g = getLangGlobals();
  if (!Array.isArray(g.msg)) g.msg = new Array(100).fill(' ');
  g.msg[msgno] = stringsetsubloc('\\TX \\F0 \\E~1 \\FS \\TS %', encodeEmotionArg(emotion), 'scr_susface_slash_scr_susface_gml_1_0');
  return g.msg[msgno];
}

/**
 * GML scr_ralface(msgno, emotion)
 */
export function scr_ralface(msgno, emotion) {
  const g = getLangGlobals();
  if (!Array.isArray(g.msg)) g.msg = new Array(100).fill(' ');
  g.msg[msgno] = stringsetsubloc('\\TX \\F0 \\E~1 \\FR \\TR %', encodeEmotionArg(emotion), 'scr_ralface_slash_scr_ralface_gml_1_0');
  return g.msg[msgno];
}

/**
 * GML scr_noeface(msgno, emotion)
 */
export function scr_noeface(msgno, emotion) {
  const g = getLangGlobals();
  if (!Array.isArray(g.msg)) g.msg = new Array(100).fill(' ');
  g.msg[msgno] = stringsetsubloc('\\TX \\F0 \\E~1 \\FN \\TN %', encodeEmotionArg(emotion), 'scr_noeface_slash_scr_noeface_gml_1_0');
  return g.msg[msgno];
}

/**
 * GML scr_noface(msgno)
 */
export function scr_noface(msgno) {
  const g = getLangGlobals();
  if (!Array.isArray(g.msg)) g.msg = new Array(100).fill(' ');
  g.msg[msgno] = stringsetloc('\\TX \\F0 \\T0 %', 'scr_noface_slash_scr_noface_gml_1_0');
  return g.msg[msgno];
}

/**
 * GML scr_lanface(msgno, emotion)
 */
export function scr_lanface(msgno, emotion) {
  const g = getLangGlobals();
  if (!Array.isArray(g.msg)) g.msg = new Array(100).fill(' ');
  g.msg[msgno] = stringsetsubloc('\\TX \\F0 \\E~1 \\FL \\TL %', encodeEmotionArg(emotion), 'scr_lanface_slash_scr_lanface_gml_1_0');
  return g.msg[msgno];
}

/**
 * GML scr_torface(msgno, emotion)
 */
export function scr_torface(msgno, emotion) {
  const g = getLangGlobals();
  if (!Array.isArray(g.msg)) g.msg = new Array(100).fill(' ');
  g.msg[msgno] = stringsetsubloc('\\TX \\F0 \\E~1 \\FT \\TT %', encodeEmotionArg(emotion), 'scr_torface_slash_scr_torface_gml_1_0');
  return g.msg[msgno];
}

/**
 * GML scr_asgface(msgno, emotion)
 */
export function scr_asgface(msgno, emotion) {
  const g = getLangGlobals();
  if (!Array.isArray(g.msg)) g.msg = new Array(100).fill(' ');
  g.msg[msgno] = stringsetsubloc('\\TX \\F0 \\E~1 \\FA \\TA %', encodeEmotionArg(emotion), 'scr_asgface_slash_scr_asgface_gml_1_0');
  return g.msg[msgno];
}

/**
 * GML scr_kingface(msgno, emotion)
 */
export function scr_kingface(msgno, emotion) {
  const g = getLangGlobals();
  if (!Array.isArray(g.msg)) g.msg = new Array(100).fill(' ');
  const emo = encodeEmotionArg(emotion);
  if (((g.chapter ?? 2) === 1 && (g.plot ?? 0) >= 235) || (g.chapter ?? 2) >= 2) {
    g.msg[msgno] = stringsetsubloc('\\TX \\F0 \\E~1 \\FK \\TK %', emo, 'scr_kingface_slash_scr_kingface_gml_3_0');
  } else {
    g.msg[msgno] = stringsetsubloc('\\TX \\F0 \\E~1 \\TK %', emo, 'scr_kingface_slash_scr_kingface_gml_7_0');
  }
  return g.msg[msgno];
}

/**
 * GML scr_rudface(msgno, emotion)
 */
export function scr_rudface(msgno, emotion) {
  const g = getLangGlobals();
  if (!Array.isArray(g.msg)) g.msg = new Array(100).fill(' ');
  g.msg[msgno] = stringsetsubloc('\\TX \\F0 \\E~1 \\Fr \\Tr %', encodeEmotionArg(emotion), 'scr_rudface_slash_scr_rudface_gml_1_0');
  return g.msg[msgno];
}

/**
 * GML scr_rurusface(msgno, emotion)
 */
export function scr_rurusface(msgno, emotion) {
  const g = getLangGlobals();
  if (!Array.isArray(g.msg)) g.msg = new Array(100).fill(' ');
  g.msg[msgno] = stringsetsubloc('\\TX \\F0 \\E~1 \\Fu \\T0 %', encodeEmotionArg(emotion), 'scr_rurusface_slash_scr_rurusface_gml_1_0');
  return g.msg[msgno];
}

/**
 * GML scr_anyface(speaker, msgno, emotion)
 */
export function scr_anyface(speakerInput, msgno, emotion) {
  const emo = encodeEmotionArg(emotion);
  const speaker = String(speakerInput ?? '').toLowerCase();

  if (speaker === 'susie' || speaker === 'sus') return scr_susface(msgno, emotion);
  if (speaker === 'ralsei' || speaker === 'ral') return scr_ralface(msgno, emotion);
  if (speaker === 'noelle' || speaker === 'noe') return scr_noeface(msgno, emotion);
  if (speaker === 'toriel' || speaker === 'tor') return scr_torface(msgno, emotion);
  if (speaker === 'asgore' || speaker === 'asg') return scr_asgface(msgno, emotion);
  if (speaker === 'king' || speaker === 'kin') return scr_kingface(msgno, emotion);
  if (speaker === 'rudy' || speaker === 'rud') return scr_rudface(msgno, emotion);
  if (speaker === 'lancer' || speaker === 'lan') return scr_lanface(msgno, emotion);
  if (speaker === 'berdly' || speaker === 'ber') {
    return msgsetsubloc(msgno, '\\TX \\F0 \\E~1 \\FB \\TB %', emo, 'scr_anyface_slash_scr_anyface_gml_23_0');
  }
  if (speaker === 'alphys' || speaker === 'alp') {
    return msgsetsubloc(msgno, '\\TX \\F0 \\E~1 \\Fa \\Ta %', emo, 'scr_anyface_slash_scr_anyface_gml_24_0');
  }
  if (speaker === 'none' || speaker === 'x' || speaker === 'no name' || speaker === 'no_name') {
    return scr_noface(msgno);
  }
  if (speaker === 'rouxls' || speaker === 'rou') return scr_rurusface(msgno, emotion);
  if (speaker === 'queen' || speaker === 'que') {
    return msgsetsubloc(msgno, '\\TX \\F0 \\E~1 \\FQ \\TQ %', emo, 'scr_anyface_slash_scr_anyface_gml_27_0');
  }
  if (speaker === 'queen2' || speaker === 'que2') {
    return msgsetsubloc(msgno, '\\TX \\F0 \\E~1 \\F0 \\Tq %', emo, 'scr_anyface_slash_scr_anyface_gml_28_0_b');
  }
  if (speaker === 'sans' || speaker === 'san') {
    return msgsetsubloc(msgno, '\\TX \\F0 \\E~1 \\Fs \\Ts %', emo, 'scr_anyface_slash_scr_anyface_gml_28_0');
  }
  if (speaker === 'undyne' || speaker === 'und') {
    return msgsetsubloc(msgno, '\\TX \\F0 \\E~1 \\FU \\TU %', emo, 'scr_anyface_slash_scr_anyface_gml_29_0');
  }
  if (speaker === 'burgerpants') {
    return msgsetsubloc(msgno, '\\TX \\F0 \\E~1 \\Fb \\T0 %', emo, 'scr_anyface_slash_scr_anyface_gml_30_0');
  }
  if (speaker === 'sneo') {
    return msgsetsub(msgno, '\\TX \\F0 \\E~1 \\Tp %', emo);
  }
  return undefined;
}

/**
 * GML scr_anyface_next(speaker, emotion)
 */
export function scr_anyface_next(speaker, emotion) {
  const g = getLangGlobals();
  g.msgno = (Number(g.msgno) || 0) + 1;
  return scr_anyface(speaker, g.msgno, emotion);
}

/**
 * GML scr_speaker(speaker)
 */
export function scr_speaker(speaker) {
  const g = getLangGlobals();
  const darkzone = Number(g.darkzone) || 0;
  const fighting = Number(g.fighting) || 0;
  const chapter = g.chapter ?? 2;
  const plot = Number(g.plot) || 0;
  const flag30 = g.flag?.[30] ?? 0;

  g.typer = 5;
  if (darkzone === 1) g.typer = 6;
  if (fighting === 1) g.typer = 4;
  g.fc = 0;
  g.fe = 0;

  if (speaker === 'silent' && darkzone === 0) g.typer = 2;
  if (speaker === 'silent' && darkzone === 1) g.typer = 36;
  if (speaker === 'balloon' || speaker === 'enemy') g.typer = 50;
  if (speaker === 'sans') {
    g.typer = 14;
    g.fc = 6;
  }
  if (speaker === 'undyne' || speaker === 'und') {
    g.typer = 17;
    g.fc = 9;
  }
  if (speaker === 'temmie' || speaker === 'tem') g.typer = 21;
  if (speaker === 'jevil') g.typer = 35;
  if (speaker === 'catti') g.fc = 13;
  if (speaker === 'jockington' || speaker === 'joc') g.fc = 14;
  if (speaker === 'catty' || speaker === 'caddy') g.fc = 16;
  if (speaker === 'bratty' || speaker === 'bra') g.fc = 17;
  if (speaker === 'rouxls' || speaker === 'rou') g.fc = 18;
  if (speaker === 'burgerpants' || speaker === 'bur') g.fc = 19;
  if (speaker === 'spamton') {
    g.typer = fighting === 0 ? 66 : 68;
  }
  if (speaker === 'sneo') g.typer = 67;
  if (speaker === 'susie' || speaker === 'sus') {
    g.fc = 1;
    g.typer = 10;
    if (darkzone === 1) {
      g.typer = fighting === 1 ? 47 : 30;
    }
  }
  if (speaker === 'ralsei' || speaker === 'ral') {
    g.fc = 2;
    g.typer = fighting === 1 ? 45 : 31;
    if (flag30 === 1) g.typer = 6;
  }
  if (speaker === 'noelle' || speaker === 'noe') {
    g.fc = 3;
    g.typer = darkzone === 0 ? 12 : 56;
    if (fighting === 1) g.typer = 59;
  }
  if (speaker === 'toriel' || speaker === 'tor') {
    g.fc = 4;
    g.typer = 7;
  }
  if (speaker === 'asgore' || speaker === 'asg') {
    g.fc = 10;
    g.typer = 18;
  }
  if (speaker === 'king' || speaker === 'kin') {
    g.fc = 20;
    g.typer = 33;
    if (chapter === 1 && plot < 235) g.typer = 36;
    if (fighting === 1) g.typer = 48;
  }
  if (speaker === 'rudy' || speaker === 'rud') {
    g.fc = 15;
    g.typer = 55;
  }
  if (speaker === 'lancer' || speaker === 'lan') {
    g.fc = 5;
    g.typer = fighting === 1 ? 46 : 32;
  }
  if (speaker === 'berdly' || speaker === 'ber') {
    g.fc = 12;
    g.typer = darkzone === 0 ? 13 : 57;
    if (fighting === 1) g.typer = 77;
  }
  if (speaker === 'alphys' || speaker === 'alp') {
    g.fc = 11;
    g.typer = 20;
  }
  if (speaker === 'queen' || speaker === 'que') {
    g.fc = 21;
    g.typer = 58;
  }
  if (speaker === 'queen_2' || speaker === 'que_2') {
    g.fc = 21;
    g.typer = 62;
  }
}

/**
 * GML scr_smallface_reset(index)
 */
export function scr_smallface_reset(idx) {
  const g = getLangGlobals();
  if (!Array.isArray(g.smalarm)) g.smalarm = [];
  if (!Array.isArray(g.smyy)) g.smyy = [];
  if (!Array.isArray(g.smxx)) g.smxx = [];
  if (!Array.isArray(g.smdir)) g.smdir = [];
  if (!Array.isArray(g.smspeed)) g.smspeed = [];
  if (!Array.isArray(g.smtype)) g.smtype = [];
  if (!Array.isArray(g.smimage)) g.smimage = [];
  if (!Array.isArray(g.smimagespeed)) g.smimagespeed = [];
  if (!Array.isArray(g.smsprite)) g.smsprite = [];
  if (!Array.isArray(g.smcolor)) g.smcolor = [];
  if (!Array.isArray(g.smstring)) g.smstring = [];

  g.smalarm[idx] = 5;
  g.smyy[idx] = 70;
  g.smxx[idx] = 170;
  g.smdir[idx] = 180;
  g.smspeed[idx] = 10;
  g.smtype[idx] = 3;
  g.smimage[idx] = g.fe ?? 0;
  g.smimagespeed[idx] = 0;
  g.smsprite[idx] = 'spr_face_s6';
  g.smcolor[idx] = c_white;
  g.smstring[idx] = stringsetloc('* ... what?', 'scr_smallface_reset_slash_scr_smallface_reset_gml_12_0');
}

/**
 * GML scr_smallface(index, charOrSprite, image, xOrPos, yOrPos, text)
 */
export function scr_smallface(idx, charOrSprite, image, xx, yy, str) {
  const g = getLangGlobals();
  scr_smallface_reset(idx);

  g.smsprite[idx] = 'spr_face_susie_alt';
  if (typeof charOrSprite === 'string') {
    if (charOrSprite === 'susie') g.smsprite[idx] = 'spr_face_susie_alt';
    else if (charOrSprite === 'ralsei') g.smsprite[idx] = 'spr_face_r_nohat';
    else if (charOrSprite === 'lancer') g.smsprite[idx] = 'spr_face_l0';
    else if (charOrSprite === 'noelle') g.smsprite[idx] = 'spr_face_n_matome';
    else if (charOrSprite === 'noelle_cropped') g.smsprite[idx] = 'spr_face_n_matome_cropped';
    else if (charOrSprite === 'queen') g.smsprite[idx] = scr_84_get_sprite('spr_face_queen');
    else if (charOrSprite === 'rouxls') g.smsprite[idx] = 'spr_face_rurus';
    else if (charOrSprite === 'berdly') g.smsprite[idx] = 'spr_face_berdly_dark';
    else if (charOrSprite === 'rudy') g.smsprite[idx] = 'spr_face_rudy';
    else if (charOrSprite === 'none' || charOrSprite === 'empty') g.smsprite[idx] = 'spr_empty';
    else g.smsprite[idx] = charOrSprite;
  } else {
    g.smsprite[idx] = charOrSprite === 0 ? 'spr_empty' : charOrSprite;
  }

  g.smimage[idx] = image;
  const fighting = Number(g.fighting) || 0;
  const darkzone = Number(g.darkzone) || 0;

  if (typeof xx === 'string') {
    if (fighting === 1) {
      if (xx === 'left') g.smxx[idx] = 60;
      else if (xx === 'leftmid') g.smxx[idx] = 160;
      else if (xx === 'mid' || xx === 'middle') g.smxx[idx] = 260;
      else if (xx === 'rightmid') g.smxx[idx] = 360;
      else if (xx === 'right') g.smxx[idx] = 460;
    } else {
      if (xx === 'left') g.smxx[idx] = 70;
      else if (xx === 'leftmid') g.smxx[idx] = 160;
      else if (xx === 'mid' || xx === 'middle') g.smxx[idx] = 260;
      else if (xx === 'rightmid') g.smxx[idx] = 360;
      else if (xx === 'right') g.smxx[idx] = 400;
    }
  } else {
    g.smxx[idx] = xx;
  }

  if (typeof yy === 'string') {
    if (fighting === 1) {
      if (yy === 'top') g.smyy[idx] = -10;
      else if (yy === 'mid' || yy === 'middle') g.smyy[idx] = 30;
      else if (yy === 'bottommid') g.smyy[idx] = 45;
      else if (yy === 'bottom') g.smyy[idx] = 56;
      if (yy === 'bottom' || yy === 'bottommid') {
        g.smdir[idx] = 90;
        g.smspeed[idx] = 4;
        g.smalarm[idx] = 10;
        g.smyy[idx] += 40;
        g.smxx[idx] -= 40;
      }
    } else {
      if (yy === 'top') g.smyy[idx] = -10;
      else if (yy === 'mid' || yy === 'middle') g.smyy[idx] = 30;
      else if (yy === 'bottommid') g.smyy[idx] = 50;
      else if (yy === 'bottom') g.smyy[idx] = 68;
      if (darkzone === 0) {
        if (yy === 'top') g.smyy[idx] = 160;
        else if (yy === 'mid' || yy === 'middle') g.smyy[idx] = 200;
        else if (yy === 'bottommid' || yy === 'bottom') g.smyy[idx] = 240;
      }
    }
  } else {
    g.smyy[idx] = yy;
  }

  g.smstring[idx] = str;
}

/**
 * GML scr_getbuttonsprite(control, isString)
 */
export function scr_getbuttonsprite(control, isString = true) {
  const g = getLangGlobals();
  if (isString) {
    if (control === 'A') return 'button_xbox_left';
    if (control === 'D') return 'button_xbox_right';
    if (control === 'W') return 'button_xbox_up';
    if (control === 'S') return 'button_xbox_down';
    if (control === 'l') return 'button_xbox_left_bumper';
    if (control === 'L') return 'button_xbox_left_trigger';
    if (control === 'r') return 'button_xbox_right_bumper';
    if (control === 'R') return 'button_xbox_right_trigger';
    if (control === 'j') return 'button_xbox_l';
    if (control === 'J') return 'button_xbox_r';
    if (control === 'Z') return 'button_xbox_a';
    if (control === 'X') return 'button_xbox_b';
    if (control === 'C') return 'button_xbox_x';
  }
  const gp = g.button0;
  if (control === gp) return 'button_xbox_a';
  if (control === g.button1) return 'button_xbox_b';
  if (control === g.button2) return 'button_xbox_x';
  return 'button_questionmark';
}
