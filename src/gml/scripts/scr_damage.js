/**
 * Deltarune Overworld & Party Damage Scripts, Floating Damage Writer, and Screen Shake.
 * 1:1 port of:
 * - raw_dump/gml/gml_GlobalScript_scr_damage.gml (Ch1 & Ch2)
 * - raw_dump/gml/gml_GlobalScript_scr_damage_all_overworld.gml (Ch1 & Ch2)
 * - raw_dump/gml/gml_GlobalScript_scr_damage_cache.gml
 * - raw_dump/gml/gml_GlobalScript_scr_damage_calculation.gml
 * - raw_dump/gml/gml_GlobalScript_scr_element_damage_reduction.gml
 * - raw_dump/gml/gml_GlobalScript_scr_randomtarget_old.gml
 * - raw_dump/gml/gml_GlobalScript_scr_dead.gml
 * - raw_dump/gml/gml_GlobalScript_scr_gameover.gml (safe overworld recovery)
 * - raw_dump/gml/gml_Object_obj_dmgwriter_Create_0.gml & Draw_0.gml
 * - raw_dump/gml/gml_Object_obj_shake_Create_0.gml, Step_0.gml, Alarm_0.gml, Destroy_0.gml
 */

import { GMObject } from '../../engine/Instance.js';
import {
  c_aqua,
  c_black,
  c_lime,
  c_ltgray,
  c_purple,
  c_red,
  c_white,
  c_yellow,
  fa_left,
  fa_right,
  merge_color,
} from '../../engine/Renderer.js';
import { global, getRuntimeRefs } from '../globals.js';
import {
  camerax,
  cameray,
  choose,
  draw_get_color,
  draw_set_alpha,
  draw_set_color,
  draw_set_halign,
  draw_sprite_ext,
  draw_text_transformed,
  instance_create,
  instance_exists,
  instance_find,
  instance_number,
  room_goto,
  scr_84_get_sprite,
  scr_84_set_draw_font,
  snd_free_all,
  snd_play,
  snd_stop,
  withInstances,
  __view_get,
  __view_set,
  e__VW,
} from './gml_helpers.js';

const DAMAGE_FONT_CHARS = '0123456789+-%';

// Source: raw_dump/gml/gml_Object_obj_dmgwriter_Create_0.gml & Draw_0.gml
// Depth 0 from gml_GlobalScript___global_object_depths.gml
export class obj_dmgwriter extends GMObject {
  static objectName = 'obj_dmgwriter';

  create() {
    this.depth = 0;
    this.spec = 0;
    this.delaytimer = 0;
    this.delay = 2;
    this.active = 0;
    if (this.damage === undefined) {
      this.damage = Math.round(Math.random() * 600);
    }
    this.bounces = 0;
    if (this.type === undefined) {
      this.type = -1;
    }
    this.stretch = 0.2;
    this.stretchgo = 1;
    this.lightf = merge_color(c_purple, c_white, 0.6);
    this.lightb = merge_color(c_aqua, c_white, 0.5);
    this.lightg = merge_color(c_lime, c_white, 0.5);
    this.lighty = merge_color(c_yellow, c_white, 0.3);
    this.init = 0;
    this.kill = 0;
    this.killtimer = 0;
    this.killactive = 0;
    this.vstart = 0;
    this.flip = 90;
    this.damagemessage = '';
    this.withInstances('obj_dmgwriter', (dw) => {
      if (dw !== this && dw.type !== 3) {
        dw.killtimer = 0;
      }
    });
    this.specialmessage = 0;
    this.stayincamera = 1;
    this.xx = camerax();
    this.message_sprite = scr_84_get_sprite('spr_battlemsg');
  }

  step() {
    // Physics & timer updates run strictly at 30 FPS inside step()
    if (this.delaytimer < this.delay) {
      this.withInstances('obj_dmgwriter', (dw) => {
        dw.killtimer = 0;
      });
    }
    this.delaytimer += 1;
    if (this.delaytimer === this.delay) {
      this.vspeed = -5 - (Math.random() * 2);
      this.hspeed = 10;
      this.vstart = this.vspeed;
      this.flip = 90;
    }
    if (this.delaytimer >= this.delay) {
      if (this.hspeed > 0) this.hspeed -= 1;
      if (this.hspeed < 0) this.hspeed += 1;
      if (Math.abs(this.hspeed) < 1) this.hspeed = 0;

      if (this.init === 0) {
        this.damagemessage = String(this.damage ?? 0);
        if (this.type === 5) {
          this.damagemessage = `+${this.damage}%`;
        }
        if (this.type === 5 && this.damage < 0) {
          this.damagemessage = `${this.damage}%`;
        }
        this.init = 1;
      }

      if (this.bounces < 2) {
        this.vspeed += 1;
      }
      if (this.y > this.ystart && this.bounces < 2 && this.killactive === 0) {
        this.y = this.ystart;
        this.vspeed = this.vstart / 2;
        this.bounces += 1;
      }
      if (this.bounces >= 2 && this.killactive === 0) {
        this.vspeed = 0;
        this.y = this.ystart;
      }
      if (this.stretchgo === 1) {
        this.stretch += 0.4;
      }
      if (this.stretch >= 1.2) {
        this.stretch = 1;
        this.stretchgo = 0;
      }
      this.killtimer += 1;
      if (this.killtimer > 35) {
        this.killactive = 1;
      }
      if (this.killactive === 1) {
        this.kill += 0.08;
        this.y -= 4;
      }
      if (this.kill > 1) {
        this.instance_destroy();
      }
    }
    if (global.fighting === 1 && this.stayincamera === 1 && this.x >= (this.xx + 600)) {
      this.x = this.xx + 600;
    }
  }

  draw(renderer) {
    if (!renderer || this.delaytimer < this.delay) return;

    let color = c_white;
    if (this.type === 0) color = this.lightb;
    else if (this.type === 1) color = this.lightf;
    else if (this.type === 2) color = this.lightg;
    else if (this.type === 3) color = c_lime;
    else if (this.type === 4) color = c_red;
    else if (this.type === 5 && this.damage < 0) color = c_ltgray;
    else if (this.type === 6) color = this.lighty;

    draw_set_color(color);

    let message = this.specialmessage;
    if (this.damage === 0) message = 1;
    if (this.type === 4) message = 2;
    if (this.type === 5 && this.damage === 100) message = 5;

    const sx = 2 - this.stretch;
    const sy = this.stretch + this.kill;
    const alpha = Math.max(0, Math.min(1, 1 - this.kill));

    if (message === 0) {
      const text = this.damagemessage || String(this.damage ?? 0);
      const fontName = this.type === 5
        ? (global.damagefontgold || 'spr_numbersfontbig_gold')
        : (global.damagefont || 'spr_numbersfontbig');
      const fontSpr = renderer.getSpriteInfo(fontName);
      if (fontSpr && Array.isArray(fontSpr.frames) && fontSpr.frames.length >= 10) {
        const glyphW = Number(fontSpr.width) || 20;
        const stepX = glyphW * sx;
        const startX = (this.x + 30) - (text.length * stepX);
        for (let i = 0; i < text.length; i += 1) {
          const idx = DAMAGE_FONT_CHARS.indexOf(text[i]);
          if (idx >= 0) {
            draw_sprite_ext(
              fontName,
              idx,
              startX + (i * stepX),
              this.y,
              sx,
              sy,
              this.spec === 1 ? 90 : 0,
              color,
              alpha,
            );
          }
        }
      } else {
        scr_84_set_draw_font('mainbig');
        draw_set_alpha(alpha);
        draw_set_halign(fa_right);
        draw_text_transformed(this.x + 30, this.y, text, sx, sy, this.spec === 1 ? 90 : 0);
        draw_set_halign(fa_left);
        draw_set_alpha(1);
      }
    } else {
      const msgSprite = this.message_sprite || 'spr_battlemsg';
      const msgMap = {
        1: [0, draw_get_color()],
        2: [1, c_red],
        3: [2, c_lime],
        4: [3, c_lime],
        5: [5, c_lime],
        6: [8, c_white],
        7: [9, c_white],
        8: [10, c_white],
        9: [11, c_white],
      };
      const entry = msgMap[message];
      if (entry) {
        draw_sprite_ext(msgSprite, entry[0], this.x + 30, this.y, sx, sy, 0, entry[1], alpha);
      }
    }
  }
}

// Source: raw_dump/gml/gml_Object_obj_shake_Create_0.gml, Step_0.gml, Alarm_0.gml, Destroy_0.gml
export class obj_shake extends GMObject {
  static objectName = 'obj_shake';

  create() {
    this.camera = 0;
    this.shakespeed = 1;
    this.shakesign = 1;
    this.shakex = 4;
    this.shakey = 4;
    this.siner = 0;
    this.active = 0;
    this.permashake = 0;
    this.beenset = 0;
    this.mycamerax = 0;
    this.mycameray = 0;
    this._savedFollowTarget = null;
    this._savedClampToRoom = null;

    if (instance_number('obj_shake') >= 2) {
      this.active = -1;
      this.instance_destroy();
    }
  }

  step() {
    if (this.active === 0) {
      const rm = getRuntimeRefs().roomManager;
      if (rm && rm.camera) {
        this._savedFollowTarget = rm.camera.followTarget;
        this._savedClampToRoom = rm.camera.clampToRoom;
        // Suspend follow/clamp temporarily so 1-px shake works even in 640x480 rooms
        rm.camera.followTarget = null;
        rm.camera.clampToRoom = false;
      }
      this.beenset = 1;
      this.mycamerax = __view_get(e__VW.XView, this.camera);
      this.mycameray = __view_get(e__VW.YView, this.camera);
      if ((global.flag?.[12] ?? 0) === 0) {
        __view_set(e__VW.XView, this.camera, this.mycamerax + this.shakex);
        __view_set(e__VW.YView, this.camera, this.mycameray + this.shakey);
      }
      this.shakesign = -this.shakesign;
      this.active = 1;
      this.alarm[0] = this.shakespeed;
    }
  }

  onAlarm(index) {
    if (index === 0) {
      if ((global.flag?.[12] ?? 0) === 0) {
        __view_set(e__VW.XView, this.camera, this.mycamerax + (this.shakex * this.shakesign));
        __view_set(e__VW.YView, this.camera, this.mycameray + (this.shakey * this.shakesign));
      }
      if (this.permashake === 0) {
        if (this.shakex > 0) this.shakex -= 1;
        if (this.shakey > 0) this.shakey -= 1;
      }
      this.shakesign = -this.shakesign;
      this.alarm[0] = this.shakespeed;
      if (this.shakex === 0 && this.shakey === 0) {
        this.instance_destroy();
      }
    }
  }

  _restoreCamera() {
    const rm = getRuntimeRefs().roomManager;
    if (rm && rm.camera && this.beenset) {
      if (this._savedClampToRoom !== null) {
        rm.camera.clampToRoom = this._savedClampToRoom;
      }
      if (this._savedFollowTarget && !this._savedFollowTarget.destroyed) {
        rm.camera.followTarget = this._savedFollowTarget;
      }
    }
    if (this.beenset) {
      __view_set(e__VW.XView, this.camera, this.mycamerax);
      __view_set(e__VW.YView, this.camera, this.mycameray);
      this.beenset = 0;
    }
  }

  destroy() {
    this._restoreCamera();
  }

  roomEnd() {
    this._restoreCamera();
    this.instance_destroy();
  }
}

/**
 * Safe overworld game-over fadeout & recovery controller.
 * Replaces missing `room_gameover` with a clean fade, full party heal, and return to `rm_white_test` (or `PLACE_MENU`).
 */
export class obj_overworld_gameover extends GMObject {
  static objectName = 'obj_overworld_gameover';

  create() {
    this.depth = -99999;
    this.persistent = false;
    this.visible = true;
    this.alpha = 0;
    this.fadespeed = 0.04;
    this.done = false;
  }

  step() {
    if (this.done) return;
    this.alpha = Math.min(1, this.alpha + this.fadespeed);
    if (this.alpha >= 1) {
      this.done = true;
      for (let i = 1; i <= 4; i += 1) {
        if ((global.maxhp?.[i] ?? 0) > 0) {
          global.hp[i] = global.maxhp[i];
        }
      }
      if (Array.isArray(global.chardead)) {
        global.chardead = [0, 0, 0];
      }
      global.inv = 0;
      global.fighting = 0;
      global.entrance = 0;
      global.interact = 0;
      global._gameoverPending = false;

      const refs = getRuntimeRefs();
      const rm = refs.roomManager;
      const mgr = this._manager || refs.instances;
      if (mgr && mgr.resolveClass('obj_persistentfadein')) {
        mgr.instance_create(0, 0, 'obj_persistentfadein');
      }
      const targetRoom = rm && rm.getRoomDef('rm_white_test') ? 'rm_white_test' : 'PLACE_MENU';
      room_goto(targetRoom);
    }
  }

  drawGUI(renderer) {
    if (!renderer || this.alpha <= 0) return;
    const prevColor = renderer.draw_get_color();
    const prevAlpha = renderer.draw_get_alpha();
    renderer.draw_set_color(c_black);
    renderer.draw_set_alpha(this.alpha);
    const w = typeof renderer.display_get_gui_width === 'function' ? renderer.display_get_gui_width() : 640;
    const h = typeof renderer.display_get_gui_height === 'function' ? renderer.display_get_gui_height() : 480;
    renderer.draw_rectangle(-20, -20, w + 20, h + 20, false);
    renderer.draw_set_alpha(prevAlpha);
    renderer.draw_set_color(prevColor);
  }
}

export function registerDamageObjects(instances = getRuntimeRefs().instances) {
  if (!instances || typeof instances.registerObjectClass !== 'function') return;
  for (const cls of [obj_dmgwriter, obj_shake, obj_overworld_gameover]) {
    if (!instances.resolveClass(cls.objectName)) {
      instances.registerObjectClass(cls.objectName, cls);
    }
  }
}

// Source: raw_dump/gml/gml_GlobalScript_scr_damage_cache.gml
export function scr_damage_cache() {
  global.damage_cache = [];
  for (let i = 0; i < 3; i += 1) {
    const ch = global.char?.[i] ?? 0;
    global.damage_cache.push(global.hp?.[ch] ?? 0);
  }
}

// Source: raw_dump/gml/gml_GlobalScript_scr_damage_cache.gml
export function scr_damage_check() {
  if (!Array.isArray(global.damage_cache)) {
    global.damage_cache = [];
  }
  let tookDamage = false;
  for (let i = 0; i < global.damage_cache.length; i += 1) {
    const hpCache = global.damage_cache[i];
    const ch = global.char?.[i] ?? 0;
    if ((global.hp?.[ch] ?? 0) < hpCache) {
      tookDamage = true;
      break;
    }
  }
  if (tookDamage && instance_exists('obj_event_manager')) {
    withInstances('obj_event_manager', (mgr) => {
      if (typeof mgr.trigger_event === 'function') {
        mgr.trigger_event(1);
      }
    });
  }
}

// Source: raw_dump/gml/gml_GlobalScript_scr_damage_calculation.gml
export function scr_damage_calculation(damage, slot) {
  let _tdamage = Number(damage) || 0;
  const _tdef = Number(global.battledf?.[slot]) || 0;
  const ch = global.char?.[slot] ?? 0;
  const _tmaxhp = Number(global.maxhp?.[ch]) || 1;
  const _hpthresholda = _tmaxhp / 5;
  const _hpthresholdb = _tmaxhp / 8;

  for (let _di = 0; _di < _tdef; _di += 1) {
    if (_tdamage > _hpthresholda) _tdamage -= 3;
    else if (_tdamage > _hpthresholdb) _tdamage -= 2;
    else _tdamage -= 1;
  }
  return Math.max(_tdamage, 1);
}

// Source: raw_dump/gml/gml_GlobalScript_scr_element_damage_reduction.gml
export function scr_element_damage_reduction(element, charId) {
  const ___element = Number(element) || 0;
  const ___char = Number(charId) || 0;
  let ___reduction = 1;
  if (___element !== 0) {
    for (let i = 0; i < 2; i += 1) {
      const elem = global.itemelement?.[___char]?.[i + 1] ?? 0;
      const amt = Number(global.itemelementamount?.[___char]?.[i + 1]) || 0;
      if (elem !== 0) {
        if (elem === ___element) ___reduction -= amt;
        if (elem === 9 && (___element === 2 || ___element === 8)) ___reduction -= amt;
        if (elem === 10) ___reduction -= amt;
      }
    }
  }
  if (___reduction < 0.25) ___reduction = 0.25;
  return ___reduction;
}

// Source: raw_dump/gml/gml_GlobalScript_scr_dead.gml
export function scr_dead(slot) {
  global.charmove[slot] = 0;
  global.charcantarget[slot] = 0;
  global.chardead[slot] = 1;
  global.charaction[slot] = 0;
  if (Array.isArray(global.charspecial)) {
    global.charspecial[slot] = 0;
  }
}

// Source: raw_dump/gml/gml_GlobalScript_scr_randomtarget_old.gml
export function scr_randomtarget_old() {
  const cantarget = [
    global.charcantarget?.[0] ?? 0,
    global.charcantarget?.[1] ?? 0,
    global.charcantarget?.[2] ?? 0,
  ];
  let abletotarget = 1;
  if (cantarget[0] === 0 && cantarget[1] === 0 && cantarget[2] === 0) {
    // In overworld, charcantarget isn't populated by battlecontroller; fall back to alive party slots
    const aliveSlots = [];
    for (let i = 0; i < 3; i += 1) {
      const ch = global.char?.[i] ?? 0;
      if (ch !== 0 && (global.hp?.[ch] ?? 0) > 0) {
        aliveSlots.push(i);
      }
    }
    if (aliveSlots.length > 0) {
      const picked = aliveSlots[Math.floor(Math.random() * aliveSlots.length)];
      if (Array.isArray(global.targeted)) global.targeted[picked] = 1;
      return picked;
    }
    abletotarget = 0;
  }
  let mytarget = choose(0, 1, 2);
  if (abletotarget === 1) {
    while (cantarget[mytarget] === 0) {
      mytarget = choose(0, 1, 2);
    }
  } else {
    mytarget = 3;
  }
  if (Array.isArray(global.targeted)) {
    global.targeted[mytarget] = 1;
  }
  return mytarget;
}

export function scr_randomtarget() {
  return scr_randomtarget_old();
}

// Source: raw_dump/gml/gml_GlobalScript_scr_party_hpaverage.gml
export function scr_party_hpaverage() {
  let _totalhp = 0;
  let _totalmaxhp = 0;
  for (let _hpi = 0; _hpi < 3; _hpi += 1) {
    const ch = global.char?.[_hpi] ?? 0;
    if (ch > 0) {
      _totalhp += Number(global.hp?.[ch]) || 0;
      _totalmaxhp += Number(global.maxhp?.[ch]) || 0;
    }
  }
  if (_totalhp > 0 && _totalmaxhp > 0) {
    return Math.floor(_totalhp / _totalmaxhp);
  }
  return 0;
}

// Source: raw_dump/gml/gml_GlobalScript_scr_gameover.gml (delegates to gameover-port handler if registered, else safe fallback)
export function scr_gameover() {
  const handler = globalThis.__scr_gameover_handler
    || globalThis.__scr_gameover_port
    || globalThis.__deltaruneGameOver;
  if (typeof handler === 'function') {
    return handler();
  }
  if (global._gameoverPending) return;
  global._gameoverPending = true;
  registerDamageObjects();

  snd_free_all();
  snd_play('snd_hurt1');
  global.interact = 3;
  withInstances('obj_overworldbulletparent', (b) => {
    b.active = 0;
  });

  if (!instance_exists('obj_overworld_gameover')) {
    instance_create(0, 0, 'obj_overworld_gameover');
  }
}

function _resolveCharInstance(slot) {
  const inst = global.charinstance?.[slot];
  if (inst && !inst.destroyed) return inst;
  if (slot === 0) {
    const mc = instance_find('obj_mainchara', 0);
    if (mc) {
      global.charinstance[0] = mc;
      return mc;
    }
  } else {
    const cat = global.cinstance?.[slot - 1];
    if (cat && !cat.destroyed) {
      global.charinstance[slot] = cat;
      return cat;
    }
  }
  return null;
}

function _spawnDamageWriter(targetInst, amount, doomtype) {
  if (!targetInst) return null;
  const h = Number(targetInst.myheight ?? targetInst.sprite_height ?? 38) || 38;
  const dw = instance_create(targetInst.x, (targetInst.y + h) - 24, 'obj_dmgwriter');
  if (dw) {
    dw.damage = amount;
    dw.type = doomtype;
  }
  return dw;
}

function _checkAllPartyDead(minAliveHpExclusive = 0) {
  let gameover = 1;
  for (let i = 0; i < 3; i += 1) {
    const ch = global.char?.[i] ?? 0;
    if (ch !== 0 && (global.hp?.[ch] ?? 0) > minAliveHpExclusive) {
      gameover = 0;
      break;
    }
  }
  if (gameover === 1) {
    scr_gameover();
  }
}

// Source: raw_dump/gml/gml_GlobalScript_scr_damage.gml & raw_dump/ch1/raw_dump/gml/gml_GlobalScript_scr_damage.gml
export function scr_damage(caller = null) {
  const debugInv = Number(global.chemg_god_mode) || 0;
  if ((global.inv ?? 0) >= 0 || debugInv !== 0) return;

  registerDamageObjects();
  scr_damage_cache();

  const src = caller || {};
  let target = src.target !== undefined ? Number(src.target) : 0;
  const damage = src.damage !== undefined ? Number(src.damage) : 15;
  const element = typeof src.element === 'number' ? src.element : 0;

  if (target < 3) {
    const ch = global.char?.[target] ?? 0;
    if (ch === 0 || (global.hp?.[ch] ?? 0) <= 0) {
      target = scr_randomtarget_old();
      const inst = _resolveCharInstance(target);
      if (inst) {
        inst.image_blend = c_white;
        inst.darkify = 0;
      }
    }
  }

  let remtarget = -1;
  if (target === 4) {
    remtarget = 4;
    target = scr_randomtarget_old();
    const hpRatio = (slot) => {
      const ch = global.char?.[slot] ?? 0;
      const m = Number(global.maxhp?.[ch]) || 1;
      return (Number(global.hp?.[ch]) || 0) / m;
    };
    if (target < 3 && hpRatio(target) < (scr_party_hpaverage() / 2)) {
      target = scr_randomtarget_old();
    }
    if (target < 3 && hpRatio(target) < (scr_party_hpaverage() / 2)) {
      target = scr_randomtarget_old();
    }
    if (target === 0 && hpRatio(target) < 0.35) {
      target = scr_randomtarget_old();
    }
    const inst = _resolveCharInstance(target);
    if (inst) {
      inst.image_blend = c_white;
      inst.darkify = 0;
    }
  }

  let tdamage = damage;
  if (target < 3) {
    tdamage = scr_damage_calculation(tdamage, target);
    const chartarget = global.char[target];
    if ((global.charaction?.[target] ?? 0) === 10) {
      tdamage = Math.ceil((2 * tdamage) / 3);
    }
    tdamage = Math.ceil(tdamage * scr_element_damage_reduction(element, chartarget));
    if (tdamage < 1) tdamage = 1;
  }

  if (!instance_exists('obj_shake')) {
    instance_create(0, 0, 'obj_shake');
  }

  const targetInst = target < 3 ? _resolveCharInstance(target) : null;
  if (targetInst) {
    targetInst.hurt = 1;
    targetInst.hurttimer = 0;
  } else if (target === 3) {
    for (let i = 0; i < 3; i += 1) {
      const inst = _resolveCharInstance(i);
      if (inst) {
        inst.hurt = 1;
        inst.hurttimer = 0;
      }
    }
  }

  let hpdiff = tdamage;
  withInstances('obj_dmgwriter', (dw) => {
    if (dw.delaytimer >= 1) {
      dw.killactive = 1;
    }
  });

  let doomtype = -1;
  withInstances('obj_heart', (h) => {
    h.dmgnoise = 1;
  });

  if (target < 3) {
    const chartarget = global.char[target];
    if (chartarget !== 0) {
      if (global.hp[chartarget] <= 0) {
        doomtype = 4;
        global.hp[chartarget] -= Math.round(tdamage / 4);
        hpdiff = Math.round(tdamage / 4);
      } else {
        global.hp[chartarget] -= tdamage;
        if (global.hp[chartarget] <= 0) {
          hpdiff = Math.abs(global.hp[chartarget] - (global.maxhp[chartarget] / 2));
          doomtype = 4;
          global.hp[chartarget] = Math.round(-global.maxhp[chartarget] / 2);
          scr_dead(target);
        }
      }
      _spawnDamageWriter(targetInst, hpdiff, doomtype);
    }
  } else if (target === 3) {
    for (let hpi = 0; hpi < 3; hpi += 1) {
      const chartarget = global.char?.[hpi] ?? 0;
      if (chartarget !== 0 && global.hp[chartarget] >= 0) {
        let slotDmg = scr_damage_calculation(damage, hpi);
        slotDmg = Math.ceil(slotDmg * scr_element_damage_reduction(element, chartarget));
        if ((global.charaction?.[hpi] ?? 0) === 10) {
          global.hp[chartarget] -= Math.ceil((3 * slotDmg) / 4);
        } else {
          global.hp[chartarget] -= slotDmg;
        }
        if (global.hp[chartarget] <= 0) {
          global.hp[chartarget] = Math.round(-global.maxhp[chartarget] / 2);
        }
      }
    }
  }

  global.inv = (global.invc ?? 1) * 40;
  scr_damage_check();
  _checkAllPartyDead(0);

  if (remtarget !== -1 && caller) {
    caller.target = remtarget;
  }
}

// Source: raw_dump/gml/gml_GlobalScript_scr_damage_all_overworld.gml & raw_dump/ch1/raw_dump/gml/gml_GlobalScript_scr_damage_all_overworld.gml
export function scr_damage_all_overworld(caller = null) {
  const debugInv = Number(global.chemg_god_mode) || 0;
  if ((global.inv ?? 0) >= 0 || debugInv !== 0) return;

  registerDamageObjects();
  scr_damage_cache();

  const src = caller || {};
  const remdamage = src.damage !== undefined ? Number(src.damage) : 15;
  const remtarget = src.target !== undefined ? src.target : 3;

  if (!instance_exists('obj_shake')) {
    instance_create(0, 0, 'obj_shake');
  }
  withInstances('obj_dmgwriter', (dw) => {
    dw.killactive = 1;
  });

  snd_stop('snd_hurt1');
  snd_play('snd_hurt1');

  for (let ti = 0; ti < 3; ti += 1) {
    const ch = global.char?.[ti] ?? 0;
    if (ch === 0) continue;

    global.inv = -1;
    const targetInst = _resolveCharInstance(ti);
    if (targetInst) {
      targetInst.hurt = 1;
      targetInst.hurttimer = 0;
    }

    let hpdiff = remdamage;
    if (hpdiff >= global.hp[ch]) {
      hpdiff = global.hp[ch] - 1;
    }
    let dCancel = 0;
    if (hpdiff <= 1) {
      dCancel = 1;
      hpdiff = 0;
    }
    if (dCancel === 0) {
      global.hp[ch] -= hpdiff;
      if (targetInst && targetInst.visible !== false) {
        _spawnDamageWriter(targetInst, hpdiff, -1);
      }
    }
    if (global.hp[ch] < 1) {
      global.hp[ch] = 1;
    }
  }

  scr_damage_check();
  // Ch2 checks > 2 (Ch1 checks > 1); checking > 2 handles both 1 and 2 HP remaining
  _checkAllPartyDead(2);

  if (caller) {
    caller.target = remtarget;
  }
  global.inv = (global.invc ?? 1) * 40;
}
