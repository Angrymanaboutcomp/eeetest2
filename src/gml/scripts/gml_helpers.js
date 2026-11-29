/**
 * Shared GameMaker GML utility functions for Deltarune Chapter 2 ports.
 * Bridges GML global functions (camera, instances, audio, drawing, math, strings, party)
 * to src/engine/* and src/gml/globals.js.
 */

import { noone } from '../../engine/Instance.js';
import {
  c_aqua,
  c_black,
  c_blue,
  c_dkgray,
  c_dkgrey,
  c_fuchsia,
  c_gray,
  c_grey,
  c_green,
  c_lime,
  c_ltgray,
  c_ltgrey,
  c_maroon,
  c_navy,
  c_olive,
  c_orange,
  c_purple,
  c_red,
  c_silver,
  c_teal,
  c_white,
  c_yellow,
  fa_left,
  fa_center,
  fa_right,
  fa_top,
  fa_middle,
  fa_bottom,
  make_color_rgb,
  color_get_red,
  color_get_green,
  color_get_blue,
  merge_color,
} from '../../engine/Renderer.js';
import { global, getRuntimeRefs } from '../globals.js';

export {
  noone,
  c_aqua,
  c_black,
  c_blue,
  c_dkgray,
  c_dkgrey,
  c_fuchsia,
  c_gray,
  c_grey,
  c_green,
  c_lime,
  c_ltgray,
  c_ltgrey,
  c_maroon,
  c_navy,
  c_olive,
  c_orange,
  c_purple,
  c_red,
  c_silver,
  c_teal,
  c_white,
  c_yellow,
  fa_left,
  fa_center,
  fa_right,
  fa_top,
  fa_middle,
  fa_bottom,
  make_color_rgb,
  color_get_red,
  color_get_green,
  color_get_blue,
  merge_color,
};

export const e__VW = Object.freeze({
  XView: 0,
  YView: 1,
  WView: 2,
  HView: 3,
  Angle: 4,
  HBorder: 5,
  VBorder: 6,
  HSpeed: 7,
  VSpeed: 8,
  Object: 9,
  Visible: 10,
  XPort: 11,
  YPort: 12,
  WPort: 13,
  HPort: 14,
  Camera: 15,
  SurfaceID: 16,
});

// --- Camera & Room helpers ---

export function camerax() {
  const rm = getRuntimeRefs().roomManager;
  return rm ? rm.camera_get_view_x() : 0;
}

export function cameray() {
  const rm = getRuntimeRefs().roomManager;
  return rm ? rm.camera_get_view_y() : 0;
}

export function camerawidth() {
  const rm = getRuntimeRefs().roomManager;
  return rm ? rm.camera_get_view_width() : (global.darkzone === 1 ? 640 : 320);
}

export function cameraheight() {
  const rm = getRuntimeRefs().roomManager;
  return rm ? rm.camera_get_view_height() : (global.darkzone === 1 ? 480 : 240);
}

export function cameraw() {
  return camerawidth();
}

export function camerah() {
  return cameraheight();
}

export function camerax_set(x) {
  const rm = getRuntimeRefs().roomManager;
  if (rm) rm.camera_set_view_pos(x, rm.camera_get_view_y());
}

export function cameray_set(y) {
  const rm = getRuntimeRefs().roomManager;
  if (rm) rm.camera_set_view_pos(rm.camera_get_view_x(), y);
}

export function __view_get(prop, _viewIndex = 0) {
  const rm = getRuntimeRefs().roomManager;
  if (!rm) {
    if (prop === e__VW.WView) return global.darkzone === 1 ? 640 : 320;
    if (prop === e__VW.HView) return global.darkzone === 1 ? 480 : 240;
    return 0;
  }
  switch (prop) {
    case e__VW.XView: return rm.camera_get_view_x();
    case e__VW.YView: return rm.camera_get_view_y();
    case e__VW.WView: return rm.camera_get_view_width();
    case e__VW.HView: return rm.camera_get_view_height();
    case e__VW.WPort: return 640;
    case e__VW.HPort: return 480;
    case e__VW.Object: return rm.camera.followTarget || -4;
    default: return 0;
  }
}

export function __view_set(prop, _viewIndex, val) {
  const rm = getRuntimeRefs().roomManager;
  if (!rm) return;
  switch (prop) {
    case e__VW.XView:
      rm.camera_set_view_pos(val, rm.camera_get_view_y());
      break;
    case e__VW.YView:
      rm.camera_set_view_pos(rm.camera_get_view_x(), val);
      break;
    case e__VW.WView:
      rm.camera.width = Number(val) || rm.camera.width;
      break;
    case e__VW.HView:
      rm.camera.height = Number(val) || rm.camera.height;
      break;
    case e__VW.Object:
      rm.camera.followTarget = (val === -4 || val === noone) ? null : val;
      break;
    default:
      break;
  }
}

export function getRoomWidth() {
  const rm = getRuntimeRefs().roomManager;
  return rm ? rm.room_width : 640;
}

export function getRoomHeight() {
  const rm = getRuntimeRefs().roomManager;
  return rm ? rm.room_height : 480;
}

export function room_goto(name, options = {}) {
  const rm = getRuntimeRefs().roomManager;
  if (rm) rm.room_goto(name, options);
}

export function room_restart(options = {}) {
  const rm = getRuntimeRefs().roomManager;
  if (rm) rm.room_restart(options);
}

export function display_get_gui_width() {
  const r = getRuntimeRefs().renderer;
  return r && typeof r.display_get_gui_width === 'function' ? r.display_get_gui_width() : 640;
}

export function display_get_gui_height() {
  const r = getRuntimeRefs().renderer;
  return r && typeof r.display_get_gui_height === 'function' ? r.display_get_gui_height() : 480;
}

export function window_get_fullscreen() {
  if (typeof document === 'undefined') return false;
  return Boolean(document.fullscreenElement);
}

export function window_set_fullscreen(fullscreen) {
  if (typeof document === 'undefined') return;
  if (fullscreen) {
    const el = getRuntimeRefs().renderer?.canvas || document.documentElement;
    if (el && typeof el.requestFullscreen === 'function' && !document.fullscreenElement) {
      el.requestFullscreen().catch(() => {});
    }
  } else if (document.fullscreenElement && typeof document.exitFullscreen === 'function') {
    document.exitFullscreen().catch(() => {});
  }
}

// --- Instance helpers ---

export function instance_create(x, y, target, props = null) {
  const im = getRuntimeRefs().instances;
  return im ? im.instance_create(x, y, target, props) : null;
}

export function instance_create_depth(x, y, depth, target, props = null) {
  const im = getRuntimeRefs().instances;
  return im ? im.instance_create_depth(x, y, depth, target, props) : null;
}

export function instance_destroy(target) {
  const im = getRuntimeRefs().instances;
  if (im && target) im.instance_destroy(target);
}

export function instance_exists(target) {
  if (!target || typeof target === 'number') return false;
  const im = getRuntimeRefs().instances;
  return im ? im.instance_exists(target) : false;
}

export function i_ex(target) {
  return instance_exists(target);
}

export function instance_find(target, n = 0) {
  const im = getRuntimeRefs().instances;
  return im ? im.instance_find(target, n) : noone;
}

export function instance_number(target) {
  const im = getRuntimeRefs().instances;
  return im ? im.instance_number(target) : 0;
}

export function withInstances(target, callback) {
  const im = getRuntimeRefs().instances;
  if (im) im.withInstances(target, callback);
}

export function place_meeting(selfInst, x, y, target) {
  const im = getRuntimeRefs().instances;
  return im ? im.place_meeting(selfInst, x, y, target) : false;
}

export function instance_place(selfInst, x, y, target) {
  const im = getRuntimeRefs().instances;
  return im ? im.instance_place(selfInst, x, y, target) : noone;
}

export function collision_rectangle(x1, y1, x2, y2, target, prec = false, notme = true, selfInst = null) {
  const im = getRuntimeRefs().instances;
  return im ? im.collision_rectangle(x1, y1, x2, y2, target, prec, notme, selfInst) : noone;
}

// --- Audio helpers ---

export function snd_play(name) {
  if (!name || name === 'snd_nosound') return null;
  const audio = getRuntimeRefs().audio;
  return audio ? audio.snd_play(name) : null;
}

export function snd_play_x(name, volume = 1, pitch = 1) {
  if (!name || name === 'snd_nosound') return null;
  const audio = getRuntimeRefs().audio;
  return audio ? audio.snd_play_x(name, volume, pitch) : null;
}

export function snd_loop(name, volume = 1, pitch = 1) {
  if (!name || name === 'snd_nosound') return null;
  const audio = getRuntimeRefs().audio;
  return audio ? audio.snd_loop(name, volume, pitch) : null;
}

export function snd_stop(nameOrHandle) {
  const audio = getRuntimeRefs().audio;
  if (audio) audio.snd_stop(nameOrHandle);
}

export function snd_stop_all() {
  const audio = getRuntimeRefs().audio;
  if (audio) audio.snd_stop_all();
}

export function snd_free_all() {
  snd_stop_all();
}

export function snd_is_playing(nameOrHandle) {
  const audio = getRuntimeRefs().audio;
  return audio ? audio.snd_is_playing(nameOrHandle) : false;
}

export function snd_pitch(handle, pitch) {
  const audio = getRuntimeRefs().audio;
  if (audio) audio.snd_pitch(handle, pitch);
}

export function snd_volume(handle, vol, timeMs = 0) {
  const audio = getRuntimeRefs().audio;
  if (audio) audio.snd_volume(handle, vol, timeMs);
}

export function audio_set_master_gain(_listener, vol) {
  const audio = getRuntimeRefs().audio;
  if (audio) audio.setMasterVolume(vol);
}

// --- Renderer / Draw helpers ---

export function draw_set_color(c) {
  const r = getRuntimeRefs().renderer;
  if (r) r.draw_set_color(c);
}

export function draw_set_colour(c) {
  draw_set_color(c);
}

export function draw_get_color() {
  const r = getRuntimeRefs().renderer;
  return r ? r.draw_get_color() : c_white;
}

export function draw_get_colour() {
  return draw_get_color();
}

export function draw_set_alpha(a) {
  const r = getRuntimeRefs().renderer;
  if (r) r.draw_set_alpha(a);
}

export function draw_get_alpha() {
  const r = getRuntimeRefs().renderer;
  return r ? r.draw_get_alpha() : 1;
}

export function draw_set_font(fontName) {
  const r = getRuntimeRefs().renderer;
  if (r) r.draw_set_font(fontName);
}

export function draw_get_font() {
  const r = getRuntimeRefs().renderer;
  return r ? r.draw_get_font() : null;
}

export function draw_set_halign(align) {
  const r = getRuntimeRefs().renderer;
  if (r) r.draw_set_halign(align);
}

export function draw_get_halign() {
  const r = getRuntimeRefs().renderer;
  return r ? r.draw_get_halign() : fa_left;
}

export function draw_set_valign(align) {
  const r = getRuntimeRefs().renderer;
  if (r) r.draw_set_valign(align);
}

export function draw_get_valign() {
  const r = getRuntimeRefs().renderer;
  return r ? r.draw_get_valign() : fa_top;
}

export function draw_sprite(sprite, subimg, x, y) {
  const r = getRuntimeRefs().renderer;
  if (r) r.draw_sprite(sprite, subimg, x, y);
}

export function draw_sprite_ext(sprite, subimg, x, y, xscale = 1, yscale = 1, rot = 0, color = c_white, alpha = 1) {
  const r = getRuntimeRefs().renderer;
  if (r) r.draw_sprite_ext(sprite, subimg, x, y, xscale, yscale, rot, color, alpha);
}

export function draw_sprite_part_ext(sprite, subimg, left, top, width, height, x, y, xscale = 1, yscale = 1, color = c_white, alpha = 1) {
  const r = getRuntimeRefs().renderer;
  if (r) r.draw_sprite_part_ext(sprite, subimg, left, top, width, height, x, y, xscale, yscale, color, alpha);
}

export function draw_sprite_stretched(sprite, subimg, x, y, w, h) {
  const r = getRuntimeRefs().renderer;
  if (r && typeof r.draw_sprite_stretched === 'function') {
    r.draw_sprite_stretched(sprite, subimg, x, y, w, h);
  }
}

export function draw_sprite_stretched_ext(sprite, subimg, x, y, w, h, color = c_white, alpha = 1) {
  const r = getRuntimeRefs().renderer;
  if (r && typeof r.draw_sprite_stretched_ext === 'function') {
    r.draw_sprite_stretched_ext(sprite, subimg, x, y, w, h, color, alpha);
  }
}

export function draw_rectangle(x1, y1, x2, y2, outline = false) {
  const r = getRuntimeRefs().renderer;
  if (r) r.draw_rectangle(x1, y1, x2, y2, outline);
}

export function draw_line(x1, y1, x2, y2) {
  const r = getRuntimeRefs().renderer;
  if (r) r.draw_line(x1, y1, x2, y2);
}

export function draw_line_width(x1, y1, x2, y2, w = 1) {
  const r = getRuntimeRefs().renderer;
  if (r) r.draw_line_width(x1, y1, x2, y2, w);
}

export function draw_circle(x, y, rad, outline = false) {
  const r = getRuntimeRefs().renderer;
  if (r) r.draw_circle(x, y, rad, outline);
}

export function draw_text(x, y, text) {
  const r = getRuntimeRefs().renderer;
  if (r) r.draw_text(x, y, text);
}

export function draw_text_color(x, y, text, c1, c2, c3, c4, alpha) {
  const r = getRuntimeRefs().renderer;
  if (r) r.draw_text_color(x, y, text, c1, c2, c3, c4, alpha);
}

export function draw_text_ext(x, y, text, sep = -1, w = -1) {
  const r = getRuntimeRefs().renderer;
  if (r) r.draw_text_ext(x, y, text, sep, w);
}

export function draw_text_transformed(x, y, text, xscale = 1, yscale = 1, angle = 0) {
  const r = getRuntimeRefs().renderer;
  if (r) r.draw_text_transformed(x, y, text, xscale, yscale, angle);
}

export function draw_text_ext_transformed(x, y, text, sep = -1, w = -1, xscale = 1, yscale = 1, angle = 0) {
  const r = getRuntimeRefs().renderer;
  if (r) r.draw_text_ext_transformed(x, y, text, sep, w, xscale, yscale, angle);
}

export function string_width(text) {
  const r = getRuntimeRefs().renderer;
  return r ? r.string_width(text) : String(text ?? '').length * 8;
}

export function string_height(text) {
  const r = getRuntimeRefs().renderer;
  return r ? r.string_height(text) : 16;
}

/**
 * Converts #RRGGBB hex literal/number to GM 24-bit BGR integer (0xBBGGRR).
 */
export function hexcolor(rrggbb) {
  if (typeof rrggbb === 'string') {
    const clean = rrggbb.replace(/^#/, '');
    const n = parseInt(clean, 16) || 0;
    const r = (n >> 16) & 0xFF;
    const g = (n >> 8) & 0xFF;
    const b = n & 0xFF;
    return make_color_rgb(r, g, b);
  }
  const n = Number(rrggbb) || 0;
  const r = (n >> 16) & 0xFF;
  const g = (n >> 8) & 0xFF;
  const b = n & 0xFF;
  return make_color_rgb(r, g, b);
}

// --- Asset & GML script helpers ---

export function scr_84_get_sprite(name) {
  if (global.chemg_sprite_map instanceof Map && global.chemg_sprite_map.has(name)) {
    return global.chemg_sprite_map.get(name);
  }
  return name;
}

export function scr_84_get_sound(name) {
  if (global.chemg_sound_map instanceof Map && global.chemg_sound_map.has(name)) {
    return global.chemg_sound_map.get(name);
  }
  return name;
}

export function scr_84_get_font(name) {
  if (global.font_map instanceof Map && global.font_map.has(name)) {
    return global.font_map.get(name);
  }
  if (typeof name === 'string' && !name.startsWith('fnt_')) {
    return `fnt_${name}`;
  }
  return name;
}

export function scr_84_set_draw_font(name) {
  draw_set_font(scr_84_get_font(name));
}

export function scr_havechar(arg0) {
  let checker = arg0;
  if (checker === 'susie' || checker === 'su' || checker === 's') checker = 2;
  if (checker === 'ralsei' || checker === 'ra' || checker === 'r') checker = 3;
  if (checker === 'noelle' || checker === 'no' || checker === 'n') checker = 4;
  let _rreturn = 0;
  if (global.char[0] === checker) _rreturn = 1;
  if (global.char[1] === checker) _rreturn = 1;
  if (global.char[2] === checker) _rreturn = 1;
  return _rreturn;
}

function _syncDarkControllerPartyVars() {
  withInstances('obj_darkcontroller', (dc) => {
    dc.chartotal = 0;
    dc.havechar = [0, 0, 0, 0];
    if (!Array.isArray(dc.charpos)) dc.charpos = [0, 0, 0, 0];
    for (let i = 0; i < 3; i += 1) {
      global.faceaction[i] = 0;
      if (global.char[i] !== 0) dc.chartotal += 1;
      if (global.char[i] === 1) {
        dc.havechar[0] = 1;
        dc.charpos[0] = i;
      }
      if (global.char[i] === 2) {
        dc.havechar[1] = 1;
        dc.charpos[1] = i;
      }
      if (global.char[i] === 3) {
        dc.havechar[2] = 1;
        dc.charpos[2] = i;
      }
      if (global.char[i] === 4) {
        dc.havechar[3] = 1;
        dc.charpos[3] = i;
      }
    }
  });
}

export function scr_getchar(arg0) {
  let getchar = 0;
  if (global.char[0] === 0) {
    global.char[0] = arg0;
    getchar = 1;
  }
  if (global.char[1] === 0 && getchar === 0) {
    global.char[1] = arg0;
    getchar = 1;
  }
  if (global.char[2] === 0 && getchar === 0) {
    global.char[2] = arg0;
    getchar = 1;
  }
  _syncDarkControllerPartyVars();
}

export function scr_losechar() {
  global.char[2] = 0;
  global.char[1] = 0;
  _syncDarkControllerPartyVars();
  global.submenu = 0;
  global.charselect = -1;
  for (let i = 0; i < 36; i += 1) {
    global.submenucoord[i] = 0;
  }
}

export function scr_depth(inst) {
  if (!inst) return 0;
  inst.depth = 100000 - ((inst.y * 10) + (inst.sprite_height * 10));
  return inst.depth;
}

export function scr_dark_marker(x, y, sprite) {
  const thismarker = instance_create(x, y, 'obj_marker');
  if (thismarker) {
    thismarker.sprite_index = sprite;
    thismarker.image_speed = 0;
    thismarker.image_xscale = 2;
    thismarker.image_yscale = 2;
  }
  return thismarker;
}

export function scr_interact(inst, interactor = null) {
  if (!inst) return;
  inst.myinteract = 1;
  if (typeof inst.onInteract === 'function') {
    inst.onInteract(interactor || instance_find('obj_mainchara', 0));
  } else if (typeof inst.event_user === 'function') {
    inst.event_user(0);
  }
}

export function scr_interact_object(inst, interactor = null) {
  scr_interact(inst, interactor);
}

export function scr_talk(messages = null, options = {}) {
  if (Array.isArray(messages)) {
    for (let i = 0; i < messages.length; i++) {
      global.msg[i] = messages[i];
    }
  } else if (typeof messages === 'string') {
    global.msg[0] = messages;
  }
  if (options.typer !== undefined) global.typer = options.typer;
  if (options.fc !== undefined) global.fc = options.fc;
  if (options.fe !== undefined) global.fe = options.fe;
  if (options.msc !== undefined) global.msc = options.msc;
  global.interact = options.interact !== undefined ? options.interact : 1;

  const dl = instance_create(0, 0, 'obj_dialoguer');
  if (dl && options.free !== undefined) {
    dl.free = options.free;
  }
  return dl;
}

export function scr_talkroom() {
  global.typer = 6;
  global.fc = 0;
  global.fe = 0;
  global.msg[0] = '* Your voice echoes aimlessly./%';
  return instance_create(0, 0, 'obj_dialoguer');
}

export function scr_closemenu() {
  global.menuno = -1;
  withInstances('obj_darkcontroller', (dc) => {
    dc.charcon = 0;
  });
}

export function scr_debug() {
  return global._debugMode ? 1 : 0;
}

export function scr_facing_letter_to_number(arg0) {
  if (arg0 === 'd') return 0;
  if (arg0 === 'r') return 1;
  if (arg0 === 'u') return 2;
  if (arg0 === 'l') return 3;
  return 0;
}

export function scr_get_cardinal_direction(arg0) {
  let _mycardinal = 'n';
  let _mydegree = Number(arg0) || 0;
  while (_mydegree > 360 || _mydegree < 0) {
    if (_mydegree > 360) _mydegree -= 360;
    if (_mydegree < 0) _mydegree += 360;
  }
  if (_mydegree >= 315 || _mydegree <= 45) _mycardinal = 'r';
  if (_mydegree >= 45 && _mydegree <= 135) _mycardinal = 'u';
  if (_mydegree >= 135 && _mydegree <= 225) _mycardinal = 'l';
  if (_mydegree >= 225 && _mydegree <= 315) _mycardinal = 'd';
  return _mycardinal;
}

// --- Math & GML builtins ---

export function clamp(val, minVal, maxVal) {
  return Math.max(minVal, Math.min(maxVal, val));
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function choose(...args) {
  if (args.length === 0) return undefined;
  return args[Math.floor(Math.random() * args.length)];
}

export function irandom(n) {
  const max = Math.floor(Number(n) || 0);
  if (max <= 0) return 0;
  return Math.floor(Math.random() * (max + 1));
}

export function irandom_range(minVal, maxVal) {
  const lo = Math.floor(Number(minVal) || 0);
  const hi = Math.floor(Number(maxVal) || 0);
  if (hi <= lo) return lo;
  return lo + Math.floor(Math.random() * (hi - lo + 1));
}

export function random(n) {
  return Math.random() * (Number(n) || 0);
}

export function point_direction(x1, y1, x2, y2) {
  const deg = (Math.atan2(y1 - y2, x2 - x1) * 180) / Math.PI;
  return ((deg % 360) + 360) % 360;
}

export function point_distance(x1, y1, x2, y2) {
  return Math.hypot(x2 - x1, y2 - y1);
}

export function lengthdir_x(len, dir) {
  return len * Math.cos((dir * Math.PI) / 180);
}

export function lengthdir_y(len, dir) {
  return -len * Math.sin((dir * Math.PI) / 180);
}

export const floor = Math.floor;
export const ceil = Math.ceil;
export const round = Math.round;
export const abs = Math.abs;
export const sign = Math.sign;
export const min = Math.min;
export const max = Math.max;
export const sin = Math.sin;
export const cos = Math.cos;

export function degtorad(deg) {
  return (deg * Math.PI) / 180;
}

export function radtodeg(rad) {
  return (rad * 180) / Math.PI;
}

export function array_length(arr) {
  return Array.isArray(arr) ? arr.length : 0;
}

export function array_length_1d(arr) {
  return array_length(arr);
}

export function is_real(val) {
  return typeof val === 'number' && !Number.isNaN(val);
}

export function is_string(val) {
  return typeof val === 'string';
}

export function is_undefined(val) {
  return val === undefined;
}

export function real(val) {
  const n = Number(val);
  return Number.isNaN(n) ? 0 : n;
}

export function string(val) {
  if (val === undefined || val === null) return '';
  return String(val);
}

export function chr(code) {
  return String.fromCharCode(Number(code) || 0);
}

// --- 1-indexed GML string functions ---

export function string_length(str) {
  return String(str ?? '').length;
}

export function string_char_at(str, index) {
  const s = String(str ?? '');
  if (s.length === 0) return '';
  const idx = Math.floor(Number(index) || 0);
  if (idx <= 1) return s.charAt(0);
  if (idx > s.length) return '';
  return s.charAt(idx - 1);
}

export function string_copy(str, index, count) {
  const s = String(str ?? '');
  const start = Math.max(0, Math.floor(Number(index) || 1) - 1);
  const len = Math.max(0, Math.floor(Number(count) || 0));
  return s.slice(start, start + len);
}

export function substr(str, start, length = undefined) {
  const s = String(str ?? '');
  const idx = Math.max(0, Math.floor(Number(start) || 1) - 1);
  if (length === undefined) return s.slice(idx);
  return s.slice(idx, idx + Math.max(0, Math.floor(Number(length) || 0)));
}

export function string_pos(substrVal, str) {
  const idx = String(str ?? '').indexOf(String(substrVal ?? ''));
  return idx === -1 ? 0 : idx + 1;
}

export function string_lower(str) {
  return String(str ?? '').toLowerCase();
}

export function string_upper(str) {
  return String(str ?? '').toUpperCase();
}

export function string_replace_all(str, target, replacement) {
  return String(str ?? '').split(String(target ?? '')).join(String(replacement ?? ''));
}

export function string_hash_to_newline(str) {
  const s = String(str ?? '');
  let out = '';
  for (let i = 0; i < s.length; i++) {
    if (s[i] === '\\' && s[i + 1] === '#') {
      out += '#';
      i += 1;
    } else if (s[i] === '#') {
      out += '\n';
    } else {
      out += s[i];
    }
  }
  return out;
}
