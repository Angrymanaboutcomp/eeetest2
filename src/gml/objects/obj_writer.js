/**
 * Typewriter text engine (`obj_writer`), small portrait (`obj_smallface`), and choicers (`obj_choicer_neo`, `obj_choicer_old`).
 * 1:1 port of Deltarune Chapter 2 GML `obj_writer` + companion scripts.
 */

import { GMObject } from '../../engine/Instance.js';
import { getRuntimeRefs } from '../globals.js';
import {
  c_aqua,
  c_black,
  c_blue,
  c_dkgray,
  c_lime,
  c_maroon,
  c_navy,
  c_orange,
  c_purple,
  c_red,
  c_white,
  c_yellow,
  make_color_rgb,
  merge_color,
} from '../../engine/Renderer.js';
import { getLangGlobals, scr_84_get_font, scr_84_set_draw_font } from '../scripts/scr_lang.js';
import { scr_getbuttonsprite, scr_textsound, scr_texttype } from '../scripts/scr_texttype.js';

const COLOR_PINK_S = make_color_rgb(255, 128, 255);
const COLOR_MINT_V = make_color_rgb(128, 255, 128);
const SHADOW_WHITE_COLOR = merge_color(c_dkgray, c_navy, 0.5);

function gmlCharAt(str, oneBasedPos) {
  if (!str || oneBasedPos < 1 || oneBasedPos > str.length) return '';
  return str.charAt(oneBasedPos - 1);
}

function gmlStringInsert(sub, str, oneBasedPos) {
  const s = String(str ?? '');
  const idx = Math.max(0, Math.min(s.length, (Number(oneBasedPos) || 1) - 1));
  return s.slice(0, idx) + String(sub ?? '') + s.slice(idx);
}

function gmlStringDelete(str, oneBasedPos, count) {
  const s = String(str ?? '');
  const idx = Math.max(0, (Number(oneBasedPos) || 1) - 1);
  const cnt = Math.max(0, Number(count) || 0);
  return s.slice(0, idx) + s.slice(idx + cnt);
}

function iEx(manager, target) {
  if (!manager || !target) return false;
  if (typeof target === 'number') {
    // Reject GML sentinel dummy integers (e.g., 432432, 505050, -4)
    if (target <= 0 || target > 10000000) return false;
    return manager.instances.some((inst) => !inst.destroyed && inst.id === target);
  }
  return manager.instance_exists(target);
}

function scrKanaCheck(str) {
  const s = String(str ?? '');
  for (let i = 0; i < s.length; i++) {
    if (s.charCodeAt(i) >= 12352) return true;
  }
  return false;
}

function stringHashToNewline(str) {
  return String(str ?? '').replace(/#/g, '\n');
}

function ensureClassRegistered(manager, cls) {
  if (manager && cls && !manager.resolveClass(cls.objectName)) {
    manager.registerObjectClass(cls.objectName, cls);
  }
}

export class obj_smallface extends GMObject {
  static objectName = 'obj_smallface';

  create() {
    this.stringpos = 0;
    this.mystring = ' ';
    this.part = 1;
    this.partstring = ' ';
    this.type = 0;
    this.rate = 1;
    this.active = 0;
    this.finished = 0;
    this.mycolor = c_purple;
    this.alarm[0] = 1;
    this.getrid = 0;
    this.writergod = 'obj_writer';
    this.nowdir = 90;
    this.facealpha = 0;
  }

  onAlarm(index) {
    if (index === 0) {
      this.nowdir = this.direction;
      this.speed = 0;
      this.active = 1;
      if (this.type !== 2 && this.type !== 4) {
        this.finished = 1;
      }
    }
  }

  _drawCommon(renderer, cx, cy) {
    const g = getLangGlobals();
    if (this.facealpha < 1) {
      this.facealpha = Math.min(1, this.facealpha + 0.2);
    }
    renderer.draw_sprite_ext(
      this.sprite_index,
      this.image_index,
      this.x - cx,
      this.y - cy,
      this.image_xscale,
      this.image_yscale,
      this.image_angle,
      this.image_blend,
      this.facealpha,
    );
    renderer.draw_set_alpha(this.facealpha);

    if (this.type === 0 || this.type === 3) {
      scr_84_set_draw_font(renderer, 'main');
      renderer.draw_set_color(this.mycolor);
      renderer.draw_text((this.x + 70) - cx, (this.y + 10) - cy, stringHashToNewline(this.mystring));
    }
    if (this.type === 1 && this.active === 1 && this.getrid === 0) {
      scr_84_set_draw_font(renderer, 'main');
      renderer.draw_set_color(this.mycolor);
      renderer.draw_text((this.x + 70) - cx, (this.y + 15) - cy, stringHashToNewline(this.mystring));
      this.finished = 1;
    }
    if (this.type === 2 || this.type === 4) {
      if (this.active === 1) {
        scr_84_set_draw_font(renderer, 'main');
        renderer.draw_set_color(this.mycolor);
        if (this.finished === 0) {
          this.partstring += gmlCharAt(this.mystring, this.part);
          this.part += 1;
          if (this.part >= (String(this.mystring ?? '').length + 1)) {
            this.finished = 1;
          }
        }
        renderer.draw_text(
          (this.x + 70 + Math.random()) - cx,
          (this.y + 15 + Math.random()) - cy,
          stringHashToNewline(this.partstring),
        );
      }
    }

    if (iEx(this._manager, this.writergod)) {
      if (this.finished === 1 && this.getrid === 0) {
        this.finished = 2;
      }
    } else {
      this.instance_destroy();
    }

    if (this.getrid === 1) {
      this.direction = -this.nowdir;
      this.speed += 2;
      if (this.type === 3 || this.type === 4) {
        this.instance_destroy();
      }
    }

    renderer.draw_set_alpha(1);
    void g;
  }

  draw(renderer) {
    const g = getLangGlobals();
    if ((Number(g.darkzone) || 0) === 1 && renderer) {
      this._drawCommon(renderer, 0, 0);
    }
  }

  drawGUI(renderer) {
    const g = getLangGlobals();
    if ((Number(g.darkzone) || 0) === 0 && renderer) {
      const roomMgr = this._engine?.roomManager || getRuntimeRefs().roomManager;
      const cx = roomMgr ? roomMgr.camera_get_view_x() : 0;
      let cy = roomMgr ? roomMgr.camera_get_view_y() : 0;
      const dialoguer = this.instance_find('obj_dialoguer', 0);
      if (dialoguer && dialoguer.side === 0) {
        cy += 84;
      }
      this._drawCommon(renderer, cx, cy);
    }
  }
}

export class obj_choicer_neo extends GMObject {
  static objectName = 'obj_choicer_neo';

  create() {
    const g = getLangGlobals();
    this.sprite_index = null;
    this.alarm[1] = 3;
    this.canchoose = 0;
    this.dar = (Number(g.darkzone) || 0) + 1;
    if (!Array.isArray(g.flag)) g.flag = [];
    g.flag[33] = 0;
    this.fighting = 0;
    if ((Number(g.fighting) || 0) === 1 && this.instance_exists('obj_battlecontroller')) {
      this.fighting = 1;
    }
    this.image_xscale = this.dar;
    this.image_yscale = this.dar;
    this.remfc = Number(g.fc) || 0;
    g.fc = 0;

    const roomMgr = this._engine?.roomManager || getRuntimeRefs().roomManager;
    this.xx = roomMgr ? roomMgr.camera_get_view_x() : 0;
    this.yy = roomMgr ? roomMgr.camera_get_view_y() : 0;

    this.d = -1;
    const dialoguer = this.instance_find('obj_dialoguer', 0);
    if (dialoguer) {
      this.d = dialoguer.side;
    }
    if (this.fighting === 1) {
      this.d = 1;
    }
    this.d_add = 0;
    const mainchara = this.instance_find('obj_mainchara', 0);
    if (this.d === -1) {
      if (mainchara && mainchara.y <= (this.yy + (130 * this.dar))) {
        this.d_add = 155;
      }
    } else if (this.d !== 0) {
      this.d_add = 155;
    }

    this.chx = (140 * this.dar) + this.xx;
    this.chy = ((36 + this.d_add) * this.dar) + this.yy + (this.fighting * 30);
    this.hx = this.chx;
    this.hy = this.chy;
    this.mychoice = -1;
    g.choice = -1;
    this.choiced = 0;
    this.choicetotal = 3;
    this.textposx = [0, 0, 0, 0];
    this.textposy = [0, 0, 0, 0];
    this.heartposx = [0, 0, 0, 0];
    this.heartposy = [0, 0, 0, 0];
  }

  onAlarm(index) {
    const g = getLangGlobals();
    if (index === 1) {
      this.canchoose = 1;
      if ((Number(g.darkzone) || 0) === 1 && this.choicetotal === 2) {
        this.hy += 39;
        this.hx += 31;
      }
    } else if (index === 0) {
      this.other10();
    }
  }

  other10() {
    const g = getLangGlobals();
    const dialoguer = this.instance_find('obj_dialoguer', 0);
    if (dialoguer) {
      if (iEx(this._manager, dialoguer.writer)) {
        dialoguer.wwx = dialoguer.writer.x;
        dialoguer.wwy = dialoguer.writer.y;
      }
      this.withInstances('obj_face', (inst) => inst.instance_destroy());
      if (iEx(this._manager, dialoguer.writer)) {
        dialoguer.writer.instance_destroy();
      }
      g.fc = this.remfc;
      g.msc = (Number(g.msc) || 0) + 1;
      if (typeof g.scr_text === 'function') {
        g.scr_text(g.msc);
      } else if (typeof this._engine?.scr_text === 'function') {
        this._engine.scr_text(g.msc);
      }
      if (typeof dialoguer.other10 === 'function') {
        dialoguer.other10();
      }
    }
    if (this.fighting === 1) {
      this.withInstances('obj_writer', (inst) => inst.instance_destroy());
    }
    this.instance_destroy();
  }

  step() {
    const g = getLangGlobals();
    const refs = getRuntimeRefs();
    const input = this._engine?.input || refs.input;
    const renderer = this._engine?.renderer || refs.renderer;
    if (!Array.isArray(g.flag)) g.flag = [];
    g.flag[33] = (Number(g.flag[33]) || 0) + 1;

    if (this.textinit === undefined) {
      if (this.choicetotal === 1) {
        if ((Number(g.darkzone) || 0) === 0) {
          this.yy -= 2;
        } else {
          this.yy -= 3;
          if (g.lang === 'ja') this.yy -= 2;
        }
      }
      this.textinit = 1;
    }

    if (this.canchoose === 1) {
      const audio = this._engine?.audio || refs.audio;
      if (this.mychoice >= 0 && input?.button1_p()) {
        if (this.choiced === 0) {
          this.choiced = 1;
          g.choice = this.mychoice;
          if (audio && typeof audio.snd_play === 'function') {
            audio.snd_play('snd_select');
          }
          this.alarm[0] = 1;
        }
      }
      if (this.choiced === 0 && input) {
        const prevChoice = this.mychoice;
        if (input.left_h()) this.mychoice = 0;
        if (this.choicetotal >= 1 && input.right_h()) this.mychoice = 1;
        if (this.choicetotal >= 2 && input.up_h()) this.mychoice = 2;
        if (this.choicetotal >= 3 && input.down_h()) this.mychoice = 3;
        if (this.mychoice !== prevChoice && audio && typeof audio.snd_play === 'function') {
          audio.snd_play('snd_menumove');
        }
      }
    }

    if (renderer) {
      scr_84_set_draw_font(renderer, this.dar === 1 ? 'main' : 'mainbig');
    }
    const dar = this.dar;
    const xx = this.xx;
    const yy = this.yy;
    const dAdd = this.d_add;
    const fightOff = this.fighting * 30;
    const choicemsg = g.choicemsg || ['Yes', 'No', 'Maybe', "Don't know"];

    this.heartposx[0] = xx + (30 * dar);
    this.heartposy[0] = yy + ((34 + dAdd) * dar) + fightOff;
    this.textposx[0] = this.heartposx[0] + (16 * dar);
    this.textposy[0] = yy + ((13 + dAdd) * dar) + fightOff;

    if (this.choicetotal >= 1) {
      const s1 = stringHashToNewline(choicemsg[1] ?? '');
      const str1width = renderer ? renderer.string_width(s1) : s1.length * 8 * dar;
      this.heartposx[1] = (xx + (276 * dar)) - str1width;
      this.heartposy[1] = yy + ((34 + dAdd) * dar) + fightOff;
      this.textposx[1] = this.heartposx[1] + (16 * dar);
      this.textposy[1] = yy + ((13 + dAdd) * dar) + fightOff;
    }
    if (this.choicetotal >= 2) {
      const s0 = stringHashToNewline(choicemsg[0] ?? '');
      const s2 = stringHashToNewline(choicemsg[2] ?? '');
      const w0 = renderer ? renderer.string_width(s0) : s0.length * 8 * dar;
      const msg0right = this.heartposx[0] + (16 * dar) + w0;
      const msg1left = this.heartposx[1];
      let msg2width = (renderer ? renderer.string_width(s2) : s2.length * 8 * dar) + (16 * dar);
      if (this.choicetotal === 3) {
        const s3 = stringHashToNewline(choicemsg[3] ?? '');
        const msg3width = (renderer ? renderer.string_width(s3) : s3.length * 8 * dar) + (16 * dar);
        if (msg3width > msg2width) msg2width = msg3width;
      }
      this.heartposx[2] = (msg0right + ((msg1left - msg0right) / 2)) - (msg2width / 2);
      this.heartposy[2] = yy + ((16 + dAdd) * dar) + fightOff;
      this.textposx[2] = this.heartposx[2] + (16 * dar);
      this.textposy[2] = yy + ((13 + dAdd) * dar) + fightOff;
    }
    if (this.choicetotal >= 3) {
      this.heartposx[3] = this.heartposx[2];
      this.heartposy[3] = yy + ((60 + dAdd) * dar) + fightOff;
      this.textposx[3] = this.heartposx[3] + (16 * dar);
      this.textposy[3] = yy + ((56 + dAdd) * dar) + fightOff;
    }
    if (this.mychoice >= 0) {
      this.hx = this.heartposx[this.mychoice];
      this.hy = this.heartposy[this.mychoice];
    }
  }

  draw(renderer) {
    if (!renderer || this.canchoose !== 1) return;
    const g = getLangGlobals();
    const choicemsg = g.choicemsg || ['Yes', 'No', 'Maybe', "Don't know"];
    scr_84_set_draw_font(renderer, this.dar === 1 ? 'main' : 'mainbig');
    for (let i = 0; i < this.choicetotal + 1; i++) {
      renderer.draw_set_color(this.mychoice === i ? c_yellow : c_white);
      renderer.draw_text(this.textposx[i], this.textposy[i], stringHashToNewline(choicemsg[i] ?? ''));
    }
    renderer.draw_sprite_ext('spr_heartsmall', 0, this.hx, this.hy, this.image_xscale, this.image_yscale, 0, c_white, 1);
  }
}

export class obj_choicer_old extends GMObject {
  static objectName = 'obj_choicer_old';

  create() {
    const g = getLangGlobals();
    const roomMgr = this._engine?.roomManager || getRuntimeRefs().roomManager;
    this.sprite_index = 'spr_heartsmall';
    this.alarm[1] = 3;
    this.canchoose = 0;
    this.dar = (Number(g.darkzone) || 0) + 1;
    this.image_xscale = this.dar;
    this.image_yscale = this.dar;
    this.add = roomMgr ? roomMgr.camera_get_view_x() : 0;
    const camY = roomMgr ? roomMgr.camera_get_view_y() : 0;
    this.x = (89 * this.dar) + this.add;
    this.y = (210 * this.dar) + camY;

    this.d = -1;
    const dialoguer = this.instance_find('obj_dialoguer', 0);
    if (dialoguer) this.d = dialoguer.side;

    const mainchara = this.instance_find('obj_mainchara', 0);
    if (this.d === -1) {
      if (mainchara && mainchara.y > (camY + (130 * this.dar))) {
        this.y -= 155 * this.dar;
      }
    } else if (this.d === 0) {
      this.y -= 155 * this.dar;
    }
    this.mychoice = 0;
    g.choice = -1;
    this.choiced = 0;
  }

  onAlarm(index) {
    if (index === 1) {
      this.canchoose = 1;
    } else if (index === 0) {
      this.other10();
    }
  }

  other10() {
    const g = getLangGlobals();
    const dialoguer = this.instance_find('obj_dialoguer', 0);
    if (dialoguer) {
      if (iEx(this._manager, dialoguer.writer)) {
        dialoguer.wwx = dialoguer.writer.x;
        dialoguer.wwy = dialoguer.writer.y;
      }
      this.withInstances('obj_face', (inst) => inst.instance_destroy());
      if (iEx(this._manager, dialoguer.writer)) {
        dialoguer.writer.instance_destroy();
      }
      g.msc = (Number(g.msc) || 0) + 1;
      if (typeof g.scr_text === 'function') {
        g.scr_text(g.msc);
      } else if (typeof this._engine?.scr_text === 'function') {
        this._engine.scr_text(g.msc);
      }
      if (typeof dialoguer.other10 === 'function') {
        dialoguer.other10();
      }
    }
    this.instance_destroy();
  }

  step() {
    const g = getLangGlobals();
    const input = this._engine?.input || getRuntimeRefs().input;
    if (!input) return;

    if (input.button1_p()) {
      if (this.canchoose === 1 && this.choiced === 0) {
        this.choiced = 1;
        g.choice = this.mychoice;
        this.alarm[0] = 1;
      }
    }
    if (input.left_p() || input.right_p()) {
      this.mychoice = this.mychoice === 0 ? 1 : 0;
      this.x = (this.mychoice === 1 ? 185 * this.dar : 89 * this.dar) + this.add;
    }
  }

  draw(renderer) {
    this.draw_self(renderer);
  }
}

/**
 * GML scr_asterskip()
 */
export function scr_asterskip(writerArg = null, insertPos = 1) {
  const writer = writerArg || this;
  if (!writer) return;
  if (writer.aster === 1 && writer.autoaster === 1) {
    writer.length += 2;
    writer.mystring = gmlStringInsert('||', writer.mystring, insertPos);
  }
  if (writer.aster === 2) {
    writer.aster = 1;
  }
}

/**
 * GML scr_nextmsg()
 */
export function scr_nextmsg(writerArg = null) {
  const writer = writerArg || this;
  if (!writer) return;
  writer.msgno += 1;
  writer.lineno = 0;
  writer.aster = 0;
  writer.halt = 0;
  writer.pos = 1;
  writer.alarm[0] = 1;
  writer.drawaster = 1;
  writer.autoaster = 1;
  writer.miniface_pos = 0;
  writer.miniface_current_pos = -1;
  writer.mystring = writer.nstring?.[writer.msgno] ?? '%%';
  writer.formatted = 0;
  writer.wxskip = 0;
  writer.sound_played = 0;
  writer.forcebutton1 = 0;
  if (writer.rate < 3) {
    writer.firstnoise = 0;
    writer.alarm[2] = 1;
  }
}

/**
 * GML scr_terminate_writer()
 */
export function scr_terminate_writer(managerOrCaller) {
  const manager = managerOrCaller?._manager || managerOrCaller;
  const input = managerOrCaller?._engine?.input || manager?.engine?.input;
  if (!manager) return 0;

  let writerKilled = 0;
  let writerKillable = 0;
  let writerEnded = 0;

  if (manager.instance_exists('obj_writer')) {
    const writers = manager.findMatching('obj_writer');
    for (const w of writers) {
      if (w.reachedend === 1) {
        writerEnded += 1;
      }
    }
    if (writerEnded === manager.instance_number('obj_writer')) {
      writerKillable = 1;
    }
  } else {
    writerKilled = 1;
  }

  if (input?.button1_p() && writerKillable === 1) {
    manager.withInstances('obj_writer', (w) => w.instance_destroy());
    writerKilled = 1;
  }
  return writerKilled;
}

export function scr_writer_autocenter(managerOrVal, maybeVal = undefined) {
  const manager = maybeVal !== undefined ? (managerOrVal?._manager || managerOrVal) : null;
  const val = maybeVal !== undefined ? maybeVal : managerOrVal;
  manager?.withInstances('obj_writer', (w) => {
    w.autocenter = val;
  });
}

export function scr_writer_sethspace(managerOrVal, maybeVal = undefined) {
  const manager = maybeVal !== undefined ? (managerOrVal?._manager || managerOrVal) : null;
  const val = maybeVal !== undefined ? maybeVal : managerOrVal;
  manager?.withInstances('obj_writer', (w) => {
    w.rate = val;
  });
}

export function scr_writer_setshake(managerOrVal, maybeVal = undefined) {
  const manager = maybeVal !== undefined ? (managerOrVal?._manager || managerOrVal) : null;
  const val = maybeVal !== undefined ? maybeVal : managerOrVal;
  manager?.withInstances('obj_writer', (w) => {
    w.shake = val;
  });
}

export function scr_writer_setspeed(managerOrVal, maybeVal = undefined) {
  const manager = maybeVal !== undefined ? (managerOrVal?._manager || managerOrVal) : null;
  const val = maybeVal !== undefined ? maybeVal : managerOrVal;
  manager?.withInstances('obj_writer', (w) => {
    w.rate = val;
  });
}

const PAUSE_FRAMES_MAP = {
  '1': 5,
  '2': 10,
  '3': 15,
  '4': 20,
  '5': 30,
  '6': 40,
  '7': 60,
  '8': 90,
  '9': 150,
};

const FACE_CODE_MAP = {
  '0': 0,
  S: 1,
  R: 2,
  N: 3,
  T: 4,
  L: 5,
  s: 6,
  U: 9,
  A: 10,
  a: 11,
  B: 12,
  b: 19,
  r: 15,
  u: 18,
  K: 20,
  Q: 21,
};

function applyFaceExpressionCode(g, nextchar2) {
  if (!nextchar2) return;
  const code = nextchar2.charCodeAt(0);
  if (code >= 48 && code <= 57) {
    g.fe = Number(nextchar2);
  } else if (code >= 65 && code <= 90) {
    g.fe = code - 55;
  } else if (code >= 97 && code <= 122) {
    g.fe = code - 61;
  }
}

export class obj_writer extends GMObject {
  static objectName = 'obj_writer';

  create() {
    const g = getLangGlobals();
    this.skipme = 0;
    this.forcebutton1 = 0;
    this.textsound = 'snd_text';
    this.charline = 33;
    this.originalcharline = this.charline;
    this.hspace = 8;
    this.vspace = 18;
    this.rate = 1;
    this.mycolor = c_white;
    this.myfont = scr_84_get_font('main');
    this.shake = 0;
    this.special = 0;
    this.skippable = 1;
    this.automash_timer = 0;
    if ((g.flag?.[6] ?? 0) === 1) {
      this.skippable = 0;
    }
    this.f = (Number(g.darkzone) || 0) === 1 ? 2 : 1;
    this.prevent_mash_buffer = 0;
    this.formattext = true;
    this.textscale = 1;

    scr_texttype(this);

    this.autoaster = 1;
    this.drawaster = 1;
    this.pos = 2;
    this.lineno = 0;
    this.aster = 0;
    this.halt = 0;
    this.reachedend = 0;
    this.xcolor = c_black;
    this.wxskip = 0;
    this.msgno = 0;
    this.first_alarm = 0;
    this.firstnoise = 0;
    this.noiseskip = 0;
    this.formatted = 0;
    this.colorchange = 0;
    this.fontchange = 0;
    this.sound_played = 0;
    this.sound_timer = 0;
    this.sound_count = 0;
    this.jpspecial = 0;
    this.jpused = 0;
    this.writingx = this.x;
    this.writingy = this.y;
    this.dialoguer = 0;
    this.smallface = 505050;
    this.faced = 0;
    this.facedever = 0;
    this.facer = 0;
    this.siner = 0;
    this.specfade = 1;
    this.autocenter = 0;
    this.miniface_current_pos = -1;
    this.miniface_pos = 0;
    this.miniface_drawn = 0;
    this.specx = new Array(7);
    this.specy = new Array(7);
    for (let i = 0; i < 7; i += 1) {
      this.specx[i] = i * 6;
      this.specy[i] = i * 6;
    }

    const msgArr = Array.isArray(g.msg) ? g.msg : ['%%'];
    this.mystring = String(msgArr[0] ?? '%%');
    this.nstring = new Array(100);
    for (let j = 0; j < 100; j += 1) {
      this.nstring[j] = msgArr[j] !== undefined ? String(msgArr[j]) : '%%';
    }
    this.length = this.mystring.length;
    this.alarm[0] = this.rate;
    if (this.rate < 3) {
      this.alarm[2] = 1;
    } else {
      scr_textsound(this);
    }
  }

  onAlarm(index) {
    if (index === 0) {
      this._onAlarm0();
    } else if (index === 1) {
      if (this.pos < this.length + 2) {
        scr_textsound(this);
      }
    } else if (index === 2) {
      if (this.firstnoise === 0) {
        this.firstnoise = 1;
        scr_textsound(this);
      }
    }
  }

  _onAlarm0() {
    if (this.rate > 2) {
      this.alarm[1] = 1;
    } else {
      this.sound_timer -= 1;
      if (this.first_alarm === 1 && this.pos >= 2 && this.sound_timer <= 0) {
        scr_textsound(this);
      }
    }

    if (this.pos <= this.length) {
      this.alarm[0] = this.rate;
    } else {
      this.reachedend = 1;
    }

    if (this.first_alarm === 0) {
      const getchar = gmlCharAt(this.mystring, 1);
      if (getchar === '\\') {
        this.pos += 3;
      } else {
        this.pos += 1;
      }
      this.first_alarm = 1;
      return;
    }

    let getchar = gmlCharAt(this.mystring, this.pos);
    let nextchar = gmlCharAt(this.mystring, this.pos + 1);
    if (getchar === '`') {
      this.pos += 2;
      return;
    }
    if (getchar === '&' || getchar === '\n') {
      this.pos += 1;
    }
    if (getchar === '\\') {
      this.pos += 3;
    }
    if (getchar === '/') {
      this.halt = 1;
      if (nextchar === '%') {
        this.halt = 2;
      }
      this.alarm[0] = -1;
    }

    getchar = gmlCharAt(this.mystring, this.pos);
    nextchar = gmlCharAt(this.mystring, this.pos + 1);
    if (getchar === '|') {
      this.pos += 2;
    }
    if (getchar === '^') {
      this.pos += 2;
      if (this.alarm[0] > 0) {
        const delay = PAUSE_FRAMES_MAP[nextchar];
        if (delay) {
          this.alarm[0] += delay;
        }
      }
    }
    this.pos += 1;
  }

  _formatCurrentString() {
    const g = getLangGlobals();
    const roomMgr = this._engine?.roomManager || getRuntimeRefs().roomManager;
    const camX = roomMgr ? roomMgr.camera_get_view_x() : 0;
    const camY = roomMgr ? roomMgr.camera_get_view_y() : 0;
    const camW = roomMgr ? roomMgr.camera_get_view_width() : 640;
    const camH = roomMgr ? roomMgr.camera_get_view_height() : 480;

    if (this.dialoguer === 1) {
      if ((Number(g.fc) || 0) === 0) {
        this.charline = this.originalcharline;
        this.writingx = this.x;
      } else {
        this.charline = 26;
        this.writingx = this.x + (58 * this.f);
      }
      const dialoguer = this.instance_find('obj_dialoguer', 0);
      if (dialoguer && dialoguer.zurasucon === 2) {
        this.writingx = camX + dialoguer.remwriterx;
        if ((Number(g.fc) || 0) > 0) {
          this.writingx = camX + dialoguer.remwriterx + (58 * this.f);
        }
      }
    }

    this.length = this.mystring.length;
    let charpos = -1;
    let remspace = -1;
    let remchar = -1;
    let linecount = 0;
    let stringmax = 0;
    this.aster = 0;

    for (let i = 0; i < this.length + 1; i += 1) {
      let skip = 0;
      const thischar = gmlCharAt(this.mystring, i);
      if (thischar === '`') {
        i += 1;
      } else if (thischar === '/' || thischar === '%') {
        if (charpos > -1) charpos -= 1;
      } else if (thischar === '^') {
        if (charpos > -1) charpos -= 2;
      } else if (thischar === '\\') {
        if (charpos > -1) charpos -= 3;
        if (this.dialoguer === 1) {
          const nextchar = gmlCharAt(this.mystring, i + 1);
          const nextchar2 = gmlCharAt(this.mystring, i + 2);
          if (nextchar === 'E') {
            applyFaceExpressionCode(g, nextchar2);
          } else if (nextchar === 'F') {
            if (Object.prototype.hasOwnProperty.call(FACE_CODE_MAP, nextchar2)) {
              g.fc = FACE_CODE_MAP[nextchar2];
            }
            if ((Number(g.fc) || 0) === 0) {
              this.charline = this.originalcharline;
              this.writingx = this.x;
            } else {
              this.charline = 26;
              this.writingx = this.x + (58 * this.f);
              if (g.lang === 'ja') {
                this.writingx -= 8;
              }
            }
          } else if (nextchar === 'm') {
            this.drawaster = 0;
          } else if (nextchar === 's' && nextchar2 === '0') {
            this.skippable = 0;
          }
        }
      } else if (thischar === '&' || thischar === '\n') {
        if (charpos > stringmax) stringmax = charpos;
        remspace = -1;
        charpos = 0;
        linecount += 1;
        skip = 1;
        const nextchar = gmlCharAt(this.mystring, i + 1);
        if (this.aster === 1 && this.autoaster === 1 && nextchar !== '*' && g.lang !== 'ja') {
          charpos = 2;
          this.length += 2;
          this.mystring = gmlStringInsert('||', this.mystring, i + 1);
          i += 2;
        }
      }

      if (skip === 0) {
        if (thischar === ' ') {
          remspace = i;
          remchar = charpos;
        }
        if (thischar === '*') {
          this.aster = 1;
        }
        if (charpos >= this.charline) {
          if (remspace > 2) {
            this.mystring = gmlStringDelete(this.mystring, remspace, 1);
            this.mystring = gmlStringInsert('&', this.mystring, remspace);
            i = remspace + 1;
            if (remchar > stringmax) stringmax = remchar;
            remspace = -1;
            charpos = 1;
            linecount += 1;
            scr_asterskip(this, i);
          } else {
            if (charpos > stringmax) stringmax = charpos;
            this.mystring = gmlStringInsert('&', this.mystring, i);
            this.length += 1;
            charpos = 1;
            remspace = -1;
            linecount += 1;
            i += 1;
            scr_asterskip(this, i);
          }
        } else {
          charpos += 1;
        }
      }
    }

    if (this.autocenter === 1) {
      this.x = ((camX + (camW / 2)) - ((stringmax * this.hspace) / 2)) + 5;
      this.y = (camY + (camH / 2)) - ((this.writingy + ((linecount + 1) * this.vspace)) / 2) - 10;
    }
    if (charpos > stringmax) stringmax = charpos;
    this.formatted = 1;
  }

  _applyTyperCommand(nextchar2) {
    const g = getLangGlobals();
    const darkzone = Number(g.darkzone) || 0;
    const fighting = Number(g.fighting) || 0;
    const chapter = g.chapter ?? 2;
    const plot = Number(g.plot) || 0;

    if (nextchar2 === '0') {
      g.typer = darkzone === 1 ? 6 : 5;
    } else if (nextchar2 === '1') {
      g.typer = 2;
    } else if (nextchar2 === 'A') {
      g.typer = 18;
    } else if (nextchar2 === 'a') {
      g.typer = 20;
    } else if (nextchar2 === 'N') {
      g.typer = 12;
      if (darkzone === 1) g.typer = 56;
      if (fighting === 1) g.typer = 59;
    } else if (nextchar2 === 'n') {
      g.typer = 23;
    } else if (nextchar2 === 'B') {
      g.typer = 13;
      if (darkzone === 1) g.typer = 57;
      if (fighting === 1) g.typer = 77;
    } else if (nextchar2 === 'S') {
      g.typer = 10;
      if (darkzone === 1) {
        g.typer = fighting === 1 ? 47 : 30;
      }
    } else if (nextchar2 === 'R') {
      g.typer = fighting === 1 ? 45 : 31;
      if ((g.flag?.[30] ?? 0) === 1) g.typer = 6;
    } else if (nextchar2 === 'L') {
      g.typer = fighting === 1 ? 46 : 32;
    } else if (nextchar2 === 'X') {
      g.typer = 40;
    } else if (nextchar2 === 'r') {
      g.typer = 55;
    } else if (nextchar2 === 'T') {
      g.typer = 7;
    } else if (nextchar2 === 'J') {
      g.typer = 35;
    } else if (nextchar2 === 'K') {
      g.typer = 33;
      if (chapter === 1 && plot < 235) g.typer = 36;
      if (fighting === 1) g.typer = 48;
    } else if (nextchar2 === 'q') {
      g.typer = 62;
    } else if (nextchar2 === 'Q') {
      g.typer = 58;
    } else if (nextchar2 === 's') {
      g.typer = 14;
    } else if (nextchar2 === 'U') {
      g.typer = 17;
    } else if (nextchar2 === 'p') {
      g.typer = 67;
    } else {
      return;
    }

    scr_texttype(this);
    if (this.dialoguer === 1) {
      if ((Number(g.fc) || 0) === 0) {
        this.charline = this.originalcharline;
      } else {
        this.wxskip = 1;
      }
    }
  }

  _applyColorCode(code) {
    this.colorchange = 1;
    if (code === 'R') this.xcolor = c_red;
    else if (code === 'B') this.xcolor = c_blue;
    else if (code === 'Y') this.xcolor = c_yellow;
    else if (code === 'G') this.xcolor = c_lime;
    else if (code === 'W') this.xcolor = c_white;
    else if (code === 'X') this.xcolor = c_black;
    else if (code === 'P') this.xcolor = c_purple;
    else if (code === 'M') this.xcolor = c_maroon;
    else if (code === 'S') this.xcolor = COLOR_PINK_S;
    else if (code === 'V') this.xcolor = COLOR_MINT_V;
    else if (code === 'A') this.xcolor = c_aqua;
    else if (code === 'O') this.xcolor = c_orange;
    else if (code === '0') this.xcolor = this.mycolor;
  }

  draw(renderer) {
    if (!renderer) return;
    const g = getLangGlobals();
    const refs = getRuntimeRefs();
    const input = this._engine?.input || refs.input;
    const audio = this._engine?.audio || refs.audio;
    const manager = this._manager || refs.instances;

    this.button1 = 0;
    this.button2 = 0;
    this.button3 = 0;
    this.miniface_drawn = -1;

    if (input?.button1_p() && this.prevent_mash_buffer <= 0) {
      this.button1 = 1;
    }
    if (input?.button2_h() && this.prevent_mash_buffer <= 0) {
      this.button2 = 1;
    }
    if ((g.flag?.[10] ?? 0) === 1 && input?.button3_h()) {
      this.prevent_mash_buffer = 3;
      this.automash_timer = this.automash_timer === 0 ? 1 : 0;
      if (this.automash_timer === 0) this.button1 = 1;
      if (this.automash_timer === 1) this.button2 = 1;
    }
    if (this.forcebutton1) {
      this.button1 = 1;
    }
    this.prevent_mash_buffer -= 1;

    if (this.formatted === 0) {
      this._formatCurrentString();
    }

    let accept = 0;
    let wx = this.writingx;
    let wy = this.writingy;
    this.colorchange = 0;
    renderer.draw_set_font(this.myfont);
    renderer.draw_set_color(this.mycolor);

    if (this.halt === 0 && this.button2 === 1 && this.pos < this.length && this.skippable === 1) {
      this.skipme = 1;
    }
    if (this.skipme === 1) {
      this.pos = this.mystring.length + 1;
      this.reachedend = 1;
      this.alarm[0] = -1;
      this.alarm[1] = -1;
    }

    for (let n = 1; n < this.pos; n += 1) {
      accept = 1;
      let mychar = gmlCharAt(this.mystring, n);

      if (mychar === '`') {
        n += 1;
        mychar = gmlCharAt(this.mystring, n);
      } else if (mychar === '&' || mychar === '\n') {
        accept = 0;
        wx = this.writingx;
        if (this.wxskip === 1) {
          wx = this.writingx + (58 * this.f);
        }
        wy += this.vspace;
      } else if (mychar === '|') {
        accept = 0;
        wx += this.hspace;
      } else if (mychar === '^') {
        accept = 0;
        n += 1;
      } else if (mychar === '/') {
        this.halt = 1;
        if (gmlCharAt(this.mystring, n + 1) === '%') {
          this.halt = 2;
        }
        accept = 0;
      } else if (mychar === '%') {
        accept = 0;
        if (gmlCharAt(this.mystring, n - 1) === '/') {
          this.halt = 2;
        }
        if (gmlCharAt(this.mystring, n + 1) === '%') {
          this.instance_destroy();
          break;
        } else if (this.halt !== 2) {
          scr_nextmsg(this);
          break;
        }
      } else if (mychar === '\\') {
        const nextchar = gmlCharAt(this.mystring, n + 1);
        const nextchar2 = gmlCharAt(this.mystring, n + 2);

        if (nextchar === 'E') {
          applyFaceExpressionCode(g, nextchar2);
        } else if (nextchar === 'F') {
          if (Object.prototype.hasOwnProperty.call(FACE_CODE_MAP, nextchar2)) {
            g.fc = FACE_CODE_MAP[nextchar2];
          }
          if (this.dialoguer === 1) {
            if ((Number(g.fc) || 0) === 0) {
              this.charline = this.originalcharline;
              wx = this.x;
            } else {
              this.charline = 26;
              wx = this.x + (58 * this.f);
            }
          }
        } else if (nextchar === 'f' && this.faced === 0) {
          const fam = Number(nextchar2) || 0;
          if (!Array.isArray(g.sminstance)) g.sminstance = [];
          if (!iEx(manager, g.sminstance[fam])) {
            ensureClassRegistered(manager, obj_smallface);
            const sm = this.instance_create(g.smxx?.[fam] ?? 0, g.smyy?.[fam] ?? 0, obj_smallface);
            g.sminstance[fam] = sm;
            this.smallface = sm;
            if (sm) {
              sm.x += this.x;
              sm.y += this.y;
              sm.speed = g.smspeed?.[fam] ?? 0;
              sm.direction = g.smdir?.[fam] ?? 90;
              sm.type = g.smtype?.[fam] ?? 0;
              sm.sprite_index = g.smsprite?.[fam] ?? 'spr_smallface_s0';
              sm.image_speed = g.smimagespeed?.[fam] ?? 0;
              sm.image_index = g.smimage?.[fam] ?? 0;
              sm.alarm[0] = g.smalarm?.[fam] ?? 1;
              sm.mystring = g.smstring?.[fam] ?? ' ';
              sm.mycolor = g.smcolor?.[fam] ?? c_white;
              sm.writergod = this;
            }
          }
        } else if (nextchar === '*') {
          wx = Math.round(wx);
          const _sprite = scr_getbuttonsprite(nextchar2, true);
          let yOffset = 0;
          let xOffset = 0;
          const typer = Number(g.typer) || 0;
          if (typer === 50 || typer === 70 || typer === 71) {
            xOffset = -3;
            yOffset = -9;
          }
          renderer.draw_sprite_ext(_sprite, 0, wx + xOffset, wy + 2 + yOffset, 2, 2, 0, c_white, 1);
          if (_sprite === 'button_ps4_options') {
            wx += 8;
          }
        } else if (nextchar === 'T') {
          const prevFc = Number(g.fc) || 0;
          this._applyTyperCommand(nextchar2);
          if (this.dialoguer === 1 && prevFc === 0) {
            wx = this.x;
          }
          renderer.draw_set_font(this.myfont);
        } else if (nextchar === 's') {
          if (nextchar2 === '0') this.skippable = 0;
          else if (nextchar2 === '1') this.skippable = 1;
        } else if (nextchar === 'c') {
          this._applyColorCode(nextchar2);
        } else if (nextchar === 'C') {
          if (nextchar2 === '1') {
            if (!this.instance_exists('obj_choicer_old')) {
              ensureClassRegistered(manager, obj_choicer_old);
              this.choicer = this.instance_create(0, 0, obj_choicer_old);
            }
            this.halt = 5;
          } else if (nextchar2 === '2' || nextchar2 === '3' || nextchar2 === '4') {
            if (!this.instance_exists('obj_choicer_neo')) {
              ensureClassRegistered(manager, obj_choicer_neo);
              this.choicer = this.instance_create(0, 0, obj_choicer_neo);
              if (this.choicer) {
                this.choicer.choicetotal = Number(nextchar2) - 1;
              }
            }
            this.halt = 5;
          }
        } else if (nextchar === 'M') {
          const digit = Number(nextchar2);
          if (Number.isInteger(digit) && digit >= 0 && digit <= 9) {
            if (!Array.isArray(g.flag)) g.flag = [];
            g.flag[20] = digit;
          }
        } else if (nextchar === 'S') {
          if (this.sound_played === 0) {
            const idx = Number(nextchar2);
            if (Number.isInteger(idx) && idx >= 0 && idx < 10) {
              const snd = g.writersnd?.[idx];
              if (snd && audio) audio.snd_play(snd);
              this.sound_played = 1;
            }
          }
        } else if (nextchar === 'I') {
          const idx = Number(nextchar2);
          if (Number.isInteger(idx) && idx >= 0 && idx < 10) {
            const spr = g.writerimg?.[idx];
            if (spr) renderer.draw_sprite(spr, 0, wx, wy + 4);
          }
        } else if (nextchar === 'm') {
          this.drawaster = 0;
          const idx = Number(nextchar2);
          if (Number.isInteger(idx) && idx >= 0 && idx < 10) {
            let minifaceImage = 0;
            if (n >= this.miniface_current_pos) {
              minifaceImage = this.miniface_pos / 4;
              this.miniface_current_pos = n;
            }
            const spr = g.writerimg?.[idx];
            if (spr) {
              renderer.draw_sprite_ext(spr, minifaceImage, this.writingx - 8, wy - 4, 2, 2, 0, this.mycolor, 1);
            }
            this.miniface_drawn = idx;
          }
        }

        accept = 0;
        n += 2;
      }

      if (accept === 1) {
        if (this.drawaster === 0 && mychar === '*') {
          mychar = ' ';
        }
        if (this.colorchange === 1) {
          renderer.draw_set_color(this.xcolor);
        }
        if (mychar === '#' && gmlCharAt(this.mystring, n - 1) !== '`') {
          mychar = '\n';
        }
        if (this.jpspecial === 1) {
          if (scrKanaCheck(mychar)) {
            renderer.draw_set_font('fnt_ja_mainbig');
            this.jpused = 1;
          } else {
            renderer.draw_set_font(this.myfont);
            this.jpused = 0;
          }
        }

        const rx = this.shake > 0 ? Math.random() * this.shake : 0;
        const ry = this.shake > 0 ? Math.random() * this.shake : 0;

        if (this.special === 0) {
          renderer.draw_text_transformed(wx + rx, wy + ry, mychar, this.textscale, this.textscale, 0);
        } else if (this.special === 1) {
          const curColor = renderer.draw_get_color();
          if (curColor !== c_white && curColor !== c_black) {
            renderer.draw_text_color(wx + rx + 1, wy + ry + 1, mychar, this.xcolor, this.xcolor, this.xcolor, this.xcolor, 0.3);
            renderer.draw_text_color(wx + rx, wy + ry, mychar, this.xcolor, this.xcolor, this.xcolor, this.xcolor, 1);
          } else {
            renderer.draw_text_color(wx + rx + 1, wy + ry + 1, mychar, SHADOW_WHITE_COLOR, SHADOW_WHITE_COLOR, c_navy, c_navy, 1);
            renderer.draw_text(wx + rx, wy + ry, mychar);
          }
        } else if (this.special === 2) {
          renderer.draw_set_alpha(1 * this.specfade);
          renderer.draw_text(wx, wy, mychar);
          renderer.draw_set_alpha((0.3 + (Math.sin(this.siner / 14) * 0.1)) * this.specfade);
          renderer.draw_text(wx + 1, wy, mychar);
          renderer.draw_text(wx - 1, wy, mychar);
          renderer.draw_text(wx, wy + 1, mychar);
          renderer.draw_text(wx, wy - 1, mychar);
          renderer.draw_set_alpha((0.08 + (Math.sin(this.siner / 14) * 0.04)) * this.specfade);
          renderer.draw_text(wx + 1, wy + 1, mychar);
          renderer.draw_text(wx - 1, wy - 1, mychar);
          renderer.draw_text(wx - 1, wy + 1, mychar);
          renderer.draw_text(wx + 1, wy - 1, mychar);
          renderer.draw_set_alpha(1);
        } else if (this.special === 3) {
          renderer.draw_set_color(c_white);
          renderer.draw_set_alpha(1);
          renderer.draw_text(wx + Math.sin(this.siner / 4), wy + Math.cos(this.siner / 4), mychar);
          renderer.draw_set_alpha(0.5);
          renderer.draw_text(wx + Math.sin(this.siner / 5), wy + Math.cos(this.siner / 5), mychar);
          renderer.draw_text(wx + Math.sin(this.siner / 7), wy + Math.cos(this.siner / 7), mychar);
          renderer.draw_text(wx + Math.sin(this.siner / 9), wy + Math.cos(this.siner / 9), mychar);
          for (let i = 0; i < 7; i += 1) {
            const ddir = 315 + Math.random() * 15;
            if (n === 1) {
              const rad = (ddir * Math.PI) / 180;
              this.specx[i] += 2 * Math.cos(rad);
              this.specy[i] += -2 * Math.sin(rad);
              if (this.specx[i] >= 40) {
                this.specx[i] = 0;
                this.specy[i] = 0;
              }
            }
            renderer.draw_set_alpha(((40 - this.specx[i]) / 40) * 0.7);
            renderer.draw_text(wx + this.specx[i], wy + this.specy[i], mychar);
          }
          renderer.draw_set_alpha(1);
        }

        wx += this.hspace;
        if (g.lang === 'ja') {
          const code = mychar.charCodeAt(0) || 0;
          if (code < 256 || (code >= 65377 && code <= 65439)) {
            wx -= this.hspace / 2;
          }
        }
        if ((g.lang || 'en') === 'en') {
          if (this.myfont === 'fnt_comicsans' || this.myfont === 4) {
            if (mychar === 'w') wx += 2;
            else if (mychar === 'm') wx += 3;
            else if (mychar === 'i') wx -= 2;
            else if (mychar === 'l') wx -= 2;
            else if (mychar === 's') wx -= 1;
            else if (mychar === 'j') wx -= 1;
          }
          if (this.jpused === 1) {
            wx += 16;
          }
        }
      }
    }

    renderer.draw_set_alpha(1);
    renderer.draw_set_color(c_white);

    if (this.halt !== 0 && this.button1 === 1 && this.siner > 0) {
      if (this.halt === 1) {
        scr_nextmsg(this);
        this.withInstances('obj_smallface', (inst) => inst.instance_destroy());
      } else if (this.halt === 2) {
        this.withInstances('obj_smallface', (inst) => inst.instance_destroy());
        if (this.facer === 1) {
          this.withInstances('obj_face', (inst) => inst.instance_destroy());
        }
        this.instance_destroy();
      }
    }

    this.skipme = 0;
    this.siner += 1;
  }
}
