/**
 * Localization, string substitution, font/sprite locale mapping, and msgset helpers.
 * 1:1 port of Deltarune Chapter 2 GML localization scripts:
 * - scr_84_init_localization, scr_84_lang_load, scr_84_get_lang_string, scr_84_get_subst_string
 * - scr_84_get_font, scr_84_get_sprite, scr_84_get_sound, scr_84_set_draw_font
 * - scr_ascii_input_names, scr_change_language, is_english, langopt, substringargs
 * - stringset, stringsetloc, stringsetsub, stringsetsubloc
 * - msgset, msgsetloc, msgsetsub, msgsetsubloc, msgnext, msgnextloc, msgnextsub, msgnextsubloc
 * - Aliases: scr_msgset, scr_msgsetloc, scr_msgsetsub, scr_msgsetsubloc, scr_getmsgno
 */

import { global, getRuntimeRefs, registerLangHooks } from '../globals.js';

const DEFAULT_FONT_MAP_EN = {
  main: 'fnt_main',
  mainbig: 'fnt_mainbig',
  tinynoelle: 'fnt_tinynoelle',
  dotumche: 'fnt_dotumche',
  comicsans: 'fnt_comicsans',
  small: 'fnt_small',
};

const DEFAULT_FONT_MAP_JA = {
  main: 'fnt_ja_main',
  mainbig: 'fnt_ja_mainbig',
  tinynoelle: 'fnt_ja_tinynoelle',
  dotumche: 'fnt_ja_dotumche',
  comicsans: 'fnt_ja_comicsans',
  small: 'fnt_ja_small',
};

const DEFAULT_SPRITE_MAP_EN = {
  spr_bnamekris: 'spr_bnamekris',
  spr_bnameralsei: 'spr_bnameralsei',
  spr_bnamesusie: 'spr_bnamesusie',
  spr_btact: 'spr_btact',
  spr_btdefend: 'spr_btdefend',
  spr_btfight: 'spr_btfight',
  spr_btitem: 'spr_btitem',
  spr_btspare: 'spr_btspare',
  spr_bttech: 'spr_bttech',
  spr_darkmenudesc: 'spr_darkmenudesc',
  spr_dmenu_captions: 'spr_dmenu_captions',
  spr_quitmessage: 'spr_quitmessage',
  spr_thrashbody_b: 'spr_thrashbody_b',
  spr_thrashfoot_b: 'spr_thrashfoot_b',
  spr_fieldmuslogo: 'spr_fieldmuslogo',
  spr_werewire_zzt_text: 'spr_werewire_zzt_text',
  spr_face_queen: 'spr_face_queen',
  spr_city_mice_sign_01: 'spr_city_mice_sign_01',
  spr_city_mice_sign_02: 'spr_city_mice_sign_02',
  spr_city_mice_sign_03: 'spr_city_mice_sign_03',
  spr_bnamenoelle: 'spr_bnamenoelle',
  spr_bnamethrash: 'spr_bnamethrash',
  spr_cutscene_27_tender_goodbye: 'spr_cutscene_27_tender_goodbye',
  spr_ch2_cityscreen: 'spr_ch2_cityscreen',
  spr_battlemsg: 'spr_battlemsg',
  spr_queenscreen: 'spr_queenscreen',
  spr_acrade_retire: 'spr_acrade_retire',
  spr_sneo_playback: 'spr_sneo_playback',
};

const DEFAULT_SPRITE_MAP_JA = {
  spr_bnamekris: 'spr_ja_bnamekris',
  spr_bnameralsei: 'spr_ja_bnameralsei',
  spr_bnamesusie: 'spr_ja_bnamesusie',
  spr_btact: 'spr_ja_btact',
  spr_btdefend: 'spr_ja_btdefend',
  spr_btfight: 'spr_ja_btfight',
  spr_btitem: 'spr_ja_btitem',
  spr_btspare: 'spr_ja_btspare',
  spr_bttech: 'spr_ja_bttech',
  spr_darkmenudesc: 'spr_ja_darkmenudesc',
  spr_dmenu_captions: 'spr_ja_dmenu_captions',
  spr_quitmessage: 'spr_ja_quitmessage',
  spr_thrashbody_b: 'spr_thrashbody_b',
  spr_thrashfoot_b: 'spr_thrashfoot_b',
  spr_fieldmuslogo: 'spr_fieldmuslogo',
  spr_werewire_zzt_text: 'spr_ja_werewire_zzt_text',
  spr_face_queen: 'spr_ja_face_queen',
  spr_city_mice_sign_01: 'spr_ja_city_mice_sign_01',
  spr_city_mice_sign_02: 'spr_ja_city_mice_sign_02',
  spr_city_mice_sign_03: 'spr_ja_city_mice_sign_03',
  spr_bnamenoelle: 'spr_ja_bnamenoelle',
  spr_bnamethrash: 'spr_ja_bnamethrash',
  spr_cutscene_27_tender_goodbye: 'spr_cutscene_27_tender_goodbye_ja',
  spr_ch2_cityscreen: 'spr_ja_ch2_cityscreen',
  spr_battlemsg: 'spr_ja_battlemsg',
  spr_queenscreen: 'spr_ja_queenscreen',
  spr_acrade_retire: 'spr_ja_acrade_retire',
  spr_sneo_playback: 'spr_ja_sneo_playback',
};

let _boundGlobals = global;
let _boundRenderer = null;

function ensureFallbackGlobals() {
  if (!globalThis.__deltaruneGlobals || typeof globalThis.__deltaruneGlobals !== 'object') {
    globalThis.__deltaruneGlobals = global;
  }
  return globalThis.__deltaruneGlobals;
}

export function setLangGlobals(globalObj) {
  _boundGlobals = globalObj || global;
  if (_boundGlobals) {
    globalThis.__deltaruneGlobals = _boundGlobals;
  }
  return getLangGlobals();
}

export function getLangGlobals() {
  if (_boundGlobals) return _boundGlobals;
  return ensureFallbackGlobals();
}

export function setLangRenderer(renderer) {
  _boundRenderer = renderer || null;
}

export function getLangRenderer() {
  return _boundRenderer || getRuntimeRefs().renderer || getLangGlobals()._renderer || null;
}

export function bindLangContext({ global: globalObj = null, renderer = null } = {}) {
  if (globalObj) setLangGlobals(globalObj);
  if (renderer) setLangRenderer(renderer);
}

function mapLookup(mapOrObj, key) {
  if (!mapOrObj) return undefined;
  if (mapOrObj instanceof Map) {
    return mapOrObj.get(key);
  }
  if (typeof mapOrObj === 'object' && Object.prototype.hasOwnProperty.call(mapOrObj, key)) {
    return mapOrObj[key];
  }
  return undefined;
}

function mapHas(mapOrObj, key) {
  if (!mapOrObj) return false;
  if (mapOrObj instanceof Map) return mapOrObj.has(key);
  return typeof mapOrObj === 'object' && Object.prototype.hasOwnProperty.call(mapOrObj, key);
}

function mapSet(mapOrObj, key, value) {
  if (!mapOrObj) return;
  if (mapOrObj instanceof Map) {
    mapOrObj.set(key, value);
  } else if (typeof mapOrObj === 'object') {
    mapOrObj[key] = value;
  }
}

function resolveLangUrl(lang, options = {}) {
  if (options.url) return options.url;
  const manifestUrl = options.manifest?.lang?.locales?.[lang]?.url;
  if (manifestUrl) {
    return manifestUrl.startsWith('./') || manifestUrl.startsWith('/') || /^https?:/i.test(manifestUrl)
      ? manifestUrl
      : `./${manifestUrl}`;
  }
  const basePath = options.basePath || './assets/lang';
  const cleanBase = basePath.replace(/\/+$/, '');
  return `${cleanBase}/lang_${lang}.json`;
}

async function fetchOrReadJson(url) {
  if (typeof fetch === 'function' && (typeof window !== 'undefined' || /^https?:/i.test(url))) {
    const res = await fetch(url);
    if (!res.ok) {
      throw new Error(`Failed to load language file "${url}": HTTP ${res.status}`);
    }
    return await res.json();
  }
  // Node.js fallback for offline/unit-test environments
  if (typeof process !== 'undefined' && process.versions?.node) {
    const fs = await import('node:fs/promises');
    const path = await import('node:path');
    const cleanRel = url.replace(/^\.\//, '');
    const candidates = [
      path.resolve(process.cwd(), cleanRel),
      path.resolve(process.cwd(), 'deltarune-web-port', cleanRel),
    ];
    for (const candidate of candidates) {
      try {
        const raw = await fs.readFile(candidate, 'utf8');
        return JSON.parse(raw);
      } catch {
        // Try next candidate
      }
    }
  }
  if (typeof fetch === 'function') {
    const res = await fetch(url);
    if (!res.ok) {
      throw new Error(`Failed to load language file "${url}": HTTP ${res.status}`);
    }
    return await res.json();
  }
  throw new Error(`Cannot load language file "${url}": no fetch or filesystem loader available`);
}

function populateLocaleMaps(g, lang) {
  const fontDefaults = lang === 'ja' ? DEFAULT_FONT_MAP_JA : DEFAULT_FONT_MAP_EN;
  const spriteDefaults = lang === 'ja' ? DEFAULT_SPRITE_MAP_JA : DEFAULT_SPRITE_MAP_EN;

  g.font_map = new Map(Object.entries(fontDefaults));
  g.chemg_sprite_map = new Map(Object.entries(spriteDefaults));
  if (!(g.chemg_sound_map instanceof Map)) {
    g.chemg_sound_map = new Map();
  }
  if (!(g.lang_missing_map instanceof Map)) {
    g.lang_missing_map = new Map();
  }
  g.chemg_last_get_font = '';
}

/**
 * Loads localization JSON (`assets/lang/lang_en.json` or `lang_ja.json`) into `global.lang_map`
 * and initializes font/sprite maps and ASCII input names.
 */
export async function loadLang(lang = null, options = {}) {
  const g = options.global ? setLangGlobals(options.global) : getLangGlobals();
  const targetLang = lang || g.lang || 'en';
  g.lang = targetLang;

  populateLocaleMaps(g, targetLang);

  const url = resolveLangUrl(targetLang, options);
  const data = await fetchOrReadJson(url);

  const langMap = new Map();
  if (data && typeof data === 'object') {
    for (const [k, v] of Object.entries(data)) {
      langMap.set(k, v);
    }
  }
  g.lang_map = langMap;
  g.lang_loaded = targetLang;
  g.jp_data_loaded = targetLang !== 'en';
  scr_ascii_input_names(g);

  return langMap;
}

/**
 * GML scr_84_lang_load()
 * Sync initializer when JSON is already provided, or kicks off async loadLang() if in browser.
 */
export function scr_84_lang_load(jsonData = null, options = {}) {
  const g = getLangGlobals();
  const targetLang = g.lang || 'en';
  if (jsonData && typeof jsonData === 'object') {
    const langMap = new Map(Object.entries(jsonData));
    g.lang_map = langMap;
    g.lang_loaded = targetLang;
    g.jp_data_loaded = targetLang !== 'en';
    return 'orig';
  }
  // Trigger async load if not yet loaded
  if (g.lang_loaded !== targetLang) {
    loadLang(targetLang, options).catch((err) => {
      console.warn('[scr_lang] scr_84_lang_load async load failed:', err);
    });
  }
  return 'orig';
}

/**
 * GML scr_84_init_localization()
 */
export function scr_84_init_localization(lang = null, options = {}) {
  const g = options.global ? setLangGlobals(options.global) : getLangGlobals();
  const nextLang = lang || g.lang || 'en';
  g.lang = nextLang;

  if (g.lang_loaded === undefined) {
    g.lang_loaded = '';
  }

  if (g.lang_loaded !== g.lang || !(g.font_map instanceof Map) || g.font_map.size === 0) {
    populateLocaleMaps(g, g.lang);
    scr_84_lang_load(options.langData || null, options);
    scr_ascii_input_names(g);
  }
  return g;
}

/**
 * GML is_english()
 */
export function is_english() {
  const g = getLangGlobals();
  return g.lang === undefined || g.lang === null || g.lang === '' || g.lang === 'en';
}

/**
 * GML langopt(enOption, jaOption)
 */
export function langopt(enOption, jaOption) {
  const g = getLangGlobals();
  return g.lang === 'ja' ? jaOption : enOption;
}

/**
 * GML scr_change_language()
 */
export async function scr_change_language(options = {}) {
  const g = getLangGlobals();
  g.lang = g.lang === 'en' ? 'ja' : 'en';
  return await loadLang(g.lang, options);
}

/**
 * GML scr_84_get_lang_string(lang_string_id)
 */
export function scr_84_get_lang_string(langStringId) {
  const g = getLangGlobals();
  const str = mapLookup(g.lang_map, langStringId);
  if (str === undefined) {
    if (!g.lang_missing_map) {
      g.lang_missing_map = new Map();
    }
    if (!mapHas(g.lang_missing_map, langStringId)) {
      mapSet(g.lang_missing_map, langStringId, true);
    }
    return '--missing-string--';
  }
  return str;
}

/**
 * GML substringargs(format_str, offset, args_array)
 * Replaces ~1, ~2, ... in `str` with `args[(sub_id + offset) - 1]`.
 */
export function substringargs(str, offset, args) {
  let out = String(str ?? '');
  const list = Array.isArray(args) ? args : [];
  let subId = 1;
  const numArgs = list.length;
  const len = (numArgs - offset) + 1;
  while (subId < len) {
    const sub = `~${subId}`;
    const ndx = (subId + offset) - 1;
    const replacement = String(list[ndx] ?? '');
    out = out.split(sub).join(replacement);
    subId += 1;
  }
  return out;
}

/**
 * GML scr_84_get_subst_string(format_str, ...subs)
 */
export function scr_84_get_subst_string(formatStr, ...subs) {
  let str = String(formatStr ?? '');
  for (let subId = 1; subId <= subs.length; subId++) {
    const sub = `~${subId}`;
    str = str.split(sub).join(String(subs[subId - 1] ?? ''));
  }
  return str;
}

/**
 * GML stringset(str)
 */
export function stringset(str) {
  return str;
}

/**
 * GML stringsetloc(english_str, lang_string_id)
 */
export function stringsetloc(englishStr, langStringId) {
  let str = englishStr;
  if (!is_english()) {
    str = scr_84_get_lang_string(langStringId);
  } else if ((str === undefined || str === null) && langStringId) {
    const lookedUp = scr_84_get_lang_string(langStringId);
    if (lookedUp !== '--missing-string--') {
      str = lookedUp;
    }
  }
  return stringset(str);
}

/**
 * GML stringsetsub(format_str, ...subs)
 */
export function stringsetsub(...args) {
  const str = substringargs(args[0], 1, args);
  return stringset(str);
}

/**
 * GML stringsetsubloc(format_str, ...subs, lang_string_id)
 */
export function stringsetsubloc(...args) {
  const len = args.length;
  if (len === 0) return '';
  let formatString = args[0];
  const localizedId = args[len - 1];
  if (!is_english()) {
    formatString = scr_84_get_lang_string(localizedId);
  } else if ((formatString === undefined || formatString === null) && localizedId) {
    const lookedUp = scr_84_get_lang_string(localizedId);
    if (lookedUp !== '--missing-string--') {
      formatString = lookedUp;
    }
  }
  const str = substringargs(formatString, 1, args);
  return stringset(str);
}

/**
 * GML msgset(msg_index, str)
 */
export function msgset(msgIndex, str) {
  const g = getLangGlobals();
  if (!Array.isArray(g.msg)) {
    g.msg = new Array(100).fill(' ');
  }
  g.msgno = msgIndex;
  g.msg[msgIndex] = str;
  return str;
}

/**
 * GML msgsetloc(msg_index, english_str, lang_string_id)
 */
export function msgsetloc(msgIndex, englishStr, langStringId) {
  let str = englishStr;
  if (!is_english()) {
    str = scr_84_get_lang_string(langStringId);
  } else if ((str === undefined || str === null) && langStringId) {
    const lookedUp = scr_84_get_lang_string(langStringId);
    if (lookedUp !== '--missing-string--') {
      str = lookedUp;
    }
  }
  return msgset(msgIndex, str);
}

/**
 * GML msgsetsub(msg_index, format_str, ...subs)
 */
export function msgsetsub(...args) {
  const str = substringargs(args[1], 2, args);
  return msgset(args[0], str);
}

/**
 * GML msgsetsubloc(msg_index, format_str, ...subs, lang_string_id)
 */
export function msgsetsubloc(...args) {
  const len = args.length;
  if (len < 2) return '';
  const msgIndex = args[0];
  let formatString = args[1];
  const localizedId = args[len - 1];
  if (!is_english()) {
    formatString = scr_84_get_lang_string(localizedId);
  } else if ((formatString === undefined || formatString === null) && localizedId) {
    const lookedUp = scr_84_get_lang_string(localizedId);
    if (lookedUp !== '--missing-string--') {
      formatString = lookedUp;
    }
  }
  const str = substringargs(formatString, 2, args);
  return msgset(msgIndex, str);
}

/**
 * GML msgnext(str)
 */
export function msgnext(str) {
  const g = getLangGlobals();
  g.msgno = (Number(g.msgno) || 0) + 1;
  return msgset(g.msgno, str);
}

/**
 * GML msgnextloc(english_str, lang_string_id)
 */
export function msgnextloc(englishStr, langStringId) {
  let str = englishStr;
  if (!is_english()) {
    str = scr_84_get_lang_string(langStringId);
  } else if ((str === undefined || str === null) && langStringId) {
    const lookedUp = scr_84_get_lang_string(langStringId);
    if (lookedUp !== '--missing-string--') {
      str = lookedUp;
    }
  }
  return msgnext(str);
}

/**
 * GML msgnextsub(format_str, ...subs)
 */
export function msgnextsub(...args) {
  const str = substringargs(args[0], 1, args);
  return msgnext(str);
}

/**
 * GML msgnextsubloc(format_str, ...subs, lang_string_id)
 */
export function msgnextsubloc(...args) {
  const len = args.length;
  if (len === 0) return '';
  let formatString = args[0];
  const localizedId = args[len - 1];
  if (!is_english()) {
    formatString = scr_84_get_lang_string(localizedId);
  } else if ((formatString === undefined || formatString === null) && localizedId) {
    const lookedUp = scr_84_get_lang_string(localizedId);
    if (lookedUp !== '--missing-string--') {
      formatString = lookedUp;
    }
  }
  const str = substringargs(formatString, 1, args);
  return msgnext(str);
}

// Ch1-compatible aliases
export const scr_msgset = msgset;
export const scr_msgsetloc = msgsetloc;
export const scr_msgsetsub = msgsetsub;
export const scr_msgsetsubloc = msgsetsubloc;
export const scr_msgnext = msgnext;
export const scr_msgnextloc = msgnextloc;

/**
 * GML scr_84_get_font(font_key)
 */
export function scr_84_get_font(fontKey) {
  const g = getLangGlobals();
  if (g.chemg_last_get_font === undefined) {
    g.chemg_last_get_font = '';
  }
  if (fontKey !== g.chemg_last_get_font) {
    g.chemg_last_get_font = fontKey;
  }
  if (!(g.font_map instanceof Map) || g.font_map.size === 0) {
    populateLocaleMaps(g, g.lang || 'en');
  }
  const mapped = mapLookup(g.font_map, fontKey);
  if (mapped !== undefined) return mapped;
  return fontKey;
}

/**
 * GML scr_84_get_sprite(sprite_key)
 */
export function scr_84_get_sprite(spriteKey) {
  const g = getLangGlobals();
  if (!(g.chemg_sprite_map instanceof Map) || g.chemg_sprite_map.size === 0) {
    populateLocaleMaps(g, g.lang || 'en');
  }
  const mapped = mapLookup(g.chemg_sprite_map, spriteKey);
  if (mapped !== undefined) return mapped;
  return spriteKey;
}

/**
 * GML scr_84_get_sound(sound_key)
 */
export function scr_84_get_sound(soundKey) {
  const g = getLangGlobals();
  const mapped = mapLookup(g.chemg_sound_map, soundKey);
  if (mapped !== undefined) return mapped;
  return soundKey;
}

/**
 * GML scr_84_set_draw_font(font_key) or scr_84_set_draw_font(renderer, font_key)
 */
export function scr_84_set_draw_font(rendererOrFontKey, maybeFontKey = undefined) {
  const g = getLangGlobals();
  let renderer = getLangRenderer();
  let fontKey = rendererOrFontKey;
  if (maybeFontKey !== undefined) {
    renderer = rendererOrFontKey;
    fontKey = maybeFontKey;
  }
  g.chemg_font = fontKey;
  const resolvedFont = scr_84_get_font(fontKey);
  if (renderer && typeof renderer.draw_set_font === 'function') {
    renderer.draw_set_font(resolvedFont);
  }
  return resolvedFont;
}

/**
 * GML scr_getmsgno(instances)
 */
export function scr_getmsgno(instances = null) {
  if (instances && typeof instances.instance_find === 'function') {
    const writer = instances.instance_find('obj_writer', 0);
    if (writer) return writer.msgno;
  }
  return getLangGlobals().msgno ?? 0;
}

/**
 * GML scr_ascii_input_names()
 */
export function scr_ascii_input_names(globalObj = null) {
  const g = globalObj || getLangGlobals();
  if (!Array.isArray(g.asc_def)) {
    g.asc_def = [];
  }
  const a = g.asc_def;
  a[8] = stringsetloc('Backspace', 'scr_ascii_input_names_slash_scr_ascii_input_names_gml_5_0');
  a[9] = stringsetloc('Tab', 'scr_ascii_input_names_slash_scr_ascii_input_names_gml_6_0');
  a[12] = stringsetloc('Numpad 5 (nmlk off)', 'scr_ascii_input_names_slash_scr_ascii_input_names_gml_7_0');
  a[13] = stringsetloc('Enter', 'scr_ascii_input_names_slash_scr_ascii_input_names_gml_8_0');
  a[16] = stringsetloc('Shift', 'scr_ascii_input_names_slash_scr_ascii_input_names_gml_107_0');
  a[17] = stringsetloc('Control', 'scr_ascii_input_names_slash_scr_ascii_input_names_gml_108_0');
  a[18] = stringsetloc('Alt', 'scr_ascii_input_names_slash_scr_ascii_input_names_gml_109_0');
  a[19] = stringsetloc('Pause', 'scr_ascii_input_names_slash_scr_ascii_input_names_gml_9_0');
  a[20] = stringsetloc('Caps lock', 'scr_ascii_input_names_slash_scr_ascii_input_names_gml_10_0');
  a[27] = stringsetloc('Escape', 'scr_ascii_input_names_slash_scr_ascii_input_names_gml_11_0');
  a[32] = stringsetloc('Space', 'scr_ascii_input_names_slash_scr_ascii_input_names_gml_12_0');
  a[33] = stringsetloc('Page up', 'scr_ascii_input_names_slash_scr_ascii_input_names_gml_13_0');
  a[34] = stringsetloc('Page down', 'scr_ascii_input_names_slash_scr_ascii_input_names_gml_14_0');
  a[35] = stringsetloc('End', 'scr_ascii_input_names_slash_scr_ascii_input_names_gml_15_0');
  a[36] = stringsetloc('Home', 'scr_ascii_input_names_slash_scr_ascii_input_names_gml_16_0');
  a[37] = stringsetloc('Left', 'scr_ascii_input_names_slash_scr_ascii_input_names_gml_17_0');
  a[38] = stringsetloc('Up', 'scr_ascii_input_names_slash_scr_ascii_input_names_gml_18_0');
  a[39] = stringsetloc('Right', 'scr_ascii_input_names_slash_scr_ascii_input_names_gml_19_0');
  a[40] = stringsetloc('Down', 'scr_ascii_input_names_slash_scr_ascii_input_names_gml_20_0');
  a[45] = stringsetloc('Insert', 'scr_ascii_input_names_slash_scr_ascii_input_names_gml_21_0');
  a[46] = stringsetloc('Delete', 'scr_ascii_input_names_slash_scr_ascii_input_names_gml_22_0');
  for (let c = 48; c <= 57; c++) a[c] = String.fromCharCode(c);
  for (let c = 65; c <= 90; c++) a[c] = String.fromCharCode(c);
  a[91] = stringsetloc('Windows', 'scr_ascii_input_names_slash_scr_ascii_input_names_gml_59_0');
  a[96] = stringsetloc('Numpad 0', 'scr_ascii_input_names_slash_scr_ascii_input_names_gml_60_0');
  a[97] = stringsetloc('Numpad 1', 'scr_ascii_input_names_slash_scr_ascii_input_names_gml_61_0');
  a[98] = stringsetloc('Numpad 2', 'scr_ascii_input_names_slash_scr_ascii_input_names_gml_62_0');
  a[99] = stringsetloc('Numpad 3', 'scr_ascii_input_names_slash_scr_ascii_input_names_gml_63_0');
  a[100] = stringsetloc('Numpad 4', 'scr_ascii_input_names_slash_scr_ascii_input_names_gml_64_0');
  a[101] = stringsetloc('Numpad 5', 'scr_ascii_input_names_slash_scr_ascii_input_names_gml_65_0');
  a[102] = stringsetloc('Numpad 6', 'scr_ascii_input_names_slash_scr_ascii_input_names_gml_66_0');
  a[103] = stringsetloc('Numpad 7', 'scr_ascii_input_names_slash_scr_ascii_input_names_gml_67_0');
  a[104] = stringsetloc('Numpad 8', 'scr_ascii_input_names_slash_scr_ascii_input_names_gml_68_0');
  a[105] = stringsetloc('Numpad 9', 'scr_ascii_input_names_slash_scr_ascii_input_names_gml_69_0');
  a[106] = stringsetloc('Numpad *', 'scr_ascii_input_names_slash_scr_ascii_input_names_gml_70_0');
  a[107] = stringsetloc('Numpad +', 'scr_ascii_input_names_slash_scr_ascii_input_names_gml_71_0');
  a[109] = stringsetloc('Numpad -', 'scr_ascii_input_names_slash_scr_ascii_input_names_gml_72_0');
  a[110] = stringsetloc('Numpad .', 'scr_ascii_input_names_slash_scr_ascii_input_names_gml_73_0');
  a[111] = stringsetloc('Numpad /', 'scr_ascii_input_names_slash_scr_ascii_input_names_gml_74_0');
  for (let i = 1; i <= 12; i++) a[111 + i] = `F${i}`;
  a[144] = stringsetloc('Num Lock', 'scr_ascii_input_names_slash_scr_ascii_input_names_gml_87_0');
  a[145] = stringsetloc('Scroll Lock', 'scr_ascii_input_names_slash_scr_ascii_input_names_gml_88_0');
  a[160] = stringsetloc('Shift (left)', 'scr_ascii_input_names_slash_scr_ascii_input_names_gml_89_0');
  a[161] = stringsetloc('Shift (right)', 'scr_ascii_input_names_slash_scr_ascii_input_names_gml_90_0');
  a[162] = stringsetloc('Ctrl (left)', 'scr_ascii_input_names_slash_scr_ascii_input_names_gml_91_0');
  a[163] = stringsetloc('Ctrl (right)', 'scr_ascii_input_names_slash_scr_ascii_input_names_gml_92_0');
  a[164] = stringsetloc('Alt (left)', 'scr_ascii_input_names_slash_scr_ascii_input_names_gml_93_0');
  a[165] = stringsetloc('Alt (right)', 'scr_ascii_input_names_slash_scr_ascii_input_names_gml_94_0');
  a[186] = ';';
  a[187] = '=';
  a[188] = ',';
  a[189] = '-';
  a[190] = '.';
  a[191] = '?';
  a[192] = '~';
  a[219] = '[';
  a[220] = '\\';
  a[221] = ']';
  a[222] = "'";
  return a;
}

registerLangHooks({
  stringsetloc,
  scr_84_init_localization,
});
