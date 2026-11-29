/**
 * Spell database & Power tab / overworld spell helpers.
 * 1:1 port of Deltarune Chapter 2 GML scripts:
 * - scr_spellinfo, scr_spellinfo_all, scr_spellget, scr_spellcheck,
 *   scr_spelltext, scr_spell_overworld
 */

import {
  getLangGlobals,
  stringsetloc,
  stringsetsubloc,
  msgsetsubloc,
  msgnextloc,
} from './scr_lang.js';
import { scr_healitem } from './scr_iteminfo.js';

function getGlobals(globalObj = null) {
  if (globalObj) return globalObj;
  return getLangGlobals();
}

function scr_havechar_local(who, g) {
  const ch = g.char || [];
  return (ch[0] === who || ch[1] === who || ch[2] === who) ? 1 : 0;
}

export function scr_spellinfo(arg0, target = null, globalObj = null, ctx = {}) {
  const g = getGlobals(globalObj);
  const chapter = g.chapter ?? 2;
  const maxtension = g.maxtension ?? 250;
  const instances = ctx.instances || ctx.engine?.instances || globalThis.__deltaruneInstances || null;

  let cost = -1;
  let spelltarget = 1;
  let spellname = stringsetloc(' ', 'scr_spellinfo_slash_scr_spellinfo_gml_3_0');
  let spellnameb = ' ';
  let spelldescb = stringsetloc(' ', 'scr_spellinfo_slash_scr_spellinfo_gml_5_0');
  let spelldesc = stringsetloc(' ', 'scr_spellinfo_slash_scr_spellinfo_gml_6_0');
  let spellanim = 0;
  let spellusable = 0;
  let spelltext = ' ';

  switch (arg0) {
    case 0:
      spellname = stringsetloc(' ', 'scr_spellinfo_slash_scr_spellinfo_gml_14_0');
      spellnameb = ' ';
      spelltarget = 0;
      cost = -1;
      spelldescb = stringsetloc('None', 'scr_spellinfo_slash_scr_spellinfo_gml_18_0');
      break;
    case 1:
      spellname = stringsetloc('Rude Sword', 'scr_spellinfo_slash_scr_spellinfo_gml_21_0');
      spellnameb = stringsetloc('RudeSword', 'scr_spellinfo_slash_scr_spellinfo_gml_22_0');
      spelldescb = stringsetloc('Rude#Damage#', 'scr_spellinfo_slash_scr_spellinfo_gml_23_0');
      spelldesc = stringsetloc('Deals moderate Rude-elemental damage to#one foe. Depends on Attack & Magic.', 'scr_spellinfo_slash_scr_spellinfo_gml_24_0');
      spelltarget = 2;
      cost = 125;
      spellusable = 0;
      break;
    case 2:
      spellname = stringsetloc('Heal Prayer', 'scr_spellinfo_slash_scr_spellinfo_gml_31_0');
      spellnameb = stringsetloc('Heal Prayer', 'scr_spellinfo_slash_scr_spellinfo_gml_32_0');
      spelldescb = stringsetloc('Heal#Ally', 'scr_spellinfo_slash_scr_spellinfo_gml_33_0');
      spelldesc = stringsetloc('Heavenly light restores a little HP to#one party member. Depends on Magic.', 'scr_spellinfo_slash_scr_spellinfo_gml_34_0');
      spelltarget = 1;
      cost = 80;
      spellusable = 0;
      break;
    case 3:
      spellname = stringsetloc('Pacify', 'scr_spellinfo_slash_scr_spellinfo_gml_42_0');
      spellnameb = stringsetloc('Pacify', 'scr_spellinfo_slash_scr_spellinfo_gml_43_0');
      spelldescb = stringsetloc('Spare#TIRED foe', 'scr_spellinfo_slash_scr_spellinfo_gml_44_0');
      spelldesc = stringsetloc('SPARE a tired enemy by putting them to sleep.', 'scr_spellinfo_slash_scr_spellinfo_gml_45_0');
      spelltarget = 2;
      cost = 40;
      spellusable = 0;
      break;
    case 4:
      spellname = stringsetloc('Rude Buster', 'scr_spellinfo_slash_scr_spellinfo_gml_52_0');
      spellnameb = stringsetloc('Rude Buster', 'scr_spellinfo_slash_scr_spellinfo_gml_53_0');
      spelldescb = stringsetloc('Rude#Damage#', 'scr_spellinfo_slash_scr_spellinfo_gml_54_0');
      spelldesc = stringsetloc('Deals moderate Rude-elemental damage to#one foe. Depends on Attack & Magic.', 'scr_spellinfo_slash_scr_spellinfo_gml_55_0');
      spelltarget = 2;
      cost = 125;
      if ((g.charweapon?.[2] ?? 0) === 7) {
        cost = 100;
      }
      spellusable = 0;
      break;
    case 5:
      spellname = stringsetloc('Red Buster', 'scr_spellinfo_slash_scr_spellinfo_gml_64_0');
      spellnameb = stringsetloc('Red Buster', 'scr_spellinfo_slash_scr_spellinfo_gml_65_0');
      spelldescb = stringsetloc('Red#Damage#', 'scr_spellinfo_slash_scr_spellinfo_gml_66_0');
      spelldesc = stringsetloc(' ', 'scr_spellinfo_slash_scr_spellinfo_gml_67_0');
      spelltarget = 2;
      cost = 0;
      spellusable = 0;
      break;
    case 6:
      spellname = stringsetloc('Dual Heal', 'scr_spellinfo_slash_scr_spellinfo_gml_75_0');
      spellnameb = stringsetloc('Dual Heal', 'scr_spellinfo_slash_scr_spellinfo_gml_76_0');
      spelldescb = stringsetloc('Heal All#30 HP', 'scr_spellinfo_slash_scr_spellinfo_gml_77_0');
      spelldesc = stringsetloc(' ', 'scr_spellinfo_slash_scr_spellinfo_gml_78_0');
      spelltarget = 0;
      cost = 0;
      spellusable = 0;
      break;
    case 7:
      spellname = stringsetloc('ACT', 'scr_spellinfo_slash_scr_spellinfo_gml_86_0');
      spellnameb = stringsetloc('ACT', 'scr_spellinfo_slash_scr_spellinfo_gml_87_0');
      spelldescb = stringsetloc('Use#action', 'scr_spellinfo_slash_scr_spellinfo_gml_88_0');
      spelldesc = stringsetloc("Do all sorts of things.#It isn't magic.", 'scr_spellinfo_slash_scr_spellinfo_gml_89_0');
      if (chapter === 2) {
        spelldesc = stringsetloc("You can do many things.#Don't confuse it with magic.", 'scr_spellinfo_slash_scr_spellinfo_gml_93_0');
      }
      spelltarget = 0;
      cost = 0;
      spellusable = 0;
      break;
    case 8:
      spellname = stringsetloc('SleepMist', 'scr_spellinfo_slash_scr_spellinfo_gml_96_0');
      spellnameb = stringsetloc('Sleep Mist', 'scr_spellinfo_slash_scr_spellinfo_gml_97_0');
      spelldescb = stringsetloc('Spare#TIRED foes', 'scr_spellinfo_slash_scr_spellinfo_gml_98_0');
      spelldesc = stringsetloc('A cold mist sweeps through,#sparing all TIRED enemies.', 'scr_spellinfo_slash_scr_spellinfo_gml_99_0');
      spelltarget = 0;
      cost = 80;
      spellusable = 0;
      break;
    case 9:
      spellname = stringsetloc('IceShock', 'scr_spellinfo_slash_scr_spellinfo_gml_107_0');
      spellnameb = stringsetloc('IceShock', 'scr_spellinfo_slash_scr_spellinfo_gml_108_0');
      spelldescb = stringsetloc('Damage#w/ ICE', 'scr_spellinfo_slash_scr_spellinfo_gml_109_0');
      spelldesc = stringsetloc('Deals magical ICE damage to#one enemy.', 'scr_spellinfo_slash_scr_spellinfo_gml_110_0');
      spelltarget = 2;
      cost = 40;
      if ((g.charweapon?.[4] ?? 0) === 13) {
        cost *= 0.5;
      }
      spellusable = 0;
      break;
    case 10:
      spellname = stringsetloc('SnowGrave', 'scr_spellinfo_slash_scr_spellinfo_gml_121_0');
      spellnameb = stringsetloc('SnowGrave', 'scr_spellinfo_slash_scr_spellinfo_gml_122_0');
      spelldescb = stringsetloc('Fatal', 'scr_spellinfo_slash_scr_spellinfo_gml_123_0');
      spelldesc = stringsetloc('Deals the fatal damage to#all of the enemies.', 'scr_spellinfo_slash_scr_spellinfo_gml_124_0');
      spelltarget = 0;
      if (instances?.instance_exists?.('obj_berdlyb2_enemy')) {
        if ((g.flag?.[924] ?? 0) < 4) {
          spelltarget = 3;
        } else {
          spellanim = 1;
        }
      }
      cost = maxtension * 2;
      if ((g.charweapon?.[4] ?? 0) === 13) {
        cost *= 0.5;
      }
      spellusable = 0;
      break;
    case 11:
      spellname = stringsetloc('UltimatHeal', 'scr_spellinfo_slash_scr_spellinfo_gml_147_0');
      spellnameb = stringsetloc('UltimatHeal', 'scr_spellinfo_slash_scr_spellinfo_gml_148_0');
      spelldescb = stringsetloc('Best#healing', 'scr_spellinfo_slash_scr_spellinfo_gml_149_0');
      spelldesc = stringsetloc("Heals 1 party member to the#best of Susie's ability.", 'scr_spellinfo_slash_scr_spellinfo_gml_150_0');
      spelltarget = 1;
      cost = 250;
      spellusable = 0;
      break;
  }

  const out = { cost, spelltarget, spellname, spellnameb, spelldescb, spelldesc, spellanim, spellusable, spelltext };
  if (target && typeof target === 'object') {
    Object.assign(target, out);
  }
  return out;
}

export function scr_spellinfo_all(globalObj = null, ctx = {}) {
  const g = getGlobals(globalObj);
  if (!Array.isArray(g.spell)) g.spell = Array.from({ length: 20 }, () => new Array(12).fill(0));

  const fields = ['spellname', 'spellnameb', 'spelldescb', 'spelldesc', 'spellcost', 'spellusable', 'spelltarget'];
  for (const f of fields) {
    if (!Array.isArray(g[f])) g[f] = Array.from({ length: 6 }, () => new Array(12));
  }

  for (let j = 0; j < 6; j += 1) {
    if (!Array.isArray(g.spell[j])) g.spell[j] = new Array(12).fill(0);
    for (const f of fields) {
      if (!Array.isArray(g[f][j])) g[f][j] = new Array(12);
    }
    for (let i = 0; i < 12; i += 1) {
      const spellid = g.spell[j][i] ?? 0;
      const info = scr_spellinfo(spellid, null, g, ctx);
      g.spellname[j][i] = info.spellname;
      g.spellnameb[j][i] = info.spellnameb;
      g.spelldescb[j][i] = info.spelldescb;
      g.spelldesc[j][i] = info.spelldesc;
      g.spellcost[j][i] = info.cost;
      g.spellusable[j][i] = info.spellusable;
      g.spelltarget[j][i] = info.spelltarget;
    }
  }
}

export function scr_spellget(charId, spellId, globalObj = null, ctx = {}) {
  const g = getGlobals(globalObj);
  if (!Array.isArray(g.spell)) g.spell = Array.from({ length: 20 }, () => new Array(12).fill(0));
  if (!Array.isArray(g.spell[charId])) g.spell[charId] = new Array(12).fill(0);

  let openslot = -1;
  let haveit = 0;
  for (let i = 0; i < 12; i += 1) {
    if (g.spell[charId][i] === spellId) haveit = 1;
    if (openslot === -1 && (g.spell[charId][i] ?? 0) === 0) openslot = i;
  }
  if (openslot >= 0 && haveit === 0) {
    g.spell[charId][openslot] = spellId;
    scr_spellinfo_all(g, ctx);
  }
  return haveit === 0 && openslot >= 0 ? 1 : 0;
}

export function scr_spellcheck(charId, spellId, globalObj = null) {
  const g = getGlobals(globalObj);
  const list = g.spell?.[charId];
  if (!Array.isArray(list)) return 0;
  for (let i = 0; i < 12; i += 1) {
    if (list[i] === spellId) return 1;
  }
  return 0;
}

export function scr_spell_overworld(spellId, ctx = {}) {
  const g = getGlobals(ctx.global || null);
  switch (spellId) {
    case 0:
      break;
    case 2:
      scr_healitem(g.charselect, 100, ctx);
      break;
  }
}

export function scr_spelltext(spellId, caster, globalObj = null) {
  const g = getGlobals(globalObj);
  if (!Array.isArray(g.msg)) g.msg = new Array(100).fill(' ');
  const casterChar = g.char?.[caster] ?? 0;
  const casterName = g.charname?.[casterChar] ?? ' ';
  const star = g.chartarget?.[caster] ?? 0;
  const monsterName = g.monstername?.[star] ?? ' ';

  switch (spellId) {
    case 0:
      break;
    case 1:
      g.msg[0] = stringsetsubloc('* ~1 cast RUDE BUSTER!/%', casterName, 'scr_spelltext_slash_scr_spelltext_gml_14_0');
      break;
    case 2:
      g.msg[0] = stringsetsubloc('* ~1 cast HEAL PRAYER!/%', casterName, 'scr_spelltext_slash_scr_spelltext_gml_18_0');
      break;
    case 3:
      g.msg[0] = stringsetsubloc('* ~1 cast PACIFY!/%', casterName, 'scr_spelltext_slash_scr_spelltext_gml_23_0');
      if ((g.monster?.[star] ?? 0) === 1 && (g.monsterstatus?.[star] ?? 0) !== 1) {
        if ((g.mercymod?.[star] ?? 0) >= 100) {
          g.msg[0] = stringsetsubloc('* ~1 cast PACIFY^1!&* But the foe wasn\'t \\cBTIRED\\cW... try \\cYSPARING\\cW!/%', casterName, 'scr_spelltext_slash_scr_spelltext_gml_36_0');
        } else {
          g.msg[0] = stringsetsubloc('* ~1 cast PACIFY^1!&* But the enemy wasn\'t \\cBTIRED\\cW.../%', casterName, 'scr_spelltext_slash_scr_spelltext_gml_33_0');
        }
      }
      break;
    case 4:
      g.msg[0] = stringsetsubloc('* ~1 used RUDE BUSTER!/%', casterName, 'scr_spelltext_slash_scr_spelltext_gml_43_0');
      break;
    case 5:
      g.msg[0] = stringsetsubloc('* ~1 used RED BUSTER!/%', casterName, 'scr_spelltext_slash_scr_spelltext_gml_47_0');
      break;
    case 6:
      g.msg[0] = stringsetsubloc('* ~1 cast DUAL HEAL!/%', casterName, 'scr_spelltext_slash_scr_spelltext_gml_51_0');
      break;
    case 8:
      g.msg[0] = stringsetsubloc('* ~1 cast SLEEPMIST!/%', casterName, 'scr_spelltext_slash_scr_spelltext_gml_55_0');
      break;
    case 9:
      g.msg[0] = stringsetsubloc('* ~1 cast ICESHOCK!/%', casterName, 'scr_spelltext_slash_scr_spelltext_gml_59_0');
      break;
    case 10:
      g.msg[0] = stringsetsubloc('* ~1 cast SNOWGRAVE!/%', casterName, 'scr_spelltext_slash_scr_spelltext_gml_63_0');
      break;
    case 11:
      g.msg[0] = stringsetsubloc('* ~1 cast ULTIMATEHEAL!/%', casterName, 'scr_spelltext_slash_scr_spelltext_gml_67_0');
      break;
    case 100:
      g.msg[0] = stringsetsubloc('* ~1 spared ~2!/%', casterName, monsterName, 'scr_spelltext_slash_scr_spelltext_gml_62_0');
      if ((g.mercymod?.[star] ?? 0) < 100) {
        if ((g.monsterstatus?.[star] ?? 0) === 1) {
          if (scr_havechar_local(3, g)) {
            g.msg[0] = stringsetsubloc('* ~1 spared ~2^2!&* But its name wasn\'t \\cYYELLOW\\cW.../', casterName, monsterName, 'scr_spelltext_slash_scr_spelltext_gml_69_0');
            g.msg[1] = stringsetloc('* (Try using Ralsei\'s \\cBPACIFY\\cW!)/%', 'scr_spelltext_slash_scr_spelltext_gml_70_0');
          } else if (scr_havechar_local(4, g)) {
            msgsetsubloc(0, '* ~1 spared ~2^2!&* But its name wasn\'t \\cYYELLOW\\cW.../', casterName, monsterName, 'scr_spelltext_slash_scr_spelltext_gml_94_0');
            msgnextloc('* (Try using Noelle\'s \\cBSLEEPMIST\\cW!)/%', 'scr_spelltext_slash_scr_spelltext_gml_95_0');
          } else {
            msgsetsubloc(0, '* ~1 spared ~2^2!&* But its name wasn\'t \\cYYELLOW\\cW.../', casterName, monsterName, 'scr_spelltext_slash_scr_spelltext_gml_99_0');
            msgnextloc('* (Try using \\cBACTs\\cW!)/%', 'scr_spelltext_slash_scr_spelltext_gml_100_0_b');
          }
        } else {
          g.msg[0] = stringsetsubloc('* ~1 spared ~2^2!&* But its name wasn\'t \\cYYELLOW\\cW.../%', casterName, monsterName, 'scr_spelltext_slash_scr_spelltext_gml_66_0');
        }
      }
      break;
    case 201: g.msg[0] = stringsetsubloc('* ~1 used the DARK CANDY!/%', casterName, 'scr_spelltext_slash_scr_spelltext_gml_78_0'); break;
    case 202: g.msg[0] = stringsetsubloc('* ~1 used the REVIVEMINT!/%', casterName, 'scr_spelltext_slash_scr_spelltext_gml_100_0'); break;
    case 203:
      g.msg[0] = stringsetsubloc('* ~1 used the GLOWSHARD!/', casterName, 'scr_spelltext_slash_scr_spelltext_gml_86_0');
      g.msg[1] = stringsetloc('* But nothing happened.../%', 'scr_spelltext_slash_scr_spelltext_gml_87_0');
      break;
    case 204:
      g.msg[0] = stringsetsubloc('* ~1 read the MANUAL!/', casterName, 'scr_spelltext_slash_scr_spelltext_gml_122_0');
      g.msg[1] = stringsetloc('* But nothing happened.../%', 'scr_spelltext_slash_scr_spelltext_gml_123_0');
      break;
    case 205: g.msg[0] = stringsetsubloc('* ~1 used the BROKEN CAKE!/%', casterName, 'scr_spelltext_slash_scr_spelltext_gml_179_0'); break;
    case 206: g.msg[0] = stringsetsubloc('* ~1 used the TOPCAKE!/%', casterName, 'scr_spelltext_slash_scr_spelltext_gml_183_0'); break;
    case 207: g.msg[0] = stringsetsubloc('* ~1 used the SPINCAKE!/%', casterName, 'scr_spelltext_slash_scr_spelltext_gml_187_0'); break;
    case 208: g.msg[0] = stringsetsubloc('* ~1 used the DARKBURGER!/%', casterName, 'scr_spelltext_slash_scr_spelltext_gml_191_0'); break;
    case 209: g.msg[0] = stringsetsubloc('* ~1 used the LANCERCOOKIE!/%', casterName, 'scr_spelltext_slash_scr_spelltext_gml_194_0'); break;
    case 210: g.msg[0] = stringsetsubloc('* ~1 used the GIGASALAD!/%', casterName, 'scr_spelltext_slash_scr_spelltext_gml_197_0'); break;
    case 211: g.msg[0] = stringsetsubloc('* ~1 used the CLUBS SANDWICH!/%', casterName, 'scr_spelltext_slash_scr_spelltext_gml_200_0'); break;
    case 212: g.msg[0] = stringsetsubloc('* ~1 used the HEARTS DONUT!/%', casterName, 'scr_spelltext_slash_scr_spelltext_gml_203_0'); break;
    case 213: g.msg[0] = stringsetsubloc('* ~1 used the CHOCO DIAMOND!/%', casterName, 'scr_spelltext_slash_scr_spelltext_gml_206_0'); break;
    case 214: g.msg[0] = stringsetsubloc('* ~1 used the FAV SANDWICH!/%', casterName, 'scr_spelltext_slash_scr_spelltext_gml_209_0'); break;
    case 215: g.msg[0] = stringsetsubloc('* ~1 used the ROUXLS ROUX!/%', casterName, 'scr_spelltext_slash_scr_spelltext_gml_230_0'); break;
    case 216: msgsetsubloc(0, '* ~1 used the CD BAGEL!/%', casterName, 'scr_spelltext_slash_scr_spelltext_gml_233_0'); break;
    case 217:
      msgsetsubloc(0, '* ~1 used the CLOTHESDOLL!/', casterName, 'scr_spelltext_slash_scr_spelltext_gml_236_0');
      msgnextloc('* ... but nothing happened!/%', 'scr_spelltext_slash_scr_spelltext_gml_237_0');
      break;
    case 218: msgsetsubloc(0, '* ~1 used the KRIS TEA!/%', casterName, 'scr_spelltext_slash_scr_spelltext_gml_240_0'); break;
    case 219: msgsetsubloc(0, '* ~1 used the NOELLE TEA!/%', casterName, 'scr_spelltext_slash_scr_spelltext_gml_243_0'); break;
    case 220: msgsetsubloc(0, '* ~1 used the RALSEI TEA!/%', casterName, 'scr_spelltext_slash_scr_spelltext_gml_246_0'); break;
    case 221: msgsetsubloc(0, '* ~1 used the SUSIE TEA!/%', casterName, 'scr_spelltext_slash_scr_spelltext_gml_249_0'); break;
    case 222: msgsetsubloc(0, '* ~1 used the DD-BURGER!/%', casterName, 'scr_spelltext_slash_scr_spelltext_gml_252_0'); break;
    case 223: msgsetsubloc(0, '* ~1 used the LIGHTCANDY!/%', casterName, 'scr_spelltext_slash_scr_spelltext_gml_255_0'); break;
    case 224: msgsetsubloc(0, '* ~1 used the BUTJUICE!/%', casterName, 'scr_spelltext_slash_scr_spelltext_gml_258_0'); break;
    case 225: msgsetsubloc(0, '* ~1 used the SPAGHETTICODE!/%', casterName, 'scr_spelltext_slash_scr_spelltext_gml_261_0'); break;
    case 226: msgsetsubloc(0, '* ~1 used the JAVACOOKIE!/%', casterName, 'scr_spelltext_slash_scr_spelltext_gml_264_0'); break;
    case 227: msgsetsubloc(0, '* ~1 used the TENSIONBIT!&* Tension raised up earlier./%', casterName, 'scr_spelltext_slash_scr_spelltext_gml_267_0'); break;
    case 228: msgsetsubloc(0, '* ~1 used the TENSIONGEM!/%', casterName, 'scr_spelltext_slash_scr_spelltext_gml_270_0'); break;
    case 229: msgsetsubloc(0, '* ~1 used the TENSIONMAX!/%', casterName, 'scr_spelltext_slash_scr_spelltext_gml_273_0'); break;
    case 230: msgsetsubloc(0, '* ~1 used the REVIVEDUST!/%', casterName, 'scr_spelltext_slash_scr_spelltext_gml_276_0'); break;
    case 231: msgsetsubloc(0, '* ~1 used the REVIVEBRIGHT!/%', casterName, 'scr_spelltext_slash_scr_spelltext_gml_279_0'); break;
    case 232: msgsetsubloc(0, '* ~1 administered S.POISON!/%', casterName, 'scr_spelltext_slash_scr_spelltext_gml_282_0'); break;
    case 233: msgsetsubloc(0, '* ~1 admired DOGDOLLAR!/%', casterName, 'scr_spelltext_slash_scr_spelltext_gml_298_0'); break;
  }
}
