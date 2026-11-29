/**
 * Deltarune Chapter 2 global state initialization.
 * 1:1 port of gml_GlobalScript_scr_gamestart.gml,
 * gml_GlobalScript_scr_gamestart_chapter_override.gml,
 * and gml_GlobalScript_scr_initialize_charnames.gml,
 * plus runtime engine reference bindings and Dark World test party helper.
 */

import { vk_down, vk_right, vk_up, vk_left, vk_enter, vk_shift, vk_control, ord } from '../engine/Input.js';
import { c_white } from '../engine/Renderer.js';

const _runtimeRefs = {
  engine: null,
  renderer: null,
  input: null,
  audio: null,
  instances: null,
  roomManager: null,
  gameLoop: null,
  manifest: null,
};

const _langHooks = {
  stringsetloc: null,
  scr_84_init_localization: null,
};

const _dbHooks = {
  scr_iteminfo_all: null,
  scr_weaponinfo_mine: null,
  scr_armorinfo_mine: null,
  scr_weaponinfo_all: null,
  scr_armorinfo_all: null,
  scr_keyiteminfo_all: null,
  scr_spellinfo_all: null,
};

export function setRuntimeRefs(refs = {}) {
  if (refs.engine !== undefined) _runtimeRefs.engine = refs.engine;
  if (refs.renderer !== undefined) _runtimeRefs.renderer = refs.renderer;
  if (refs.input !== undefined) _runtimeRefs.input = refs.input;
  if (refs.audio !== undefined) _runtimeRefs.audio = refs.audio;
  if (refs.instances !== undefined) _runtimeRefs.instances = refs.instances;
  if (refs.roomManager !== undefined) _runtimeRefs.roomManager = refs.roomManager;
  if (refs.gameLoop !== undefined) _runtimeRefs.gameLoop = refs.gameLoop;
  if (refs.manifest !== undefined) _runtimeRefs.manifest = refs.manifest;
  return _runtimeRefs;
}

export function getRuntimeRefs() {
  return _runtimeRefs;
}

export function registerLangHooks(hooks = {}) {
  if (typeof hooks.stringsetloc === 'function') _langHooks.stringsetloc = hooks.stringsetloc;
  if (typeof hooks.scr_84_init_localization === 'function') _langHooks.scr_84_init_localization = hooks.scr_84_init_localization;
}

export function registerDatabaseHooks(hooks = {}) {
  for (const key of Object.keys(_dbHooks)) {
    if (typeof hooks[key] === 'function') {
      _dbHooks[key] = hooks[key];
    }
  }
}

function _loc(enStr, id, customHooks = null) {
  const fn = customHooks?.stringsetloc || _langHooks.stringsetloc;
  if (typeof fn === 'function') {
    return fn(enStr, id);
  }
  return enStr;
}

function _make2D(rows, cols, fill = 0) {
  const arr = new Array(rows);
  for (let r = 0; r < rows; r++) {
    arr[r] = new Array(cols).fill(fill);
  }
  return arr;
}

function _choose(...vals) {
  return vals[Math.floor(Math.random() * vals.length)];
}

export const global = {};
globalThis.__deltaruneGlobals = global;

function _initBaseMaps(g) {
  if (!(g.lang_map instanceof Map)) g.lang_map = new Map();
  if (!(g.lang_missing_map instanceof Map)) g.lang_missing_map = new Map();
  if (!(g.font_map instanceof Map)) g.font_map = new Map();
  if (!(g.chemg_sprite_map instanceof Map)) g.chemg_sprite_map = new Map();
  if (!(g.chemg_sound_map instanceof Map)) g.chemg_sound_map = new Map();

  g.lang = g.lang || 'en';
  g.lang_loaded = g.lang_loaded || '';
  g.chemg_last_get_font = g.chemg_last_get_font || '';
  g.jp_data_loaded = false;

  if (g.font_map.size === 0) {
    g.font_map.set('main', 'fnt_main');
    g.font_map.set('mainbig', 'fnt_mainbig');
    g.font_map.set('tinynoelle', 'fnt_tinynoelle');
    g.font_map.set('dotumche', 'fnt_dotumche');
    g.font_map.set('comicsans', 'fnt_comicsans');
    g.font_map.set('small', 'fnt_small');
  }

  if (g.chemg_sprite_map.size === 0) {
    const enSprites = [
      'spr_bnamekris',
      'spr_bnameralsei',
      'spr_bnamesusie',
      'spr_btact',
      'spr_btdefend',
      'spr_btfight',
      'spr_btitem',
      'spr_btspare',
      'spr_bttech',
      'spr_darkmenudesc',
      'spr_dmenu_captions',
      'spr_quitmessage',
      'spr_thrashbody_b',
      'spr_thrashfoot_b',
      'spr_fieldmuslogo',
      'spr_werewire_zzt_text',
      'spr_face_queen',
      'spr_city_mice_sign_01',
      'spr_city_mice_sign_02',
      'spr_city_mice_sign_03',
      'spr_bnamenoelle',
      'spr_bnamethrash',
      'spr_cutscene_27_tender_goodbye',
      'spr_ch2_cityscreen',
      'spr_battlemsg',
      'spr_queenscreen',
      'spr_acrade_retire',
      'spr_sneo_playback',
    ];
    for (const s of enSprites) {
      g.chemg_sprite_map.set(s, s);
    }
  }
}

export function scr_initialize_charnames(hooks = null, g = global) {
  g.lcharname = _loc('Kris', 'scr_gamestart_slash_scr_gamestart_gml_396_0', hooks);
  g.charname[0] = _loc(' ', 'scr_gamestart_slash_scr_gamestart_gml_101_0_b', hooks);
  g.charname[1] = _loc('Kris', 'scr_gamestart_slash_scr_gamestart_gml_99_0', hooks);
  g.charname[2] = _loc('Susie', 'scr_gamestart_slash_scr_gamestart_gml_100_0', hooks);
  g.charname[3] = _loc('Ralsei', 'scr_gamestart_slash_scr_gamestart_gml_101_0', hooks);
  g.charname[4] = _loc('Noelle', 'scr_gamestart_slash_scr_gamestart_gml_105_0', hooks);
}

export function scr_gamestart_chapter_override(hooks = null, g = global) {
  g.plot = 0;
  g.char[0] = 1;
  g.char[1] = 0;
  g.char[2] = 0;

  let ch1_egg_check = g.keyitem.includes(2);
  if (!ch1_egg_check) {
    if (g.flag[263] === 2) {
      ch1_egg_check = true;
    } else if (g.litem.includes(8)) {
      ch1_egg_check = true;
    }
  }
  g.flag[911] = ch1_egg_check ? 1 : 0;
  g.flag[281] = 0;

  // Remove Ch1 carryover placeholders (mirrors scr_litemremove / scr_keyitemremove / scr_itemremove)
  for (const id of [1, 4, 8]) {
    const idx = g.litem.indexOf(id);
    if (idx !== -1) g.litem[idx] = 0;
  }
  g.phone[1] = 0;
  g.phone[2] = 0;
  for (const id of [2, 3, 4, 5, 6, 7]) {
    for (let i = 0; i < g.keyitem.length; i++) {
      if (g.keyitem[i] === id) g.keyitem[i] = 0;
    }
  }
  for (let i = 0; i < 12; i++) {
    if (g.item[i] === 4) g.item[i] = 0;
  }

  if (g.chapter === 2) {
    g.darkzone = 0;
    g.flag[7] = 0;
    g.flag[9] = 1;
    g.flag[10] = 1;
    g.flag[16] = 0.85;
    g.flag[20] = 0;
    g.flag[21] = 0;
    g.flag[31] = 1;
    g.flag[32] = 0;
    g.flag[34] = 1;
    g.flag[64] = 24;
    g.flag[605] = 1;
    g.flag[606] = 1;
    g.flag[611] = 1;
    g.flag[613] = 1;
    g.flag[614] = 1;
    g.flag[615] = 1;
    g.flag[622] = 1;
    g.flag[623] = 1;
    g.flag[800] = 15;
    g.flag[801] = 5;
    g.flag[802] = 6;
    g.flag[803] = 5;

    g.charweapon[4] = 12;
    g.chararmor1[4] = 14;
    g.chararmor2[4] = 22;

    g.maxhp[1] = 120;
    g.hp[1] = g.maxhp[1];
    g.at[1] = 12;

    g.maxhp[2] = 140;
    g.hp[2] = g.maxhp[2];
    g.at[2] = 16;
    g.mag[2] = 1;

    g.maxhp[3] = 100;
    g.hp[3] = g.maxhp[3];
    g.at[3] = 10;
    g.mag[3] = 9;

    g.hp[4] = 90;
    g.maxhp[4] = 90;
    g.at[4] = 3;
    g.mag[4] = 11;
    g.df[4] = 1;

    if (g.flag[241] >= 6) {
      if (!g.keyitem.includes(13)) {
        const emptyIdx = g.keyitem.indexOf(0);
        if (emptyIdx !== -1 && emptyIdx < 12) g.keyitem[emptyIdx] = 13;
      }
      if (!g.litem.includes(11)) {
        const emptyIdx = g.litem.indexOf(0);
        if (emptyIdx !== -1) g.litem[emptyIdx] = 11;
      }
    }
  }
  g.invc = 1;
}

export function scr_gamestart(hooks = null, g = global) {
  _initBaseMaps(g);

  g.chapter = 2;
  g.version = '1.52';
  g.darkzone = 0;
  g.filechoice = 0;
  g.plot = 0;
  g.truename = '';
  g.othername = ['', '', '', '', '', '', ''];
  g.townname = _loc('', 'scr_gamestart_slash_scr_gamestart_gml_19_0', hooks);
  g.time = 0;
  g.lastsavedtime = 0;
  g.lastsavedlv = 1;
  g._loadedFromSave = false;
  g._loadedSpawn = null;
  g.playerX = null;
  g.playerY = null;
  g.playerFacing = null;
  g.fighting = 0;
  g.char = [1, 0, 0];
  g.gold = 0;
  g.xp = 0;
  g.lv = 1;
  g.inv = 0;
  g.invc = 1;
  g.charselect = -1;
  g.encounterno = 1;
  g.specialbattle = 0;
  g.ambush = 0;
  g.tension = 0;
  g.maxtension = 250;

  g.heromakex = [100, 100, 100];
  g.heromakey = [200, 200, 200];
  g.charauto = new Array(20).fill(0);
  g.charmove = [0, 0, 0];
  g.charcantarget = [0, 0, 0];
  g.chardead = [0, 0, 0];
  g.invincible = [1, 1, 1];
  g.charaction = [0, 0, 0];
  g.faceaction = [0, 0, 0];
  g.charcond = [0, 0, 0];

  g.item = new Array(13).fill(0);
  g.itemname = new Array(13).fill(' ');
  g.itemnameb = new Array(12).fill(' ');
  g.itemdescb = new Array(12).fill('---');
  g.itemvalue = new Array(12).fill(0);
  g.itemusable = new Array(12).fill(0);
  g.pocketitem = new Array(72).fill(0);
  g.weapon = new Array(49).fill(0);
  g.armor = new Array(49).fill(0);

  g.keyitem = new Array(13).fill(0);
  g.keyitem[0] = 1;

  g.hp = new Array(20).fill(200);
  g.maxhp = new Array(20).fill(250);
  g.at = new Array(20).fill(10);
  g.df = new Array(20).fill(2);
  g.mag = new Array(20).fill(0);
  g.guts = new Array(20).fill(0);
  g.charweapon = new Array(20).fill(1);
  g.chararmor1 = new Array(20).fill(0);
  g.chararmor2 = new Array(20).fill(0);
  g.weaponstyle = new Array(20).fill(0);
  g.charname = new Array(20).fill(_loc(' ', 'scr_gamestart_slash_scr_gamestart_gml_72_0', hooks));

  g.itemat = _make2D(20, 4, 0);
  g.itemdf = _make2D(20, 4, 0);
  g.itemmag = _make2D(20, 4, 0);
  g.itembolts = _make2D(20, 4, 0);
  g.itemgrazeamt = _make2D(20, 4, 0);
  g.itemgrazesize = _make2D(20, 4, 0);
  g.itemboltspeed = _make2D(20, 4, 0);
  g.itemspecial = _make2D(20, 4, 0);
  g.itemelement = _make2D(20, 4, 0);
  g.itemelementamount = _make2D(20, 4, 0);

  g.spell = _make2D(20, 12, 0);
  g.spellname = _make2D(6, 12, ' ');
  g.spellnameb = _make2D(6, 12, ' ');
  g.spelldesc = _make2D(6, 12, ' ');
  g.spelldescb = _make2D(6, 12, ' ');
  g.spellcost = _make2D(6, 12, -1);
  g.spellusable = _make2D(6, 12, 0);
  g.spelltarget = _make2D(6, 12, 0);

  g.boltspeed = 100;
  g.grazeamt = 100;
  g.grazesize = 100;

  scr_initialize_charnames(hooks, g);

  g.charweapon[0] = 0;
  g.chararmor1[0] = 0;
  g.chararmor2[0] = 0;
  g.hp[0] = 0;
  g.maxhp[0] = 0;

  if (g.chapter === 2) {
    g.maxhp[1] = 120;
    g.hp[1] = g.maxhp[1];
    g.at[1] = 12;
    g.chararmor1[1] = 1;
    g.chararmor2[1] = 1;

    g.charweapon[2] = 2;
    g.maxhp[2] = 140;
    g.hp[2] = g.maxhp[2];
    g.at[2] = 16;
    g.mag[2] = 1;
    g.chararmor1[2] = 1;
    g.chararmor2[2] = 1;

    g.charweapon[3] = 3;
    g.maxhp[3] = 100;
    g.hp[3] = g.maxhp[3];
    g.at[3] = 10;
    g.mag[3] = 9;
    g.chararmor1[3] = 1;
    g.chararmor2[3] = 4;

    g.charweapon[4] = 12;
    g.chararmor1[4] = 14;
    g.chararmor2[4] = 22;
    g.hp[4] = 90;
    g.maxhp[4] = 90;
    g.at[4] = 3;
    g.mag[4] = 11;
    g.df[4] = 1;
  }

  g.spell[1][0] = 7;
  g.spell[2][0] = 4;
  g.spell[3][0] = 3;
  g.spell[3][1] = 2;
  g.spell[4][0] = 2;
  g.spell[4][1] = 8;
  g.spell[4][2] = 9;

  // Minimal safe battle stubs (battle system is NOT ported)
  g.grazetotal = 0;
  g.grazeturn = 0;
  g.monstermakex = [500, 500, 500];
  g.monstermakey = [240, 240, 240];
  g.monsterinstancetype = [0, 0, 0];
  g.monster = [1, 1, 1];
  g.monstername = [
    _loc('ECHIDNA', 'scr_gamestart_slash_scr_gamestart_gml_231_0', hooks),
    _loc('ECHIDNA', 'scr_gamestart_slash_scr_gamestart_gml_231_0', hooks),
    _loc('ECHIDNA', 'scr_gamestart_slash_scr_gamestart_gml_231_0', hooks),
  ];
  g.monstertype = [1, 1, 1];
  g.monsterat = [3, 3, 3];
  g.monsterdf = [2, 2, 2];
  g.monsterhp = [20, 20, 20];
  g.monstermaxhp = [20, 20, 20];
  g.sparepoint = [0, 0, 0];
  g.monsterattackname = [' ', ' ', ' '];
  g.bmenuno = 0;
  g.bmenucoord = _make2D(20, 20, 0);
  g.myfight = 0;
  g.mnfight = 0;

  // Dialogue & smallface state
  g.fc = 0;
  g.fe = 0;
  g.typer = 5;
  g.battletyper = 4;
  g.msc = 0;
  g.msgno = 0;

  g.writersnd = new Array(10).fill('snd_noise');
  g.writerimg = new Array(10).fill('spr_btact');
  g.smdir = new Array(10).fill(90);
  g.smspeed = new Array(10).fill(2);
  g.smsprite = new Array(10).fill('spr_smallface_s0');
  g.smalarm = new Array(10).fill(20);
  g.smtype = new Array(10).fill(0);
  g.smxx = new Array(10).fill(100);
  g.smyy = new Array(10).fill(110);
  g.smimage = new Array(10).fill(0);
  g.smimagespeed = new Array(10).fill(0);
  g.sminstance = new Array(10).fill(null);
  g.smcolor = new Array(10).fill(c_white);
  g.smstring = new Array(10).fill(_loc(' ', 'scr_gamestart_slash_scr_gamestart_gml_282_0', hooks));

  g.smalarm[1] = 15;
  g.smyy[1] = 70;
  g.smxx[1] = 700;
  g.smdir[1] = 180;
  g.smspeed[1] = 40;
  g.smtype[1] = 3;
  g.smsprite[1] = 'spr_smallface_a2';
  g.smcolor[1] = c_white;
  g.smstring[1] = _loc(' ', 'scr_gamestart_slash_scr_gamestart_gml_293_0', hooks);

  g.msg = new Array(100).fill(_loc(' ', 'scr_gamestart_slash_scr_gamestart_gml_353_0', hooks));
  g.currentsong = ['snd_nosound', 'snd_nosound'];
  g.currentsong2 = ['snd_nosound', 'snd_nosound'];
  g.batmusic = ['snd_nosound', 'snd_nosound'];
  g._darkWorldTestPartyInitialized = false;

  g.choice = -1;
  g.seriousbattle = 0;
  g.turntimer = 0;
  g.interact = 0;
  g.entrance = 0;
  g.currentroom = 0;
  g.room_name = '';

  g.litem = new Array(9).fill(0);
  g.litemname = new Array(9).fill('');
  g.litemname[0] = ' ';
  g.phone = new Array(9).fill(0);
  g.phone[0] = 201;
  g.phonename = new Array(9).fill(_loc('', 'scr_gamestart_slash_scr_gamestart_gml_341_0', hooks));
  g.phonename[0] = _loc('Home', 'scr_gamestart_slash_scr_gamestart_gml_356_0', hooks);

  g.menuno = 0;
  g.menucoord = new Array(20).fill(0);
  g.submenu = 0;
  g.submenucoord = new Array(36).fill(0);
  g.charturn = 3;

  g.choicemsg = [
    _loc('Yes', 'scr_gamestart_slash_scr_gamestart_gml_356_0_b', hooks),
    _loc('No', 'scr_gamestart_slash_scr_gamestart_gml_357_0', hooks),
    _loc('Maybe', 'scr_gamestart_slash_scr_gamestart_gml_358_0', hooks),
    _loc("Don't know", 'scr_gamestart_slash_scr_gamestart_gml_359_0', hooks),
  ];

  g.flag = new Array(10000).fill(0);
  g.tempflag = new Array(100).fill(0);

  g.lcharname = _loc('Kris', 'scr_gamestart_slash_scr_gamestart_gml_396_0', hooks);
  g.lweapon = 2;
  g.larmor = 3;
  g.lxp = 0;
  g.llv = 1;
  g.lgold = 2;
  g.lhp = 20;
  g.lmaxhp = 20;
  g.lat = 10;
  g.ldf = 10;
  g.lwstrength = 1;
  g.ladef = 0;
  g.facing = 0;

  g.flag[15] = 1;
  g.flag[16] = 0.85;
  g.flag[17] = 0.6;

  g.button0 = 0;
  g.button1 = 1;
  g.button2 = 2;
  g.default_button0 = 0;
  g.default_button1 = 1;
  g.default_button2 = 2;

  g.input_k = [
    vk_down,
    vk_right,
    vk_up,
    vk_left,
    ord('Z'),
    ord('X'),
    ord('C'),
    vk_enter,
    vk_shift,
    vk_control,
  ];
  g.input_g = new Array(10).fill(999);
  g.input_pressed = new Array(10).fill(0);
  g.input_held = new Array(10).fill(0);
  g.input_released = new Array(10).fill(0);
  g.asc_def = g.asc_def || [];

  g.flag[220] = _choose(0, 1, 2, 3);
  g.flag[221] = _choose(0, 1, 2, 3);
  g.flag[222] = _choose(0, 1, 2, 3);
  g.flag[223] = Math.floor(Math.random() * 31);
  g.flag[224] = Math.floor(Math.random() * 31);
  g.flag[225] = Math.floor(Math.random() * 31);

  scr_gamestart_chapter_override(hooks, g);

  g.cinstance = [null, null, null];
  g.charinstance = [null, null, null];
  g.remx = new Array(76).fill(0);
  g.remy = new Array(76).fill(0);
  g.remfacing = new Array(76).fill(0);
  g.battledf = [0, 0, 0];
  g.targeted = [0, 0, 0, 0];
  g.charspecial = [0, 0, 0];
  g.damage_cache = [];
  g.damagefont = 'spr_numbersfontbig';
  g.damagefontgold = 'spr_numbersfontbig_gold';
  g.heartx = 0;
  g.hearty = 0;

  g.is_console = false;
  g.launcher = false;
  g.disable_border = false;
  g.screen_border_id = 'Dynamic';
  g.chapter_return = 0;
  g.gamepad_type = 'N/A';

  // Run registered database initializers if wired
  const db = hooks || _dbHooks;
  if (typeof db.scr_weaponinfo_mine === 'function') db.scr_weaponinfo_mine();
  if (typeof db.scr_armorinfo_mine === 'function') db.scr_armorinfo_mine();
  if (typeof db.scr_iteminfo_all === 'function') db.scr_iteminfo_all();
  if (typeof db.scr_spellinfo_all === 'function') db.scr_spellinfo_all();
  if (typeof db.scr_keyiteminfo_all === 'function') db.scr_keyiteminfo_all();

  if (_runtimeRefs.audio && typeof _runtimeRefs.audio.setMasterVolume === 'function') {
    _runtimeRefs.audio.setMasterVolume(g.flag[17]);
  }

  return g;
}

export function resetGlobals(hooks = null) {
  return scr_gamestart(hooks, global);
}

/**
 * Configures a full Dark World Chapter 2 party (Kris, Susie, Ralsei)
 * and rich test inventory for rm_white_test.
 * Preserves party HP, inventory, equipment, and stats across room transitions
 * once initialized (pass `{ force: true }` to re-initialize).
 */
export function initDarkWorldTestParty(targetGlobal = global, options = {}) {
  const g = targetGlobal || global;
  const hooks = options.hooks || null;

  if ((g._loadedFromSave || g._darkWorldTestPartyInitialized) && !options.force) {
    return g;
  }

  const preserveName = options.preserveName !== false;
  const prevTruename = preserveName && typeof g.truename === 'string' ? g.truename : '';
  const prevOthername = preserveName && Array.isArray(g.othername) ? [...g.othername] : null;
  const prevFilechoice = Number.isInteger(g.filechoice) ? g.filechoice : 0;

  scr_gamestart(hooks, g);
  g._darkWorldTestPartyInitialized = true;
  g.filechoice = prevFilechoice;
  if (prevTruename) {
    g.truename = prevTruename;
  } else if (!g.truename) {
    g.truename = 'Kris';
  }
  if (prevOthername && prevOthername.some((s) => s !== '')) {
    g.othername = prevOthername;
  }

  g.chapter = 2;
  g.darkzone = 1;
  g.char = [1, 2, 3]; // Kris, Susie, Ralsei
  g.facing = 0;
  g.interact = 0;
  g.gold = 350;
  g.tension = 160;
  g.maxtension = 250;

  if (!options.fullHp) {
    // Slightly below max HP so healing consumables / Heal Prayer visibly restore HP in charbox
    g.hp[1] = 100;
    g.hp[2] = 115;
    g.hp[3] = 80;
  }

  // Ch2 Consumables (IDs verified from raw_dump/gml/gml_GlobalScript_scr_iteminfo.gml)
  const testItems = [
    1,  // Dark Candy (+40 HP)
    8,  // Darkburger (+70 HP)
    6,  // Top Cake (Team +160 HP)
    2,  // ReviveMint
    16, // CD Bagel (+80 HP)
    21, // Susie Tea
    20, // Ralsei Tea
    4,  // Manual (triggers Ralsei toss dialogue easter egg!)
  ];
  for (let i = 0; i < testItems.length && i < 12; i++) {
    g.item[i] = testItems[i];
  }

  // Ch2 Pocket items
  const testPocket = [22, 26, 11, 23]; // DD-Burger, JavaCookie, ClubsSandwich, LightCandy
  for (let i = 0; i < testPocket.length; i++) {
    g.pocketitem[i] = testPocket[i];
  }

  // Ch2 Key Items (scr_keyiteminfo.gml)
  const testKeyItems = [
    1,  // Cell Phone
    8,  // Lancer
    9,  // Rouxls Kaard
    12, // KeyGen
    13, // ShadowCrystal
    14, // Starwalker
  ];
  for (let i = 0; i < testKeyItems.length && i < 12; i++) {
    g.keyitem[i] = testKeyItems[i];
  }

  // Ch2 Weapons (scr_weaponinfo.gml)
  const testWeapons = [
    5,  // Spookysword (Kris)
    14, // BounceBlade (Kris)
    16, // MechaSaber (Kris)
    6,  // Brave Ax (Susie)
    17, // AutoAxe (Susie)
    9,  // Ragger (Ralsei)
    18, // FiberScarf (Ralsei)
    4,  // EverybodyWeapon (All)
  ];
  for (let i = 0; i < testWeapons.length && i < 48; i++) {
    g.weapon[i] = testWeapons[i];
  }

  // Ch2 Armors (scr_armorinfo.gml)
  const testArmors = [
    2,  // Dice Brace
    3,  // Pink Ribbon
    8,  // Silver Card
    11, // ChainMail
    12, // B.ShotBowtie
    13, // SpikeBand
    21, // Dealmaker
    22, // RoyalPin
  ];
  for (let i = 0; i < testArmors.length && i < 48; i++) {
    g.armor[i] = testArmors[i];
  }

  const db = hooks || _dbHooks;
  if (typeof db.scr_iteminfo_all === 'function') db.scr_iteminfo_all();
  if (typeof db.scr_weaponinfo_mine === 'function') db.scr_weaponinfo_mine();
  if (typeof db.scr_armorinfo_mine === 'function') db.scr_armorinfo_mine();
  if (typeof db.scr_weaponinfo_all === 'function') db.scr_weaponinfo_all();
  if (typeof db.scr_armorinfo_all === 'function') db.scr_armorinfo_all();
  if (typeof db.scr_keyiteminfo_all === 'function') db.scr_keyiteminfo_all();
  if (typeof db.scr_spellinfo_all === 'function') db.scr_spellinfo_all();

  return g;
}

// Initialize defaults immediately on module load
scr_gamestart(null, global);
