/**
 * Deltarune Web Port — Modding & Runtime Integration API (`ModAPI`).
 * Exposes high-level helpers for dialogues, inventory, party management,
 * NPC/solid spawning, custom rooms, custom item/weapon/armor registration,
 * and audio playback without modifying core ported GML files.
 */

import { noone } from '../engine/Instance.js';
import { c_white, c_gray } from '../engine/Renderer.js';
import { global, getRuntimeRefs } from '../gml/globals.js';
import { button1_p } from '../gml/scripts/scr_controls.js';
import {
  langopt,
  scr_84_set_draw_font,
  stringsetloc,
} from '../gml/scripts/scr_lang.js';
import {
  scr_depth,
  scr_closemenu,
  scr_facing_letter_to_number,
  string_hash_to_newline,
  withInstances,
} from '../gml/scripts/gml_helpers.js';
import { scr_speaker } from '../gml/scripts/scr_texttype.js';
import { obj_dialoguer, registerDialogueObjects } from '../gml/objects/obj_dialoguer.js';
import {
  scr_makecaterpillar,
  scr_caterpillar_interpolate,
  scr_caterpillar_facing,
  scr_caterpillar_stackandinterpolate,
} from '../gml/scripts/scr_caterpillar.js';
import {
  scr_iteminfo,
  scr_iteminfo_all,
  scr_itemname,
  scr_itemnamelist,
  scr_itemdesc,
  scr_itemget,
  scr_itemremove,
  scr_itemshift,
  scr_heal,
  scr_healall,
  scr_healitem,
  scr_healitem_all,
  scr_itemcomment,
} from '../gml/scripts/scr_iteminfo.js';
import {
  scr_keyiteminfo,
  scr_keyiteminfo_all,
  scr_keyitemget,
  scr_keyitemremove,
} from '../gml/scripts/scr_keyiteminfo.js';
import {
  scr_weaponinfo,
  scr_weaponinfo_all,
  scr_weaponinfo_mine,
  scr_weaponget,
  scr_weaponremove,
} from '../gml/scripts/scr_weaponinfo.js';
import {
  scr_armorinfo,
  scr_armorinfo_all,
  scr_armorinfo_mine,
  scr_armorget,
  scr_armorremove,
} from '../gml/scripts/scr_armorinfo.js';
import { obj_darkcontroller } from '../gml/objects/obj_darkcontroller.js';

const CHAR_NAME_TO_ID = {
  kris: 1,
  susie: 2,
  ralsei: 3,
  noelle: 4,
  berdly: 5,
  starwalker: 6,
};

const FACE_NAME_TO_ID = {
  none: 0,
  susie: 1,
  sus: 1,
  ralsei: 2,
  ral: 2,
  noelle: 3,
  noe: 3,
  toriel: 4,
  tor: 4,
  lancer: 5,
  lan: 5,
  sans: 6,
  san: 6,
  undyne: 9,
  und: 9,
  asgore: 10,
  asg: 10,
  alphys: 11,
  alp: 11,
  berdly: 12,
  ber: 12,
  catti: 13,
  jockington: 14,
  joc: 14,
  rudy: 15,
  rud: 15,
  catty: 16,
  caddy: 16,
  bratty: 17,
  bra: 17,
  rouxls: 18,
  rou: 18,
  burgerpants: 19,
  bur: 19,
  king: 20,
  kin: 20,
  queen: 21,
  que: 21,
};

const FACING_NAME_TO_NUM = {
  d: 0,
  down: 0,
  r: 1,
  right: 1,
  u: 2,
  up: 2,
  l: 3,
  left: 3,
};

let _activeModAPI = null;
let _darkControllerHooked = false;

function normalizeKey(str) {
  return String(str ?? '')
    .trim()
    .toLowerCase()
    .replace(/[\s_-]+/g, '');
}

function parseFacing(val, fallback = 0) {
  if (typeof val === 'number' && Number.isFinite(val)) {
    return ((Math.floor(val) % 4) + 4) % 4;
  }
  if (typeof val === 'string') {
    const clean = val.trim().toLowerCase();
    if (Object.prototype.hasOwnProperty.call(FACING_NAME_TO_NUM, clean)) {
      return FACING_NAME_TO_NUM[clean];
    }
    return scr_facing_letter_to_number(clean);
  }
  return fallback;
}

function parseCharId(val) {
  if (typeof val === 'number' && Number.isFinite(val)) return Math.floor(val);
  if (typeof val === 'string') {
    const clean = val.trim().toLowerCase();
    if (/^\d+$/.test(clean)) return Number(clean);
    if (Object.prototype.hasOwnProperty.call(CHAR_NAME_TO_ID, clean)) {
      return CHAR_NAME_TO_ID[clean];
    }
  }
  return 0;
}

function formatDialogueLine(line, isLast) {
  const str = String(line ?? '');
  if (/(\/%|%%|\/|%)$/.test(str)) {
    return str;
  }
  return str + (isLast ? '/%' : '/');
}

export class ModAPI {
  constructor(runtime = {}) {
    this._runtime = runtime;
    this._globals = runtime.globals || global;
    this._mods = new Map();
    this._customItems = new Map();
    this._customWeapons = new Map();
    this._customArmors = new Map();
    this._dialogueQueue = [];
    this._activeDialoguer = null;
    this._pendingSpawn = null;

    _activeModAPI = this;
    this._installDarkMenuHooks();
    this._installRoomSpawnHooks();
  }

  get globals() {
    return this._globals;
  }

  get engine() {
    const refs = getRuntimeRefs();
    return {
      manifest: this._runtime.manifest ?? refs.manifest ?? null,
      renderer: this._runtime.renderer ?? refs.renderer ?? null,
      input: this._runtime.input ?? refs.input ?? null,
      audio: this._runtime.audio ?? refs.audio ?? null,
      instances: this._runtime.instances ?? refs.instances ?? null,
      roomManager: this._runtime.roomManager ?? refs.roomManager ?? null,
      gameLoop: this._runtime.gameLoop ?? refs.gameLoop ?? null,
      globals: this._globals,
    };
  }

  _getInstances() {
    return this._runtime.instances || getRuntimeRefs().instances || null;
  }

  _getRoomManager() {
    return this._runtime.roomManager || getRuntimeRefs().roomManager || null;
  }

  _getAudio() {
    return this._runtime.audio || getRuntimeRefs().audio || null;
  }

  _getRenderer() {
    return this._runtime.renderer || getRuntimeRefs().renderer || null;
  }

  _buildItemCtx(dc = null) {
    const eng = this.engine;
    return {
      global: this._globals,
      darkcontroller: dc,
      engine: eng,
      instances: eng.instances,
      audio: eng.audio,
      roomManager: eng.roomManager,
      renderer: eng.renderer,
      roomName: this._globals.room_name || eng.roomManager?.currentRoomName || '',
    };
  }

  // --- Dark World Menu Custom Item/Weapon/Armor Integration Hooks ---

  _installDarkMenuHooks() {
    if (_darkControllerHooked) return;
    _darkControllerHooked = true;

    const proto = obj_darkcontroller.prototype;
    const origCreate = proto.create;
    const origStep = proto.step;
    const origDraw = proto.draw;

    proto.create = function modWrappedCreate(...args) {
      origCreate.apply(this, args);
      if (_activeModAPI) {
        _activeModAPI._syncCustomMenuData(this);
      }
    };

    proto.step = function modWrappedStep(...args) {
      const api = _activeModAPI;
      if (api) {
        api._beforeDarkControllerStep(this);
      }
      origStep.apply(this, args);
      if (api) {
        api._syncCustomMenuData(this);
      }
    };

    proto.draw = function modWrappedDraw(renderer, ...args) {
      origDraw.call(this, renderer, ...args);
      if (_activeModAPI && renderer) {
        _activeModAPI._afterDarkControllerDraw(this, renderer);
      }
    };
  }

  _installRoomSpawnHooks() {
    const rm = this._getRoomManager();
    if (!rm || rm.__modApiSpawnHooked) return;
    rm.__modApiSpawnHooked = true;

    const origTransition = rm._transitionTo.bind(rm);
    rm._transitionTo = (name, options = {}) => {
      origTransition(name, options);
      if (this._pendingSpawn && this._pendingSpawn.room === name) {
        const { x, y } = this._pendingSpawn;
        this._pendingSpawn = null;
        this._placePartyAtSpawn(x, y);
      } else if (options && (options.spawnX !== undefined || options.spawnY !== undefined)) {
        this._placePartyAtSpawn(options.spawnX, options.spawnY);
      }
    };
  }

  _placePartyAtSpawn(spawnX, spawnY) {
    const player = this.getPlayer();
    const g = this._globals;
    if (player) {
      if (spawnX !== undefined && Number.isFinite(Number(spawnX))) {
        player.x = Number(spawnX);
      }
      if (spawnY !== undefined && Number.isFinite(Number(spawnY))) {
        player.y = Number(spawnY);
      }
      if (Array.isArray(g.remx)) g.remx.fill(player.x);
      if (Array.isArray(g.remy)) g.remy.fill(player.y);
      scr_caterpillar_stackandinterpolate();
      scr_caterpillar_interpolate();
    }
    const rm = this._getRoomManager();
    if (rm) {
      rm.updateCamera();
    }
  }

  _getCustomCharMessage(def, who) {
    if (!def?.messages) return ' ';
    if (typeof def.messages === 'string') return def.messages;
    return def.messages[who] || def.messages[String(who)] || ' ';
  }

  _canEquipCustom(def, who) {
    if (!def) return false;
    if (Array.isArray(def.chars)) {
      return def.chars.includes(who);
    }
    const key = `char${who}`;
    if (def[key] !== undefined) return Boolean(def[key]);
    return true;
  }

  _beforeDarkControllerStep(dc) {
    const g = this._globals;
    if (g.interact !== 5 || dc.charcon !== 1) return;

    // Custom consumable items in ITEM -> USE target selection & execution
    if (g.menuno === 1) {
      if (g.submenu === 2 && button1_p() && dc.onebuffer < 0 && dc.twobuffer < 0) {
        const slot = g.submenucoord[2];
        const itemId = g.item?.[slot] ?? 0;
        const custom = this._customItems.get(itemId);
        if (custom) {
          dc.onebuffer = 3;
          if (custom.target === 2) {
            dc.selectnoise = 1;
            g.submenu = 6;
          } else if (custom.target === 1) {
            dc.selectnoise = 1;
            g.submenu = 5;
          } else if (typeof custom.onUse === 'function') {
            dc.selectnoise = 1;
            g.submenu = 6;
          } else {
            this.playSound('snd_cantselect');
          }
          return;
        }
      }

      if (
        (g.submenu === 5 || g.submenu === 6) &&
        button1_p() &&
        dc.onebuffer < 0 &&
        (g.submenu === 6 || dc.twobuffer < 0)
      ) {
        const slot = g.submenucoord[2];
        const itemId = g.item?.[slot] ?? 0;
        const custom = this._customItems.get(itemId);
        if (custom) {
          dc.onebuffer = 2;
          if (g.submenu === 5) {
            g.charselect = g.submenucoord[5];
          } else {
            g.charselect = 3;
          }

          const ctx = this._buildItemCtx(dc);
          let consumed = custom.usable !== 0 && custom.usable !== false;
          if (custom.healAll > 0) {
            scr_healitem_all(custom.healAll, ctx);
          } else if (custom.heal > 0) {
            if (custom.target === 2 || g.submenu === 6) {
              scr_healitem_all(custom.heal, ctx);
            } else {
              scr_healitem(g.charselect, custom.heal, ctx);
            }
          }

          if (typeof custom.onUse === 'function') {
            const res = custom.onUse({
              api: this,
              globals: g,
              darkcontroller: dc,
              charSlot: g.charselect,
              charId: g.char?.[g.charselect] ?? 0,
              ctx,
            });
            if (res && res.usable !== undefined) consumed = Boolean(res.usable);
          } else if (custom.comment && g.submenu === 5) {
            scr_itemcomment(g.charselect, custom.comment, ctx);
          }

          if (consumed) {
            if (custom.replaceable > 0) {
              g.item[slot] = custom.replaceable;
            } else {
              scr_itemshift(slot, 0, g);
            }
          }

          scr_itemdesc(dc, g);
          scr_itemname(g);
          this._syncCustomMenuData(dc);
          if (Array.isArray(g.faceaction)) {
            g.faceaction[0] = 0;
            g.faceaction[1] = 0;
            g.faceaction[2] = 0;
          }
          g.charselect = -1;
          g.submenu = 2;
        }
      }
    }

    // Custom weapons / armors in EQUIP menu
    if (g.menuno === 2 && (g.submenu === 12 || g.submenu === 13 || g.submenu === 14)) {
      if (button1_p() && dc.onebuffer < 0) {
        const coord = g.submenucoord[g.submenu];
        const wwho = g.char?.[g.submenucoord[10]] ?? 0;
        const isWeapon = g.submenu === 12;
        const newId = isWeapon ? (g.weapon?.[coord] ?? 0) : (g.armor?.[coord] ?? 0);
        const oldId = isWeapon
          ? (g.charweapon?.[wwho] ?? 0)
          : (g.submenu === 13 ? (g.chararmor1?.[wwho] ?? 0) : (g.chararmor2?.[wwho] ?? 0));

        const isCustomNew = isWeapon ? this._customWeapons.has(newId) : this._customArmors.has(newId);
        const isCustomOld = isWeapon ? this._customWeapons.has(oldId) : this._customArmors.has(oldId);
        if (!isCustomNew && !isCustomOld) return;

        dc.onebuffer = 5;
        let canEquip = false;
        let wmsg = ' ';

        if (isWeapon) {
          if (isCustomNew) {
            const def = this._customWeapons.get(newId);
            canEquip = this._canEquipCustom(def, wwho);
            wmsg = this._getCustomCharMessage(def, wwho);
          } else {
            const winfo = scr_weaponinfo(newId, dc, g);
            if (wwho === 2) wmsg = winfo.wmessage2temp;
            if (wwho === 3) wmsg = winfo.wmessage3temp;
            if (wwho === 4) wmsg = winfo.wmessage4temp;
            if (wwho === 1 && winfo.weaponchar1temp === 1) canEquip = true;
            if (wwho === 2 && winfo.weaponchar2temp === 1) canEquip = true;
            if (wwho === 3 && winfo.weaponchar3temp === 1) canEquip = true;
            if (wwho === 4 && winfo.weaponchar4temp === 1) canEquip = true;
          }
        } else if (isCustomNew) {
          const def = this._customArmors.get(newId);
          canEquip = this._canEquipCustom(def, wwho);
          wmsg = this._getCustomCharMessage(def, wwho);
        } else {
          const ainfo = scr_armorinfo(newId, dc, g);
          if (wwho === 2) wmsg = ainfo.amessage2temp;
          if (wwho === 3) wmsg = ainfo.amessage3temp;
          if (wwho === 4) wmsg = ainfo.amessage4temp;
          if (wwho === 1 && ainfo.armorchar1temp === 1) canEquip = true;
          if (wwho === 2 && ainfo.armorchar2temp === 1) canEquip = true;
          if (wwho === 3 && ainfo.armorchar3temp === 1) canEquip = true;
          if (wwho === 4 && ainfo.armorchar4temp === 1) canEquip = true;
        }

        if (canEquip) {
          dc.hold_up = 0;
          dc.hold_down = 0;
          this.playSound('snd_equip');
          if (isWeapon) {
            g.charweapon[wwho] = newId;
            g.weapon[coord] = oldId;
            scr_weaponinfo_mine(dc, g);
            scr_weaponinfo_all(dc, g);
          } else {
            if (g.submenu === 13) g.chararmor1[wwho] = newId;
            if (g.submenu === 14) g.chararmor2[wwho] = newId;
            g.armor[coord] = oldId;
            scr_armorinfo_mine(dc, g);
            scr_armorinfo_all(dc, g);
          }
          this._syncCustomMenuData(dc);
          dc.twobuffer = 2;
          g.submenu = 11;
        } else {
          this.playSound('snd_cantselect');
        }
        scr_itemcomment(g.submenucoord[10], wmsg, this._buildItemCtx(dc));
      }
    }
  }

  _syncCustomMenuData(dc = null) {
    const g = this._globals;

    if (this._customItems.size > 0) {
      for (let i = 0; i < 12; i += 1) {
        const id = g.item?.[i] ?? 0;
        const custom = this._customItems.get(id);
        if (!custom) continue;
        if (Array.isArray(g.itemname)) g.itemname[i] = custom.name;
        if (Array.isArray(g.itemnameb)) g.itemnameb[i] = custom.shortName;
        if (Array.isArray(g.itemdescb)) g.itemdescb[i] = custom.shortDesc;
        if (Array.isArray(g.itemdesc)) g.itemdesc[i] = custom.desc;
        if (Array.isArray(g.itemvalue)) g.itemvalue[i] = custom.value;
        if (Array.isArray(g.itemusable)) g.itemusable[i] = custom.usable;
        if (dc && Array.isArray(dc.itemdesc)) {
          dc.itemdesc[i] = custom.desc;
        }
      }
    }

    if (this._customWeapons.size > 0) {
      for (let i = 0; i < 48; i += 1) {
        const id = g.weapon?.[i] ?? 0;
        const def = this._customWeapons.get(id);
        if (!def) continue;
        const applySlot = (dest) => {
          if (!dest) return;
          if (dest.weaponname) dest.weaponname[i] = def.name;
          if (dest.weapondesc) dest.weapondesc[i] = def.desc;
          if (dest.weaponat) dest.weaponat[i] = def.at;
          if (dest.weapondf) dest.weapondf[i] = def.df;
          if (dest.weaponmag) dest.weaponmag[i] = def.mag;
          if (dest.weaponbolts) dest.weaponbolts[i] = def.bolts;
          if (dest.weaponstyle) dest.weaponstyle[i] = def.style;
          if (dest.weapongrazeamt) dest.weapongrazeamt[i] = def.grazeAmt;
          if (dest.weapongrazesize) dest.weapongrazesize[i] = def.grazeSize;
          if (dest.weaponchar1) dest.weaponchar1[i] = this._canEquipCustom(def, 1) ? 1 : 0;
          if (dest.weaponchar2) dest.weaponchar2[i] = this._canEquipCustom(def, 2) ? 1 : 0;
          if (dest.weaponchar3) dest.weaponchar3[i] = this._canEquipCustom(def, 3) ? 1 : 0;
          if (dest.weaponchar4) dest.weaponchar4[i] = this._canEquipCustom(def, 4) ? 1 : 0;
          if (dest.weaponvalue) dest.weaponvalue[i] = def.value;
          if (dest.weaponability) dest.weaponability[i] = def.ability;
          if (dest.weaponabilityicon) dest.weaponabilityicon[i] = def.abilityIcon;
          if (dest.weaponicon) dest.weaponicon[i] = def.icon;
        };
        applySlot(g);
        applySlot(dc);
      }

      for (let c = 0; c < 6; c += 1) {
        const id = g.charweapon?.[c] ?? 0;
        const def = this._customWeapons.get(id);
        if (!def) continue;
        const applyChar = (dest) => {
          if (!dest) return;
          if (dest.charweaponname) dest.charweaponname[c] = def.name;
          if (dest.charweapondesc) dest.charweapondesc[c] = def.desc;
          if (dest.charweaponat) dest.charweaponat[c] = def.at;
          if (dest.charweapondf) dest.charweapondf[c] = def.df;
          if (dest.charweaponmag) dest.charweaponmag[c] = def.mag;
          if (dest.charweaponbolts) dest.charweaponbolts[c] = def.bolts;
          if (dest.charweaponstyle) dest.charweaponstyle[c] = def.style;
          if (dest.charweapongrazeamt) dest.charweapongrazeamt[c] = def.grazeAmt;
          if (dest.charweapongrazesize) dest.charweapongrazesize[c] = def.grazeSize;
          if (dest.charweaponability) dest.charweaponability[c] = def.ability;
          if (dest.charweaponabilityicon) dest.charweaponabilityicon[c] = def.abilityIcon;
          if (dest.charweaponicon) dest.charweaponicon[c] = def.icon;
        };
        applyChar(g);
        applyChar(dc);
        if (g.itemat?.[c]) g.itemat[c][0] = def.at;
        if (g.itemdf?.[c]) g.itemdf[c][0] = def.df;
        if (g.itemmag?.[c]) g.itemmag[c][0] = def.mag;
      }
    }

    if (this._customArmors.size > 0) {
      for (let i = 0; i < 48; i += 1) {
        const id = g.armor?.[i] ?? 0;
        const def = this._customArmors.get(id);
        if (!def) continue;
        const applySlot = (dest) => {
          if (!dest) return;
          if (dest.armorname) dest.armorname[i] = def.name;
          if (dest.armordesc) dest.armordesc[i] = def.desc;
          if (dest.armorat) dest.armorat[i] = def.at;
          if (dest.armordf) dest.armordf[i] = def.df;
          if (dest.armormag) dest.armormag[i] = def.mag;
          if (dest.armorbolts) dest.armorbolts[i] = def.bolts;
          if (dest.armorgrazeamt) dest.armorgrazeamt[i] = def.grazeAmt;
          if (dest.armorgrazesize) dest.armorgrazesize[i] = def.grazeSize;
          if (dest.armorchar1) dest.armorchar1[i] = this._canEquipCustom(def, 1) ? 1 : 0;
          if (dest.armorchar2) dest.armorchar2[i] = this._canEquipCustom(def, 2) ? 1 : 0;
          if (dest.armorchar3) dest.armorchar3[i] = this._canEquipCustom(def, 3) ? 1 : 0;
          if (dest.armorchar4) dest.armorchar4[i] = this._canEquipCustom(def, 4) ? 1 : 0;
          if (dest.armorvalue) dest.armorvalue[i] = def.value;
          if (dest.armorability) dest.armorability[i] = def.ability;
          if (dest.armorabilityicon) dest.armorabilityicon[i] = def.abilityIcon;
          if (dest.armoricon) dest.armoricon[i] = def.icon;
        };
        applySlot(g);
        applySlot(dc);
      }

      for (let c = 0; c < 6; c += 1) {
        const a1 = g.chararmor1?.[c] ?? 0;
        const d1 = this._customArmors.get(a1);
        if (d1) {
          const apply1 = (dest) => {
            if (!dest) return;
            if (dest.chararmor1name) dest.chararmor1name[c] = d1.name;
            if (dest.chararmor1desc) dest.chararmor1desc[c] = d1.desc;
            if (dest.chararmor1at) dest.chararmor1at[c] = d1.at;
            if (dest.chararmor1df) dest.chararmor1df[c] = d1.df;
            if (dest.chararmor1mag) dest.chararmor1mag[c] = d1.mag;
            if (dest.chararmor1ability) dest.chararmor1ability[c] = d1.ability;
            if (dest.chararmor1abilityicon) dest.chararmor1abilityicon[c] = d1.abilityIcon;
            if (dest.chararmor1icon) dest.chararmor1icon[c] = d1.icon;
          };
          apply1(g);
          apply1(dc);
          if (g.itemat?.[c]) g.itemat[c][1] = d1.at;
          if (g.itemdf?.[c]) g.itemdf[c][1] = d1.df;
          if (g.itemmag?.[c]) g.itemmag[c][1] = d1.mag;
        }

        const a2 = g.chararmor2?.[c] ?? 0;
        const d2 = this._customArmors.get(a2);
        if (d2) {
          const apply2 = (dest) => {
            if (!dest) return;
            if (dest.chararmor2name) dest.chararmor2name[c] = d2.name;
            if (dest.chararmor2desc) dest.chararmor2desc[c] = d2.desc;
            if (dest.chararmor2at) dest.chararmor2at[c] = d2.at;
            if (dest.chararmor2df) dest.chararmor2df[c] = d2.df;
            if (dest.chararmor2mag) dest.chararmor2mag[c] = d2.mag;
            if (dest.chararmor2ability) dest.chararmor2ability[c] = d2.ability;
            if (dest.chararmor2abilityicon) dest.chararmor2abilityicon[c] = d2.abilityIcon;
            if (dest.chararmor2icon) dest.chararmor2icon[c] = d2.icon;
          };
          apply2(g);
          apply2(dc);
          if (g.itemat?.[c]) g.itemat[c][2] = d2.at;
          if (g.itemdf?.[c]) g.itemdf[c][2] = d2.df;
          if (g.itemmag?.[c]) g.itemmag[c][2] = d2.mag;
        }
      }
    }
  }

  _afterDarkControllerDraw(dc, renderer) {
    if (this._customItems.size === 0) return;
    const g = this._globals;
    if (g.menuno !== 1 || g.submenucoord?.[1] === 2) return;

    const xx = dc.xx ?? 0;
    const yy = dc.yy ?? 0;
    scr_84_set_draw_font(renderer, 'mainbig');

    for (let i = 0; i < 6; i += 1) {
      const leftIdx = i * 2;
      const rightIdx = (i * 2) + 1;
      const leftCustom = this._customItems.get(g.item?.[leftIdx]);
      const rightCustom = this._customItems.get(g.item?.[rightIdx]);

      if (leftCustom) {
        if (Array.isArray(g.itemname)) g.itemname[leftIdx] = leftCustom.name;
        const text = string_hash_to_newline(leftCustom.name);
        renderer.draw_set_color(dc.bcolor);
        renderer.draw_text(xx + langopt(148, 94), yy + 154 + (30 * i), text);
        renderer.draw_set_color(g.submenu === 1 ? c_gray : c_white);
        renderer.draw_text(xx + langopt(146, 92), yy + 152 + (30 * i), text);
      }
      if (rightCustom) {
        if (Array.isArray(g.itemname)) g.itemname[rightIdx] = rightCustom.name;
        const text = string_hash_to_newline(rightCustom.name);
        renderer.draw_set_color(dc.bcolor);
        renderer.draw_text(xx + 358, yy + 154 + (30 * i), text);
        renderer.draw_set_color(g.submenu === 1 ? c_gray : c_white);
        renderer.draw_text(xx + 356, yy + 152 + (30 * i), text);
      }
    }

    renderer.resetDrawState();
  }

  // --- Dialogue ---

  /**
   * Opens a Deltarune dialogue box safely.
   * @param {string|string[]} lines - Dialogue line(s); supports `&`, `^1`, `\E0`, `\cY`, `/`, `%`, `/%`.
   * @param {object} [options] - `{ speaker, typer, fc, fe, face, expr, side, sound, skippable, free, interact, msc, onComplete, queue, replace }`
   */
  dialogue(lines, options = {}) {
    const arr = Array.isArray(lines) ? lines : (lines !== undefined && lines !== null ? [String(lines)] : []);
    if (arr.length === 0) return null;

    const instances = this._getInstances();
    if (!instances) return null;
    registerDialogueObjects(instances);

    const hasActiveDlg = instances.instance_exists('obj_dialoguer')
      || (this._activeDialoguer && !this._activeDialoguer.destroyed);

    if (hasActiveDlg) {
      if (options.replace) {
        withInstances('obj_dialoguer', (d) => d.instance_destroy());
        this._dialogueQueue.length = 0;
      } else {
        this._dialogueQueue.push({ lines: arr, options });
        return { queued: true, queueLength: this._dialogueQueue.length };
      }
    }

    return this._startDialogueNow(arr, options);
  }

  _startDialogueNow(lines, options = {}) {
    const g = this._globals;
    const instances = this._getInstances();
    if (!instances) return null;
    registerDialogueObjects(instances);

    const prevInteract = Number(g.interact) || 0;
    if (prevInteract === 5) {
      scr_closemenu();
    }

    if (options.speaker !== undefined && options.speaker !== null) {
      scr_speaker(String(options.speaker).toLowerCase());
    } else if (options.face !== undefined && options.face !== null) {
      if (typeof options.face === 'string') {
        const key = options.face.trim().toLowerCase();
        scr_speaker(key);
        if (Object.prototype.hasOwnProperty.call(FACE_NAME_TO_ID, key) && (Number(g.fc) || 0) === 0) {
          g.fc = FACE_NAME_TO_ID[key];
        }
      } else {
        g.typer = options.typer !== undefined ? Number(options.typer) : ((Number(g.darkzone) || 0) === 1 ? 6 : 5);
        g.fc = Number(options.face) || 0;
        g.fe = 0;
      }
    } else if (options.fc === undefined && options.typer === undefined) {
      g.typer = (Number(g.darkzone) || 0) === 1 ? 6 : 5;
      g.fc = 0;
      g.fe = 0;
    }

    if (options.fc !== undefined) {
      g.fc = Number(options.fc) || 0;
    }
    if (options.typer !== undefined) {
      g.typer = Number(options.typer);
    }
    if (options.expr !== undefined || options.fe !== undefined) {
      g.fe = Number(options.expr ?? options.fe) || 0;
    }
    g.msc = options.msc !== undefined ? Number(options.msc) : 0;

    if (!Array.isArray(g.msg)) g.msg = new Array(100).fill(' ');
    for (let i = 0; i < lines.length; i += 1) {
      g.msg[i] = formatDialogueLine(lines[i], i === lines.length - 1);
    }
    g.msg[lines.length] = '%%';

    g.interact = options.interact !== undefined ? Number(options.interact) : 1;

    const dlg = instances.instance_create(0, 0, obj_dialoguer);
    if (!dlg) {
      g.interact = prevInteract;
      return null;
    }

    this._activeDialoguer = dlg;
    if (options.free !== undefined) {
      dlg.free = options.free ? 1 : 0;
    } else if (prevInteract === 0 || prevInteract === 5 || prevInteract === 1) {
      dlg.free = 1;
    }

    if (options.side !== undefined) {
      if (options.side === 'top' || options.side === 0) dlg.side = 0;
      else if (options.side === 'bottom' || options.side === 1) dlg.side = 1;
    }
    if (options.skippable !== undefined) {
      dlg.skippable = options.skippable ? 1 : 0;
    }

    if (options.sound) {
      const origOther10 = dlg.other10.bind(dlg);
      dlg.other10 = () => {
        origOther10();
        if (dlg.writer) {
          dlg.writer.textsound = options.sound;
        }
      };
    }

    const origDestroy = dlg.destroy.bind(dlg);
    dlg.destroy = () => {
      const hasQueued = this._dialogueQueue.length > 0;
      const savedFree = dlg.free;
      if (hasQueued) {
        dlg.free = 0;
      }
      origDestroy();
      dlg.free = savedFree;
      this._activeDialoguer = null;

      withInstances('obj_mainchara', (mc) => {
        mc.onebuffer = 5;
      });

      if (typeof options.onComplete === 'function') {
        options.onComplete();
      }

      if (hasQueued) {
        const next = this._dialogueQueue.shift();
        this._startDialogueNow(next.lines, {
          free: savedFree,
          ...next.options,
        });
      }
    };

    return dlg;
  }

  // --- Resolvers for built-in & custom items/weapons/armors/keyitems ---

  _resolveItemId(idOrName) {
    if (typeof idOrName === 'number' && Number.isFinite(idOrName)) {
      return Math.floor(idOrName);
    }
    const raw = String(idOrName ?? '').trim();
    if (!raw) return null;
    if (/^\d+$/.test(raw)) return Number(raw);

    const targetNorm = normalizeKey(raw);
    for (const [id, def] of this._customItems.entries()) {
      if (normalizeKey(def.name) === targetNorm || normalizeKey(def.shortName) === targetNorm) {
        return id;
      }
    }

    for (let id = 1; id <= 33; id += 1) {
      const listName = scr_itemnamelist(id, null, this._globals);
      const info = scr_iteminfo(id, null, this._globals);
      if (
        normalizeKey(listName) === targetNorm ||
        normalizeKey(info.itemnameb) === targetNorm
      ) {
        return id;
      }
    }
    return null;
  }

  _resolveKeyItemId(idOrName) {
    if (typeof idOrName === 'number' && Number.isFinite(idOrName)) {
      return Math.floor(idOrName);
    }
    const raw = String(idOrName ?? '').trim();
    if (!raw) return null;
    if (/^\d+$/.test(raw)) return Number(raw);

    const targetNorm = normalizeKey(raw);
    for (let id = 1; id <= 15; id += 1) {
      const info = scr_keyiteminfo(id, null, this._globals);
      if (normalizeKey(info.tempkeyitemname) === targetNorm) {
        return id;
      }
    }
    return null;
  }

  _resolveWeaponId(idOrName) {
    if (typeof idOrName === 'number' && Number.isFinite(idOrName)) {
      return Math.floor(idOrName);
    }
    const raw = String(idOrName ?? '').trim();
    if (!raw) return null;
    if (/^\d+$/.test(raw)) return Number(raw);

    const targetNorm = normalizeKey(raw);
    for (const [id, def] of this._customWeapons.entries()) {
      if (normalizeKey(def.name) === targetNorm) return id;
    }
    for (let id = 1; id <= 22; id += 1) {
      const info = scr_weaponinfo(id, null, this._globals);
      if (normalizeKey(info.weaponnametemp) === targetNorm) {
        return id;
      }
    }
    return null;
  }

  _resolveArmorId(idOrName) {
    if (typeof idOrName === 'number' && Number.isFinite(idOrName)) {
      return Math.floor(idOrName);
    }
    const raw = String(idOrName ?? '').trim();
    if (!raw) return null;
    if (/^\d+$/.test(raw)) return Number(raw);

    const targetNorm = normalizeKey(raw);
    for (const [id, def] of this._customArmors.entries()) {
      if (normalizeKey(def.name) === targetNorm) return id;
    }
    for (let id = 1; id <= 22; id += 1) {
      const info = scr_armorinfo(id, null, this._globals);
      if (normalizeKey(info.armornametemp) === targetNorm) {
        return id;
      }
    }
    return null;
  }

  _refreshControllers() {
    withInstances('obj_darkcontroller', (dc) => {
      scr_itemdesc(dc, this._globals);
      scr_itemname(this._globals);
      scr_keyiteminfo_all(dc, this._globals, this._buildItemCtx(dc));
      scr_weaponinfo_mine(dc, this._globals);
      scr_weaponinfo_all(dc, this._globals);
      scr_armorinfo_mine(dc, this._globals);
      scr_armorinfo_all(dc, this._globals);
      this._syncCustomMenuData(dc);
    });
    if (!this._getInstances()?.instance_exists('obj_darkcontroller')) {
      this._syncCustomMenuData(null);
    }
  }

  // --- Inventory / Gold / Healing ---

  giveItem(idOrName) {
    const id = this._resolveItemId(idOrName);
    if (!id || id <= 0) {
      console.warn(`[ModAPI.giveItem] Unknown item: "${idOrName}"`);
      return null;
    }
    const noroom = scr_itemget(id, this._globals);
    this._refreshControllers();
    const custom = this._customItems.get(id);
    const name = custom ? custom.name : scr_itemnamelist(id, null, this._globals);
    return {
      ok: noroom === 0,
      id,
      name,
      noroom: Boolean(noroom),
      pocketed: Boolean(this._globals._pocketed),
    };
  }

  giveKeyItem(idOrName) {
    const id = this._resolveKeyItemId(idOrName);
    if (!id || id <= 0) {
      console.warn(`[ModAPI.giveKeyItem] Unknown key item: "${idOrName}"`);
      return null;
    }
    const noroom = scr_keyitemget(id, this._globals);
    this._refreshControllers();
    const info = scr_keyiteminfo(id, null, this._globals);
    return {
      ok: noroom === 0,
      id,
      name: info.tempkeyitemname,
      noroom: Boolean(noroom),
    };
  }

  giveWeapon(idOrName) {
    const id = this._resolveWeaponId(idOrName);
    if (!id || id <= 0) {
      console.warn(`[ModAPI.giveWeapon] Unknown weapon: "${idOrName}"`);
      return null;
    }
    const noroom = scr_weaponget(id, this._globals);
    this._refreshControllers();
    const custom = this._customWeapons.get(id);
    const name = custom ? custom.name : scr_weaponinfo(id, null, this._globals).weaponnametemp;
    return {
      ok: noroom === 0,
      id,
      name,
      noroom: Boolean(noroom),
    };
  }

  giveArmor(idOrName) {
    const id = this._resolveArmorId(idOrName);
    if (!id || id <= 0) {
      console.warn(`[ModAPI.giveArmor] Unknown armor: "${idOrName}"`);
      return null;
    }
    const noroom = scr_armorget(id, this._globals);
    this._refreshControllers();
    const custom = this._customArmors.get(id);
    const name = custom ? custom.name : scr_armorinfo(id, null, this._globals).armornametemp;
    return {
      ok: noroom === 0,
      id,
      name,
      noroom: Boolean(noroom),
    };
  }

  removeItem(idOrName, type = 'auto') {
    const g = this._globals;
    if (type === 'key') {
      const id = this._resolveKeyItemId(idOrName);
      if (!id) return false;
      const removed = scr_keyitemremove(id, g) === 1;
      this._refreshControllers();
      return removed;
    }
    if (type === 'weapon') {
      const id = this._resolveWeaponId(idOrName);
      if (!id) return false;
      const removed = scr_weaponremove(id, g) === 1;
      this._refreshControllers();
      return removed;
    }
    if (type === 'armor') {
      const id = this._resolveArmorId(idOrName);
      if (!id) return false;
      const removed = scr_armorremove(id, g) === 1;
      this._refreshControllers();
      return removed;
    }

    const itemId = this._resolveItemId(idOrName);
    if (itemId && itemId > 0) {
      const removed = scr_itemremove(itemId, g) === 1;
      if (removed) {
        this._refreshControllers();
        return true;
      }
      if (type === 'item') return false;
    }

    // For string names in 'auto' mode, also try key/weapon/armor if not in consumables
    if (type === 'auto' && typeof idOrName === 'string' && !/^\d+$/.test(idOrName.trim())) {
      const keyId = this._resolveKeyItemId(idOrName);
      if (keyId && scr_keyitemremove(keyId, g) === 1) {
        this._refreshControllers();
        return true;
      }
      const weapId = this._resolveWeaponId(idOrName);
      if (weapId && scr_weaponremove(weapId, g) === 1) {
        this._refreshControllers();
        return true;
      }
      const armorId = this._resolveArmorId(idOrName);
      if (armorId && scr_armorremove(armorId, g) === 1) {
        this._refreshControllers();
        return true;
      }
    }
    return false;
  }

  addGold(amount) {
    const delta = Number(amount) || 0;
    this._globals.gold = Math.max(0, (Number(this._globals.gold) || 0) + delta);
    return this._globals.gold;
  }

  healParty(amount = Infinity) {
    const g = this._globals;
    const ctx = this._buildItemCtx();
    if (amount === undefined || amount === null || amount === Infinity || amount === 'full') {
      for (let i = 0; i < 3; i += 1) {
        const ch = g.char?.[i] ?? 0;
        if (ch !== 0) {
          scr_heal(i, g.maxhp?.[ch] ?? 100, ctx);
        }
      }
    } else {
      scr_healall(Number(amount) || 0, ctx);
    }
    return this.getParty();
  }

  // --- Party & Player ---

  setParty(chars) {
    const g = this._globals;
    const list = Array.isArray(chars) ? chars : [chars];
    const parsed = [0, 0, 0];
    for (let i = 0; i < 3 && i < list.length; i += 1) {
      parsed[i] = parseCharId(list[i]);
    }
    if (parsed[0] === 0) parsed[0] = 1;
    g.char = parsed;

    // Remove existing caterpillars cleanly before rebuilding followers
    withInstances('obj_caterpillarchara', (inst) => {
      inst.instance_destroy();
    });
    g.cinstance = [null, null, null];

    const player = this.getPlayer();
    g.charinstance = [player || null, null, null];

    if (player) {
      for (let slot = 0; slot < 2; slot += 1) {
        const charId = g.char[slot + 1];
        if (!charId) continue;
        const offset = slot + 1;
        const cat = scr_makecaterpillar(
          player.x - (offset * 48),
          player.y - (charId === 2 ? 16 : 12),
          charId,
          slot,
        );
        if (cat) {
          scr_caterpillar_interpolate(cat);
        }
      }
      scr_caterpillar_facing(g.facing ?? 0);
    }

    withInstances('obj_darkcontroller', (dc) => {
      if (typeof dc._syncPartyRoster === 'function') {
        dc._syncPartyRoster();
      }
    });
    this._refreshControllers();
    return this.getParty();
  }

  getPlayer() {
    const instances = this._getInstances();
    if (!instances) return null;
    const found = instances.instance_find('obj_mainchara', 0);
    return found === noone ? null : found;
  }

  getParty() {
    const g = this._globals;
    const party = [];
    for (let slot = 0; slot < 3; slot += 1) {
      const id = g.char?.[slot] ?? 0;
      if (!id) continue;
      party.push({
        slot,
        id,
        name: g.charname?.[id] ?? `Char ${id}`,
        hp: g.hp?.[id] ?? 0,
        maxhp: g.maxhp?.[id] ?? 0,
        at: g.at?.[id] ?? 0,
        df: g.df?.[id] ?? 0,
        mag: g.mag?.[id] ?? 0,
        weapon: g.charweapon?.[id] ?? 0,
        armor1: g.chararmor1?.[id] ?? 0,
        armor2: g.chararmor2?.[id] ?? 0,
        instance: g.charinstance?.[slot] ?? (slot === 0 ? this.getPlayer() : g.cinstance?.[slot - 1] ?? null),
      });
    }
    return party;
  }

  // --- Rooms & World Spawning ---

  registerRoom(name, roomDef) {
    const rm = this._getRoomManager();
    if (!rm || !name || !roomDef) return null;

    const normalized = { ...roomDef };
    const isDark = roomDef.darkzone !== undefined
      ? Boolean(roomDef.darkzone)
      : (Number(this._globals.darkzone) || 0) === 1;

    if (normalized.width === undefined) {
      normalized.width = isDark ? 640 : 320;
    }
    if (normalized.height === undefined) {
      normalized.height = isDark ? 480 : 240;
    }
    if (!normalized.camera) {
      normalized.camera = {
        x: 0,
        y: 0,
        width: isDark ? 640 : 320,
        height: isDark ? 480 : 240,
        clampToRoom: true,
      };
    }

    rm.registerRoom(name, normalized);
    return rm.getRoomDef(name);
  }

  gotoRoom(name, spawnX, spawnY) {
    const rm = this._getRoomManager();
    if (!rm) return false;
    this._installRoomSpawnHooks();

    const hasSpawn = spawnX !== undefined || spawnY !== undefined;
    if (hasSpawn) {
      this._pendingSpawn = { room: name, x: spawnX, y: spawnY };
    }
    rm.room_goto(name, hasSpawn ? { spawnX, spawnY } : {});
    if (!rm.hasPendingRoom && hasSpawn) {
      this._pendingSpawn = null;
      this._placePartyAtSpawn(spawnX, spawnY);
    }
    return true;
  }

  spawnNPC(x, y, options = {}) {
    const instances = this._getInstances();
    if (!instances) return null;

    const g = this._globals;
    const isSolid = options.solid !== undefined ? Boolean(options.solid) : true;
    const objectType = isSolid ? 'obj_interactablesolid' : 'obj_interactable';
    const defaultScale = (Number(g.darkzone) || 0) === 1 ? 2 : 1;
    const xscale = Number(options.xscale ?? options.image_xscale ?? options.scale ?? defaultScale);
    const yscale = Number(options.yscale ?? options.image_yscale ?? options.scale ?? defaultScale);
    const facing = parseFacing(options.facing, 0);

    const dirSprites = options.sprites || {};
    const dsprite = options.dsprite || dirSprites.down || options.sprite || options.sprite_index || 'spr_interactable';
    const rsprite = options.rsprite || dirSprites.right || dsprite;
    const usprite = options.usprite || dirSprites.up || dsprite;
    const lsprite = options.lsprite || dirSprites.left || dsprite;

    const spriteForDir = (dir) => {
      if (dir === 1) return rsprite;
      if (dir === 2) return usprite;
      if (dir === 3) return lsprite;
      return dsprite;
    };

    const npc = instances.instance_create(Number(x) || 0, Number(y) || 0, objectType);
    if (!npc) return null;

    npc.solid = isSolid;
    npc.dsprite = dsprite;
    npc.rsprite = rsprite;
    npc.usprite = usprite;
    npc.lsprite = lsprite;
    npc.facingDir = facing;
    npc.sprite_index = spriteForDir(facing);
    npc.visible = options.visible !== undefined
      ? Boolean(options.visible)
      : Boolean(options.sprite || options.sprite_index || options.sprites);
    npc.image_xscale = xscale;
    npc.image_yscale = yscale;
    npc.image_speed = Number(options.imageSpeed ?? options.image_speed ?? 0);
    npc.image_index = Number(options.imageIndex ?? options.image_index ?? 0);
    if (options.name) npc.name = String(options.name);
    if (options.depth !== undefined) {
      npc.depth = Number(options.depth);
    } else {
      scr_depth(npc);
    }

    const turnOnInteract = options.turnOnInteract !== undefined ? Boolean(options.turnOnInteract) : true;
    npc.turnToFacing = (dir) => {
      if (!turnOnInteract) return;
      const d = parseFacing(dir, npc.facingDir);
      npc.facingDir = d;
      npc.sprite_index = spriteForDir(d);
    };

    npc.onInteract = (interactor) => {
      if (typeof options.onInteract === 'function') {
        options.onInteract(npc, interactor);
      }
      if (options.dialogue !== undefined) {
        const lines = typeof options.dialogue === 'function'
          ? options.dialogue(npc, interactor)
          : options.dialogue;
        if (lines && (!Array.isArray(lines) || lines.length > 0)) {
          const dlgOpts = { ...(options.dialogueOptions || {}) };
          for (const key of ['speaker', 'typer', 'fc', 'fe', 'face', 'expr', 'side', 'sound', 'skippable']) {
            if (options[key] !== undefined && dlgOpts[key] === undefined) {
              dlgOpts[key] = options[key];
            }
          }
          const userOnComplete = dlgOpts.onComplete;
          dlgOpts.onComplete = () => {
            npc.myinteract = 0;
            npc.mydialoguer = null;
            if (typeof userOnComplete === 'function') {
              userOnComplete(npc, interactor);
            }
          };
          const dlg = this.dialogue(lines, dlgOpts);
          if (dlg && !dlg.queued) {
            npc.mydialoguer = dlg;
            npc.myinteract = 3;
          }
        }
      }
    };

    return npc;
  }

  spawnSolid(x, y, w = 20, h = 20) {
    const instances = this._getInstances();
    if (!instances) return null;
    const width = Number(w) || 20;
    const height = Number(h) || 20;
    const solid = instances.instance_create(Number(x) || 0, Number(y) || 0, 'obj_solidblock', {
      width,
      height,
    });
    if (solid) {
      solid.solid = true;
      solid.visible = false;
      solid.image_xscale = width / 20;
      solid.image_yscale = height / 20;
    }
    return solid;
  }

  // --- Custom Registries ---

  registerItem(id, def = {}) {
    const numId = Number(id);
    if (!Number.isFinite(numId) || numId <= 0) {
      throw new Error(`ModAPI.registerItem: invalid item id "${id}"`);
    }
    const name = String(def.name || `Item #${numId}`);
    const desc = String(def.desc || '---');
    const usable = def.usable !== undefined
      ? (def.usable ? 1 : 0)
      : ((def.heal > 0 || def.healAll > 0 || typeof def.onUse === 'function') ? 1 : 0);
    const target = def.target !== undefined
      ? Number(def.target)
      : (def.healAll > 0 ? 2 : ((def.heal > 0 || typeof def.onUse === 'function') ? 1 : 0));

    const entry = {
      id: numId,
      name,
      shortName: String(def.shortName || name),
      desc,
      shortDesc: String(def.shortDesc || (def.healAll > 0 ? `Heals#team#${def.healAll}HP` : (def.heal > 0 ? `Heals#${def.heal}HP` : desc))),
      value: Number(def.value) || 0,
      usable,
      target,
      heal: Number(def.heal) || 0,
      healAll: Number(def.healAll) || 0,
      replaceable: Number(def.replaceable) || 0,
      comment: def.comment || null,
      onUse: typeof def.onUse === 'function' ? def.onUse : null,
    };

    this._customItems.set(numId, entry);
    this._refreshControllers();
    return entry;
  }

  registerWeapon(id, def = {}) {
    const numId = Number(id);
    if (!Number.isFinite(numId) || numId <= 0) {
      throw new Error(`ModAPI.registerWeapon: invalid weapon id "${id}"`);
    }
    const entry = {
      id: numId,
      name: String(def.name || `Weapon #${numId}`),
      desc: String(def.desc || ' '),
      at: Number(def.at) || 0,
      df: Number(def.df) || 0,
      mag: Number(def.mag) || 0,
      bolts: Number(def.bolts) || 1,
      style: String(def.style || '?'),
      grazeAmt: Number(def.grazeAmt) || 0,
      grazeSize: Number(def.grazeSize) || 0,
      chars: Array.isArray(def.chars) ? def.chars : null,
      char1: def.char1 !== undefined ? (def.char1 ? 1 : 0) : undefined,
      char2: def.char2 !== undefined ? (def.char2 ? 1 : 0) : undefined,
      char3: def.char3 !== undefined ? (def.char3 ? 1 : 0) : undefined,
      char4: def.char4 !== undefined ? (def.char4 ? 1 : 0) : undefined,
      ability: String(def.ability || ' '),
      abilityIcon: Number(def.abilityIcon) || 0,
      icon: Number(def.icon) || 0,
      value: Number(def.value) || 0,
      messages: def.messages || null,
    };
    this._customWeapons.set(numId, entry);
    this._refreshControllers();
    return entry;
  }

  registerArmor(id, def = {}) {
    const numId = Number(id);
    if (!Number.isFinite(numId) || numId <= 0) {
      throw new Error(`ModAPI.registerArmor: invalid armor id "${id}"`);
    }
    const entry = {
      id: numId,
      name: String(def.name || `Armor #${numId}`),
      desc: String(def.desc || ' '),
      at: Number(def.at) || 0,
      df: Number(def.df) || 0,
      mag: Number(def.mag) || 0,
      bolts: Number(def.bolts) || 0,
      grazeAmt: Number(def.grazeAmt) || 0,
      grazeSize: Number(def.grazeSize) || 0,
      chars: Array.isArray(def.chars) ? def.chars : null,
      char1: def.char1 !== undefined ? (def.char1 ? 1 : 0) : undefined,
      char2: def.char2 !== undefined ? (def.char2 ? 1 : 0) : undefined,
      char3: def.char3 !== undefined ? (def.char3 ? 1 : 0) : undefined,
      char4: def.char4 !== undefined ? (def.char4 ? 1 : 0) : undefined,
      ability: String(def.ability || ' '),
      abilityIcon: Number(def.abilityIcon) || 0,
      icon: Number(def.icon ?? 4),
      value: Number(def.value) || 0,
      element: Number(def.element) || 0,
      elementAmount: Number(def.elementAmount) || 0,
      messages: def.messages || null,
    };
    this._customArmors.set(numId, entry);
    this._refreshControllers();
    return entry;
  }

  registerMod(mod) {
    if (typeof mod === 'function') {
      const name = mod.name || `mod_${this._mods.size + 1}`;
      const record = { id: name, name, version: '1.0.0', init: mod };
      this._mods.set(name, record);
      mod(this);
      return record;
    }
    if (!mod || typeof mod !== 'object') {
      throw new Error('ModAPI.registerMod: expected mod object or init function');
    }
    const id = String(mod.id || mod.name || `mod_${this._mods.size + 1}`);
    const record = {
      id,
      name: String(mod.name || id),
      version: String(mod.version || '1.0.0'),
      author: mod.author || '',
      ...mod,
    };
    this._mods.set(id, record);
    if (typeof mod.init === 'function') {
      mod.init(this);
    } else if (typeof mod.onInit === 'function') {
      mod.onInit(this);
    }
    return record;
  }

  // --- Audio ---

  playSound(name, volume = 1, pitch = 1) {
    const audio = this._getAudio();
    if (!audio || !name || name === 'snd_nosound') return null;
    if (volume === 1 && pitch === 1) {
      return audio.snd_play(name);
    }
    return audio.snd_play_x(name, volume, pitch);
  }
}

export function createModAPI(runtime = {}) {
  return new ModAPI(runtime);
}

export default ModAPI;
