/**
 * Dark World Menu UI helpers & sub-objects.
 * 1:1 port of Deltarune Chapter 2 GML scripts & objects:
 * - scr_charbox, scr_charbox_x, scr_darkbox, scr_darkbox_black,
 *   draw_item_icon, scr_selectionmatrix, scr_dmenu_armor_selection_match
 * - obj_healwriter, obj_menuwriter, obj_lancergotchi
 * - initItemDatabases, registerDarkMenuObjects
 */

import { GMObject } from '../../engine/Instance.js';
import {
  c_aqua,
  c_black,
  c_dkgray,
  c_fuchsia,
  c_lime,
  c_maroon,
  c_purple,
  c_red,
  c_white,
  c_yellow,
  fa_left,
  fa_right,
  merge_color,
} from '../../engine/Renderer.js';
import { global, getRuntimeRefs, registerDatabaseHooks } from '../globals.js';
import {
  getLangRenderer,
  scr_84_get_sprite,
  scr_84_set_draw_font,
  stringsetsubloc,
} from './scr_lang.js';
import {
  string_hash_to_newline,
  scr_debug,
} from './gml_helpers.js';
import {
  scr_iteminfo_all,
  scr_itemname,
} from './scr_iteminfo.js';
import {
  scr_keyiteminfo_all,
  scr_keyitemcheck,
} from './scr_keyiteminfo.js';
import {
  scr_weaponinfo_all,
  scr_weaponinfo_mine,
} from './scr_weaponinfo.js';
import {
  scr_armorinfo_all,
  scr_armorinfo_mine,
} from './scr_armorinfo.js';
import {
  scr_spellinfo_all,
} from './scr_spellinfo.js';

function resolveRenderer(rendererArg = null, controller = null) {
  return rendererArg || controller?._engine?.renderer || getRuntimeRefs().renderer || getLangRenderer() || null;
}

function getChartotalFromGlobal(g = global) {
  let total = 0;
  for (let i = 0; i < 3; i += 1) {
    if ((g.char?.[i] ?? 0) !== 0) total += 1;
  }
  return total;
}

function scr_sideb_get_phase(g = global) {
  let phase = 0;
  if ((g.flag?.[916] ?? 0) === 0) {
    const f915 = g.flag?.[915] ?? 0;
    if (f915 > 0 && f915 < 4) phase = 1;
    if (f915 >= 4 && f915 < 7) phase = 2;
    if (f915 >= 7 && f915 < 20) phase = 3;
    if (f915 >= 20) phase = 4;
  }
  return phase;
}

/**
 * GML scr_charbox_x(partySlot)
 */
export function scr_charbox_x(arg0, chartotalOverride = null) {
  const chartotal = chartotalOverride !== null && chartotalOverride !== undefined
    ? chartotalOverride
    : (this && typeof this.chartotal === 'number' ? this.chartotal : getChartotalFromGlobal(global));

  if (arg0 === 0 && chartotal === 3) return 0;
  if (arg0 === 1 && chartotal === 3) return 212;
  if (arg0 === 2 && chartotal === 3) return 424;
  if (arg0 === 0 && chartotal === 2) return 106;
  if (arg0 === 1 && chartotal === 2) return 326;
  if (arg0 === 0 && chartotal === 1) return 212;
  return 0;
}

/**
 * GML scr_dmenu_armor_selection_match()
 */
export function scr_dmenu_armor_selection_match(globalObj = global) {
  const g = globalObj || global;
  if (g.submenu === 13 && g.submenucoord[14] !== g.submenucoord[13]) {
    g.submenucoord[14] = g.submenucoord[13];
  }
  if (g.submenu === 14 && g.submenucoord[13] !== g.submenucoord[14]) {
    g.submenucoord[13] = g.submenucoord[14];
  }
}

/**
 * GML draw_item_icon(x, y, iconIndex)
 * Accepts either (x, y, iconIndex, renderer) or (renderer, x, y, iconIndex).
 */
export function draw_item_icon(arg0, arg1, arg2, arg3 = null) {
  let renderer;
  let x;
  let y;
  let iconIdx;
  if (arg0 && typeof arg0 === 'object' && typeof arg0.draw_sprite_ext === 'function') {
    renderer = arg0;
    x = Number(arg1) || 0;
    y = Number(arg2) || 0;
    iconIdx = Number(arg3) || 0;
  } else {
    renderer = resolveRenderer(arg3);
    x = Number(arg0) || 0;
    y = Number(arg1) || 0;
    iconIdx = Number(arg2) || 0;
  }
  if (!renderer) return;
  renderer.draw_sprite_ext('spr_dmenu_items', iconIdx, x, y, 2, 2, 0, renderer.draw_get_color(), 1);
}

let _standaloneJewelCounter = 0;

/**
 * GML scr_darkbox(x1, y1, x2, y2)
 * Accepts (x1, y1, x2, y2, controllerOrRenderer, maybeRenderer) or (renderer, x1, y1, x2, y2, controller).
 */
export function scr_darkbox(arg0, arg1, arg2, arg3, arg4 = null, arg5 = null) {
  let renderer;
  let ctrl;
  let x1;
  let y1;
  let x2;
  let y2;

  if (arg0 && typeof arg0 === 'object' && typeof arg0.draw_sprite_ext === 'function') {
    renderer = arg0;
    x1 = Number(arg1) || 0;
    y1 = Number(arg2) || 0;
    x2 = Number(arg3) || 0;
    y2 = Number(arg4) || 0;
    ctrl = arg5 || (this && typeof this === 'object' ? this : null);
  } else {
    x1 = Number(arg0) || 0;
    y1 = Number(arg1) || 0;
    x2 = Number(arg2) || 0;
    y2 = Number(arg3) || 0;
    if (arg4 && typeof arg4.draw_sprite_ext === 'function') {
      renderer = arg4;
      ctrl = arg5 || (this && typeof this === 'object' ? this : null);
    } else {
      ctrl = arg4 || (this && typeof this === 'object' ? this : null);
      renderer = resolveRenderer(arg5, ctrl);
    }
  }

  if (!renderer) return;

  let jewel;
  if (ctrl && typeof ctrl === 'object') {
    ctrl.cur_jewel = (ctrl.cur_jewel || 0) + 1;
    jewel = ctrl.cur_jewel;
  } else {
    _standaloneJewelCounter += 1;
    jewel = _standaloneJewelCounter;
  }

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

  const subimg = (global.flag?.[8] ?? 0) === 0 ? jewel / 10 : 0;
  renderer.draw_sprite_ext('spr_textbox_topleft', subimg, x1, y1, 2, 2, 0, c_white, 1);
  renderer.draw_sprite_ext('spr_textbox_topleft', subimg, x2 + 1, y1, -2, 2, 0, c_white, 1);
  renderer.draw_sprite_ext('spr_textbox_topleft', subimg, x1, y2 + 1, 2, -2, 0, c_white, 1);
  renderer.draw_sprite_ext('spr_textbox_topleft', subimg, x2 + 1, y2 + 1, -2, -2, 0, c_white, 1);
}

/**
 * GML scr_darkbox_black(x1, y1, x2, y2)
 */
export function scr_darkbox_black(arg0, arg1, arg2, arg3, arg4 = null, arg5 = null) {
  let renderer;
  let ctrl;
  let x1;
  let y1;
  let x2;
  let y2;
  if (arg0 && typeof arg0 === 'object' && typeof arg0.draw_sprite_ext === 'function') {
    renderer = arg0;
    x1 = Number(arg1) || 0;
    y1 = Number(arg2) || 0;
    x2 = Number(arg3) || 0;
    y2 = Number(arg4) || 0;
    ctrl = arg5 || (this && typeof this === 'object' ? this : null);
  } else {
    x1 = Number(arg0) || 0;
    y1 = Number(arg1) || 0;
    x2 = Number(arg2) || 0;
    y2 = Number(arg3) || 0;
    ctrl = arg4 && typeof arg4.draw_rectangle !== 'function' ? arg4 : (this && typeof this === 'object' ? this : null);
    renderer = resolveRenderer(arg4 && typeof arg4.draw_rectangle === 'function' ? arg4 : arg5, ctrl);
  }
  if (!renderer) return;
  renderer.draw_set_color(c_black);
  renderer.draw_rectangle(x1 + 20, y1 + 20, x2 - 20, y2 - 20, false);
  scr_darkbox(x1, y1, x2, y2, ctrl, renderer);
}

/**
 * GML scr_selectionmatrix(x, y)
 */
export function scr_selectionmatrix(x, y, controller = null, rendererArg = null) {
  const ctrl = controller || (this && typeof this === 'object' ? this : {});
  const renderer = resolveRenderer(rendererArg, ctrl);
  if (!renderer) return;

  const slmxx = Number(x) || 0;
  const slmyy = Number(y) || 0;
  ctrl.slmxx = slmxx;
  ctrl.slmyy = slmyy;
  ctrl.s_siner = (ctrl.s_siner || 0) + 2;

  renderer.draw_set_color(ctrl.charcolor ?? c_aqua);
  renderer.draw_rectangle(slmxx, slmyy, slmxx + 210, slmyy + 3, false);

  for (let i = 0; i < 12; i += 1) {
    const myxx = ctrl.s_siner + (i * (10 * Math.PI));
    renderer.draw_set_alpha(Math.sin(myxx / 60));
    renderer.draw_line_width(slmxx, slmyy - 3, slmxx, slmyy + 33, 2);
    renderer.draw_line_width(slmxx + 210 + 1, slmyy - 3, slmxx + 210 + 1, slmyy + 33, 2);
    if (Math.cos(myxx / 60) < 0) {
      const sinVal = Math.sin(myxx / 60) * 30;
      renderer.draw_line_width((slmxx - sinVal) + 30, slmyy, (slmxx - sinVal) + 30, slmyy + 33, 2);
      renderer.draw_line_width((slmxx + 210 + sinVal) - 30, slmyy, (slmxx + 210 + sinVal) - 30, slmyy + 33, 2);
    }
  }
  renderer.draw_set_alpha(1);
}

const HP_FONT_CHARS = '0123456789-+';

function drawHpNumberText(renderer, xRight, yTop, value) {
  const text = String(value ?? 0);
  const spriteFont = renderer.getSpriteInfo('spr_numbersfontsmall');
  if (spriteFont && Array.isArray(spriteFont.frames) && spriteFont.frames.length >= 10) {
    const color = renderer.draw_get_color();
    const alpha = renderer.draw_get_alpha();
    const step = 8; // width 6 + sep 2
    const totalW = text.length * step - 2;
    let cursorX = xRight - totalW;
    for (let i = 0; i < text.length; i += 1) {
      const frame = HP_FONT_CHARS.indexOf(text[i]);
      if (frame >= 0) {
        renderer.draw_sprite_ext('spr_numbersfontsmall', frame, cursorX, yTop, 1, 1, 0, color, alpha);
      }
      cursorX += step;
    }
    return;
  }

  // Fallback using fnt_small scaled to match spr_numbersfontsmall (6x10, advance 8)
  const prevFont = renderer.draw_get_font();
  const prevHalign = renderer.draw_get_halign();
  renderer.draw_set_font(scr_84_get_sprite ? (global.font_map?.get('small') || 'fnt_small') : 'fnt_small');
  renderer.draw_set_halign(fa_right);
  renderer.draw_text_transformed(xRight, yTop + 1, text, 1.6, 2, 0);
  renderer.draw_set_halign(prevHalign);
  if (prevFont) renderer.draw_set_font(prevFont);
}

/**
 * GML scr_charbox()
 * Draws bottom party character HUD cards for active Dark World party members.
 */
export function scr_charbox(controller = null, rendererArg = null) {
  const ctrl = controller || (this && typeof this === 'object' ? this : null);
  const renderer = resolveRenderer(rendererArg, ctrl);
  if (!ctrl || !renderer) return;

  const xx = ctrl.xx || 0;
  const yy = ctrl.yy || 0;
  const bp = ctrl.bp || 0;
  const bpoff = ctrl.bpoff !== undefined ? ctrl.bpoff : (-bp + (ctrl.bpy || 0) + yy);
  const chartotal = ctrl.chartotal || 0;
  const havechar = ctrl.havechar || [0, 0, 0, 0];
  const charpos = ctrl.charpos || [0, 0, 0, 0];
  const hpcolor = ctrl.hpcolor || [c_aqua, c_fuchsia, c_lime, c_yellow];
  const mmy = ctrl.mmy || [0, 0, 0, 0];
  const bcolor = ctrl.bcolor ?? merge_color(merge_color(c_purple, c_black, 0.7), c_dkgray, 0.5);

  for (let c = 0; c < 4; c += 1) {
    if (havechar[c] !== 1) continue;

    const charcolor = hpcolor[c];
    ctrl.charcolor = charcolor;
    const gc = global.charturn;

    let xchunk = 0;
    if (charpos[c] === 0 && chartotal === 3) xchunk = 0;
    if (charpos[c] === 1 && chartotal === 3) xchunk = 213;
    if (charpos[c] === 2 && chartotal === 3) xchunk = 426;
    if (charpos[c] === 0 && chartotal === 2) xchunk = 108;
    if (charpos[c] === 1 && chartotal === 2) xchunk = 322;
    if (charpos[c] === 0 && chartotal === 1) xchunk = 213;

    if (gc === charpos[c]) {
      if ((global.myfight ?? 0) === 0) {
        scr_selectionmatrix(xx + xchunk, (480 - bp) + yy, ctrl, renderer);
      }
      if (mmy[c] > -32) mmy[c] -= 2;
      if (mmy[c] > -24) mmy[c] -= 4;
      if (mmy[c] > -16) mmy[c] -= 6;
      if (mmy[c] > -8) mmy[c] -= 8;
      if (mmy[c] < -32) mmy[c] = -64;
    } else if (mmy[c] < -14) {
      mmy[c] += 15;
    } else {
      mmy[c] = 0;
    }

    if (gc === charpos[c] || global.charselect === charpos[c] || global.charselect === 3) {
      renderer.draw_set_color(charcolor);
    } else {
      renderer.draw_set_color(bcolor);
    }

    renderer.draw_rectangle(
      xx + xchunk,
      (480 - bp - 3) + yy + mmy[c],
      xx + xchunk + 212,
      ((480 - bp) + yy) - 2,
      false,
    );
    renderer.draw_set_color(c_black);
    renderer.draw_rectangle(
      xx + xchunk + 2,
      (480 - bp - 1) + yy + mmy[c],
      xx + xchunk + 210,
      (480 - bp) + yy + mmy[c] + 33,
      false,
    );

    let bOffset = 480;
    if ((global.fighting ?? 0) === 0) bOffset = 430;
    if ((global.fighting ?? 0) === 1) bOffset = 336;

    const faceIdx = global.faceaction?.[charpos[c]] ?? 0;
    if (c === 0) {
      renderer.draw_sprite('spr_headkris', faceIdx, xx + 13 + xchunk, bpoff + bOffset + mmy[c]);
      renderer.draw_sprite(scr_84_get_sprite('spr_bnamekris'), 0, xx + 51 + xchunk, bpoff + bOffset + 3 + mmy[c]);
    } else if (c === 1) {
      renderer.draw_sprite('spr_headsusie', faceIdx, xx + 13 + xchunk, bpoff + bOffset + mmy[c]);
      renderer.draw_sprite(scr_84_get_sprite('spr_bnamesusie'), 0, xx + 51 + xchunk, bpoff + bOffset + 3 + mmy[c]);
    } else if (c === 2) {
      renderer.draw_sprite('spr_headralsei', faceIdx, xx + 13 + xchunk, bpoff + bOffset + mmy[c]);
      renderer.draw_sprite(scr_84_get_sprite('spr_bnameralsei'), 0, xx + 51 + xchunk, bpoff + bOffset + 3 + mmy[c]);
    } else if (c === 3) {
      renderer.draw_sprite('spr_headnoelle', faceIdx, xx + 13 + xchunk, bpoff + bOffset + mmy[c]);
      renderer.draw_sprite(scr_84_get_sprite('spr_bnamenoelle'), 0, xx + 51 + xchunk, bpoff + bOffset + 3 + mmy[c]);
    }

    renderer.draw_sprite('spr_hpname', 0, xx + 109 + xchunk, bpoff + bOffset + 11 + mmy[c]);

    const curHp = global.hp?.[c + 1] ?? 0;
    const maxHp = global.maxhp?.[c + 1] ?? 1;
    renderer.draw_set_color(c_white);
    if (maxHp > 0 && (curHp / maxHp) <= 0.25) {
      renderer.draw_set_color(c_yellow);
    }
    if (curHp <= 0) {
      renderer.draw_set_color(c_red);
    }

    drawHpNumberText(renderer, xx + 160 + xchunk, ((bpoff + bOffset) - 2) + mmy[c], curHp);
    renderer.draw_sprite('spr_hpslash', 0, xx + 159 + xchunk, ((bpoff + bOffset) - 4) + mmy[c]);
    drawHpNumberText(renderer, xx + 205 + xchunk, ((bpoff + bOffset) - 2) + mmy[c], maxHp);
    renderer.draw_set_halign(fa_left);

    renderer.draw_set_color(c_maroon);
    renderer.draw_rectangle(
      xx + 128 + xchunk,
      bpoff + bOffset + 11 + mmy[c],
      xx + 203 + xchunk,
      bpoff + bOffset + 19 + mmy[c],
      false,
    );
    if (curHp > 0 && maxHp > 0) {
      renderer.draw_set_color(charcolor);
      renderer.draw_rectangle(
        xx + 128 + xchunk,
        bpoff + bOffset + 11 + mmy[c],
        xx + xchunk + 128 + Math.ceil((curHp / maxHp) * 75),
        bpoff + bOffset + 19 + mmy[c],
        false,
      );
    }
  }
}

/**
 * Floating "+HP" heal feedback popup in Dark World menu (1:1 port of obj_healwriter).
 */
export class obj_healwriter extends GMObject {
  static objectName = 'obj_healwriter';

  create() {
    this.depth = -20;
    if (this.healamt === undefined) this.healamt = 12;
    this.kill = 0;
    this.vspeed = -6;
    this.friction = 0.2;
    this.image_alpha = 1.5;
  }

  step() {
    if (this.speed > 0 && this.friction > 0) {
      this.speed = Math.max(0, this.speed - this.friction);
    }
  }

  draw(renderer) {
    if (!renderer) return;
    scr_84_set_draw_font(renderer, 'mainbig');
    renderer.draw_set_color(c_lime);
    renderer.draw_set_alpha(this.image_alpha);
    const txt = stringsetsubloc('+~1', String(this.healamt), 'obj_healwriter_slash_Draw_0_gml_4_0');
    renderer.draw_text(this.x, this.y, string_hash_to_newline(txt));
    renderer.draw_set_alpha(1);
    this.image_alpha -= 0.1;
    if (this.image_alpha < 0) {
      this.instance_destroy();
    }
  }
}

/**
 * Party member reaction quote popup over charbox (1:1 port of obj_menuwriter).
 */
export class obj_menuwriter extends GMObject {
  static objectName = 'obj_menuwriter';

  create() {
    this.depth = -20;
    this.image_blend = c_white;
    if (this.who === undefined) this.who = -1;
    this.active = 0;
    this.withInstances('obj_menuwriter', (mw) => {
      mw.alarm[0] = 1;
    });
    this.image_alpha = 6;
    if (this.msg === undefined) this.msg = ' ';
  }

  onAlarm(index) {
    if (index === 0) {
      const testwho = this.who;
      this.withInstances('obj_menuwriter', (mw) => {
        if (mw.active === 1 && testwho === mw.who) {
          mw.instance_destroy();
        }
      });
      this.active = 1;
    }
  }

  draw(renderer) {
    if (!renderer) return;
    renderer.draw_set_color(this.image_blend);
    renderer.draw_set_alpha(this.image_alpha);
    scr_84_set_draw_font(renderer, 'main');
    renderer.draw_text(this.x, this.y, string_hash_to_newline(this.msg));
    renderer.draw_set_alpha(1);
    this.image_alpha -= 0.1;
    if (this.image_alpha < 0) {
      this.instance_destroy();
    }
    if (global.interact !== 5) {
      this.instance_destroy();
    }
  }
}

/**
 * Key item menu pet widget (1:1 port of obj_lancergotchi, guarding optional missing lancer sprites).
 */
export class obj_lancergotchi extends GMObject {
  static objectName = 'obj_lancergotchi';

  create() {
    this.image_xscale = 2;
    this.image_yscale = 2;
    this.image_speed = 0;
    this.dsprite = 'spr_lancer_dt';
    this.lsprite = 'spr_lancer_lt';
    this.rsprite = 'spr_lancer_rt';
    this.usprite = 'spr_lancer_ut';
    this.spinsprite = [this.dsprite, this.lsprite, this.usprite, this.rsprite];
    this.alarm[0] = 60;
    this.movecon = 4;
    this.con = 0;

    const rm = this._engine?.roomManager;
    const camX = rm ? rm.camera_get_view_x() : 0;
    const camY = rm ? rm.camera_get_view_y() : 0;
    this.minx = camX + 100;
    this.maxx = camX + 400;
    this.maxy = camY + 280;
    this.x = this.minx + 150;
    this.y = this.maxy;
    this.depth = -20;

    this.rouxls = scr_keyitemcheck(9, global) ? 1 : 0;
    this.starwalker = scr_keyitemcheck(14, global) ? 1 : 0;
    this.sleeptimer = 0;
    this.remmovecon = 0;
    this.gravity = 0;
    this.contimer = 0;
    this.contimermax = 30;
    this.spincount = 0;
    this.spintimer = 0;
    this.wavetimer = 0;

    const sideb = scr_sideb_get_phase(global);
    if ((global.flag?.[915] ?? 0) >= 1.5 && sideb >= 1) this.movecon = 10;
    if (sideb >= 3) this.movecon = 11;
    if ((global.plot ?? 0) >= 200) this.movecon = 4;

    if (this.movecon === 10) {
      this.alarm[0] = -10;
      this.sprite_index = 'spr_lancer_sleep';
      this.image_speed = 0.1;
      this.speed = 0;
      this.hspeed = 0;
      this.gravity = 0;
    } else if (this.movecon === 11) {
      this.alarm[0] = -10;
      this.sprite_index = 'spr_cutscene_20_lancer_stone';
      this.image_speed = 0;
      this.speed = 0;
      this.hspeed = 0;
      this.gravity = 0;
    }
  }

  onAlarm(index) {
    if (index === 0) {
      this.remmovecon = this.movecon;
      this.movecon = Math.floor(Math.random() * 5);
      if (this.movecon === this.remmovecon) {
        this.movecon = Math.floor(Math.random() * 5);
      }
      this.con = 0;
      if (this.sleeptimer >= 900) {
        this.movecon = 10;
      }
    }
  }

  step() {
    this.sleeptimer += 1;
    if (this.gravity !== 0) {
      this.vspeed += this.gravity;
    }
    if (this.movecon === 0 || this.movecon === 1) {
      if (this.con === 0) {
        if (this.movecon === 0) {
          this.hspeed = -4;
          this.sprite_index = this.lsprite;
        } else {
          this.hspeed = 4;
          this.sprite_index = this.rsprite;
        }
        this.con = 1;
        this.contimer = 0;
        this.contimermax = 30;
        if (Math.floor(Math.random() * 3) === 2) {
          this.sprite_index = Math.random() < 0.5 ? this.dsprite : 'spr_lancer_ut_flip';
          this.image_speed = 0.25;
        }
      } else if (this.con === 1) {
        this.contimer += 1;
        if (this.x < this.minx || this.x > this.maxx || this.contimer > this.contimermax) {
          this.hspeed = 0;
          this.sprite_index = Math.random() < 0.67 ? this.dsprite : 'spr_lancer_ut_flip';
          this.image_speed = 0.25;
          this.alarm[0] = 30;
          this.con = 2;
        }
      }
    } else if (this.movecon === 2 || this.movecon === 3) {
      if (this.con === 0) {
        if (this.movecon === 3) {
          this.vspeed = -8;
          this.gravity = 1;
          this.y -= 4;
          this.hspeed = (Math.random() * 8) - 4;
        }
        this.spincount = 0;
        this.spintimer = 0;
        this.con = 1;
        this.sprite_index = this.dsprite;
      } else if (this.con === 1) {
        if (this.y >= this.maxy) {
          this.gravity = 0;
          this.vspeed = 0;
        }
        if (this.x <= this.minx) {
          this.x += 4;
          this.hspeed = -this.hspeed;
        }
        if (this.x >= this.maxx) {
          this.x -= 4;
          this.hspeed = -this.hspeed;
        }
        this.spintimer += 1;
        if (this.spintimer >= 3) {
          const idx = this.spinsprite.indexOf(this.sprite_index);
          this.sprite_index = this.spinsprite[(idx + 1) % 4];
          this.spincount += 1;
          this.spintimer = 0;
        }
        if (this.spincount >= 8) {
          this.hspeed = 0;
          this.vspeed = 0;
          this.gravity = 0;
          this.con = 2;
          this.alarm[0] = 30;
        }
      }
    } else if (this.movecon === 4) {
      if (this.con === 0) {
        this.sprite_index = 'spr_lancer_wave';
        this.image_index = 0;
        this.image_speed = 0.5;
        this.wavetimer = 0;
        this.con = 1;
      } else if (this.con === 1) {
        this.wavetimer += 1;
        if (this.wavetimer >= 16) this.image_speed = 0;
        if (this.wavetimer >= 40) {
          this.alarm[0] = 2;
          this.con = 2;
        }
      }
    }

    if (global.submenu !== 4 || global.interact !== 5) {
      this.instance_destroy();
    }
  }

  draw(renderer) {
    if (!renderer) return;
    if (this.sprite_index && renderer.getSpriteInfo(this.sprite_index)) {
      this.draw_self(renderer);
    }
    if (this.rouxls === 1 && renderer.getSpriteInfo('spr_rurus_idle')) {
      renderer.draw_sprite_ext('spr_rurus_idle', 0, this.maxx + 70, this.maxy - 50, 2, 2, 0, c_white, 1);
    }
    if (this.starwalker === 1 && renderer.getSpriteInfo('spr_npc_originalstarwalker')) {
      const rm = this._engine?.roomManager;
      const camX = rm ? rm.camera_get_view_x() : 0;
      const camY = rm ? rm.camera_get_view_y() : 0;
      renderer.draw_sprite('spr_npc_originalstarwalker', 0, camX, camY);
    }
  }
}

/**
 * Registers obj_healwriter, obj_menuwriter, and obj_lancergotchi on InstanceManager.
 */
export function registerDarkMenuObjects(instances) {
  if (!instances || typeof instances.registerObjectClass !== 'function') return;
  for (const cls of [obj_healwriter, obj_menuwriter, obj_lancergotchi]) {
    if (!instances.resolveClass(cls.objectName)) {
      instances.registerObjectClass(cls.objectName, cls);
    }
  }
}

/**
 * Registers database initializer hooks on globals.js so scr_gamestart / initDarkWorldTestParty
 * populate item, keyitem, weapon, armor, and spell tables automatically.
 */
export function registerDarkMenuDatabaseHooks(globalObj = global, target = null) {
  const g = globalObj || global;
  registerDatabaseHooks({
    scr_iteminfo_all: () => {
      scr_iteminfo_all(g);
      scr_itemname(g);
    },
    scr_weaponinfo_mine: () => scr_weaponinfo_mine(target, g),
    scr_armorinfo_mine: () => scr_armorinfo_mine(target, g),
    scr_weaponinfo_all: () => scr_weaponinfo_all(target, g),
    scr_armorinfo_all: () => scr_armorinfo_all(target, g),
    scr_keyiteminfo_all: () => scr_keyiteminfo_all(target, g),
    scr_spellinfo_all: () => scr_spellinfo_all(g),
  });
}

/**
 * Initializes all Ch2 item, key item, weapon, armor, and spell databases and registers hooks on globals.js.
 */
export function initItemDatabases(globalObj = global, target = null) {
  const g = globalObj || global;
  registerDarkMenuDatabaseHooks(g, target);

  scr_iteminfo_all(g);
  scr_itemname(g);
  scr_keyiteminfo_all(target, g);
  scr_weaponinfo_mine(target, g);
  scr_weaponinfo_all(target, g);
  scr_armorinfo_mine(target, g);
  scr_armorinfo_all(target, g);
  scr_spellinfo_all(g);

  return g;
}

registerDarkMenuDatabaseHooks(global);

export { scr_debug };
