/**
 * Deltarune Chapter 2 input & control wrapper scripts.
 * 1:1 port of gml_GlobalScript_scr_controls_default.gml,
 * gml_Object_obj_time_Step_1.gml input polling,
 * gml_GlobalScript_scr_ascii_input_names.gml,
 * and left/right/up/down/button1/button2/button3 (_h/_p/_r).
 */

import {
  vk_nokey,
  vk_anykey,
  vk_backspace,
  vk_tab,
  vk_enter,
  vk_return,
  vk_shift,
  vk_control,
  vk_alt,
  vk_pause,
  vk_escape,
  vk_space,
  vk_pageup,
  vk_pagedown,
  vk_end,
  vk_home,
  vk_left,
  vk_up,
  vk_right,
  vk_down,
  vk_insert,
  vk_delete,
  vk_f1,
  vk_f2,
  vk_f3,
  vk_f4,
  vk_f5,
  vk_f6,
  vk_f7,
  vk_f8,
  vk_f9,
  vk_f10,
  vk_f11,
  vk_f12,
  vk_lshift,
  vk_rshift,
  vk_lcontrol,
  vk_rcontrol,
  vk_lalt,
  vk_ralt,
  ord,
} from '../../engine/Input.js';
import { global, getRuntimeRefs } from '../globals.js';

export {
  vk_nokey,
  vk_anykey,
  vk_backspace,
  vk_tab,
  vk_enter,
  vk_return,
  vk_shift,
  vk_control,
  vk_alt,
  vk_pause,
  vk_escape,
  vk_space,
  vk_pageup,
  vk_pagedown,
  vk_end,
  vk_home,
  vk_left,
  vk_up,
  vk_right,
  vk_down,
  vk_insert,
  vk_delete,
  vk_f1,
  vk_f2,
  vk_f3,
  vk_f4,
  vk_f5,
  vk_f6,
  vk_f7,
  vk_f8,
  vk_f9,
  vk_f10,
  vk_f11,
  vk_f12,
  vk_lshift,
  vk_rshift,
  vk_lcontrol,
  vk_rcontrol,
  vk_lalt,
  vk_ralt,
  ord,
};

let _lastSyncedStep = -1;

function _getInput() {
  return getRuntimeRefs().input || null;
}

export function scr_ascii_input_names(stringsetlocFn = null) {
  const loc = typeof stringsetlocFn === 'function' ? stringsetlocFn : (s) => s;
  global.asc_def = [];
  global.asc_def[8] = loc('Backspace', 'scr_ascii_input_names_slash_scr_ascii_input_names_gml_5_0');
  global.asc_def[9] = loc('Tab', 'scr_ascii_input_names_slash_scr_ascii_input_names_gml_6_0');
  global.asc_def[12] = loc('Numpad 5 (nmlk off)', 'scr_ascii_input_names_slash_scr_ascii_input_names_gml_7_0');
  global.asc_def[13] = loc('Enter', 'scr_ascii_input_names_slash_scr_ascii_input_names_gml_8_0');
  global.asc_def[19] = loc('Pause', 'scr_ascii_input_names_slash_scr_ascii_input_names_gml_9_0');
  global.asc_def[20] = loc('Caps lock', 'scr_ascii_input_names_slash_scr_ascii_input_names_gml_10_0');
  global.asc_def[27] = loc('Escape', 'scr_ascii_input_names_slash_scr_ascii_input_names_gml_11_0');
  global.asc_def[32] = loc('Space', 'scr_ascii_input_names_slash_scr_ascii_input_names_gml_12_0');
  global.asc_def[33] = loc('Page up', 'scr_ascii_input_names_slash_scr_ascii_input_names_gml_13_0');
  global.asc_def[34] = loc('Page down', 'scr_ascii_input_names_slash_scr_ascii_input_names_gml_14_0');
  global.asc_def[35] = loc('End', 'scr_ascii_input_names_slash_scr_ascii_input_names_gml_15_0');
  global.asc_def[36] = loc('Home', 'scr_ascii_input_names_slash_scr_ascii_input_names_gml_16_0');
  global.asc_def[37] = loc('Left', 'scr_ascii_input_names_slash_scr_ascii_input_names_gml_17_0');
  global.asc_def[38] = loc('Up', 'scr_ascii_input_names_slash_scr_ascii_input_names_gml_18_0');
  global.asc_def[39] = loc('Right', 'scr_ascii_input_names_slash_scr_ascii_input_names_gml_19_0');
  global.asc_def[40] = loc('Down', 'scr_ascii_input_names_slash_scr_ascii_input_names_gml_20_0');
  global.asc_def[45] = loc('Insert', 'scr_ascii_input_names_slash_scr_ascii_input_names_gml_21_0');
  global.asc_def[46] = loc('Delete', 'scr_ascii_input_names_slash_scr_ascii_input_names_gml_22_0');
  for (let d = 0; d <= 9; d++) global.asc_def[48 + d] = String(d);
  for (let c = 65; c <= 90; c++) global.asc_def[c] = String.fromCharCode(c);
  global.asc_def[91] = loc('Windows', 'scr_ascii_input_names_slash_scr_ascii_input_names_gml_59_0');
  for (let d = 0; d <= 9; d++) {
    global.asc_def[96 + d] = loc(`Numpad ${d}`, `scr_ascii_input_names_slash_scr_ascii_input_names_gml_${60 + d}_0`);
  }
  global.asc_def[106] = loc('Numpad *', 'scr_ascii_input_names_slash_scr_ascii_input_names_gml_70_0');
  global.asc_def[107] = loc('Numpad +', 'scr_ascii_input_names_slash_scr_ascii_input_names_gml_71_0');
  global.asc_def[109] = loc('Numpad -', 'scr_ascii_input_names_slash_scr_ascii_input_names_gml_72_0');
  global.asc_def[110] = loc('Numpad .', 'scr_ascii_input_names_slash_scr_ascii_input_names_gml_73_0');
  global.asc_def[111] = loc('Numpad /', 'scr_ascii_input_names_slash_scr_ascii_input_names_gml_74_0');
  for (let f = 1; f <= 12; f++) global.asc_def[111 + f] = `F${f}`;
  global.asc_def[144] = loc('Num Lock', 'scr_ascii_input_names_slash_scr_ascii_input_names_gml_87_0');
  global.asc_def[145] = loc('Scroll Lock', 'scr_ascii_input_names_slash_scr_ascii_input_names_gml_88_0');
  global.asc_def[160] = loc('Shift (left)', 'scr_ascii_input_names_slash_scr_ascii_input_names_gml_89_0');
  global.asc_def[161] = loc('Shift (right)', 'scr_ascii_input_names_slash_scr_ascii_input_names_gml_90_0');
  global.asc_def[162] = loc('Ctrl (left)', 'scr_ascii_input_names_slash_scr_ascii_input_names_gml_91_0');
  global.asc_def[163] = loc('Ctrl (right)', 'scr_ascii_input_names_slash_scr_ascii_input_names_gml_92_0');
  global.asc_def[164] = loc('Alt (left)', 'scr_ascii_input_names_slash_scr_ascii_input_names_gml_93_0');
  global.asc_def[165] = loc('Alt (right)', 'scr_ascii_input_names_slash_scr_ascii_input_names_gml_94_0');
  global.asc_def[186] = ';';
  global.asc_def[187] = '=';
  global.asc_def[188] = ',';
  global.asc_def[189] = '-';
  global.asc_def[190] = '.';
  global.asc_def[191] = '?';
  global.asc_def[192] = '~';
  global.asc_def[219] = '[';
  global.asc_def[220] = '\\';
  global.asc_def[221] = ']';
  global.asc_def[222] = "'";
  global.asc_def[16] = loc('Shift', 'scr_ascii_input_names_slash_scr_ascii_input_names_gml_107_0');
  global.asc_def[17] = loc('Control', 'scr_ascii_input_names_slash_scr_ascii_input_names_gml_108_0');
  global.asc_def[18] = loc('Alt', 'scr_ascii_input_names_slash_scr_ascii_input_names_gml_109_0');
}

export function scr_controls_default() {
  global.button0 = 0;
  global.button1 = 1;
  global.button2 = 2;
  global.default_button0 = global.button0;
  global.default_button1 = global.button1;
  global.default_button2 = global.button2;

  global.input_k[0] = vk_down;
  global.input_k[1] = vk_right;
  global.input_k[2] = vk_up;
  global.input_k[3] = vk_left;
  global.input_k[4] = ord('Z');
  global.input_k[5] = ord('X');
  global.input_k[6] = ord('C');
  global.input_k[7] = vk_enter;
  global.input_k[8] = vk_shift;
  global.input_k[9] = vk_control;

  global.input_g = new Array(10).fill(999);
}

/**
 * Syncs global.input_held / global.input_pressed / global.input_released from Input.js
 * exactly like obj_time_Step_1.gml (plus Input virtual control fallback).
 */
export function scr_controls(inputOverride = null) {
  const refs = getRuntimeRefs();
  const input = inputOverride || refs.input;
  if (!input) return;

  for (let i = 0; i < 10; i++) {
    const key = global.input_k[i];
    global.input_held[i] = input.keyboard_check(key) ? 1 : 0;
    global.input_pressed[i] = input.keyboard_check_pressed(key) ? 1 : 0;
    global.input_released[i] = input.keyboard_check_released(key) ? 1 : 0;
  }

  _lastSyncedStep = refs.gameLoop ? refs.gameLoop.stepCount : _lastSyncedStep;
}

function _ensureSynced() {
  const refs = getRuntimeRefs();
  if (!refs.input) return;
  const currentStep = refs.gameLoop ? refs.gameLoop.stepCount : -1;
  if (currentStep === -1 || currentStep !== _lastSyncedStep) {
    scr_controls(refs.input);
  }
}

export function down_h() {
  _ensureSynced();
  return global.input_held[0] ? 1 : 0;
}

export function down_p() {
  _ensureSynced();
  return global.input_pressed[0] ? 1 : 0;
}

export function down_r() {
  _ensureSynced();
  return global.input_released[0] ? 1 : 0;
}

export function right_h() {
  _ensureSynced();
  return global.input_held[1] ? 1 : 0;
}

export function right_p() {
  _ensureSynced();
  return global.input_pressed[1] ? 1 : 0;
}

export function right_r() {
  _ensureSynced();
  return global.input_released[1] ? 1 : 0;
}

export function up_h() {
  _ensureSynced();
  return global.input_held[2] ? 1 : 0;
}

export function up_p() {
  _ensureSynced();
  return global.input_pressed[2] ? 1 : 0;
}

export function up_r() {
  _ensureSynced();
  return global.input_released[2] ? 1 : 0;
}

export function left_h() {
  _ensureSynced();
  return global.input_held[3] ? 1 : 0;
}

export function left_p() {
  _ensureSynced();
  return global.input_pressed[3] ? 1 : 0;
}

export function left_r() {
  _ensureSynced();
  return global.input_released[3] ? 1 : 0;
}

export function button1_h() {
  _ensureSynced();
  if (global.input_held[4]) return 1;
  if (global.input_held[7]) return 1;
  return 0;
}

export function button1_p() {
  _ensureSynced();
  if (global.input_pressed[4]) return 1;
  if (global.input_pressed[7]) return 1;
  return 0;
}

export function button1_r() {
  _ensureSynced();
  if (global.input_released[4]) return 1;
  if (global.input_released[7]) return 1;
  return 0;
}

export function button2_h() {
  _ensureSynced();
  if (global.input_held[5]) return 1;
  if (global.input_held[8]) return 1;
  return 0;
}

export function button2_p() {
  _ensureSynced();
  if (global.input_pressed[5]) return 1;
  if (global.input_pressed[8]) return 1;
  return 0;
}

export function button2_r() {
  _ensureSynced();
  if (global.input_released[5]) return 1;
  if (global.input_released[8]) return 1;
  return 0;
}

export function button3_h() {
  _ensureSynced();
  if (global.input_held[6]) return 1;
  if (global.input_held[9]) return 1;
  return 0;
}

export function button3_p() {
  _ensureSynced();
  if (global.input_pressed[6]) return 1;
  if (global.input_pressed[9]) return 1;
  return 0;
}

export function button3_r() {
  _ensureSynced();
  if (global.input_released[6]) return 1;
  if (global.input_released[9]) return 1;
  return 0;
}

export function keyboard_check(key) {
  const input = _getInput();
  return input ? input.keyboard_check(key) : false;
}

export function keyboard_check_pressed(key) {
  const input = _getInput();
  return input ? input.keyboard_check_pressed(key) : false;
}

export function keyboard_check_released(key) {
  const input = _getInput();
  return input ? input.keyboard_check_released(key) : false;
}

export function keyboard_clear(key) {
  const input = _getInput();
  if (input) input.keyboard_clear(key);
}

// Initialize ASCII input names table
scr_ascii_input_names();
