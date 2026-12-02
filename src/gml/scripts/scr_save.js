/**
 * Save Persistence (`scr_save`, `scr_saveprocess`, `scr_load`, `dr.ini`, `ossafe_*`),
 * Room ID / Room Name lookup (`scr_roomname`, `scr_get_room_by_id`, `scr_get_id_by_room_index`, `scr_get_valid_room`),
 * Save Menu helpers (`scr_copy_save`, `scr_erase_save`, `scr_get_file_summary`, `scr_delete_everything`),
 * and persistent `obj_time` / `tickGameTime` play timer.
 *
 * 1:1 port of Deltarune Chapter 2 GML scripts using browser localStorage.
 */

import { GMObject } from '../../engine/Instance.js';
import { ENGINE_SETTINGS, getEngineSettings, resetEngineSettings } from '../../engine/EngineConfig.js';
import { global, getRuntimeRefs, scr_gamestart, initDarkWorldTestParty } from '../globals.js';
import {
  i_ex,
  instance_find,
  room_goto,
  string,
} from './gml_helpers.js';
import { stringsetloc } from './scr_lang.js';
import { snd_free_all } from './scr_music.js';
import { initItemDatabases } from './scr_darkmenu_ui.js';

// In-memory mirror/fallback for environments without localStorage (e.g. Node checks)
const _memoryFiles = new Map();

// Active INI editing state (matches GM single-open-INI semantics)
let _activeIni = null;

function _getStoragePrefix() {
  return String(getEngineSettings().storagePrefix || ENGINE_SETTINGS.storagePrefix || 'deltarune_ch2_');
}

function _getSafeLocalStorage() {
  try {
    if (typeof globalThis !== 'undefined' && globalThis.localStorage) {
      return globalThis.localStorage;
    }
  } catch {
    // Ignore storage access errors
  }
  return null;
}

function _normalizeFilename(filename) {
  return String(filename ?? '').trim().toLowerCase();
}

function _storageKey(filename) {
  return `${_getStoragePrefix()}${_normalizeFilename(filename)}`;
}

function _readRawFile(filename) {
  const norm = _normalizeFilename(filename);
  if (!norm) return null;
  const ls = _getSafeLocalStorage();
  const key = _storageKey(norm);
  if (ls) {
    try {
      const val = ls.getItem(key);
      if (val !== null) {
        _memoryFiles.set(norm, val);
        return val;
      }
      return null;
    } catch {
      // Fallback to memory map
    }
  }
  return _memoryFiles.has(norm) ? _memoryFiles.get(norm) : null;
}

function _writeRawFile(filename, content) {
  const norm = _normalizeFilename(filename);
  if (!norm) return false;
  const str = String(content ?? '');
  _memoryFiles.set(norm, str);
  const ls = _getSafeLocalStorage();
  if (ls) {
    try {
      ls.setItem(_storageKey(norm), str);
    } catch {
      // Memory map still retains data
    }
  }
  return true;
}

// --- GM ossafe_file_* & ossafe_ini_* API ---

export function ossafe_file_exists(filename) {
  return _readRawFile(filename) !== null;
}

export function file_exists(filename) {
  return ossafe_file_exists(filename);
}

export function ossafe_file_delete(filename) {
  const norm = _normalizeFilename(filename);
  if (!norm) return false;
  _memoryFiles.delete(norm);
  const ls = _getSafeLocalStorage();
  if (ls) {
    try {
      ls.removeItem(_storageKey(norm));
    } catch {
      // Ignore storage errors
    }
  }
  return true;
}

export function file_delete(filename) {
  return ossafe_file_delete(filename);
}

export function file_copy(srcFilename, dstFilename) {
  const raw = _readRawFile(srcFilename);
  if (raw === null) return false;
  return _writeRawFile(dstFilename, raw);
}

export function ossafe_file_copy(srcFilename, dstFilename) {
  return file_copy(srcFilename, dstFilename);
}

function _parseIniText(rawText) {
  const data = {};
  if (!rawText) return data;

  const trimmed = String(rawText).trim();
  if (trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed);
      if (parsed && typeof parsed === 'object') {
        for (const [sec, kv] of Object.entries(parsed)) {
          if (kv && typeof kv === 'object') {
            data[String(sec)] = { ...kv };
          }
        }
        return data;
      }
    } catch {
      // Fall through to INI parser
    }
  }

  let currentSection = '';
  const lines = String(rawText).split(/\r?\n/);
  for (const line of lines) {
    const t = line.trim();
    if (!t || t.startsWith(';') || t.startsWith('#')) continue;
    if (t.startsWith('[') && t.endsWith(']')) {
      currentSection = t.slice(1, -1);
      if (!data[currentSection]) data[currentSection] = {};
      continue;
    }
    const eqIdx = t.indexOf('=');
    if (eqIdx > 0 && currentSection) {
      const k = t.slice(0, eqIdx).trim();
      let v = t.slice(eqIdx + 1).trim();
      if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
        v = v.slice(1, -1);
      }
      data[currentSection][k] = v;
    }
  }
  return data;
}

function _serializeIniText(data) {
  const lines = [];
  for (const [section, entries] of Object.entries(data || {})) {
    if (!entries || typeof entries !== 'object') continue;
    lines.push(`[${section}]`);
    for (const [k, v] of Object.entries(entries)) {
      const valStr = typeof v === 'string' ? `"${v.replace(/"/g, '\\"')}"` : String(v);
      lines.push(`${k}=${valStr}`);
    }
  }
  return lines.join('\n');
}

export function ossafe_ini_open(filename) {
  const norm = _normalizeFilename(filename);
  const raw = _readRawFile(norm);
  _activeIni = {
    filename: norm,
    dirty: false,
    data: _parseIniText(raw),
  };
  return _activeIni;
}

export function ini_open(filename) {
  return ossafe_ini_open(filename);
}

export function ossafe_ini_close() {
  if (!_activeIni) return '';
  let out = '';
  if (_activeIni.dirty) {
    out = _serializeIniText(_activeIni.data);
    _writeRawFile(_activeIni.filename, out);
  }
  _activeIni = null;
  return out;
}

export function ini_close() {
  return ossafe_ini_close();
}

export function ini_read_string(section, key, defaultValue = '') {
  if (!_activeIni) return String(defaultValue ?? '');
  const sec = _activeIni.data[String(section)];
  if (!sec || !(String(key) in sec)) return String(defaultValue ?? '');
  const val = sec[String(key)];
  if (typeof val === 'string') {
    return val.replace(/\\"/g, '"');
  }
  return String(val ?? defaultValue ?? '');
}

export function ini_read_real(section, key, defaultValue = 0) {
  if (!_activeIni) return Number(defaultValue) || 0;
  const sec = _activeIni.data[String(section)];
  if (!sec || !(String(key) in sec)) return Number(defaultValue) || 0;
  const num = Number(sec[String(key)]);
  return Number.isFinite(num) ? num : (Number(defaultValue) || 0);
}

export function ini_write_string(section, key, value) {
  if (!_activeIni) return;
  const s = String(section);
  if (!_activeIni.data[s]) _activeIni.data[s] = {};
  _activeIni.data[s][String(key)] = String(value ?? '');
  _activeIni.dirty = true;
}

export function ini_write_real(section, key, value) {
  if (!_activeIni) return;
  const s = String(section);
  if (!_activeIni.data[s]) _activeIni.data[s] = {};
  const num = Number(value);
  _activeIni.data[s][String(key)] = Number.isFinite(num) ? num : 0;
  _activeIni.dirty = true;
}

export function ini_section_exists(section) {
  if (!_activeIni) return false;
  return Boolean(_activeIni.data[String(section)]);
}

export function ini_key_exists(section, key) {
  if (!_activeIni) return false;
  const sec = _activeIni.data[String(section)];
  return Boolean(sec && Object.prototype.hasOwnProperty.call(sec, String(key)));
}

export function ini_section_delete(section) {
  if (!_activeIni) return;
  const s = String(section);
  if (_activeIni.data[s]) {
    delete _activeIni.data[s];
    _activeIni.dirty = true;
  }
}

export function ini_key_delete(section, key) {
  if (!_activeIni) return;
  const s = String(section);
  const k = String(key);
  if (_activeIni.data[s] && Object.prototype.hasOwnProperty.call(_activeIni.data[s], k)) {
    delete _activeIni.data[s][k];
    _activeIni.dirty = true;
  }
}

export function ossafe_savedata_save() {
  return true;
}

export function ossafe_savedata_load() {
  return true;
}

// --- Chapter INI Section & URA Helpers ---

export function scr_ini_chapter(chapter, slot) {
  const ch = Number(chapter) || 2;
  const sl = Number(slot) || 0;
  if (ch >= 2) {
    return `G_${ch}_${sl}`;
  }
  return `G${sl}`;
}

export function scr_get_ura_value(chapter, slot) {
  ossafe_ini_open('dr.ini');
  const val = ini_read_real('URA', `${chapter}_${slot}`, 0);
  ossafe_ini_close();
  return val;
}

export function scr_set_ura_value(chapter, slot, val) {
  ossafe_ini_open('dr.ini');
  ini_write_real('URA', `${chapter}_${slot}`, val);
  ossafe_ini_close();
  return val;
}

export function scr_store_ura_result(chapter, slot, val) {
  if (Number(val) === 0) return;
  const prev = scr_get_ura_value(chapter, slot);
  if (val > prev) {
    scr_set_ura_value(chapter, slot, val);
  }
}

// --- Room ID & Name Mappings (1:1 Ch2 + Web Port Test Rooms) ---

export const WEB_ROOM_ENTRIES = [
  { room_name: 'rm_white_test', room_index: 900, room_id: 20900 },
  { room_name: 'rm_black_test', room_index: 901, room_id: 20901 },
  { room_name: 'rm_man_tree', room_index: 902, room_id: 20902 },
  { room_name: 'rm_cliffs', room_index: 903, room_id: 20903 },
  { room_name: 'rm_cutscene_tester', room_index: 904, room_id: 20904 },
];

// Full Ch2 scr_get_room_list() table (from gml_GlobalScript_scr_get_room_by_id.gml)
const CH2_ROOM_LIST = [
  ['PLACE_DOGCHECK2', 20001],
  ['room_intro_ch2', 20002],
  ['room_dw_mansion_fountain', 20003],
  ['room_dw_mansion_prefountain', 20004],
  ['room_debug_choicer_light', 20005],
  ['room_debug_smallface', 20006],
  ['room_debug_battleBalloon', 20007],
  ['room_debug_smallface_dark', 20008],
  ['room_debug_choicer_dark', 20009],
  ['room_gms_debug_failsafe', 20010],
  ['ROOM_INITIALIZE', 20011],
  ['room_title_placeholder', 20012],
  ['room_battletest', 20013],
  ['room_cutscene_tester', 20014],
  ['room_sound_tester', 20015],
  ['room_sprite_tester', 20016],
  ['room_gif_tester', 20017],
  ['room_bullettest', 20018],
  ['room_teacup_demoauto', 20019],
  ['room_teacup_demobullets', 20020],
  ['room_shaun_puzzle', 20021],
  ['room_GMS2_test', 20022],
  ['room_cutscene_tester_b', 20023],
  ['room_debug_color', 20024],
  ['room_debug_battle', 20025],
  ['room_debug_loc', 20026],
  ['PLACE_CONTACT', 20027],
  ['room_krisroom', 20028, 18],
  ['room_krishallway', 20029],
  ['room_torroom', 20030],
  ['room_torhouse', 20031],
  ['room_torbathroom', 20032],
  ['room_town_krisyard', 20033],
  ['room_town_northwest', 20034],
  ['room_town_north', 20035],
  ['room_beach', 20036],
  ['room_town_mid', 20037],
  ['room_town_apartments', 20038],
  ['room_town_south', 20039],
  ['room_town_school', 20040],
  ['room_town_church', 20041],
  ['room_graveyard', 20042],
  ['room_town_shelter', 20043],
  ['room_hospital_lobby', 20044],
  ['room_hospital_hallway', 20045],
  ['room_hospital_rudy', 20046],
  ['room_hospital_room2', 20047],
  ['room_diner', 20048],
  ['room_townhall', 20049],
  ['room_flowershop_1f', 20050],
  ['room_flowershop_2f', 20051],
  ['room_library', 20052],
  ['room_alphysalley', 20053],
  ['room_lw_computer_lab', 20054],
  ['room_lw_library_upstairs', 20055],
  ['room_lw_police', 20056],
  ['room_lw_conbini', 20057],
  ['room_lw_icee_pizza', 20058],
  ['room_torielclass', 20059],
  ['room_schoollobby', 20060],
  ['room_alphysclass', 20061],
  ['room_schooldoor', 20062],
  ['room_insidecloset', 20063],
  ['room_school_unusedroom', 20064],
  ['room_castle_town', 20065, 55],
  ['room_castle_tutorial', 20066],
  ['room_dw_castle_west_cliff_old', 20067],
  ['room_dw_castle_east_door', 20068],
  ['room_dw_castle_west_cliff', 20069],
  ['room_dw_castle_area_1', 20070],
  ['room_dw_castle_area_2', 20071, 61],
  ['room_dw_castle_area_2_transformed', 20072, 62],
  ['room_dw_ralsei_castle_front', 20073],
  ['room_dw_castle_restaurant', 20074],
  ['room_dw_castle_cafe', 20075],
  ['room_dw_castle_dojo', 20076],
  ['room_dw_ralsei_castle_1f', 20077],
  ['room_dw_ralsei_castle_2f', 20078],
  ['room_dw_castle_dungeon', 20079],
  ['room_dw_castle_rooms_hallway', 20080],
  ['room_dw_castle_rooms_kris', 20081],
  ['room_dw_castle_rooms_susie', 20082],
  ['room_dw_castle_rooms_lancer', 20083],
  ['room_dw_cyber_intro_1', 20084],
  ['room_dw_cyber_intro_connector', 20085],
  ['room_dw_cyber_intro_2', 20086],
  ['room_dw_cyber_rhythm_slide', 20087],
  ['room_dw_cyber_savepoint', 20088, 78],
  ['room_dw_cyber_queen_boxing', 20093, 83],
  ['room_dw_cyber_musical_shop', 20099, 89],
  ['room_dw_city_entrance', 20122, 112],
  ['room_dw_city_hacker', 20125, 115],
  ['room_dw_city_mice', 20126, 126],
  ['room_dw_city_savepoint', 20131, 121],
  ['room_dw_city_berdly', 20138, 128],
  ['room_dw_city_man', 20151],
  ['room_dw_mansion_lightner_hallway', 20162, 152],
  ['room_dw_mansion_entrance', 20167, 157],
  ['room_dw_mansion_b_central', 20181, 171],
  ['room_dw_mansion_east_3f', 20197, 187],
  ['room_dw_mansion_acid_tunnel_exit', 20203, 193],
  ['room_dw_mansion_top', 20207, 199],
  ['room_dw_mansion_top_post', 20208, 200],
  ['room_dw_mansion_east_4f_a', 20225, 196],
  ['room_dw_mansion_bridges', 20212, 133],
  ['PLACE_MENU', 20244, 244],
];

const _roomById = new Map();
const _idByName = new Map();
const _gmIndexById = new Map();
const _idByGmIndex = new Map();

for (const entry of WEB_ROOM_ENTRIES) {
  _roomById.set(entry.room_id, entry.room_name);
  _roomById.set(entry.room_index, entry.room_name);
  _idByName.set(entry.room_name, entry.room_id);
  _gmIndexById.set(entry.room_id, entry.room_index);
  _idByGmIndex.set(entry.room_index, entry.room_id);
}

for (const [name, roomId, gmIdx] of CH2_ROOM_LIST) {
  _roomById.set(roomId, name);
  _idByName.set(name, roomId);
  if (gmIdx !== undefined) {
    _gmIndexById.set(roomId, gmIdx);
    _idByGmIndex.set(gmIdx, roomId);
  }
}

export function _getCurrentRoomName() {
  const rm = getRuntimeRefs().roomManager;
  if (rm?.currentRoomName) return rm.currentRoomName;
  if (global.room_name) return global.room_name;
  if (global.currentroom === 1) return 'rm_black_test';
  if (global.currentroom === 2) return 'rm_man_tree';
  if (global.currentroom === 3) return 'rm_cliffs';
  return 'rm_white_test';
}

export function scr_get_room_by_id(roomIdArg) {
  if (typeof roomIdArg === 'string') {
    const trimmed = roomIdArg.trim();
    if (_idByName.has(trimmed)) return trimmed;
    const parsed = Number(trimmed);
    if (!Number.isFinite(parsed)) return trimmed || 'rm_white_test';
    roomIdArg = parsed;
  }

  let roomId = Number(roomIdArg);
  if (!Number.isFinite(roomId)) return 'rm_white_test';

  // Legacy web numeric aliases (0/1/2/3) vs GM room IDs
  if (roomId === 0) return 'rm_white_test';
  if (roomId === 1) return 'rm_black_test';
  if (roomId === 2) return 'rm_man_tree';
  if (roomId === 3) return 'rm_cliffs';

  if (roomId < 10000) {
    if (_roomById.has(roomId)) return _roomById.get(roomId);
    if (_idByGmIndex.has(roomId)) {
      return _roomById.get(_idByGmIndex.get(roomId)) || 'rm_white_test';
    }
    roomId += (Number(global.chapter) || 2) * 10000;
  }

  return _roomById.get(roomId) || 'rm_white_test';
}

export function scr_get_id_by_room_index(roomIndexOrName) {
  if (typeof roomIndexOrName === 'string') {
    const trimmed = roomIndexOrName.trim();
    if (_idByName.has(trimmed)) return _idByName.get(trimmed);
    const parsed = Number(trimmed);
    if (!Number.isFinite(parsed)) return 20900;
    roomIndexOrName = parsed;
  }

  const num = Number(roomIndexOrName);
  if (!Number.isFinite(num)) return 20900;
  if (num >= 20000) return num;
  if (num === 0) return _idByName.get(_getCurrentRoomName()) || 20900;
  if (num === 1) return 20901;
  if (num === 2) return 20902;
  if (num === 3) return 20903;
  if (_idByGmIndex.has(num)) return _idByGmIndex.get(num);
  return 20900;
}

export function scr_get_valid_room(chapter, roomIdOrName, _plot = 0) {
  const ch = Number(chapter) || 2;
  const resolvedName = scr_get_room_by_id(roomIdOrName);
  const rm = getRuntimeRefs().roomManager;

  if (rm && typeof rm.getRoomDef === 'function' && rm.getRoomDef(resolvedName)) {
    return resolvedName;
  }
  if (
    resolvedName === 'rm_white_test' ||
    resolvedName === 'rm_black_test' ||
    resolvedName === 'rm_man_tree' ||
    resolvedName === 'rm_cliffs' ||
    resolvedName === 'rm_cutscene_tester'
  ) {
    return resolvedName;
  }

  // Fallback to Ch2 valid room check if an authentic Ch2 room ID is queried
  const numericId = scr_get_id_by_room_index(roomIdOrName);
  if (ch === 2 && _roomById.has(numericId)) {
    return _roomById.get(numericId);
  }
  return 'rm_white_test';
}

/**
 * 1:1 port of GML `scr_roomname(roomIndexOrName)` plus friendly names for web port rooms.
 */
export function scr_roomname(arg0) {
  let roomname = stringsetloc('Dark World?', 'scr_roomname_slash_scr_roomname_gml_1_0');

  if (arg0 === 'rm_white_test' || arg0 === 900 || arg0 === 20900) {
    return stringsetloc('White Test Room', 'scr_roomname_web_white_test');
  }
  if (arg0 === 'rm_black_test' || arg0 === 901 || arg0 === 20901) {
    return stringsetloc('Black Test Room', 'scr_roomname_web_black_test');
  }
  if (arg0 === 'rm_man_tree' || arg0 === 'room_dw_city_man' || arg0 === 902 || arg0 === 20902 || arg0 === 20151) {
    return stringsetloc('Man Behind the Tree', 'scr_roomname_web_man_tree');
  }
  if (arg0 === 'rm_cliffs' || arg0 === 'room_dark_wobbles' || arg0 === 903 || arg0 === 20903) {
    return stringsetloc('Cliffs', 'scr_roomname_web_cliffs');
  }
  if (arg0 === 'rm_cutscene_tester' || arg0 === 'room_cutscene_tester' || arg0 === 904 || arg0 === 20904 || arg0 === 20014) {
    return stringsetloc('Cutscene Tester', 'scr_roomname_web_cutscene_tester');
  }

  if (arg0 === 0 || arg0 === '---') {
    return stringsetloc('---', 'scr_roomname_slash_scr_roomname_gml_2_0');
  }

  let idx = arg0;
  if (typeof arg0 === 'string' && _idByName.has(arg0)) {
    const rid = _idByName.get(arg0);
    idx = _gmIndexById.get(rid) ?? arg0;
  } else if (typeof arg0 === 'number' && arg0 >= 20000 && _gmIndexById.has(arg0)) {
    idx = _gmIndexById.get(arg0);
  }

  if (idx === 18) roomname = stringsetloc("Kris's Room", 'scr_roomname_slash_scr_roomname_gml_3_0');
  if (idx === 55) roomname = stringsetloc('Castle Town', 'scr_roomname_slash_scr_roomname_gml_4_0');
  if (idx === 61) roomname = stringsetloc('Castle Town', 'scr_roomname_slash_scr_roomname_gml_5_0');
  if (idx === 62) roomname = stringsetloc('My Castle Town', 'scr_roomname_slash_scr_roomname_gml_6_0');
  if (idx === 78) roomname = stringsetloc('Cyber Field - Entrance', 'scr_roomname_slash_scr_roomname_gml_7_0');
  if (idx === 83) roomname = stringsetloc('Cyber Field - Arcade Machine', 'scr_roomname_slash_scr_roomname_gml_8_0');
  if (idx === 89) roomname = stringsetloc('Cyber Field - Music Shop', 'scr_roomname_slash_scr_roomname_gml_9_0');
  if (idx === 112) roomname = stringsetloc('Cyber City - Entrance', 'scr_roomname_slash_scr_roomname_gml_10_0');
  if (idx === 115) roomname = stringsetloc('Cyber City - First Alleyway', 'scr_roomname_slash_scr_roomname_gml_11_0');
  if (idx === 126) roomname = stringsetloc('Cyber City - Mouse Alley', 'scr_roomname_slash_scr_roomname_gml_12_0_b');
  if (idx === 121) roomname = stringsetloc('Cyber City - Music Shop', 'scr_roomname_slash_scr_roomname_gml_12_0');
  if (idx === 128) roomname = stringsetloc('Cyber City - Second Alleyway', 'scr_roomname_slash_scr_roomname_gml_13_0');
  if (idx === 133) roomname = stringsetloc('Cyber City - Heights', 'scr_roomname_slash_scr_roomname_gml_16_0_b');
  if (idx === 152) roomname = stringsetloc("Queen's Mansion - Guest Hall", 'scr_roomname_slash_scr_roomname_gml_14_0');
  if (idx === 157) roomname = stringsetloc("Queen's Mansion - Entrance", 'scr_roomname_slash_scr_roomname_gml_15_0');
  if (idx === 187) roomname = stringsetloc("Queen's Mansion - 3F", 'scr_roomname_slash_scr_roomname_gml_16_0');
  if (idx === 193) roomname = stringsetloc("Queen's Mansion - Acid Tunnel", 'scr_roomname_slash_scr_roomname_gml_17_0');
  if (idx === 171) roomname = stringsetloc("Queen's Mansion - Basement", 'scr_roomname_slash_scr_roomname_gml_19_0');
  if (idx === 196) roomname = stringsetloc("Queen's Mansion - 4F", 'scr_roomname_slash_scr_roomname_gml_20_0');
  if (idx === 199 || idx === 200) roomname = stringsetloc("Queen's Mansion - Rooftop", 'scr_roomname_slash_scr_roomname_gml_23_0');

  return roomname;
}

// --- Time formatting ---

/**
 * 1:1 port of GML `scr_timedisp(frames)` at 30 FPS (`H:MM:SS` or `M:SS`? Wait: GML outputs `H:MM:SS`).
 */
export function scr_timedisp(frames) {
  const f = Math.max(0, Number(frames) || 0);
  const minutes = Math.floor(f / 1800);
  const remmins = minutes % 60;
  const hours = (minutes - remmins) / 60;
  const seconds = Math.floor((f / 30) - (minutes * 60));
  const hourstring = `${hours}:`;
  const minstring = remmins < 10 ? `0${remmins}:` : `${remmins}:`;
  const secstring = seconds < 10 ? `0${seconds}` : `${seconds}`;
  return `${hourstring}${minstring}${secstring}`;
}

/**
 * Formats 30-FPS frame count as `MM:SS` (matches DEVICE_MENU / save summary display).
 */
export function scr_format_time(frames) {
  const f = Math.max(0, Number(frames) || 0);
  const totalSeconds = Math.floor(f / 30);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  const minStr = minutes < 10 ? `0${minutes}` : `${minutes}`;
  const secStr = seconds < 10 ? `0${seconds}` : `${seconds}`;
  return `${minStr}:${secStr}`;
}

// --- Core Save / Load ---

function _serializeSparseFlags(flagArr) {
  const out = {};
  if (!Array.isArray(flagArr)) return out;
  for (let i = 0; i < flagArr.length; i += 1) {
    const val = flagArr[i];
    if (val !== 0 && val !== undefined && val !== null) {
      out[i] = val;
    }
  }
  return out;
}

function _clone2D(matrix, rows, cols, fallback = 0) {
  const out = new Array(rows);
  for (let r = 0; r < rows; r += 1) {
    out[r] = new Array(cols);
    const srcRow = Array.isArray(matrix?.[r]) ? matrix[r] : null;
    for (let c = 0; c < cols; c += 1) {
      out[r][c] = srcRow && srcRow[c] !== undefined ? srcRow[c] : fallback;
    }
  }
  return out;
}

function _copyArraySlice(arr, len, fallback = 0) {
  const out = new Array(len);
  for (let i = 0; i < len; i += 1) {
    out[i] = Array.isArray(arr) && arr[i] !== undefined ? arr[i] : fallback;
  }
  return out;
}

const NON_SAVE_ROOMS = new Set([
  'PLACE_MENU',
  'PLACE_LOGO',
  'PLACE_CONTACT',
  'PLACE_FAILURE',
  'room_gameover',
]);

function _resolveSaveRoomName(options = {}) {
  if (options.roomName) return String(options.roomName);
  const rmName = getRuntimeRefs().roomManager?.currentRoomName || global.room_name || '';
  if (!rmName || NON_SAVE_ROOMS.has(rmName)) {
    const fallback = global.room_name || '';
    if (fallback && !NON_SAVE_ROOMS.has(fallback)) {
      return fallback;
    }
    return 'rm_white_test';
  }
  return rmName;
}

/**
 * 1:1 port of GML `scr_saveprocess(slot)`.
 */
export function scr_saveprocess(slotArg, options = {}) {
  const slot = Number(slotArg) ?? 0;
  const chapter = Number(global.chapter) || 2;
  global.lastsavedtime = Number(global.time) || 0;
  global.lastsavedlv = Number(global.lv) || 1;

  const roomName = _resolveSaveRoomName(options);
  const roomId = scr_get_id_by_room_index(roomName);
  const activeRoomName = getRuntimeRefs().roomManager?.currentRoomName || roomName;
  const inTargetRoom = activeRoomName === roomName;
  const mc = instance_find('obj_mainchara', 0);
  const playerX = options.playerX !== undefined
    ? options.playerX
    : (mc && !mc.destroyed && inTargetRoom
      ? mc.x
      : (global.playerX !== null && global.playerX !== undefined && Number.isFinite(Number(global.playerX)) ? Number(global.playerX) : null));
  const playerY = options.playerY !== undefined
    ? options.playerY
    : (mc && !mc.destroyed && inTargetRoom
      ? mc.y
      : (global.playerY !== null && global.playerY !== undefined && Number.isFinite(Number(global.playerY)) ? Number(global.playerY) : null));
  const playerFacing = options.playerFacing !== undefined
    ? options.playerFacing
    : (Number(inTargetRoom ? global.facing : (global.playerFacing ?? global.facing)) || 0);

  const payload = {
    format: 'deltarune_ch2_save_v1',
    chapter,
    slot,
    truename: String(global.truename ?? ''),
    othername: _copyArraySlice(global.othername, 6, ''),
    char: _copyArraySlice(global.char, 3, 0),
    gold: Number(global.gold) || 0,
    xp: Number(global.xp) || 0,
    lv: Number(global.lv) || 1,
    inv: Number(global.inv) || 0,
    invc: Number(global.invc) || 1,
    darkzone: Number(global.darkzone) || 0,
    hp: _copyArraySlice(global.hp, 5, 0),
    maxhp: _copyArraySlice(global.maxhp, 5, 0),
    at: _copyArraySlice(global.at, 5, 0),
    df: _copyArraySlice(global.df, 5, 0),
    mag: _copyArraySlice(global.mag, 5, 0),
    guts: _copyArraySlice(global.guts, 5, 0),
    charweapon: _copyArraySlice(global.charweapon, 5, 0),
    chararmor1: _copyArraySlice(global.chararmor1, 5, 0),
    chararmor2: _copyArraySlice(global.chararmor2, 5, 0),
    weaponstyle: _copyArraySlice(global.weaponstyle, 5, 0),
    itemat: _clone2D(global.itemat, 5, 4, 0),
    itemdf: _clone2D(global.itemdf, 5, 4, 0),
    itemmag: _clone2D(global.itemmag, 5, 4, 0),
    itembolts: _clone2D(global.itembolts, 5, 4, 0),
    itemgrazeamt: _clone2D(global.itemgrazeamt, 5, 4, 0),
    itemgrazesize: _clone2D(global.itemgrazesize, 5, 4, 0),
    itemboltspeed: _clone2D(global.itemboltspeed, 5, 4, 0),
    itemspecial: _clone2D(global.itemspecial, 5, 4, 0),
    itemelement: _clone2D(global.itemelement, 5, 4, 0),
    itemelementamount: _clone2D(global.itemelementamount, 5, 4, 0),
    spell: _clone2D(global.spell, 5, 12, 0),
    boltspeed: Number(global.boltspeed) || 100,
    grazeamt: Number(global.grazeamt) || 100,
    grazesize: Number(global.grazesize) || 100,
    item: _copyArraySlice(global.item, 13, 0),
    keyitem: _copyArraySlice(global.keyitem, 13, 0),
    weapon: _copyArraySlice(global.weapon, 48, 0),
    armor: _copyArraySlice(global.armor, 48, 0),
    pocketitem: _copyArraySlice(global.pocketitem, 72, 0),
    tension: Number(global.tension) || 0,
    maxtension: Number(global.maxtension) || 250,
    lweapon: Number(global.lweapon) || 2,
    larmor: Number(global.larmor) || 3,
    lxp: Number(global.lxp) || 0,
    llv: Number(global.llv) || 1,
    lgold: Number(global.lgold) || 2,
    lhp: Number(global.lhp) || 20,
    lmaxhp: Number(global.lmaxhp) || 20,
    lat: Number(global.lat) || 10,
    ldf: Number(global.ldf) || 10,
    lwstrength: Number(global.lwstrength) || 1,
    ladef: Number(global.ladef) || 0,
    litem: _copyArraySlice(global.litem, 8, 0),
    phone: _copyArraySlice(global.phone, 8, 0),
    flags: _serializeSparseFlags(global.flag),
    plot: Number(global.plot) || 0,
    currentroom: roomId,
    roomName,
    time: Number(global.time) || 0,
    playerX: Number.isFinite(Number(playerX)) ? Number(playerX) : null,
    playerY: Number.isFinite(Number(playerY)) ? Number(playerY) : null,
    playerFacing,
  };

  const filename = `filech${chapter}_${slot}`;
  _writeRawFile(filename, JSON.stringify(payload));
  return payload;
}

/**
 * 1:1 port of GML `scr_save()` with optional `slotOverride` and save options.
 */
export function scr_save(slotOverride = undefined, options = {}) {
  if (slotOverride !== undefined && slotOverride !== null) {
    global.filechoice = Number(slotOverride) || 0;
  }
  const activeSlot = Number(global.filechoice) || 0;
  const chapter = Number(global.chapter) || 2;

  // Save primary slot + slot 9 backup (1:1 scr_save.gml)
  const savedPayload = scr_saveprocess(activeSlot, options);
  const bk = global.filechoice;
  global.filechoice = 9;
  scr_saveprocess(9, options);
  global.filechoice = bk;

  // Write dr.ini slot summary
  const section = scr_ini_chapter(chapter, activeSlot);
  ossafe_ini_open('dr.ini');
  ini_write_string(section, 'Name', String(global.truename || 'Kris'));
  ini_write_real(section, 'Level', Number(global.lv) || 1);
  ini_write_real(section, 'Love', Number(global.llv) || 1);
  ini_write_real(section, 'Time', Number(global.time) || 0);
  ini_write_real(section, 'Date', Date.now());
  ini_write_real(section, 'Room', savedPayload.currentroom);
  ini_write_real(section, 'InitLang', Number(global.flag?.[912]) || 0);

  let uraboss = 0;
  if (chapter === 1) {
    if (global.flag?.[241] === 6) uraboss = 1;
    else if (global.flag?.[241] === 7) uraboss = 2;
  } else if (chapter === 2) {
    if (global.flag?.[571] === 1) uraboss = 1;
    else if (global.flag?.[571] === 2) uraboss = 2;
  }
  ini_write_real(section, 'UraBoss', uraboss);
  ini_write_string(section, 'Version', String(global.version || '1.52'));
  ossafe_ini_close();

  scr_store_ura_result(chapter, activeSlot, uraboss);

  // Save keyconfig_<slot>.ini
  ossafe_ini_open(`keyconfig_${activeSlot}.ini`);
  for (let i = 0; i < 10; i += 1) {
    ini_write_real('KEYBOARD_CONTROLS', string(i), global.input_k?.[i] ?? 0);
  }
  for (let i = 0; i < 10; i += 1) {
    ini_write_real('GAMEPAD_CONTROLS', string(i), global.input_g?.[i] ?? 999);
  }
  ini_write_real('SHOULDERLB_REASSIGN', 'SHOULDERLB_REASSIGN', 0);
  ini_write_string('BORDER', 'TYPE', String(global.screen_border_id || 'Dynamic'));
  ossafe_ini_close();

  ossafe_savedata_save();
  return savedPayload;
}

/**
 * 1:1 port of GML `scr_load(slotOverride)` restoring all saved state and transitioning to the saved room.
 */
export function scr_load(slotOverride = undefined, options = {}) {
  if (slotOverride !== undefined && slotOverride !== null) {
    global.filechoice = Number(slotOverride) || 0;
  }
  const slot = Number(global.filechoice) || 0;
  const chapter = Number(global.chapter) || 2;
  const filename = `filech${chapter}_${slot}`;
  const raw = _readRawFile(filename);
  if (!raw) return false;

  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    return false;
  }
  if (!data || typeof data !== 'object') return false;

  snd_free_all();

  const filechoiceBk = slot;
  // Preserve session tempflags (e.g. tempflag[3] Game Over retry speedup) across scr_gamestart() per DELTARUNE GML
  const prevTempflag = Array.isArray(global.tempflag) ? [...global.tempflag] : null;
  scr_gamestart();
  if (prevTempflag) {
    global.tempflag = prevTempflag;
  }
  global.filechoice = filechoiceBk;
  global.chapter = Number(data.chapter) || chapter;

  global.truename = String(data.truename ?? 'Kris');
  if (Array.isArray(data.othername)) {
    for (let i = 0; i < 6 && i < data.othername.length; i += 1) {
      global.othername[i] = String(data.othername[i] ?? '');
    }
  }
  if (Array.isArray(data.char)) {
    for (let i = 0; i < 3; i += 1) {
      global.char[i] = Number(data.char[i]) || 0;
    }
  }
  global.gold = Number(data.gold) || 0;
  global.xp = Number(data.xp) || 0;
  global.lv = Number(data.lv) || 1;
  global.inv = Number(data.inv) || 0;
  global.invc = Number(data.invc) || 1;
  global.darkzone = Number(data.darkzone) || 0;

  const statArrays = ['hp', 'maxhp', 'at', 'df', 'mag', 'guts', 'charweapon', 'chararmor1', 'chararmor2', 'weaponstyle'];
  for (const key of statArrays) {
    if (Array.isArray(data[key])) {
      for (let i = 0; i < 5 && i < data[key].length; i += 1) {
        global[key][i] = Number(data[key][i]) || 0;
      }
    }
  }

  const equipStatMatrices = [
    'itemat', 'itemdf', 'itemmag', 'itembolts', 'itemgrazeamt',
    'itemgrazesize', 'itemboltspeed', 'itemspecial', 'itemelement', 'itemelementamount',
  ];
  for (const key of equipStatMatrices) {
    if (Array.isArray(data[key])) {
      for (let i = 0; i < 5 && i < data[key].length; i += 1) {
        if (Array.isArray(data[key][i])) {
          for (let q = 0; q < 4 && q < data[key][i].length; q += 1) {
            global[key][i][q] = Number(data[key][i][q]) || 0;
          }
        }
      }
    }
  }

  if (Array.isArray(data.spell)) {
    for (let i = 0; i < 5 && i < data.spell.length; i += 1) {
      if (Array.isArray(data.spell[i])) {
        for (let j = 0; j < 12 && j < data.spell[i].length; j += 1) {
          global.spell[i][j] = Number(data.spell[i][j]) || 0;
        }
      }
    }
  }

  global.boltspeed = Number(data.boltspeed) || 100;
  global.grazeamt = Number(data.grazeamt) || 100;
  global.grazesize = Number(data.grazesize) || 100;

  if (Array.isArray(data.item)) {
    for (let j = 0; j < 13 && j < data.item.length; j += 1) global.item[j] = Number(data.item[j]) || 0;
  }
  if (Array.isArray(data.keyitem)) {
    for (let j = 0; j < 13 && j < data.keyitem.length; j += 1) global.keyitem[j] = Number(data.keyitem[j]) || 0;
  }
  if (Array.isArray(data.weapon)) {
    for (let j = 0; j < 48 && j < data.weapon.length; j += 1) global.weapon[j] = Number(data.weapon[j]) || 0;
  }
  if (Array.isArray(data.armor)) {
    for (let j = 0; j < 48 && j < data.armor.length; j += 1) global.armor[j] = Number(data.armor[j]) || 0;
  }
  if (Array.isArray(data.pocketitem)) {
    for (let j = 0; j < 72 && j < data.pocketitem.length; j += 1) global.pocketitem[j] = Number(data.pocketitem[j]) || 0;
  }

  global.tension = Number(data.tension) || 0;
  global.maxtension = Number(data.maxtension) || 250;
  global.lweapon = Number(data.lweapon) || 2;
  global.larmor = Number(data.larmor) || 3;
  global.lxp = Number(data.lxp) || 0;
  global.llv = Number(data.llv) || 1;
  global.lgold = Number(data.lgold) || 2;
  global.lhp = Number(data.lhp) || 20;
  global.lmaxhp = Number(data.lmaxhp) || 20;
  global.lat = Number(data.lat) || 10;
  global.ldf = Number(data.ldf) || 10;
  global.lwstrength = Number(data.lwstrength) || 1;
  global.ladef = Number(data.ladef) || 0;

  if (Array.isArray(data.litem)) {
    for (let i = 0; i < 8 && i < data.litem.length; i += 1) global.litem[i] = Number(data.litem[i]) || 0;
  }
  if (Array.isArray(data.phone)) {
    for (let i = 0; i < 8 && i < data.phone.length; i += 1) global.phone[i] = Number(data.phone[i]) || 0;
  }

  if (data.flags && typeof data.flags === 'object' && !Array.isArray(data.flags)) {
    for (const [idxStr, val] of Object.entries(data.flags)) {
      const idx = Number(idxStr);
      if (Number.isInteger(idx) && idx >= 0 && idx < global.flag.length) {
        global.flag[idx] = Number.isFinite(Number(val)) ? Number(val) : val;
      }
    }
  } else if (Array.isArray(data.flag)) {
    for (let i = 0; i < data.flag.length && i < global.flag.length; i += 1) {
      global.flag[i] = Number(data.flag[i]) || 0;
    }
  }

  global.plot = Number(data.plot) || 0;
  global.currentroom = Number(data.currentroom) || 20900;
  global.time = Number(data.time) || 0;
  global.lastsavedtime = global.time;
  global.lastsavedlv = global.lv;

  // Load keyconfig_<slot>.ini if present
  const kcFile = `keyconfig_${slot}.ini`;
  if (ossafe_file_exists(kcFile)) {
    ossafe_ini_open(kcFile);
    for (let i = 0; i < 10; i += 1) {
      const kval = ini_read_real('KEYBOARD_CONTROLS', string(i), -1);
      if (kval !== -1) global.input_k[i] = kval;
      const gval = ini_read_real('GAMEPAD_CONTROLS', string(i), -1);
      if (gval !== -1) global.input_g[i] = gval;
    }
    global.screen_border_id = ini_read_string('BORDER', 'TYPE', global.screen_border_id || 'Dynamic');
    ossafe_ini_close();
  }

  // Populate item/weapon/armor/spell lookup tables using restored equipment
  initItemDatabases(global);

  const audio = getRuntimeRefs().audio;
  if (audio && typeof audio.syncVolumeFlags === 'function') {
    audio.syncVolumeFlags(global);
  }

  const targetRoom = scr_get_valid_room(global.chapter, data.roomName || global.currentroom, global.plot);
  global.room_name = targetRoom;
  global.entrance = 0;
  global.interact = 0;
  global.fighting = 0;
  global.inv = 0;
  global._gameoverPending = false;
  global._loadedFromSave = true;
  global._darkWorldTestPartyInitialized = true;

  if (data.playerX !== null && data.playerX !== undefined && data.playerY !== null && data.playerY !== undefined) {
    global.playerX = Number(data.playerX);
    global.playerY = Number(data.playerY);
    global.playerFacing = Number(data.playerFacing) || 0;
    global.facing = global.playerFacing;
    global._loadedSpawn = {
      roomName: targetRoom,
      x: global.playerX,
      y: global.playerY,
      facing: global.playerFacing,
    };
  } else {
    global.playerX = null;
    global.playerY = null;
    global.playerFacing = null;
    global._loadedSpawn = null;
  }

  // Source: raw_dump/gml/gml_GlobalScript_scr_load.gml:344
  if (slot !== 9) {
    scr_tempsave({
      roomName: targetRoom,
      playerX: global.playerX,
      playerY: global.playerY,
      playerFacing: global.playerFacing,
    });
  }

  if (options.gotoRoom !== false && getRuntimeRefs().roomManager) {
    room_goto(targetRoom);
  }

  return true;
}

/**
 * 1:1 port of GML `scr_tempsave()` using temporary slot 9 (`filech2_9`).
 * Source: raw_dump/gml/gml_GlobalScript_scr_tempsave.gml
 */
export function scr_tempsave(options = {}) {
  const filechoicebk2 = global.filechoice;
  global.filechoice = 9;
  const payload = scr_saveprocess(global.filechoice, options);
  global.filechoice = filechoicebk2;
  return payload;
}

/**
 * 1:1 port of GML `scr_tempload()` restoring temporary slot 9 (`filech2_9`).
 * Source: raw_dump/gml/gml_GlobalScript_scr_tempload.gml
 */
export function scr_tempload(options = {}) {
  const filechoicebk3 = global.filechoice;
  global.filechoice = 9;
  global._gameoverPending = false;
  const loaded = scr_load(9, options);
  global.filechoice = filechoicebk3;
  if (!loaded) {
    snd_free_all();
    const prevTempflag = Array.isArray(global.tempflag) ? [...global.tempflag] : null;
    initDarkWorldTestParty(global, { force: true });
    if (prevTempflag) {
      global.tempflag = prevTempflag;
    }
    global._gameoverPending = false;
    global.interact = 0;
    global.fighting = 0;
    global.inv = 0;
    if (options.gotoRoom !== false && getRuntimeRefs().roomManager) {
      room_goto('rm_white_test');
    }
  }
  return loaded;
}

// --- DEVICE_MENU Save Management Helpers ---

export function scr_get_file_summary(slotArg, chapterArg = undefined) {
  const slot = Number(slotArg) || 0;
  const chapter = Number(chapterArg ?? global.chapter) || 2;
  const filename = `filech${chapter}_${slot}`;
  const exists = ossafe_file_exists(filename);

  if (!exists) {
    return {
      slot,
      chapter,
      exists: false,
      name: stringsetloc('[EMPTY]', 'DEVICE_MENU_slash_Create_0_gml_97_0'),
      level: 0,
      love: 1,
      time: 0,
      timeString: '--:--',
      timedisp: '--:--',
      roomId: 0,
      roomName: '---',
      place: '------------',
      initLang: 0,
      uraBoss: 0,
      version: global.version || '1.52',
    };
  }

  let name = `FILE${slot}`;
  let level = 1;
  let love = 1;
  let time = 0;
  let roomId = 20900;
  let initLang = 0;
  let uraBoss = 0;
  let version = global.version || '1.52';

  if (ossafe_file_exists('dr.ini')) {
    const sec = scr_ini_chapter(chapter, slot);
    ossafe_ini_open('dr.ini');
    name = ini_read_string(sec, 'Name', '------');
    level = ini_read_real(sec, 'Level', 1);
    love = ini_read_real(sec, 'Love', 1);
    time = ini_read_real(sec, 'Time', 0);
    roomId = ini_read_real(sec, 'Room', 20900);
    initLang = ini_read_real(sec, 'InitLang', 0);
    uraBoss = ini_read_real(sec, 'UraBoss', 0);
    version = ini_read_string(sec, 'Version', version);
    ossafe_ini_close();
  }

  const validRoom = scr_get_valid_room(chapter, roomId);
  return {
    slot,
    chapter,
    exists: true,
    name,
    level,
    love,
    time,
    timeString: scr_timedisp(time),
    timedisp: scr_timedisp(time),
    formattedTime: scr_format_time(time),
    roomId,
    roomName: validRoom,
    place: scr_roomname(validRoom),
    initLang,
    uraBoss,
    version,
  };
}

export function scr_copy_save(srcSlotArg, dstSlotArg, chapterArg = undefined) {
  const srcSlot = Number(srcSlotArg) || 0;
  const dstSlot = Number(dstSlotArg) || 0;
  const chapter = Number(chapterArg ?? global.chapter) || 2;
  const srcFile = `filech${chapter}_${srcSlot}`;
  const dstFile = `filech${chapter}_${dstSlot}`;
  if (!ossafe_file_exists(srcFile)) return false;

  file_copy(srcFile, dstFile);

  const srcKc = `keyconfig_${srcSlot}.ini`;
  const dstKc = `keyconfig_${dstSlot}.ini`;
  if (ossafe_file_exists(srcKc)) {
    file_copy(srcKc, dstKc);
  }

  if (ossafe_file_exists('dr.ini')) {
    const srcSec = scr_ini_chapter(chapter, srcSlot);
    const dstSec = scr_ini_chapter(chapter, dstSlot);
    ossafe_ini_open('dr.ini');
    const name = ini_read_string(srcSec, 'Name', '------');
    const time = ini_read_real(srcSec, 'Time', 0);
    const roomVal = ini_read_real(srcSec, 'Room', 20900);
    const level = ini_read_real(srcSec, 'Level', 1);
    const love = ini_read_real(srcSec, 'Love', 1);
    const dateVal = ini_read_real(srcSec, 'Date', 0);
    const initLang = ini_read_real(srcSec, 'InitLang', 0);
    const uraBoss = ini_read_real(srcSec, 'UraBoss', 0);
    const version = ini_read_string(srcSec, 'Version', global.version || '1.52');

    ini_write_string(dstSec, 'Name', name);
    ini_write_real(dstSec, 'Time', time);
    ini_write_real(dstSec, 'Room', roomVal);
    ini_write_real(dstSec, 'Level', level);
    ini_write_real(dstSec, 'Love', love);
    ini_write_real(dstSec, 'Date', dateVal);
    ini_write_real(dstSec, 'InitLang', initLang);
    ini_write_real(dstSec, 'UraBoss', uraBoss);
    ini_write_string(dstSec, 'Version', version);
    ossafe_ini_close();

    const ura = scr_get_ura_value(chapter, srcSlot);
    scr_store_ura_result(chapter, dstSlot, ura);
  }

  ossafe_savedata_save();
  return true;
}

export function scr_erase_save(slotArg, chapterArg = undefined) {
  const slot = Number(slotArg) || 0;
  const chapter = Number(chapterArg ?? global.chapter) || 2;

  ossafe_file_delete(`filech${chapter}_${slot}`);
  ossafe_file_delete(`keyconfig_${slot}.ini`);

  if (ossafe_file_exists('dr.ini')) {
    const sec = scr_ini_chapter(chapter, slot);
    ossafe_ini_open('dr.ini');
    ini_write_string(sec, 'Name', '[EMPTY]');
    ini_write_real(sec, 'Level', 0);
    ini_write_real(sec, 'Love', 1);
    ini_write_real(sec, 'Time', 0);
    ini_write_real(sec, 'Date', 0);
    ini_write_real(sec, 'Room', 0);
    ini_write_real(sec, 'InitLang', 0);
    ini_write_real(sec, 'UraBoss', 0);
    ini_section_delete(sec);
    ossafe_ini_close();
  }

  ossafe_savedata_save();
  return true;
}

/**
 * Completely wipes all save files, dr.ini, keyconfigs, and engine storage keys,
 * resetting global state to a fresh first-time-ever boot.
 */
export function scr_delete_everything() {
  _activeIni = null;
  _memoryFiles.clear();

  const prefix = _getStoragePrefix();
  const ls = _getSafeLocalStorage();
  if (ls) {
    try {
      const keysToRemove = [];
      for (let i = 0; i < ls.length; i += 1) {
        const k = ls.key(i);
        if (!k) continue;
        if (
          k.startsWith(prefix) ||
          k.startsWith('deltarune_ch2_') ||
          k.startsWith('filech') ||
          k.startsWith('keyconfig_') ||
          k.startsWith('config_') ||
          k === 'dr.ini' ||
          k === 'true_config.ini'
        ) {
          keysToRemove.push(k);
        }
      }
      for (const k of keysToRemove) {
        ls.removeItem(k);
      }
    } catch {
      // Ignore storage errors
    }
  }

  resetEngineSettings();
  scr_gamestart();
  initItemDatabases(global);
  global._loadedFromSave = false;
  global._loadedSpawn = null;
  global._darkWorldTestPartyInitialized = false;
  global._savedParty = null;
  global._lastTimeTickStep = -1;

  return true;
}

// --- Persistent Game Play Timer (obj_time / tickGameTime) ---

const NON_GAMEPLAY_ROOMS = new Set([
  'PLACE_MENU',
  'PLACE_LOGO',
  'PLACE_CONTACT',
  'PLACE_FAILURE',
  'room_gameover',
  'PLACE_NAMING_JIKKEN',
]);

export function tickGameTime(roomNameArg = undefined, g = global) {
  const refs = getRuntimeRefs();
  const stepId = refs.gameLoop ? refs.gameLoop.stepCount : null;
  if (stepId !== null && g._lastTimeTickStep === stepId) {
    return g.time;
  }
  const currentRoom = roomNameArg ?? refs.roomManager?.currentRoomName ?? g.room_name ?? '';
  if (NON_GAMEPLAY_ROOMS.has(currentRoom)) {
    return g.time;
  }
  if (refs.gameLoop?.paused) {
    return g.time;
  }
  if (stepId !== null) {
    g._lastTimeTickStep = stepId;
  }
  g.time = (Number(g.time) || 0) + 1;
  return g.time;
}

export class obj_time extends GMObject {
  static objectName = 'obj_time';

  create() {
    this.persistent = true;
    this.visible = false;
    this.paused = false;
    if (this._manager) {
      const count = this._manager.instance_number('obj_time');
      if (count > 1) {
        this.instance_destroy();
      }
    }
  }

  step() {
    if (!this.paused) {
      tickGameTime();
    }
  }
}

export function registerTimeObjects(instances) {
  if (!instances || typeof instances.registerObjectClass !== 'function') return;
  if (!instances.resolveClass(obj_time.objectName)) {
    instances.registerObjectClass(obj_time.objectName, obj_time);
  }
}
