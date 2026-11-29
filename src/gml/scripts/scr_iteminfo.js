/**
 * Consumable Item database, healing, pocket/inventory helpers, and item use logic.
 * 1:1 port of Deltarune Chapter 2 GML scripts:
 * - scr_iteminfo, scr_iteminfo_all, scr_itemname, scr_itemnamelist,
 *   scr_itemdesc, scr_itemdesc_single, scr_itemcheck, scr_itemcheck_pocket,
 *   scr_itemcheck_inventory_and_pocket, scr_itemget, scr_itemremove, scr_itemshift,
 *   scr_itemget_anytype, scr_itemget_anytype_text, scr_itemremove_anytype,
 *   scr_iteminfo_temp, scr_itemshift_temp, scr_itemuse, scr_itemuseb (scr_itemconsumeb),
 *   scr_teaamount, scr_heal, scr_healall, scr_healitem, scr_healitem_all,
 *   scr_revive, scr_itemcomment, scr_itemdialoguer
 */

import { getRuntimeRefs } from '../globals.js';
import {
  getLangGlobals,
  stringsetloc,
  stringsetsubloc,
  msgsetloc,
  msgnextloc,
} from './scr_lang.js';
import { scr_speaker } from './scr_texttype.js';
import { registerDialogueObjects } from '../objects/obj_dialoguer.js';
import { scr_keyiteminfo, scr_keyitemget, scr_keyitemremove } from './scr_keyiteminfo.js';
import { scr_weaponinfo, scr_weaponget, scr_weaponremove } from './scr_weaponinfo.js';
import { scr_armorinfo, scr_armorget, scr_armorremove } from './scr_armorinfo.js';

function getGlobals(globalObj = null) {
  if (globalObj) return globalObj;
  return getLangGlobals();
}

function getSoundBackend(ctx = {}) {
  return ctx.audio || ctx.engine?.audio || getRuntimeRefs().audio || null;
}

function playSound(name, ctx = {}) {
  const audio = getSoundBackend(ctx);
  if (audio && typeof audio.snd_play === 'function') {
    return audio.snd_play(name);
  }
  return null;
}

function playSoundX(name, vol = 1, pitch = 1, ctx = {}) {
  const audio = getSoundBackend(ctx);
  if (audio && typeof audio.snd_play_x === 'function') {
    return audio.snd_play_x(name, vol, pitch);
  }
  return null;
}

function stopSound(name, ctx = {}) {
  const audio = getSoundBackend(ctx);
  if (audio && typeof audio.snd_stop === 'function') {
    audio.snd_stop(name);
  }
}

function scr_havechar_local(who, g) {
  let checker = who;
  if (checker === 'susie' || checker === 'su' || checker === 's') checker = 2;
  if (checker === 'ralsei' || checker === 'ra' || checker === 'r') checker = 3;
  if (checker === 'noelle' || checker === 'no' || checker === 'n') checker = 4;
  const ch = g.char || [];
  return (ch[0] === checker || ch[1] === checker || ch[2] === checker) ? 1 : 0;
}

function scr_sideb_get_phase(g) {
  let phase = 0;
  const flag = g.flag || [];
  if ((flag[916] ?? 0) === 0) {
    const f915 = flag[915] ?? 0;
    if (f915 > 0 && f915 < 4) phase = 1;
    if (f915 >= 4 && f915 < 7) phase = 2;
    if (f915 >= 7 && f915 < 20) phase = 3;
    if (f915 >= 20) phase = 4;
  }
  return phase;
}

function calcCharboxX(slot, chartotal) {
  if (slot === 0 && chartotal === 3) return 0;
  if (slot === 1 && chartotal === 3) return 212;
  if (slot === 2 && chartotal === 3) return 424;
  if (slot === 0 && chartotal === 2) return 106;
  if (slot === 1 && chartotal === 2) return 326;
  if (slot === 0 && chartotal === 1) return 212;
  return 0;
}

function getCameraOrigin(ctx = {}) {
  const rm = ctx.roomManager || ctx.engine?.roomManager || getRuntimeRefs().roomManager || null;
  if (rm) {
    return {
      xx: typeof rm.camera_get_view_x === 'function' ? rm.camera_get_view_x() : (rm.camera?.x || 0),
      yy: typeof rm.camera_get_view_y === 'function' ? rm.camera_get_view_y() : (rm.camera?.y || 0),
    };
  }
  return { xx: ctx.xx ?? 0, yy: ctx.yy ?? 0 };
}

function getInstances(ctx = {}) {
  const instMgr = ctx.instances || ctx.engine?.instances || getRuntimeRefs().instances || null;
  if (instMgr) {
    registerDialogueObjects(instMgr);
  }
  return instMgr;
}

function getChartotal(g, ctx = {}) {
  if (typeof ctx.chartotal === 'number') return ctx.chartotal;
  let total = 0;
  for (let i = 0; i < 3; i += 1) {
    if ((g.char?.[i] ?? 0) !== 0) total += 1;
  }
  return total;
}

export function scr_iteminfo(arg0, target = null, globalObj = null) {
  const g = getGlobals(globalObj);
  const chapter = g.chapter ?? 2;

  let usable = 0;
  let replaceable = 0;
  let value = 0;
  let itemtarget = 0;
  let itemnameb = ' ';
  let itemdescb = ' ';

  switch (arg0) {
    case 0:
      itemnameb = ' ';
      itemdescb = '---';
      break;
    case 1:
      itemnameb = stringsetloc('Dark Candy', 'scr_iteminfo_slash_scr_iteminfo_gml_15_0');
      itemdescb = stringsetloc('Heals#40HP', 'scr_iteminfo_slash_scr_iteminfo_gml_16_0');
      itemtarget = 1;
      value = 25;
      usable = 1;
      break;
    case 2:
      itemnameb = stringsetloc('ReviveMint', 'scr_iteminfo_slash_scr_iteminfo_gml_22_0');
      itemdescb = stringsetloc('Heal#Downed#Ally', 'scr_iteminfo_slash_scr_iteminfo_gml_23_0');
      itemtarget = 1;
      value = 400;
      usable = 1;
      break;
    case 3:
      itemnameb = stringsetloc('Glowshard', 'scr_iteminfo_slash_scr_iteminfo_gml_29_0');
      itemdescb = stringsetloc('Sell#at#shops', 'scr_iteminfo_slash_scr_iteminfo_gml_30_0');
      itemtarget = 0;
      value = 200 + (chapter * 100);
      usable = 0;
      break;
    case 4:
      itemnameb = stringsetloc('Manual', 'scr_iteminfo_slash_scr_iteminfo_gml_36_0');
      itemdescb = stringsetloc('Read#out of#battle', 'scr_iteminfo_slash_scr_iteminfo_gml_37_0');
      itemtarget = 2;
      value = 1;
      usable = 0;
      break;
    case 5:
      itemnameb = stringsetloc('BrokenCake', 'scr_iteminfo_slash_scr_iteminfo_gml_43_0');
      itemdescb = stringsetloc('Heals#20HP', 'scr_iteminfo_slash_scr_iteminfo_gml_44_0');
      itemtarget = 1;
      value = 5;
      usable = 1;
      break;
    case 6:
      itemnameb = stringsetloc('Top Cake', 'scr_iteminfo_slash_scr_iteminfo_gml_50_0');
      itemdescb = stringsetloc('Heals#team#160HP', 'scr_iteminfo_slash_scr_iteminfo_gml_51_0');
      itemtarget = 2;
      value = 150;
      usable = 1;
      break;
    case 7: {
      const healamount = chapter === 1 ? 80 : 140;
      itemnameb = stringsetloc('Spincake', 'scr_iteminfo_slash_scr_iteminfo_gml_58_0');
      itemdescb = stringsetsubloc('Heals#team#~1HP', String(healamount), 'scr_iteminfo_slash_scr_iteminfo_gml_59_0');
      itemtarget = 2;
      value = 5;
      usable = 1;
      break;
    }
    case 8:
      itemnameb = stringsetloc('Darkburger', 'scr_iteminfo_slash_scr_iteminfo_gml_65_0');
      itemdescb = stringsetloc('Heals#70HP', 'scr_iteminfo_slash_scr_iteminfo_gml_66_0');
      itemtarget = 1;
      value = 70;
      usable = 1;
      break;
    case 9:
      itemnameb = stringsetloc('LancerCookie', 'scr_iteminfo_slash_scr_iteminfo_gml_72_0');
      itemdescb = stringsetloc('Heals#50HP', 'scr_iteminfo_slash_scr_iteminfo_gml_73_0');
      itemtarget = 1;
      value = 10;
      usable = 1;
      break;
    case 10:
      itemnameb = stringsetloc('GigaSalad', 'scr_iteminfo_slash_scr_iteminfo_gml_79_0');
      itemdescb = stringsetloc('Heals#4HP', 'scr_iteminfo_slash_scr_iteminfo_gml_80_0');
      itemtarget = 1;
      value = 10;
      usable = 1;
      break;
    case 11:
      itemnameb = stringsetloc('ClubsSandwich', 'scr_iteminfo_slash_scr_iteminfo_gml_86_0');
      itemdescb = stringsetloc('Heals#team#70HP', 'scr_iteminfo_slash_scr_iteminfo_gml_87_0');
      itemtarget = 2;
      value = 70;
      usable = 1;
      break;
    case 12:
      itemnameb = stringsetloc('HeartsDonut', 'scr_iteminfo_slash_scr_iteminfo_gml_93_0');
      itemdescb = stringsetloc('Healing#varies', 'scr_iteminfo_slash_scr_iteminfo_gml_94_0');
      itemtarget = 1;
      value = 40;
      usable = 1;
      break;
    case 13:
      itemnameb = stringsetloc('ChocDiamond', 'scr_iteminfo_slash_scr_iteminfo_gml_100_0');
      itemdescb = stringsetloc('Healing#varies', 'scr_iteminfo_slash_scr_iteminfo_gml_101_0');
      itemtarget = 1;
      value = 40;
      usable = 1;
      break;
    case 14:
      itemnameb = stringsetloc('Favwich', 'scr_iteminfo_slash_scr_iteminfo_gml_107_0');
      itemdescb = stringsetloc('Heals#ALL HP', 'scr_iteminfo_slash_scr_iteminfo_gml_108_0');
      itemtarget = 1;
      value = 10;
      usable = 1;
      break;
    case 15:
      itemnameb = stringsetloc('RouxlsRoux', 'scr_iteminfo_slash_scr_iteminfo_gml_114_0');
      itemdescb = stringsetloc('Heals#50 HP', 'scr_iteminfo_slash_scr_iteminfo_gml_115_0');
      itemtarget = 1;
      value = 50;
      usable = 1;
      break;
    case 16:
      itemnameb = stringsetloc('CD Bagel', 'scr_iteminfo_slash_scr_iteminfo_gml_121_0');
      itemdescb = stringsetloc('Heals#80 HP', 'scr_iteminfo_slash_scr_iteminfo_gml_122_0');
      itemtarget = 1;
      value = 100;
      usable = 1;
      break;
    case 17:
      itemnameb = stringsetloc('Mannequin', 'scr_iteminfo_slash_scr_iteminfo_gml_128_0');
      itemdescb = stringsetloc('Useless', 'scr_iteminfo_slash_scr_iteminfo_gml_129_0');
      itemtarget = 0;
      value = 300;
      usable = 0;
      break;
    case 18:
      itemnameb = stringsetloc('Kris Tea', 'scr_iteminfo_slash_scr_iteminfo_gml_135_0');
      itemdescb = stringsetloc('Healing#varies', 'scr_iteminfo_slash_scr_iteminfo_gml_136_0');
      itemtarget = 1;
      value = 10;
      usable = 1;
      break;
    case 19:
      itemnameb = stringsetloc('Noelle Tea', 'scr_iteminfo_slash_scr_iteminfo_gml_142_0');
      itemdescb = stringsetloc('Healing#varies', 'scr_iteminfo_slash_scr_iteminfo_gml_143_0');
      itemtarget = 1;
      value = 10;
      usable = 1;
      break;
    case 20:
      itemnameb = stringsetloc('Ralsei Tea', 'scr_iteminfo_slash_scr_iteminfo_gml_149_0');
      itemdescb = stringsetloc('Healing#varies', 'scr_iteminfo_slash_scr_iteminfo_gml_150_0');
      itemtarget = 1;
      value = 10;
      usable = 1;
      break;
    case 21:
      itemnameb = stringsetloc('Susie Tea', 'scr_iteminfo_slash_scr_iteminfo_gml_156_0');
      itemdescb = stringsetloc('Healing#varies', 'scr_iteminfo_slash_scr_iteminfo_gml_157_0');
      itemtarget = 1;
      value = 10;
      usable = 1;
      break;
    case 22:
      itemnameb = stringsetloc('DD-Burger', 'scr_iteminfo_slash_scr_iteminfo_gml_163_0');
      itemdescb = stringsetloc('Heals#60HP 2x', 'scr_iteminfo_slash_scr_iteminfo_gml_164_0');
      itemtarget = 1;
      value = 110;
      usable = 1;
      replaceable = 8;
      break;
    case 23:
      itemnameb = stringsetloc('LightCandy', 'scr_iteminfo_slash_scr_iteminfo_gml_171_0');
      itemdescb = stringsetloc('Heals#120HP', 'scr_iteminfo_slash_scr_iteminfo_gml_172_0');
      itemtarget = 1;
      value = 200;
      usable = 1;
      break;
    case 24:
      itemnameb = stringsetloc('ButJuice', 'scr_iteminfo_slash_scr_iteminfo_gml_178_0');
      itemdescb = stringsetloc('Heals#100HP', 'scr_iteminfo_slash_scr_iteminfo_gml_179_0');
      itemtarget = 1;
      value = 200;
      usable = 1;
      break;
    case 25:
      itemnameb = stringsetloc('SpagettiCode', 'scr_iteminfo_slash_scr_iteminfo_gml_185_0');
      itemdescb = stringsetloc('Heals#team#30HP', 'scr_iteminfo_slash_scr_iteminfo_gml_186_0');
      itemtarget = 2;
      value = 180;
      usable = 1;
      break;
    case 26:
      itemnameb = stringsetloc('JavaCookie', 'scr_iteminfo_slash_scr_iteminfo_gml_192_0');
      itemdescb = stringsetloc('Healing#varies', 'scr_iteminfo_slash_scr_iteminfo_gml_193_0');
      itemtarget = 1;
      value = 160;
      usable = 1;
      break;
    case 27:
      itemnameb = stringsetloc('TensionBit', 'scr_iteminfo_slash_scr_iteminfo_gml_199_0');
      itemdescb = stringsetloc('Raises#TP#32%', 'scr_iteminfo_slash_scr_iteminfo_gml_200_0');
      itemtarget = 2;
      value = 100;
      usable = 1;
      break;
    case 28:
      itemnameb = stringsetloc('TensionGem', 'scr_iteminfo_slash_scr_iteminfo_gml_206_0');
      itemdescb = stringsetloc('Raises#TP#50%', 'scr_iteminfo_slash_scr_iteminfo_gml_207_0');
      itemtarget = 2;
      value = 300;
      usable = 1;
      break;
    case 29:
      itemnameb = stringsetloc('TensionMax', 'scr_iteminfo_slash_scr_iteminfo_gml_213_0');
      itemdescb = stringsetloc('Raises#TP#Max', 'scr_iteminfo_slash_scr_iteminfo_gml_214_0');
      itemtarget = 2;
      value = 1000;
      usable = 1;
      break;
    case 30:
      itemnameb = stringsetloc('ReviveDust', 'scr_iteminfo_slash_scr_iteminfo_gml_220_0');
      itemdescb = stringsetloc('Revives#team#25%', 'scr_iteminfo_slash_scr_iteminfo_gml_221_0');
      itemtarget = 2;
      value = 100;
      usable = 1;
      break;
    case 31:
      itemnameb = stringsetloc('ReviveBrite', 'scr_iteminfo_slash_scr_iteminfo_gml_227_0');
      itemdescb = stringsetloc('Revives#team#100%', 'scr_iteminfo_slash_scr_iteminfo_gml_228_0');
      itemtarget = 2;
      value = 4000;
      usable = 1;
      break;
    case 32:
      itemnameb = stringsetloc('S.POISON', 'scr_iteminfo_slash_scr_iteminfo_gml_234_0');
      itemdescb = stringsetloc('Hurts#party#member', 'scr_iteminfo_slash_scr_iteminfo_gml_235_0');
      itemtarget = 1;
      value = 110;
      usable = 1;
      break;
    case 33:
      itemnameb = stringsetloc('DogDollar', 'scr_iteminfo_slash_scr_iteminfo_gml_241_0');
      itemdescb = stringsetloc('Not#so#useful', 'scr_iteminfo_slash_scr_iteminfo_gml_242_0');
      itemtarget = 0;
      value = Math.floor(200 / (chapter || 2));
      usable = 0;
      break;
  }

  const out = { usable, replaceable, value, itemtarget, itemnameb, itemdescb };
  if (target && typeof target === 'object') {
    Object.assign(target, out);
  }
  return out;
}

export function scr_iteminfo_all(globalObj = null) {
  const g = getGlobals(globalObj);
  if (!Array.isArray(g.item)) g.item = new Array(13).fill(0);
  if (!Array.isArray(g.itemnameb)) g.itemnameb = new Array(12).fill(' ');
  if (!Array.isArray(g.itemdescb)) g.itemdescb = new Array(12).fill('---');
  if (!Array.isArray(g.itemvalue)) g.itemvalue = new Array(12).fill(0);
  if (!Array.isArray(g.itemusable)) g.itemusable = new Array(12).fill(0);

  for (let i = 0; i < 12; i += 1) {
    const info = scr_iteminfo(g.item[i] ?? 0, null, g);
    g.itemnameb[i] = info.itemnameb;
    g.itemdescb[i] = info.itemdescb;
    g.itemvalue[i] = info.value;
    g.itemusable[i] = info.usable;
  }
}

export function scr_itemnamelist(itemid, slotIndex = null, globalObj = null) {
  const g = getGlobals(globalObj);
  if (!Array.isArray(g.itemname)) g.itemname = new Array(12).fill(' ');

  let name = ' ';
  switch (itemid) {
    case 0: name = stringsetloc(' ', 'scr_itemnamelist_slash_scr_itemnamelist_gml_5_0'); break;
    case 1: name = stringsetloc('Dark Candy', 'scr_itemnamelist_slash_scr_itemnamelist_gml_8_0'); break;
    case 2: name = stringsetloc('ReviveMint', 'scr_itemnamelist_slash_scr_itemnamelist_gml_11_0'); break;
    case 3: name = stringsetloc('Glowshard', 'scr_itemnamelist_slash_scr_itemnamelist_gml_14_0'); break;
    case 4: name = stringsetloc('Manual', 'scr_itemnamelist_slash_scr_itemnamelist_gml_17_0'); break;
    case 5: name = stringsetloc('BrokenCake', 'scr_itemnamelist_slash_scr_itemnamelist_gml_20_0'); break;
    case 6: name = stringsetloc('Top Cake', 'scr_itemnamelist_slash_scr_itemnamelist_gml_23_0'); break;
    case 7: name = stringsetloc('SpinCake', 'scr_itemnamelist_slash_scr_itemnamelist_gml_26_0'); break;
    case 8: name = stringsetloc('Darkburger', 'scr_itemnamelist_slash_scr_itemnamelist_gml_29_0'); break;
    case 9: name = stringsetloc('LancerCookie', 'scr_itemnamelist_slash_scr_itemnamelist_gml_32_0'); break;
    case 10: name = stringsetloc('GigaSalad', 'scr_itemnamelist_slash_scr_itemnamelist_gml_35_0'); break;
    case 11: name = stringsetloc('Clubswich', 'scr_itemnamelist_slash_scr_itemnamelist_gml_38_0'); break;
    case 12: name = stringsetloc('HeartsDonut', 'scr_itemnamelist_slash_scr_itemnamelist_gml_41_0'); break;
    case 13: name = stringsetloc('ChocDiamond', 'scr_itemnamelist_slash_scr_itemnamelist_gml_44_0'); break;
    case 14: name = stringsetloc('FavSandwich', 'scr_itemnamelist_slash_scr_itemnamelist_gml_47_0'); break;
    case 15: name = stringsetloc('RouxlsRoux', 'scr_itemnamelist_slash_scr_itemnamelist_gml_50_0'); break;
    case 16: name = stringsetloc('CD Bagel', 'scr_itemnamelist_slash_scr_itemnamelist_gml_53_0'); break;
    case 17: name = stringsetloc('Mannequin', 'scr_itemnamelist_slash_scr_itemnamelist_gml_56_0'); break;
    case 18: name = stringsetloc('Kris Tea', 'scr_itemnamelist_slash_scr_itemnamelist_gml_59_0'); break;
    case 19: name = stringsetloc('Noelle Tea', 'scr_itemnamelist_slash_scr_itemnamelist_gml_62_0'); break;
    case 20: name = stringsetloc('Ralsei Tea', 'scr_itemnamelist_slash_scr_itemnamelist_gml_65_0'); break;
    case 21: name = stringsetloc('Susie Tea', 'scr_itemnamelist_slash_scr_itemnamelist_gml_68_0'); break;
    case 22: name = stringsetloc('DD-Burger', 'scr_itemnamelist_slash_scr_itemnamelist_gml_71_0'); break;
    case 23: name = stringsetloc('LightCandy', 'scr_itemnamelist_slash_scr_itemnamelist_gml_74_0'); break;
    case 24: name = stringsetloc('ButJuice', 'scr_itemnamelist_slash_scr_itemnamelist_gml_77_0'); break;
    case 25: name = stringsetloc('SpagettiCode', 'scr_itemnamelist_slash_scr_itemnamelist_gml_80_0'); break;
    case 26: name = stringsetloc('JavaCookie', 'scr_itemnamelist_slash_scr_itemnamelist_gml_83_0'); break;
    case 27: name = stringsetloc('TensionBit', 'scr_itemnamelist_slash_scr_itemnamelist_gml_86_0'); break;
    case 28: name = stringsetloc('TensionGem', 'scr_itemnamelist_slash_scr_itemnamelist_gml_89_0'); break;
    case 29: name = stringsetloc('TensionMax', 'scr_itemnamelist_slash_scr_itemnamelist_gml_92_0'); break;
    case 30: name = stringsetloc('ReviveDust', 'scr_itemnamelist_slash_scr_itemnamelist_gml_95_0'); break;
    case 31: name = stringsetloc('ReviveBrite', 'scr_itemnamelist_slash_scr_itemnamelist_gml_98_0'); break;
    case 32: name = stringsetloc('S.POISON', 'scr_itemnamelist_slash_scr_itemnamelist_gml_101_0'); break;
    case 33: name = stringsetloc('DogDollar', 'scr_itemnamelist_slash_scr_itemnamelist_gml_104_0'); break;
  }

  if (slotIndex !== null && slotIndex !== undefined) {
    g.itemname[slotIndex] = name;
  }
  return name;
}

export function scr_itemname(globalObj = null) {
  const g = getGlobals(globalObj);
  if (!Array.isArray(g.item)) g.item = new Array(13).fill(0);
  if (!Array.isArray(g.itemname)) g.itemname = new Array(12).fill(' ');
  for (let i = 0; i < 12; i += 1) {
    g.itemname[i] = scr_itemnamelist(g.item[i] ?? 0, i, g);
  }
}

export function scr_itemdesc_single(arg0, globalObj = null) {
  const g = getGlobals(globalObj);
  const chapter = g.chapter ?? 2;
  let itemdesc = stringsetloc('---', 'scr_itemdesc_single_slash_scr_itemdesc_single_gml_1_0');

  switch (arg0) {
    case 0:
      itemdesc = stringsetloc('---', 'scr_itemdesc_single_slash_scr_itemdesc_single_gml_5_0');
      break;
    case 1:
      itemdesc = stringsetloc('Heals 40 HP. A red-and-black star#that tastes like marshmallows.', 'scr_itemdesc_single_slash_scr_itemdesc_single_gml_8_0');
      break;
    case 2:
      itemdesc = stringsetloc('Heals a fallen ally to MAX HP.#A minty green crystal.', 'scr_itemdesc_single_slash_scr_itemdesc_single_gml_11_0');
      break;
    case 3:
      itemdesc = stringsetloc('A shimmering shard.#Its use is unknown.', 'scr_itemdesc_single_slash_scr_itemdesc_single_gml_14_0');
      if (chapter >= 2) {
        itemdesc = stringsetloc('A shimmering shard.#Its value increases each Chapter.', 'scr_itemdesc_single_slash_scr_itemdesc_single_gml_17_0_b');
      }
      break;
    case 4:
      itemdesc = stringsetloc("Ralsei's handmade book full of#various tips and tricks.", 'scr_itemdesc_single_slash_scr_itemdesc_single_gml_17_0');
      break;
    case 5:
      itemdesc = stringsetloc('Though broken, it seethes with power.#A master smith could fix it.', 'scr_itemdesc_single_slash_scr_itemdesc_single_gml_20_0');
      break;
    case 6:
      itemdesc = stringsetloc('This cake will make your taste buds#spin! Heals 160 HP to the team.', 'scr_itemdesc_single_slash_scr_itemdesc_single_gml_23_0');
      break;
    case 7: {
      const healamount = chapter === 1 ? 80 : 140;
      itemdesc = stringsetsubloc(
        'A pastry in the shape of a top.#Heals ~1 HP to the team.',
        String(healamount),
        'scr_itemdesc_single_slash_scr_itemdesc_single_gml_27_0',
      );
      break;
    }
    case 8:
      itemdesc = stringsetloc('A mysterious black burger made of...#Hey, this is just burnt! +70HP', 'scr_itemdesc_single_slash_scr_itemdesc_single_gml_30_0');
      break;
    case 9:
      itemdesc = stringsetloc("A cookie shaped like Lancer's face.#Maybe not a cookie. Heals 1 HP?", 'scr_itemdesc_single_slash_scr_itemdesc_single_gml_33_0');
      break;
    case 10:
      itemdesc = stringsetloc("An enormous salad... but, it's just#lettuce, so it's worthless. +4HP", 'scr_itemdesc_single_slash_scr_itemdesc_single_gml_36_0');
      break;
    case 11:
      itemdesc = stringsetloc('A sandwich that can be split into 3.#Heals 70 HP to the team.', 'scr_itemdesc_single_slash_scr_itemdesc_single_gml_39_0');
      break;
    case 12:
      itemdesc = stringsetloc("Hearts, don't it!? It's filled with#divisive, clotty red jam. +??HP", 'scr_itemdesc_single_slash_scr_itemdesc_single_gml_42_0');
      break;
    case 13:
      itemdesc = stringsetloc("It's quite small, but some#people REALLY like it. +??HP", 'scr_itemdesc_single_slash_scr_itemdesc_single_gml_45_0');
      break;
    case 14:
      itemdesc = stringsetloc("You'd think it tastes perfect.#Heals 500HP.", 'scr_itemdesc_single_slash_scr_itemdesc_single_gml_48_0');
      break;
    case 15:
      itemdesc = stringsetloc('A dark roux with a delicate aroma.#Also... has worms in it. +50HP', 'scr_itemdesc_single_slash_scr_itemdesc_single_gml_51_0');
      break;
    case 16:
      itemdesc = stringsetloc('A bagel with a reflective inside.#Makes music with each bite. +80HP', 'scr_itemdesc_single_slash_scr_itemdesc_single_gml_54_0');
      break;
    case 17:
      itemdesc = stringsetloc("It's a mannequin with the clothes#permanently attached. Useless", 'scr_itemdesc_single_slash_scr_itemdesc_single_gml_57_0');
      break;
    case 18:
      itemdesc = stringsetloc('It\'s own-flavored tea.#The flavor just says "Kris."', 'scr_itemdesc_single_slash_scr_itemdesc_single_gml_60_0');
      break;
    case 19:
      itemdesc = stringsetloc('It\'s own-flavored tea.#The flavor just says "Noelle."', 'scr_itemdesc_single_slash_scr_itemdesc_single_gml_63_0');
      break;
    case 20:
      itemdesc = stringsetloc('It\'s own-flavored tea.#The flavor just says "Ralsei."', 'scr_itemdesc_single_slash_scr_itemdesc_single_gml_66_0');
      break;
    case 21:
      itemdesc = stringsetloc('It\'s own-flavored tea.#The flavor just says "Susie."', 'scr_itemdesc_single_slash_scr_itemdesc_single_gml_69_0');
      break;
    case 22:
      itemdesc = stringsetloc("It's the Double-Dark-Burger.#It'll take two bites to finish!", 'scr_itemdesc_single_slash_scr_itemdesc_single_gml_72_0');
      break;
    case 23:
      itemdesc = stringsetloc("White candy with a chalky texture.#It'll recover 120HP.", 'scr_itemdesc_single_slash_scr_itemdesc_single_gml_75_0');
      break;
    case 24:
      itemdesc = stringsetloc("It's short for ButlerJuice.#It changes color with temperature.", 'scr_itemdesc_single_slash_scr_itemdesc_single_gml_78_0');
      break;
    case 25:
      itemdesc = stringsetloc('Spaghetti woven by master coders, made#of macarons and ribbons. +30HP to all.', 'scr_itemdesc_single_slash_scr_itemdesc_single_gml_81_0');
      break;
    case 26:
      itemdesc = stringsetloc('A coffee-and-chocolate flavored cookie.#Words spark out when you bite it.', 'scr_itemdesc_single_slash_scr_itemdesc_single_gml_84_0');
      break;
    case 27:
      itemdesc = stringsetloc('Raises TP by 32% in battle.', 'scr_itemdesc_single_slash_scr_itemdesc_single_gml_87_0');
      break;
    case 28:
      itemdesc = stringsetloc('Raises TP by 50% in battle.', 'scr_itemdesc_single_slash_scr_itemdesc_single_gml_90_0');
      break;
    case 29:
      itemdesc = stringsetloc('Raises TP to full in battle.', 'scr_itemdesc_single_slash_scr_itemdesc_single_gml_93_0');
      break;
    case 30:
      itemdesc = stringsetloc('A minty powder that revives all#fallen party members to 25% HP.', 'scr_itemdesc_single_slash_scr_itemdesc_single_gml_96_0');
      break;
    case 31:
      itemdesc = stringsetloc('A breakable mint that revives all#fallen party members to 100% HP.', 'scr_itemdesc_single_slash_scr_itemdesc_single_gml_99_0');
      break;
    case 32:
      itemdesc = stringsetloc('A strange concoction made of#colorful squares. Will poison you.', 'scr_itemdesc_single_slash_scr_itemdesc_single_gml_102_0');
      break;
    case 33:
      itemdesc = stringsetloc('A dollar with a certain dog on it.#Its value decreases each Chapter.', 'scr_itemdesc_single_slash_scr_itemdesc_single_gml_109_0');
      break;
  }

  return itemdesc;
}

export function scr_itemdesc(target = null, globalObj = null) {
  const g = getGlobals(globalObj);
  if (!Array.isArray(g.item)) g.item = new Array(13).fill(0);
  if (!Array.isArray(g.itemdesc)) g.itemdesc = new Array(12).fill('---');
  if (target && typeof target === 'object' && !Array.isArray(target.itemdesc)) {
    target.itemdesc = new Array(12).fill('---');
  }
  for (let i = 0; i < 12; i += 1) {
    const desc = scr_itemdesc_single(g.item[i] ?? 0, g);
    g.itemdesc[i] = desc;
    if (target && typeof target === 'object') {
      target.itemdesc[i] = desc;
    }
  }
}

export function scr_itemcheck(arg0, globalObj = null) {
  const g = getGlobals(globalObj);
  let haveit = 0;
  let itemcount = 0;
  const items = g.item || [];
  for (let i = 0; i < 12; i += 1) {
    if (items[i] === arg0) {
      haveit = 1;
      itemcount += 1;
    }
  }
  g.haveit = haveit;
  g.itemcount = itemcount;
  return haveit;
}

export function scr_itemcheck_pocket(arg0, globalObj = null) {
  const g = getGlobals(globalObj);
  const pocketSize = g.flag?.[64] ?? 24;
  const pocket = g.pocketitem || [];
  let haveit = 0;
  let itemcount = 0;
  for (let i = 0; i < pocketSize; i += 1) {
    if (pocket[i] === arg0) {
      haveit = 1;
      itemcount += 1;
    }
  }
  g.haveit = haveit;
  g.itemcount = itemcount;
  return haveit;
}

export function scr_itemcheck_inventory_and_pocket(arg0, globalObj = null) {
  const g = getGlobals(globalObj);
  let haveEither = 0;
  let total = 0;
  if (scr_itemcheck(arg0, g) === 1) haveEither = 1;
  total += g.itemcount || 0;
  if (scr_itemcheck_pocket(arg0, g) === 1) haveEither = 1;
  total += g.itemcount || 0;
  g.haveit = haveEither;
  g.itemcount = total;
  return haveEither;
}

export function scr_itemget(arg0, globalObj = null) {
  const g = getGlobals(globalObj);
  if (!Array.isArray(g.item)) g.item = new Array(13).fill(0);
  if (!Array.isArray(g.pocketitem)) g.pocketitem = new Array(72).fill(0);

  let noroom = 0;
  let pocketed = 0;
  let noroominventory = 0;
  g.item[12] = 999;
  const pocketSize = g.flag?.[64] ?? 24;

  for (let i = 0; i <= 12; i += 1) {
    if (i === 12) {
      noroominventory = 1;
      noroom = 1;
      for (let j = 0; j < pocketSize; j += 1) {
        if ((g.pocketitem[j] ?? 0) === 0) {
          g.pocketitem[j] = arg0;
          pocketed = 1;
          noroom = 0;
          break;
        }
      }
      break;
    }
    if ((g.item[i] ?? 0) === 0) {
      g.item[i] = arg0;
      break;
    }
  }

  g.noroom = noroom;
  g._pocketed = pocketed;
  g._noroominventory = noroominventory;
  scr_iteminfo_all(g);
  scr_itemname(g);
  return noroom;
}

export function scr_itemshift(arg0, arg1 = 0, globalObj = null) {
  const g = getGlobals(globalObj);
  if (!Array.isArray(g.item)) g.item = new Array(13).fill(0);
  g.item[12] = arg1;
  for (let i = arg0; i < 12; i += 1) {
    g.item[i] = g.item[i + 1] ?? 0;
  }
  scr_iteminfo_all(g);
  scr_itemname(g);
}

export function scr_itemremove(arg0, globalObj = null) {
  const g = getGlobals(globalObj);
  let removed = 0;
  if (scr_itemcheck(arg0, g) === 1) {
    let loc = 0;
    for (let i = 0; i < 12; i += 1) {
      if (g.item[i] === arg0) {
        loc = i;
        break;
      }
    }
    scr_itemshift(loc, 0, g);
    removed = 1;
  }
  g.removed = removed;
  return removed;
}

export function scr_itemget_anytype(id, type, globalObj = null) {
  const g = getGlobals(globalObj);
  g.noroom = 0;
  if (type === 'item') scr_itemget(id, g);
  if (type === 'weapon') scr_weaponget(id, g);
  if (type === 'armor') scr_armorget(id, g);
  if (type === 'key') scr_keyitemget(id, g);
  if (type === 'money') g.gold = (g.gold ?? 0) + id;
}

export function scr_itemget_anytype_text(itemid, itemtype, suffix = null, globalObj = null) {
  const g = getGlobals(globalObj);
  g.noroom = 0;
  scr_itemget_anytype(itemid, itemtype, g);
  let itemname = 'NULL';
  let itemtypename = 'NULL';

  if (itemtype === 'armor') {
    const info = scr_armorinfo(itemid, null, g);
    itemname = info.armornametemp;
    itemtypename = stringsetloc('ARMORs', 'scr_itemget_anytype_text_slash_scr_itemget_anytype_text_gml_22_0');
  } else if (itemtype === 'weapon') {
    const info = scr_weaponinfo(itemid, null, g);
    itemname = info.weaponnametemp;
    itemtypename = stringsetloc('WEAPONs', 'scr_itemget_anytype_text_slash_scr_itemget_anytype_text_gml_29_0');
  }
  if (itemtype === 'item') {
    const info = scr_iteminfo(itemid, null, g);
    itemname = info.itemnameb;
    itemtypename = stringsetloc('ITEMs', 'scr_itemget_anytype_text_slash_scr_itemget_anytype_text_gml_36_0');
    if (g._pocketed) {
      itemtypename = stringsetloc('STORAGE', 'scr_itemget_anytype_text_slash_scr_itemget_anytype_text_gml_38_0');
    }
  }
  if (itemtype === 'key') {
    const info = scr_keyiteminfo(itemid, null, g);
    itemname = info.tempkeyitemname;
    itemtypename = stringsetloc('KEY ITEMs', 'scr_itemget_anytype_text_slash_scr_itemget_anytype_text_gml_44_0');
  }
  if (itemtype === 'money') {
    g.noroom = 0;
    itemtypename = stringsetloc('MONEY HOLE', 'scr_itemget_anytype_text_slash_scr_itemget_anytype_text_gml_51_0');
    itemname = String(itemid) + stringsetloc(' Dark Dollars', 'scr_itemget_anytype_text_slash_scr_itemget_anytype_text_gml_52_0');
  }

  let itemgetstring;
  if ((g.noroom ?? 0) === 0) {
    itemgetstring = stringsetsubloc(
      '* (\\cY~1\\cW was added to your \\cY~2\\cW.)',
      itemname,
      itemtypename,
      'obj_treasure_room_slash_Other_10_gml_76_0',
    );
  } else {
    itemgetstring = stringsetsubloc(
      '* (You have too many \\cY~2\\cW to take \\cY~1\\c0.)',
      itemname,
      itemtypename,
      'obj_treasure_room_slash_Other_10_gml_83_0',
    );
  }
  itemgetstring += suffix !== null && suffix !== undefined ? suffix : '/%';
  return itemgetstring;
}

export function scr_itemremove_anytype(id, type, globalObj = null) {
  const g = getGlobals(globalObj);
  if (type === 'item') return scr_itemremove(id, g);
  if (type === 'weapon') return scr_weaponremove(id, g);
  if (type === 'armor') return scr_armorremove(id, g);
  if (type === 'key') return scr_keyitemremove(id, g);
  return 0;
}

export function scr_iteminfo_temp(charSlot, target = null, globalObj = null) {
  const g = getGlobals(globalObj);
  if (!target || !Array.isArray(target.tempitem)) return;
  for (let i = 0; i < 12; i += 1) {
    const itemid = target.tempitem[i]?.[charSlot] ?? 0;
    const info = scr_iteminfo(itemid, null, g);
    if (target.tempitemnameb?.[i]) target.tempitemnameb[i][charSlot] = info.itemnameb;
    if (target.tempitemdescb?.[i]) target.tempitemdescb[i][charSlot] = info.itemdescb;
    if (target.tempitemvalue?.[i]) target.tempitemvalue[i][charSlot] = info.value;
    if (target.tempitemusable?.[i]) target.tempitemusable[i][charSlot] = info.usable;
  }
}

export function scr_itemshift_temp(slotIndex, charSlot, target = null) {
  if (!target || !Array.isArray(target.tempitem)) return;
  if (!Array.isArray(target.tempitem[12])) target.tempitem[12] = [];
  target.tempitem[12][charSlot] = 0;
  for (let i = slotIndex; i < 12; i += 1) {
    target.tempitem[i][charSlot] = target.tempitem[i + 1]?.[charSlot] ?? 0;
  }
}

export function scr_teaamount(teaCharId, drinkerCharId, globalObj = null, ctx = {}) {
  const g = getGlobals(globalObj);
  let healamt = 10;
  if (teaCharId === 1) {
    if (drinkerCharId === 1) healamt = 10;
    if (drinkerCharId === 2) healamt = 120;
    if (drinkerCharId === 3) healamt = 120;
    if (drinkerCharId === 4) healamt = 70;
  } else if (teaCharId === 2) {
    if (drinkerCharId === 1) healamt = 120;
    if (drinkerCharId === 2) healamt = 10;
    if (drinkerCharId === 3) healamt = 120;
    if (drinkerCharId === 4) healamt = 400;
  } else if (teaCharId === 3) {
    if (drinkerCharId === 1) healamt = 60;
    if (drinkerCharId === 2) healamt = 120;
    if (drinkerCharId === 3) healamt = 10;
    if (drinkerCharId === 4) healamt = 50;
  } else if (teaCharId === 4) {
    if (drinkerCharId === 1) healamt = 70;
    if (drinkerCharId === 2) healamt = 120;
    if (drinkerCharId === 3) healamt = 50;
    if (drinkerCharId === 4) healamt = 10;
  }
  if ((g.fighting ?? 0) === 1 && healamt < 40) {
    healamt = 40;
  }
  const instances = getInstances(ctx);
  if ((g.chapter ?? 2) === 2 && instances?.instance_exists?.('o_boxingcontroller')) {
    healamt = 100;
  }
  return healamt;
}

export function scr_revive(partySlot, globalObj = null) {
  const g = getGlobals(globalObj);
  if (Array.isArray(g.charmove)) g.charmove[partySlot] = 1;
  if (Array.isArray(g.charcantarget)) g.charcantarget[partySlot] = 1;
  if (Array.isArray(g.chardead)) g.chardead[partySlot] = 0;
}

export function scr_heal(partySlot, amount, ctx = {}) {
  const g = getGlobals(ctx.global || null);
  let abovemaxhp = 0;
  let belowzero = 0;
  const hltarget = g.char?.[partySlot] ?? 0;
  if (!hltarget) return 0;

  const curhp = g.hp[hltarget] ?? 0;
  const maxhp = g.maxhp[hltarget] ?? 100;

  if (curhp <= 0) belowzero = 1;
  if (curhp > maxhp) abovemaxhp = 1;

  if (abovemaxhp === 0) {
    g.hp[hltarget] = curhp + amount;
    if (g.hp[hltarget] > maxhp) {
      g.hp[hltarget] = maxhp;
    }
  }
  if (belowzero === 1 && g.hp[hltarget] >= 0) {
    if (g.hp[hltarget] < Math.ceil(maxhp / 6)) {
      g.hp[hltarget] = Math.ceil(maxhp / 6);
    }
    scr_revive(partySlot, g);
  }

  stopSound('snd_power', ctx);
  playSound('snd_power', ctx);
  return g.hp[hltarget] - curhp;
}

export function scr_healall(amount, ctx = {}) {
  const g = getGlobals(ctx.global || null);
  for (let i = 0; i < 3; i += 1) {
    if ((g.char?.[i] ?? 0) !== 0) {
      scr_heal(i, amount, ctx);
    }
  }
}

export function scr_healitem(partySlot, amount, ctx = {}) {
  const g = getGlobals(ctx.global || null);
  scr_heal(partySlot, amount, ctx);
  const instances = getInstances(ctx);
  if (instances && typeof instances.instance_create === 'function') {
    const chartotal = getChartotal(g, ctx);
    const healx = calcCharboxX(partySlot, chartotal);
    const { xx, yy } = getCameraOrigin(ctx);
    instances.instance_create(healx + 70 + xx, yy + 430, 'obj_healwriter', { healamt: amount });
  }
}

export function scr_healitem_all(amount, ctx = {}) {
  const g = getGlobals(ctx.global || null);
  scr_healall(amount, ctx);
  const instances = getInstances(ctx);
  if (instances && typeof instances.instance_create === 'function') {
    const chartotal = getChartotal(g, ctx);
    const { xx, yy } = getCameraOrigin(ctx);
    for (let i = 0; i < chartotal; i += 1) {
      const healx = calcCharboxX(i, chartotal);
      instances.instance_create(healx + 70 + xx, yy + 430, 'obj_healwriter', { healamt: amount });
    }
  }
}

export function scr_itemcomment(partySlot, msg, ctx = {}) {
  const g = getGlobals(ctx.global || null);
  const instances = getInstances(ctx);
  if (!instances || typeof instances.instance_create !== 'function') return null;

  const chartotal = getChartotal(g, ctx);
  const talkx = calcCharboxX(partySlot, chartotal);
  const { xx, yy } = getCameraOrigin(ctx);
  const itemcomment = instances.instance_create(talkx + xx, yy + 460, 'obj_menuwriter', {
    msg,
    who: partySlot,
  });
  if ((g.flag?.[32] ?? 0) === 1 && itemcomment) {
    instances.instance_destroy(itemcomment);
    return null;
  }
  return itemcomment;
}

export function scr_itemdialoguer(ctx = {}) {
  const g = getGlobals(ctx.global || null);
  g.interact = 6;
  g.menuno = -1;
  if (ctx.darkcontroller) {
    ctx.darkcontroller.charcon = 0;
  }
  const instances = getInstances(ctx);
  if (instances) {
    instances.withInstances?.('obj_darkcontroller', (dc) => {
      dc.charcon = 0;
    });
    if (typeof instances.instance_create === 'function') {
      return instances.instance_create(0, 0, 'obj_dialoguer');
    }
  }
  return null;
}

function setNooneSpeaker(g, ctx = {}) {
  if (typeof ctx.scr_speaker === 'function') {
    ctx.scr_speaker('noone');
    return;
  }
  scr_speaker('noone');
  if (g && g !== getLangGlobals()) {
    g.typer = (g.fighting ?? 0) === 1 ? 4 : ((g.darkzone ?? 1) === 1 ? 6 : 5);
    g.fc = 0;
    g.fe = 0;
  }
}

/**
 * Overworld / menu item use handler (1:1 port of scr_itemuse.gml).
 * Handles consumables (1..33) and usable key items (300 + keyId).
 */
export function scr_itemuse(arg0, ctx = {}) {
  const g = getGlobals(ctx.global || null);
  const instances = getInstances(ctx);
  const chapter = g.chapter ?? 2;
  const plot = g.plot ?? 0;
  const currentRoom = ctx.roomName ?? g.currentRoomName ?? '';

  let usable = 0;
  let replaceable = 0;
  let _gc = 0;
  if ((g.charselect ?? -1) >= 0 && g.charselect < 3) {
    _gc = g.char?.[g.charselect] ?? 0;
  }

  let suspos = -1;
  let ralpos = -1;
  let noepos = -1;
  for (let i = 0; i < 3; i += 1) {
    if (g.char?.[i] === 2) suspos = i;
    if (g.char?.[i] === 3) ralpos = i;
    if (g.char?.[i] === 4) noepos = i;
  }

  switch (arg0) {
    case 0:
      break;
    case 1:
      scr_healitem(g.charselect, 40, ctx);
      usable = 1;
      if (_gc === 2) {
        scr_itemcomment(g.charselect, stringsetloc("Yeahh!! That's good!", 'scr_itemuse_slash_scr_itemuse_gml_31_0'), ctx);
      }
      if (_gc === 3) {
        if (scr_havechar_local(2, g)) {
          scr_itemcomment(suspos, stringsetloc('Hey, feed ME!!!', 'scr_itemuse_slash_scr_itemuse_gml_36_0'), ctx);
        }
        scr_itemcomment(g.charselect, stringsetloc('Yummy!!! Marshmallows!!', 'scr_itemuse_slash_scr_itemuse_gml_38_0'), ctx);
      }
      if (_gc === 4) {
        scr_itemcomment(g.charselect, stringsetloc("Oh, it's... sticky?", 'scr_itemuse_slash_scr_itemuse_gml_42_0'), ctx);
      }
      break;
    case 2: {
      const reviveamt = Math.ceil((g.maxhp?.[g.char?.[g.charselect]] ?? 100) / 2);
      scr_healitem(g.charselect, reviveamt, ctx);
      usable = 1;
      if (_gc === 2) {
        if (scr_havechar_local('susie', g)) {
          scr_itemcomment(suspos, stringsetloc("I'm ALIVE!!!", 'scr_itemuse_slash_scr_itemuse_gml_54_0'), ctx);
        }
        if (scr_havechar_local('ralsei', g)) {
          scr_itemcomment(ralpos, stringsetloc("(You weren't dead)", 'scr_itemuse_slash_scr_itemuse_gml_55_0'), ctx);
        }
      }
      if (_gc === 3) {
        if (scr_havechar_local('susie', g)) {
          scr_itemcomment(suspos, stringsetloc("(Don't look it)", 'scr_itemuse_slash_scr_itemuse_gml_60_0'), ctx);
        }
        if (scr_havechar_local('ralsei', g)) {
          scr_itemcomment(ralpos, stringsetloc("Ah, I'm refreshed!", 'scr_itemuse_slash_scr_itemuse_gml_61_0'), ctx);
        }
      }
      if (_gc === 4) {
        scr_itemcomment(g.charselect, stringsetloc('Mints? I love mints!', 'scr_itemuse_slash_scr_itemuse_gml_65_0'), ctx);
      }
      break;
    }
    case 4:
      g.interact = 6;
      instances?.withInstances?.('obj_darkcontroller', (dc) => { dc.charcon = 0; });
      if (ctx.darkcontroller) ctx.darkcontroller.charcon = 0;
      g.menuno = -1;
      g.fc = 0;
      g.fe = 0;
      g.typer = 6;
      if (!Array.isArray(g.msg)) g.msg = [];
      g.msg[0] = stringsetloc('* (You tried to read the manual^1, but it was so dense it made your head spin...)/%', 'scr_itemuse_slash_scr_itemuse_gml_82_0');
      instances?.instance_create?.(0, 0, 'obj_dialoguer');
      break;
    case 5:
      scr_healitem(g.charselect, 20, ctx);
      usable = 1;
      break;
    case 6:
      scr_healitem_all(160, ctx);
      if (scr_havechar_local(2, g)) scr_itemcomment(suspos, stringsetloc('Mmm, seconds!', 'scr_itemuse_slash_scr_itemuse_gml_94_0'), ctx);
      if (scr_havechar_local(3, g)) scr_itemcomment(ralpos, stringsetloc('Whoops.', 'scr_itemuse_slash_scr_itemuse_gml_95_0'), ctx);
      if (scr_havechar_local(4, g)) scr_itemcomment(noepos, stringsetloc('Happy birthday! Haha!', 'scr_itemuse_slash_scr_itemuse_gml_96_0'), ctx);
      usable = 1;
      break;
    case 7:
      scr_healitem_all(chapter === 1 ? 80 : 140, ctx);
      if (scr_havechar_local(2, g)) scr_itemcomment(suspos, stringsetloc("I'm dizzy.", 'scr_itemuse_slash_scr_itemuse_gml_110_0'), ctx);
      if (scr_havechar_local(3, g)) scr_itemcomment(ralpos, stringsetloc('Mmm, thank you!', 'scr_itemuse_slash_scr_itemuse_gml_111_0'), ctx);
      if (scr_havechar_local(4, g)) scr_itemcomment(noepos, stringsetloc('My eyes are spinning...', 'scr_itemuse_slash_scr_itemuse_gml_112_0'), ctx);
      usable = 1;
      break;
    case 8: {
      let healchoice = 70;
      usable = 1;
      if (_gc === 2) scr_itemcomment(g.charselect, stringsetloc('Cooked to perfection!', 'scr_itemuse_slash_scr_itemuse_gml_123_0'), ctx);
      if (_gc === 3) scr_itemcomment(g.charselect, stringsetloc('A bit burnt...?', 'scr_itemuse_slash_scr_itemuse_gml_127_0'), ctx);
      if (_gc === 4) {
        healchoice = 20;
        scr_itemcomment(g.charselect, stringsetloc('I-is this real meat...?', 'scr_itemuse_slash_scr_itemuse_gml_132_0'), ctx);
      }
      scr_healitem(g.charselect, healchoice, ctx);
      break;
    }
    case 9:
      scr_healitem(g.charselect, 1, ctx);
      usable = 1;
      if (_gc === 2) scr_itemcomment(g.charselect, stringsetloc('Mmm... face', 'scr_itemuse_slash_scr_itemuse_gml_143_0'), ctx);
      if (_gc === 3) scr_itemcomment(g.charselect, stringsetloc('(uncomfortable)', 'scr_itemuse_slash_scr_itemuse_gml_147_0'), ctx);
      if (_gc === 4) scr_itemcomment(g.charselect, stringsetloc("Umm, what is this? It's cute...", 'scr_itemuse_slash_scr_itemuse_gml_151_0'), ctx);
      break;
    case 10: {
      let healchoice = 4;
      usable = 1;
      if (_gc === 2) scr_itemcomment(g.charselect, stringsetloc('Why this!?', 'scr_itemuse_slash_scr_itemuse_gml_161_0'), ctx);
      if (_gc === 3) scr_itemcomment(g.charselect, stringsetloc("Let's be healthy!", 'scr_itemuse_slash_scr_itemuse_gml_165_0'), ctx);
      if (_gc === 4) {
        scr_itemcomment(g.charselect, stringsetloc('Something to graze on!', 'scr_itemuse_slash_scr_itemuse_gml_169_0'), ctx);
        healchoice = 90;
      }
      scr_healitem(g.charselect, healchoice, ctx);
      break;
    }
    case 11:
      scr_healitem_all(70, ctx);
      if (scr_havechar_local(2, g)) scr_itemcomment(suspos, stringsetloc('Quit hogging!', 'scr_itemuse_slash_scr_itemuse_gml_177_0'), ctx);
      if (scr_havechar_local(3, g)) scr_itemcomment(ralpos, stringsetloc("(It's cut evenly...)", 'scr_itemuse_slash_scr_itemuse_gml_178_0'), ctx);
      if (scr_havechar_local(4, g)) scr_itemcomment(noepos, stringsetloc('(Kris took two thirds of it...)', 'scr_itemuse_slash_scr_itemuse_gml_179_0'), ctx);
      usable = 1;
      break;
    case 12:
      usable = 1;
      if (_gc === 1) scr_healitem(g.charselect, 20, ctx);
      if (_gc === 2) {
        scr_healitem(g.charselect, 80, ctx);
        scr_itemcomment(g.charselect, stringsetloc('Mmm, blood!', 'scr_itemuse_slash_scr_itemuse_gml_193_0'), ctx);
      }
      if (_gc === 3) {
        scr_healitem(g.charselect, 50, ctx);
        scr_itemcomment(g.charselect, stringsetloc('Aah, sticky...', 'scr_itemuse_slash_scr_itemuse_gml_198_0'), ctx);
      }
      if (_gc === 4) {
        scr_healitem(g.charselect, 30, ctx);
        scr_itemcomment(g.charselect, stringsetloc("Mmm... what!? It's blood!?", 'scr_itemuse_slash_scr_itemuse_gml_203_0'), ctx);
      }
      break;
    case 13:
      usable = 1;
      if (_gc === 1) scr_healitem(g.charselect, 80, ctx);
      if (_gc === 2) {
        scr_healitem(g.charselect, 20, ctx);
        scr_itemcomment(g.charselect, stringsetloc("THAT'S it?", 'scr_itemuse_slash_scr_itemuse_gml_217_0'), ctx);
      }
      if (_gc === 3) {
        scr_healitem(g.charselect, 50, ctx);
        scr_itemcomment(g.charselect, stringsetloc('Aww, thanks, Kris!', 'scr_itemuse_slash_scr_itemuse_gml_222_0'), ctx);
      }
      if (_gc === 4) {
        scr_healitem(0, 35, ctx);
        scr_healitem(g.charselect, 35, ctx);
        scr_itemcomment(g.charselect, stringsetloc("Umm, it's ok, Kris, I'll share...", 'scr_itemuse_slash_scr_itemuse_gml_229_0'), ctx);
      }
      break;
    case 14:
      usable = 1;
      scr_healitem(g.charselect, 500, ctx);
      if (_gc === 2) scr_itemcomment(g.charselect, stringsetloc("(It's SO good!)", 'scr_itemuse_slash_scr_itemuse_gml_239_0'), ctx);
      if (_gc === 3) scr_itemcomment(g.charselect, stringsetloc('K-Kris!? I...', 'scr_itemuse_slash_scr_itemuse_gml_243_0'), ctx);
      if (_gc === 4) scr_itemcomment(g.charselect, stringsetloc("(Huh? I didn't know Kris liked this flavor.)", 'scr_itemuse_slash_scr_itemuse_gml_247_0'), ctx);
      break;
    case 15:
      scr_healitem(g.charselect, 50, ctx);
      usable = 1;
      if (_gc === 2) scr_itemcomment(g.charselect, stringsetloc("Cool, it's wriggling.", 'scr_itemuse_slash_scr_itemuse_gml_257_0'), ctx);
      if (_gc === 3) scr_itemcomment(g.charselect, stringsetloc('Yum, is this spaghetti?', 'scr_itemuse_slash_scr_itemuse_gml_261_0'), ctx);
      if (_gc === 4) scr_itemcomment(g.charselect, stringsetloc('Tastes like... jumprope?', 'scr_itemuse_slash_scr_itemuse_gml_265_0'), ctx);
      break;
    case 16:
      scr_healitem(g.charselect, 80, ctx);
      usable = 1;
      if (_gc === 1) playSound('snd_cd_bagel_kris', ctx);
      if (_gc === 2) {
        playSound('snd_cd_bagel_susie', ctx);
        scr_itemcomment(g.charselect, stringsetloc("It's got crunch.", 'scr_itemuse_slash_scr_itemuse_gml_275_0'), ctx);
      }
      if (_gc === 3) {
        playSound('snd_cd_bagel_ralsei', ctx);
        scr_itemcomment(g.charselect, stringsetloc('How elegant!', 'scr_itemuse_slash_scr_itemuse_gml_279_0'), ctx);
      }
      if (_gc === 4) {
        playSound('snd_cd_bagel_noelle', ctx);
        scr_itemcomment(g.charselect, stringsetloc('What a nice song...', 'scr_itemuse_slash_scr_itemuse_gml_283_0'), ctx);
      }
      break;
    case 17:
      setNooneSpeaker(g, ctx);
      msgsetloc(0, '* (The clothes are stuck to the doll...)/', 'scr_itemuse_slash_scr_itemuse_gml_290_0');
      msgnextloc("* (There's no way you can use this.)/%", 'scr_itemuse_slash_scr_itemuse_gml_291_0');
      scr_itemdialoguer(ctx);
      break;
    case 18: {
      usable = 1;
      const healamount = scr_teaamount(1, _gc, g, ctx);
      if (_gc === 1) {
        if (scr_havechar_local(2, g)) scr_itemcomment(suspos, stringsetloc('(No reaction?)', 'scr_itemuse_slash_scr_itemuse_gml_303_0'), ctx);
        if (scr_havechar_local(4, g)) scr_itemcomment(noepos, stringsetloc('(... no reaction?)', 'scr_itemuse_slash_scr_itemuse_gml_304_0'), ctx);
      }
      if (_gc === 2) {
        scr_itemcomment(g.charselect, stringsetloc('Hell yeah, apple juice!!', 'scr_itemuse_slash_scr_itemuse_gml_309_0'), ctx);
        if (scr_havechar_local(3, g)) scr_itemcomment(ralpos, stringsetloc("Don't drink so fast!!", 'scr_itemuse_slash_scr_itemuse_gml_310_0'), ctx);
      }
      if (_gc === 3) {
        scr_itemcomment(g.charselect, stringsetloc('Tastes like blueberries!', 'scr_itemuse_slash_scr_itemuse_gml_315_0'), ctx);
        if (scr_havechar_local(2, g)) scr_itemcomment(suspos, stringsetloc('Huh? Really?', 'scr_itemuse_slash_scr_itemuse_gml_316_0'), ctx);
      }
      if (_gc === 4) {
        scr_itemcomment(g.charselect, stringsetloc('Tastes like cinnamon! (What is this aftertaste...?)', 'scr_itemuse_slash_scr_itemuse_gml_320_0'), ctx);
      }
      scr_healitem(g.charselect, healamount, ctx);
      break;
    }
    case 19: {
      usable = 1;
      const healamount = scr_teaamount(4, _gc, g, ctx);
      if (_gc === 1) {
        if (scr_havechar_local(2, g)) scr_itemcomment(suspos, stringsetloc('(... do they like it?)', 'scr_itemuse_slash_scr_itemuse_gml_332_0'), ctx);
        if (scr_havechar_local(3, g)) scr_itemcomment(ralpos, stringsetloc("(They're drinking it...)", 'scr_itemuse_slash_scr_itemuse_gml_333_0'), ctx);
        if (scr_havechar_local(4, g)) scr_itemcomment(noepos, stringsetloc('(Umm, do they like it or not...?)', 'scr_itemuse_slash_scr_itemuse_gml_334_0'), ctx);
      }
      if (_gc === 2) {
        scr_itemcomment(g.charselect, stringsetloc('Hell yeah, eggnog!!', 'scr_itemuse_slash_scr_itemuse_gml_339_0'), ctx);
        if (scr_havechar_local(3, g)) scr_itemcomment(ralpos, stringsetloc("D-don't drink so fast!", 'scr_itemuse_slash_scr_itemuse_gml_340_0'), ctx);
      }
      if (_gc === 3) scr_itemcomment(g.charselect, stringsetloc("It's soft and sweet.", 'scr_itemuse_slash_scr_itemuse_gml_345_0'), ctx);
      if (_gc === 4) scr_itemcomment(g.charselect, stringsetloc("... this is just water! You're pranking me, right?!", 'scr_itemuse_slash_scr_itemuse_gml_349_0'), ctx);
      scr_healitem(g.charselect, healamount, ctx);
      break;
    }
    case 20: {
      usable = 1;
      const healamount = scr_teaamount(3, _gc, g, ctx);
      if (_gc === 1) {
        if (scr_havechar_local(2, g)) scr_itemcomment(suspos, stringsetloc('(No reaction?)', 'scr_itemuse_slash_scr_itemuse_gml_361_0'), ctx);
        if (scr_havechar_local(3, g)) scr_itemcomment(ralpos, stringsetloc("(I'm happy!)", 'scr_itemuse_slash_scr_itemuse_gml_362_0'), ctx);
      }
      if (_gc === 2) {
        scr_itemcomment(g.charselect, stringsetloc("Hey, it's like marshmallows!!", 'scr_itemuse_slash_scr_itemuse_gml_367_0'), ctx);
        if (scr_havechar_local(3, g)) scr_itemcomment(ralpos, stringsetloc("D-don't drink so fast!", 'scr_itemuse_slash_scr_itemuse_gml_368_0'), ctx);
      }
      if (_gc === 3) scr_itemcomment(g.charselect, stringsetloc("Um... isn't this water?", 'scr_itemuse_slash_scr_itemuse_gml_373_0'), ctx);
      if (_gc === 4) scr_itemcomment(g.charselect, stringsetloc("There's nothing in here!", 'scr_itemuse_slash_scr_itemuse_gml_377_0'), ctx);
      scr_healitem(g.charselect, healamount, ctx);
      break;
    }
    case 21: {
      usable = 1;
      const healamount = scr_teaamount(2, _gc, g, ctx);
      if (_gc === 1) {
        if (scr_havechar_local('susie', g)) scr_itemcomment(suspos, stringsetloc('STOP LOOKING AT ME!', 'scr_itemuse_slash_scr_itemuse_gml_389_0'), ctx);
        if (scr_havechar_local('ralsei', g)) scr_itemcomment(ralpos, stringsetloc('(They seem into it)', 'scr_itemuse_slash_scr_itemuse_gml_390_0'), ctx);
      }
      if (_gc === 2) scr_itemcomment(g.charselect, stringsetloc('... this is tea?', 'scr_itemuse_slash_scr_itemuse_gml_395_0'), ctx);
      if (_gc === 3) {
        scr_itemcomment(g.charselect, stringsetloc("It's grape juice!", 'scr_itemuse_slash_scr_itemuse_gml_400_0'), ctx);
        if (scr_havechar_local('susie', g)) scr_itemcomment(suspos, stringsetloc('Huh, really?', 'scr_itemuse_slash_scr_itemuse_gml_401_0'), ctx);
      }
      if (_gc === 4) scr_itemcomment(g.charselect, stringsetloc('(Wonder if they sell this in gallons?)', 'scr_itemuse_slash_scr_itemuse_gml_405_0'), ctx);
      scr_healitem(g.charselect, healamount, ctx);
      break;
    }
    case 22: {
      let healchoice = 60;
      usable = 1;
      replaceable = 8;
      if (_gc === 2) scr_itemcomment(g.charselect, stringsetloc("C'mon, gimme the rest!", 'scr_itemuse_slash_scr_itemuse_gml_418_0'), ctx);
      if (_gc === 3) scr_itemcomment(g.charselect, stringsetloc('M-maybe give Susie the rest?', 'scr_itemuse_slash_scr_itemuse_gml_422_0'), ctx);
      if (_gc === 4) {
        healchoice = 20;
        scr_itemcomment(g.charselect, stringsetloc("Th... there's MORE!?", 'scr_itemuse_slash_scr_itemuse_gml_427_0'), ctx);
      }
      scr_healitem(g.charselect, healchoice, ctx);
      break;
    }
    case 23:
      scr_healitem(g.charselect, 120, ctx);
      usable = 1;
      if (_gc === 2) scr_itemcomment(g.charselect, stringsetloc('Hey, this rules!', 'scr_itemuse_slash_scr_itemuse_gml_438_0'), ctx);
      if (_gc === 3) scr_itemcomment(g.charselect, stringsetloc('Nice and chalky.', 'scr_itemuse_slash_scr_itemuse_gml_442_0'), ctx);
      if (_gc === 4) scr_itemcomment(g.charselect, stringsetloc("(I-isn't this the chalk I gave her?)", 'scr_itemuse_slash_scr_itemuse_gml_446_0'), ctx);
      break;
    case 24:
      scr_healitem(g.charselect, 100, ctx);
      usable = 1;
      if (_gc === 2) scr_itemcomment(g.charselect, stringsetloc("Hell'd you call this!?", 'scr_itemuse_slash_scr_itemuse_gml_456_0'), ctx);
      if (_gc === 3) scr_itemcomment(g.charselect, stringsetloc('I made this.', 'scr_itemuse_slash_scr_itemuse_gml_460_0'), ctx);
      if (_gc === 4) scr_itemcomment(g.charselect, stringsetloc('B-Brainfreeze! ... kidding!', 'scr_itemuse_slash_scr_itemuse_gml_464_0'), ctx);
      break;
    case 25:
      scr_healitem_all(30, ctx);
      usable = 1;
      if (scr_havechar_local(2, g)) scr_itemcomment(suspos, stringsetloc("I'm NOT wearing it.", 'scr_itemuse_slash_scr_itemuse_gml_472_0'), ctx);
      if (scr_havechar_local(3, g)) scr_itemcomment(ralpos, stringsetloc('How sweet!', 'scr_itemuse_slash_scr_itemuse_gml_473_0'), ctx);
      if (scr_havechar_local(4, g)) scr_itemcomment(noepos, stringsetloc('Reminds me of one of my sweaters.', 'scr_itemuse_slash_scr_itemuse_gml_474_0'), ctx);
      break;
    case 26: {
      usable = 1;
      let healAmount = 90;
      if (_gc === 1) healAmount = 100;
      if (_gc === 2) scr_itemcomment(g.charselect, stringsetloc('It says GUTS!', 'scr_itemuse_slash_scr_itemuse_gml_487_0'), ctx);
      if (_gc === 3) scr_itemcomment(g.charselect, stringsetloc('It says Fluffy...', 'scr_itemuse_slash_scr_itemuse_gml_491_0'), ctx);
      if (_gc === 4) scr_itemcomment(g.charselect, stringsetloc("I... I can't read these symbols...", 'scr_itemuse_slash_scr_itemuse_gml_495_0'), ctx);
      scr_healitem(g.charselect, healAmount, ctx);
      break;
    }
    case 27:
      usable = 0;
      setNooneSpeaker(g, ctx);
      g.msg[0] = stringsetloc('* (You felt tense.)/', 'scr_itemuse_slash_scr_itemuse_gml_504_0');
      g.msg[1] = stringsetloc('* (... try using it in battle.)/%', 'scr_itemuse_slash_scr_itemuse_gml_505_0');
      scr_itemdialoguer(ctx);
      break;
    case 28:
      usable = 0;
      setNooneSpeaker(g, ctx);
      g.msg[0] = stringsetloc('* (You felt tense.)/', 'scr_itemuse_slash_scr_itemuse_gml_512_0');
      g.msg[1] = stringsetloc('* (... try using it in battle.)/%', 'scr_itemuse_slash_scr_itemuse_gml_513_0');
      scr_itemdialoguer(ctx);
      break;
    case 29:
      usable = 0;
      setNooneSpeaker(g, ctx);
      g.msg[0] = stringsetloc('* (You felt tense.)/', 'scr_itemuse_slash_scr_itemuse_gml_520_0');
      g.msg[1] = stringsetloc('* (... try using it in battle.)/%', 'scr_itemuse_slash_scr_itemuse_gml_521_0');
      scr_itemdialoguer(ctx);
      break;
    case 30:
      usable = 1;
      scr_healitem_all(10, ctx);
      if (scr_havechar_local(2, g)) scr_itemcomment(suspos, stringsetloc("Don't throw dust at me!", 'scr_itemuse_slash_scr_itemuse_gml_529_0'), ctx);
      if (scr_havechar_local(3, g)) scr_itemcomment(ralpos, stringsetloc("It's minty!", 'scr_itemuse_slash_scr_itemuse_gml_530_0'), ctx);
      if (scr_havechar_local(4, g)) scr_itemcomment(noepos, stringsetloc('What are you sprinkling?', 'scr_itemuse_slash_scr_itemuse_gml_531_0'), ctx);
      break;
    case 31:
      usable = 1;
      scr_healitem_all(50, ctx);
      if (scr_havechar_local(2, g)) scr_itemcomment(suspos, stringsetloc("Don't throw mints at me!", 'scr_itemuse_slash_scr_itemuse_gml_538_0'), ctx);
      if (scr_havechar_local(3, g)) scr_itemcomment(ralpos, stringsetloc("It's minty!", 'scr_itemuse_slash_scr_itemuse_gml_539_0'), ctx);
      if (scr_havechar_local(4, g)) scr_itemcomment(noepos, stringsetloc('What are you throwing?', 'scr_itemuse_slash_scr_itemuse_gml_540_0'), ctx);
      break;
    case 32:
      if (_gc !== 4 && _gc > 0) {
        g.hp[_gc] = Math.max((g.hp[_gc] ?? 20) - 20, 1);
        playSound('snd_hurt1', ctx);
      }
      usable = 1;
      if (_gc === 2) scr_itemcomment(g.charselect, stringsetloc('Ugh! ...tastes good?', 'scr_itemuse_slash_scr_itemuse_gml_553_0'), ctx);
      if (_gc === 3) scr_itemcomment(g.charselect, stringsetloc('Ow... er, thanks, Kris!', 'scr_itemuse_slash_scr_itemuse_gml_557_0'), ctx);
      if (_gc === 4) scr_itemcomment(g.charselect, stringsetloc("(I'll... just pretend to drink it...)", 'scr_itemuse_slash_scr_itemuse_gml_561_0'), ctx);
      break;
    case 33:
      usable = 0;
      setNooneSpeaker(g, ctx);
      g.msg[0] = stringsetloc("* (Where'd this come from?)/%", 'scr_itemuse_slash_scr_itemuse_gml_575_0');
      scr_itemdialoguer(ctx);
      break;
    case 300:
      break;
    case 301:
      instances?.withInstances?.('obj_darkcontroller', (dc) => { dc.charcon = 0; });
      if (ctx.darkcontroller) ctx.darkcontroller.charcon = 0;
      g.menuno = -1;
      g.fc = 0;
      g.fe = 0;
      g.typer = 6;
      playSoundX('snd_phone', 0.7, 1, ctx);
      g.msg[0] = stringsetloc('* (You tried to call on the Cell Phone.)', 'scr_itemuse_slash_scr_itemuse_gml_426_0');
      // Overworld Dark World Cell Phone calls end cleanly if obj_darkphone_event is absent
      if (!instances?.resolveClass?.('obj_darkphone_event')) {
        g.msg[0] = stringsetloc('* (You tried to call on the Cell Phone.)/', 'scr_itemuse_slash_scr_itemuse_gml_426_0');
        g.msg[1] = stringsetloc("* (It doesn't seem to work...)/%", 'scr_itemuse_slash_scr_itemuse_gml_427_0');
        g.interact = 6;
        instances?.instance_create?.(0, 0, 'obj_dialoguer');
      } else {
        instances.instance_create(0, 0, 'obj_dialoguer');
        instances.instance_create(0, 0, 'obj_darkphone_event');
        g.interact = 1;
      }
      break;
    case 302:
      playSound('snd_egg', ctx);
      setNooneSpeaker(g, ctx);
      g.msg[0] = stringsetloc('* (You used the Egg.)/%', 'scr_itemuse_slash_scr_itemuse_gml_441_0');
      scr_itemdialoguer(ctx);
      break;
    case 308:
      if (currentRoom === 'room_dw_mansion_krisroom' && instances?.instance_exists?.('obj_ch2_scene17b')) {
        instances.withInstances('obj_darkcontroller', (dc) => { dc.charcon = 0; });
        g.menuno = -1;
        instances.withInstances('obj_ch2_scene17b', (s) => { s.con = 10; });
      } else if (scr_sideb_get_phase(g) < 3 || plot >= 200) {
        if (plot >= 90 && plot < 99 && instances?.resolveClass?.('obj_lancer_mixtape')) {
          instances.instance_destroy('obj_lancer_mixtape');
          instances.instance_create(0, 0, 'obj_lancer_mixtape');
        } else {
          stopSound('snd_splat', ctx);
          playSound('snd_splat', ctx);
        }
      } else {
        stopSound('snd_petrify', ctx);
        playSound('snd_petrify', ctx);
      }
      break;
    case 313:
      setNooneSpeaker(g, ctx);
      if ((g.flag?.[950] ?? 0) === 0) {
        g.flag[950] = 1;
        msgsetloc(0, '* You held the crystal up to your eye./', 'scr_itemuse_slash_scr_itemuse_gml_624_0');
        msgnextloc('* ..^1. but nothing happened./%', 'scr_itemuse_slash_scr_itemuse_gml_625_0');
      } else {
        msgsetloc(0, "* It doesn't seem very useful./%", 'scr_itemuse_slash_scr_itemuse_gml_629_0');
      }
      scr_itemdialoguer(ctx);
      break;
  }

  const out = { usable, replaceable };
  if (ctx.darkcontroller && typeof ctx.darkcontroller === 'object') {
    ctx.darkcontroller.usable = usable;
    ctx.darkcontroller.replaceable = replaceable;
  }
  return out;
}

/**
 * Minimal safe stub for battle-mode item consumption (Ch1 name scr_itemuseb / Ch2 scr_itemconsumeb).
 * Combat itself is excluded per project scope.
 */
export function scr_itemconsumeb(target = null, globalObj = null) {
  const g = getGlobals(globalObj);
  const turn = g.charturn ?? 0;
  if (Array.isArray(g.faceaction)) g.faceaction[turn] = 3;
  if (Array.isArray(g.charaction)) g.charaction[turn] = 4;
  if (target && typeof target === 'object' && target.usable === 1 && target.replaceable === 0) {
    const slot = g.bmenucoord?.[4]?.[turn] ?? 0;
    scr_itemshift_temp(slot, turn, target);
  }
}

export const scr_itemuseb = scr_itemconsumeb;
