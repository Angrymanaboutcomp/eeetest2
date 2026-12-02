/**
 * Dark World Menu Controller (`obj_darkcontroller`).
 * 1:1 port of Deltarune Chapter 2 `obj_darkcontroller` (Create, Alarm_0, Step, Draw).
 * Handles C-key Dark World menu: ITEM (USE/TOSS/KEY), EQUIP (WEAPON/ARMOR 1/ARMOR 2 + stat diffs),
 * POWER (party stats, spells, descriptions, overworld spell hook), and CONFIG (volume/controls/VFX/fullscreen).
 */

import { GMObject } from '../../engine/Instance.js';
import {
  c_aqua,
  c_black,
  c_dkgray,
  c_fuchsia,
  c_gray,
  c_lime,
  c_ltgray,
  c_orange,
  c_purple,
  c_red,
  c_white,
  c_yellow,
  merge_color,
} from '../../engine/Renderer.js';
import { global, getRuntimeRefs, scr_gamestart } from '../globals.js';
import {
  scr_controls,
  scr_controls_default,
  scr_ascii_input_names,
  left_h,
  left_p,
  right_h,
  right_p,
  up_h,
  up_p,
  down_h,
  down_p,
  button1_p,
  button2_p,
  button3_p,
  keyboard_check,
  keyboard_check_pressed,
  ord,
  vk_anykey,
  vk_backspace,
  vk_enter,
  vk_shift,
  vk_control,
  vk_escape,
  vk_left,
  vk_right,
  vk_up,
  vk_down,
  vk_delete,
  vk_insert,
  vk_alt,
} from '../scripts/scr_controls.js';
import {
  camerax,
  cameray,
  window_get_fullscreen,
  window_set_fullscreen,
  i_ex,
  snd_play,
  snd_free_all,
  room_goto,
  room_restart,
  scr_84_get_sprite,
  scr_talkroom,
  scr_closemenu,
  scr_debug,
  string_hash_to_newline,
} from '../scripts/gml_helpers.js';
import {
  scr_84_set_draw_font,
  stringsetloc,
  stringsetsubloc,
  langopt,
} from '../scripts/scr_lang.js';
import {
  scr_iteminfo,
  scr_itemdesc,
  scr_itemname,
  scr_itemshift,
  scr_itemuse,
  scr_itemcomment,
  scr_itemget,
} from '../scripts/scr_iteminfo.js';
import {
  scr_keyiteminfo_all,
  scr_keyitemcheck,
} from '../scripts/scr_keyiteminfo.js';
import {
  scr_weaponinfo,
  scr_weaponinfo_all,
  scr_weaponinfo_mine,
} from '../scripts/scr_weaponinfo.js';
import {
  scr_armorinfo,
  scr_armorinfo_all,
  scr_armorinfo_mine,
} from '../scripts/scr_armorinfo.js';
import {
  scr_spellinfo_all,
  scr_spell_overworld,
} from '../scripts/scr_spellinfo.js';
import {
  scr_ralface,
  scr_noface,
} from '../scripts/scr_texttype.js';
import {
  registerDialogueObjects,
} from './obj_dialoguer.js';
import { registerDoorObjects } from './obj_door.js';
import {
  scr_charbox,
  scr_darkbox,
  draw_item_icon,
  scr_dmenu_armor_selection_match,
  registerDarkMenuObjects,
  initItemDatabases,
  obj_healwriter,
  obj_menuwriter,
  obj_lancergotchi,
} from '../scripts/scr_darkmenu_ui.js';

// Source: raw_dump/gml/gml_GlobalScript_game_restart_true.gml
function game_restart_true(dc) {
  snd_free_all();
  const refs = getRuntimeRefs();
  const mgr = dc?._manager || refs.instances;
  const rm = refs.roomManager;

  if (dc) {
    dc.charcon = 0;
    dc.drawchar = 0;
  }

  const toDestroy = [
    'obj_darkcontroller',
    'obj_mainchara',
    'obj_caterpillarchara',
    'obj_time',
    'obj_astream',
    'obj_musicer',
    'obj_fadeout',
    'obj_persistentfadein',
  ];
  if (mgr) {
    for (const name of toDestroy) {
      mgr.withInstances(name, (inst) => inst.instance_destroy());
    }
  }

  scr_gamestart();
  initItemDatabases(global, dc);
  if (refs.audio && typeof refs.audio.syncVolumeFlags === 'function') {
    refs.audio.syncVolumeFlags(global);
  }

  if (mgr && !mgr.instance_exists('obj_time')) {
    mgr.instance_create(0, 0, 'obj_time');
  }

  if (rm && typeof rm.room_goto === 'function') {
    rm.room_goto('PLACE_MENU');
  } else {
    room_goto('PLACE_MENU');
  }
}

function scr_sideb_get_phase() {
  let phase = 0;
  if ((global.flag?.[916] ?? 0) === 0) {
    const f915 = global.flag?.[915] ?? 0;
    if (f915 > 0 && f915 < 4) phase = 1;
    if (f915 >= 4 && f915 < 7) phase = 2;
    if (f915 >= 7 && f915 < 20) phase = 3;
    if (f915 >= 20) phase = 4;
  }
  return phase;
}

// Browser-safe mapping from virtual key codes back to Input.js KeyboardEvent.code strings
const VK_TO_BROWSER_CODE = new Map([
  [8, 'Backspace'],
  [9, 'Tab'],
  [13, 'Enter'],
  [16, 'ShiftLeft'],
  [17, 'ControlLeft'],
  [18, 'AltLeft'],
  [27, 'Escape'],
  [32, 'Space'],
  [37, 'ArrowLeft'],
  [38, 'ArrowUp'],
  [39, 'ArrowRight'],
  [40, 'ArrowDown'],
  [45, 'Insert'],
  [46, 'Delete'],
  [186, 'Semicolon'],
  [187, 'Equal'],
  [188, 'Comma'],
  [189, 'Minus'],
  [190, 'Period'],
  [191, 'Slash'],
  [219, 'BracketLeft'],
  [220, 'Backslash'],
  [221, 'BracketRight'],
]);
for (let c = 65; c <= 90; c += 1) {
  VK_TO_BROWSER_CODE.set(c, `Key${String.fromCharCode(c)}`);
}
for (let d = 0; d <= 9; d += 1) {
  VK_TO_BROWSER_CODE.set(48 + d, `Digit${d}`);
  VK_TO_BROWSER_CODE.set(96 + d, `Numpad${d}`);
}

function syncBrowserControlMap(input) {
  if (!input || !input.controlMap) return;
  const k = global.input_k || [];
  const toCode = (vk, fallback) => VK_TO_BROWSER_CODE.get(vk) || fallback;
  input.controlMap.down = [toCode(k[0], 'ArrowDown')];
  input.controlMap.right = [toCode(k[1], 'ArrowRight')];
  input.controlMap.up = [toCode(k[2], 'ArrowUp')];
  input.controlMap.left = [toCode(k[3], 'ArrowLeft')];
  input.controlMap.button1 = [toCode(k[4], 'KeyZ'), toCode(k[7], 'Enter')].filter(Boolean);
  input.controlMap.button2 = [toCode(k[5], 'KeyX'), toCode(k[8], 'ShiftLeft'), k[8] === 16 ? 'ShiftRight' : null].filter(Boolean);
  input.controlMap.button3 = [toCode(k[6], 'KeyC'), toCode(k[9], 'ControlLeft'), k[9] === 17 ? 'ControlRight' : null].filter(Boolean);
}

export class obj_darkcontroller extends GMObject {
  static objectName = 'obj_darkcontroller';

  create() {
    registerDarkMenuObjects(this._manager);
    registerDialogueObjects(this._manager);
    initItemDatabases(global, this);

    this.cur_jewel = 0;
    this.alarm[0] = 1;
    this.charcon = 0;
    this.chartimer = 0;
    this.tp = 0;
    this.xx = camerax();
    this.yy = cameray();
    global.fighting = 0;

    this.movenoise = 0;
    this.selectnoise = 0;
    this.cancelnoise = 0;
    this.onebuffer = 0;
    this.twobuffer = 0;
    this.threebuffer = 0;
    this.upbuffer = 0;
    this.downbuffer = 0;
    this.hold_up = 0;
    this.hold_down = 0;
    this.dograndom = 0;
    this.atalk = 0;
    this.deschaver = 0;
    this.drawchar = 0;
    this.usable = 0;
    this.replaceable = 0;

    this.bcolor = merge_color(c_purple, c_black, 0.7);
    this.bcolor = merge_color(this.bcolor, c_dkgray, 0.5);

    this.chartotal = 0;
    this.havechar = [0, 0, 0, 0];
    this.charpos = [0, 0, 0, 0];
    global.charturn = 3;

    this.tp = 0;
    this.tpy = 50;
    this.bp = 0;
    this.bpy = 152;
    this.mmy = [0, 0, 0, 0];

    global.submenu = 0;
    global.charselect = -1;
    for (let i = 0; i < 36; i += 1) {
      global.submenucoord[i] = 0;
    }

    const mainchara = this.instance_find('obj_mainchara', 0);
    if (!Array.isArray(global.cinstance)) global.cinstance = [null, null, null];
    if (!Array.isArray(global.charinstance)) global.charinstance = [null, null, null];

    for (let i = 0; i < 3; i += 1) {
      global.faceaction[i] = 0;
      const ch = global.char?.[i] ?? 0;
      if (ch !== 0) {
        this.chartotal += 1;
      }
      if (ch === 1) {
        this.havechar[0] = 1;
        this.charpos[0] = i;
      }
      if (ch === 2) {
        this.havechar[1] = 1;
        this.charpos[1] = i;
        if (i > 0 && mainchara && !i_ex(global.cinstance[i - 1])) {
          const cat = this.instance_create(mainchara.x - 6, mainchara.y - 16, 'obj_caterpillarchara');
          if (cat) {
            cat.target = i * 12;
            global.cinstance[i - 1] = cat;
          }
        }
      }
      if (ch === 3) {
        this.havechar[2] = 1;
        this.charpos[2] = i;
        if (i > 0 && mainchara && !i_ex(global.cinstance[i - 1])) {
          const cat = this.instance_create(mainchara.x - 2, mainchara.y - 12, 'obj_caterpillarchara');
          if (cat) {
            cat.target = i * 12;
            cat.name = 'ralsei';
            cat.slidesprite = 'spr_ralsei_slide';
            if ((global.chapter ?? 2) >= 2) {
              cat.usprite = 'spr_ralsei_walk_up';
              cat.dsprite = 'spr_ralsei_walk_down';
              cat.rsprite = 'spr_ralsei_walk_right';
              cat.lsprite = 'spr_ralsei_walk_left';
            } else {
              cat.usprite = 'spr_ralseiu';
              cat.dsprite = 'spr_ralseid';
              cat.rsprite = 'spr_ralseir';
              cat.lsprite = 'spr_ralseil';
            }
            global.cinstance[i - 1] = cat;
          }
        }
      }
      if (ch === 4) {
        this.havechar[3] = 1;
        this.charpos[3] = i;
        if (i > 0 && mainchara && !i_ex(global.cinstance[i - 1])) {
          const cat = this.instance_create(mainchara.x - 4, mainchara.y - 20, 'obj_caterpillarchara');
          if (cat) {
            cat.target = i * 12;
            cat.name = 'noelle';
            cat.slidesprite = 'spr_noelle_walk_down_dw';
            cat.usprite = 'spr_noelle_walk_up_dw';
            cat.dsprite = 'spr_noelle_walk_down_dw';
            cat.rsprite = 'spr_noelle_walk_right_dw';
            cat.lsprite = 'spr_noelle_walk_left_dw';
            global.cinstance[i - 1] = cat;
          }
        }
      }
    }

    global.charinstance[0] = mainchara || null;
    global.charinstance[1] = global.cinstance[0] || null;
    global.charinstance[2] = global.cinstance[1] || null;

    this.slmxx = 0;
    this.slmyy = 0;
    this.s_siner = 0;
    this.menusiner = 0;
    this.pagemax = [0, 0];
    this.getmusvol = 1;
    this.curvol = 1;
    this.hpcolor = [c_aqua, c_fuchsia, c_lime, c_yellow];

    // Numeric IDs 2458 / 2468 and 2358 / 2370 in Ch2 data.win map to spr_darkmenudesc / spr_dmenu_captions
    this.menu_sprite = global.lang === 'ja' ? 'spr_ja_darkmenudesc' : 'spr_darkmenudesc';
    this._spr_dmenu_captions = global.lang === 'ja' ? 'spr_ja_dmenu_captions' : 'spr_dmenu_captions';

    this.autorun_text = stringsetloc('Auto-Run', 'obj_darkcontroller_slash_Draw_0_gml_94_0');
    this.back_text = stringsetloc('Back', 'obj_darkcontroller_slash_Draw_0_gml_96_0');

    this.border_options = [
      stringsetloc('Dynamic', 'obj_darkcontroller_slash_Create_0_gml_153_0'),
      stringsetloc('Simple', 'obj_darkcontroller_slash_Create_0_gml_153_1'),
      stringsetloc('None', 'obj_darkcontroller_slash_Create_0_gml_153_2'),
    ];
    this.selected_border = 0;
    for (let i = 0; i < this.border_options.length; i += 1) {
      if (this.border_options[i] === global.screen_border_id) {
        this.selected_border = i;
        break;
      }
    }

    this.control_select_con = 0;
    this.control_flash_timer = 0;
    this.sndbuffer = 0;
    this.itemdesc = new Array(12).fill('---');
    this.keyitemname = new Array(12).fill(' ');
    this.keyitemdesc = new Array(12).fill('---');
    this.keyitemusable = new Array(12).fill(0);

    scr_itemdesc(this, global);
    scr_itemname(global);
    scr_keyiteminfo_all(this, global, this._buildCtx());
    this._syncBattleDf();
  }

  // Source: raw_dump/gml/gml_Object_obj_mainchara_Create_0.gml:270
  _syncBattleDf() {
    if (!Array.isArray(global.battledf)) global.battledf = [0, 0, 0];
    for (let i = 0; i < 3; i += 1) {
      const ch = global.char?.[i] ?? 0;
      global.battledf[i] =
        (global.df?.[ch] ?? 0) +
        (global.itemdf?.[ch]?.[0] ?? 0) +
        (global.itemdf?.[ch]?.[1] ?? 0) +
        (global.itemdf?.[ch]?.[2] ?? 0);
    }
  }

  _buildCtx() {
    const refs = getRuntimeRefs();
    return {
      global,
      darkcontroller: this,
      chartotal: this.chartotal,
      xx: this.xx,
      yy: this.yy,
      engine: this._engine,
      instances: this._manager || refs.instances,
      audio: this._engine?.audio || refs.audio,
      roomManager: this._engine?.roomManager || refs.roomManager,
      renderer: this._engine?.renderer || refs.renderer,
      roomName: global.room_name || refs.roomManager?.currentRoomName || '',
    };
  }

  _syncPartyRoster() {
    this.chartotal = 0;
    this.havechar = [0, 0, 0, 0];
    this.charpos = [0, 0, 0, 0];
    for (let i = 0; i < 3; i += 1) {
      const ch = global.char?.[i] ?? 0;
      if (ch !== 0) this.chartotal += 1;
      if (ch === 1) { this.havechar[0] = 1; this.charpos[0] = i; }
      if (ch === 2) { this.havechar[1] = 1; this.charpos[1] = i; }
      if (ch === 3) { this.havechar[2] = 1; this.charpos[2] = i; }
      if (ch === 4) { this.havechar[3] = 1; this.charpos[3] = i; }
    }
    if (this.chartotal > 0 && Array.isArray(global.submenucoord)) {
      if ((global.submenucoord[5] ?? 0) >= this.chartotal) global.submenucoord[5] = 0;
      if ((global.submenucoord[10] ?? 0) >= this.chartotal) global.submenucoord[10] = 0;
      if ((global.submenucoord[20] ?? 0) >= this.chartotal) global.submenucoord[20] = 0;
      if ((global.submenucoord[22] ?? 0) >= this.chartotal) global.submenucoord[22] = 0;
    }
  }

  onAlarm(index) {
    if (index === 0) {
      return;
    }
  }

  step() {
    scr_controls();
    this.xx = camerax();
    this.yy = cameray();

    // Sync locale sprites if language toggled dynamically
    this.menu_sprite = scr_84_get_sprite('spr_darkmenudesc');
    this._spr_dmenu_captions = scr_84_get_sprite('spr_dmenu_captions');

    // Open Dark World menu directly with C / button3_p() only when standalone or when
    // obj_darkcontroller precedes obj_mainchara and Kris is eligible to open (matching GML).
    if (global.interact === 0 && global.darkzone === 1 && (global.flag?.[7] ?? 0) === 0) {
      if (button3_p() && this.threebuffer < 0) {
        const mc = this.instance_find('obj_mainchara', 0);
        const list = this._manager?.instances;
        const mcSteppedBeforeMe = Boolean(
          mc && Array.isArray(list) && list.indexOf(mc) !== -1 && list.indexOf(mc) < list.indexOf(this),
        );
        const mcEligible = !mc || (
          mc.threebuffer < 0 &&
          (mc.battlemode ?? 0) === 0 &&
          (mc.swordmode ?? 0) === 0
        );
        if (!mcSteppedBeforeMe && mcEligible) {
          this._syncPartyRoster();
          global.menuno = 0;
          global.interact = 5;
          this.threebuffer = 2;
          this.twobuffer = 2;
          this.withInstances('obj_mainchara', (chara) => {
            chara.threebuffer = 2;
            chara.twobuffer = 2;
          });
        }
      }
    }

    if (global.interact === 5) {
      this._syncPartyRoster();
      this.charcon = 1;
      const ctx = this._buildCtx();

      if (global.submenu === 5 || global.submenu === 22) {
        global.charselect = global.submenucoord[global.submenu];
        global.faceaction[0] = 0;
        global.faceaction[1] = 0;
        global.faceaction[2] = 0;
        global.faceaction[global.charselect] = 7;

        if (left_p()) {
          this.movenoise = 1;
          if (global.submenucoord[global.submenu] > 0) {
            global.submenucoord[global.submenu] -= 1;
          } else {
            global.submenucoord[global.submenu] = Math.max(0, this.chartotal - 1);
          }
        }
        if (right_p()) {
          this.movenoise = 1;
          if (global.submenucoord[global.submenu] < (this.chartotal - 1)) {
            global.submenucoord[global.submenu] += 1;
          } else {
            global.submenucoord[global.submenu] = 0;
          }
        }

        if (button1_p() && this.onebuffer < 0 && this.twobuffer < 0) {
          this.onebuffer = 2;
          if (global.submenu === 5) {
            const res = scr_itemuse(global.item[global.submenucoord[2]], ctx);
            if (res.usable === 1 && res.replaceable === 0) {
              scr_itemshift(global.submenucoord[2], 0, global);
            } else if (res.replaceable > 0) {
              global.item[global.submenucoord[2]] = res.replaceable;
            }
            scr_itemdesc(this, global);
            scr_itemname(global);
            global.submenu = 2;
            global.faceaction[global.charselect] = 0;
            global.charselect = -1;
          } else if (global.submenu === 22) {
            const chId = global.char[global.submenucoord[20]];
            const spellIdx = global.submenucoord[21];
            scr_spell_overworld(global.spell[chId][spellIdx], ctx);
            global.tension -= global.spellcost[chId][spellIdx];
          }
        }

        let closeSub = 0;
        if (button2_p() && this.twobuffer < 0 && this.onebuffer < 0) {
          closeSub = 1;
        }
        if (global.submenu === 22) {
          const chId = global.char[global.submenucoord[20]];
          const spellIdx = global.submenucoord[21];
          if ((global.spellcost?.[chId]?.[spellIdx] ?? 0) > (global.tension ?? 0)) {
            closeSub = 1;
          }
        }
        if (closeSub === 1) {
          this.cancelnoise = 1;
          if (global.charselect >= 0) global.faceaction[global.charselect] = 0;
          global.charselect = -1;
          this.twobuffer = 2;
          if (global.submenu === 5) global.submenu = 2;
          if (global.submenu === 22) global.submenu = 21;
        }
      }

      if (global.submenu === 6 || global.submenu === 7 || global.menuno === 3) {
        global.charselect = 3;
        global.faceaction[0] = 7;
        global.faceaction[1] = 7;
        global.faceaction[2] = 7;

        if (button1_p() && this.onebuffer < 0 && global.submenu === 6) {
          this.onebuffer = 2;
          global.faceaction[0] = 0;
          global.faceaction[1] = 0;
          global.faceaction[2] = 0;
          const res = scr_itemuse(global.item[global.submenucoord[2]], ctx);
          if (res.usable === 1 && res.replaceable === 0) {
            scr_itemshift(global.submenucoord[2], 0, global);
          } else if (res.replaceable > 0) {
            global.item[global.submenucoord[2]] = res.replaceable;
          }
          scr_itemdesc(this, global);
          scr_itemname(global);
          global.charselect = -1;
          global.submenu = 2;
        }

        if (button1_p() && this.onebuffer < 0 && global.submenu === 7) {
          this.onebuffer = 2;
          global.faceaction[0] = 0;
          global.faceaction[1] = 0;
          global.faceaction[2] = 0;
          const throwitem = global.item[global.submenucoord[2]];
          scr_itemshift(global.submenucoord[2], 0, global);
          scr_itemdesc(this, global);
          scr_itemname(global);
          global.charselect = -1;
          global.submenu = 3;
          snd_play('snd_heavyswing');

          if (throwitem === 4) {
            if (global.char[2] === 3 || global.char[1] === 3) {
              global.interact = 1;
              scr_closemenu();
              global.fc = 2;
              global.typer = 31;
              global.fe = 9;
              global.msg[0] = stringsetloc('* .../%', 'obj_darkcontroller_slash_Step_0_gml_135_0');
              if (global.flag[207] === 1) {
                global.fc = 0;
                global.typer = 6;
                global.msg[0] = stringsetloc('* (You tossed the Manual hard.^1)&* (Its pages scatter in the wind.)/', 'obj_darkcontroller_slash_Step_0_gml_141_0');
                scr_ralface(1, 9);
                global.msg[2] = stringsetloc('* ............../', 'obj_darkcontroller_slash_Step_0_gml_143_0');
                global.msg[3] = stringsetloc('\\E5* Umm..^1.&* Th-that\'s OK^1, Kris^1!&* I can always.../', 'obj_darkcontroller_slash_Step_0_gml_144_0');
                global.msg[4] = stringsetloc('\\E6* I\'ll just make a better one next time!/%', 'obj_darkcontroller_slash_Step_0_gml_145_0');
                global.flag[207] = 2;
              }
              if (global.flag[207] === 0) {
                global.fc = 0;
                global.typer = 6;
                global.msg[0] = stringsetloc('* (You drop the manual on the floor with a resounding thud.)/', 'obj_darkcontroller_slash_Step_0_gml_153_0');
                scr_ralface(1, 0);
                global.msg[2] = stringsetloc('* Hey^1, Kris^1.&* What are you doing...?/', 'obj_darkcontroller_slash_Step_0_gml_155_0');
                global.msg[3] = stringsetloc('\\E3* Oh no^1!&* Is that the manual?/', 'obj_darkcontroller_slash_Step_0_gml_156_0');
                global.msg[4] = stringsetloc('\\E1* Looks like you accidentallly dropped it.../', 'obj_darkcontroller_slash_Step_0_gml_157_0');
                global.msg[5] = stringsetloc('\\E8* Here you go^1, Kris^1!&* You don\'t wanna lose that!/', 'obj_darkcontroller_slash_Step_0_gml_158_0');
                scr_noface(6);
                global.msg[7] = stringsetloc('* (You got the Manual.^1)&* (Again.)/%', 'obj_darkcontroller_slash_Step_0_gml_160_0');
                scr_itemget(4, global);
                global.flag[207] = 1;
              }
              const dl = this.instance_create(0, 0, 'obj_dialoguer');
              if (dl) dl.free = 1;
            }
          }
        }

        if (button1_p() && this.onebuffer < 0 && global.menuno === 3) {
          this.twobuffer = 2;
          this.onebuffer = 2;
          global.faceaction[0] = 0;
          global.faceaction[1] = 0;
          global.faceaction[2] = 0;
          global.charselect = -1;
          global.interact = 6;
          scr_talkroom();
          global.menuno = -1;
          this.charcon = 0;
        }

        if (button2_p() && this.twobuffer < 0) {
          this.cancelnoise = 1;
          this.twobuffer = 2;
          global.faceaction[0] = 0;
          global.faceaction[1] = 0;
          global.faceaction[2] = 0;
          if (global.submenu === 6) global.submenu = 2;
          if (global.submenu === 7) global.submenu = 3;
          if (global.menuno === 3) global.menuno = 0;
          global.charselect = -1;
        }
      }

      // CONFIG MENU
      if (global.menuno === 5) {
        if (global.submenu === 30) {
          this.sndbuffer = 0;
          let mQuit = 0;
          if (up_p()) {
            this.movenoise = 1;
            global.submenucoord[30] -= 1;
            if (global.submenucoord[30] < 0) global.submenucoord[30] = 0;
          }
          if (down_p()) {
            this.movenoise = 1;
            global.submenucoord[30] += 1;
            if (global.submenucoord[30] > 6) global.submenucoord[30] = 6;
          }
          if (button1_p() && this.onebuffer < 0) {
            this.upbuffer = 2;
            this.downbuffer = 2;
            this.onebuffer = 2;
            this.twobuffer = 2;
            this.selectnoise = 1;
            const coord = global.submenucoord[30];
            if (coord === 0) {
              global.submenu = 33;
            } else if (coord === 1) {
              global.submenu = 35;
              global.submenucoord[35] = 0;
              this.control_select_con = 0;
              this.control_flash_timer = 0;
            } else if (coord === 2) {
              global.flag[8] = global.flag[8] === 0 ? 1 : 0;
            } else if (coord === 3) {
              window_set_fullscreen(!window_get_fullscreen());
            } else if (coord === 4) {
              global.flag[11] = global.flag[11] === 0 ? 1 : 0;
            } else if (coord === 5) {
              global.submenu = 34;
              global.submenucoord[34] = 0;
            } else if (coord === 6) {
              mQuit = 1;
              this.cancelnoise = 1;
            }
          }
          if (button2_p() && this.twobuffer < 0) {
            mQuit = 1;
            this.cancelnoise = 1;
          }
          if (mQuit === 1) {
            this.onebuffer = 2;
            this.twobuffer = 2;
            global.menuno = 0;
            global.submenu = 0;
          }
        }

        if (global.submenu === 31 || global.submenu === 32 || global.submenu === 33) {
          let seSelect = 0;
          this.sndbuffer -= 1;
          let audchange = 0;
          if (right_h()) {
            if (global.submenu === 31 && global.flag[15] < 1) {
              global.flag[15] = Math.min(1, global.flag[15] + 0.05);
            }
            if (global.submenu === 32 && global.flag[16] < 1) {
              global.flag[16] = Math.min(1, global.flag[16] + 0.05);
            }
            if (global.submenu === 33) {
              if (global.flag[17] < 1) {
                global.flag[17] = Math.min(1, global.flag[17] + 0.02);
              }
              audchange = 1;
            }
          }
          if (left_h()) {
            if (global.submenu === 31 && global.flag[15] > 0) {
              global.flag[15] = Math.max(0, global.flag[15] - 0.05);
            }
            if (global.submenu === 32 && global.flag[16] > 0) {
              global.flag[16] = Math.max(0, global.flag[16] - 0.05);
            }
            if (global.submenu === 33) {
              audchange = 1;
              if (global.flag[17] >= 0.02) {
                global.flag[17] = Math.max(0, global.flag[17] - 0.02);
              } else {
                global.flag[17] = 0;
              }
            }
          }
          if (audchange === 1 && this.sndbuffer < 0) {
            const audio = this._engine?.audio || getRuntimeRefs().audio;
            if (audio && typeof audio.setMasterVolume === 'function') {
              audio.setMasterVolume(global.flag[17]);
            }
            snd_play('snd_noise');
            this.sndbuffer = 2;
          }
          if (button1_p() && this.onebuffer < 0) seSelect = 1;
          if (button2_p() && this.twobuffer < 0) seSelect = 1;
          if (seSelect === 1) {
            this.selectnoise = 1;
            this.onebuffer = 2;
            this.twobuffer = 2;
            global.submenu = 30;
          }
        }

        // Source: raw_dump/gml/gml_Object_obj_darkcontroller_Step_0.gml (lines 450-469)
        if (global.submenu === 34) {
          global.submenucoord[34] += 1;
          if (global.submenucoord[34] === 1) {
            global.chapter_return = 2;
            snd_free_all();
            registerDoorObjects(this._manager);
            const lastfade = this.instance_create(camerax(), cameray(), 'obj_fadeout');
            if (lastfade) {
              lastfade.fadespeed = 0.05;
              lastfade.x = camerax() - 20;
              lastfade.y = cameray() - 20;
              lastfade.image_xscale *= 3;
              lastfade.image_yscale *= 2;
              lastfade.depth = -900000;
            }
          }
          if (global.submenucoord[34] >= 50) {
            game_restart_true(this);
          }
        }

        if (global.submenu === 35) {
          this.control_flash_timer -= 1;
          let controlsQuitmenu = 0;
          if (this.control_select_con === 1) {
            let newKey = -1;
            if (keyboard_check_pressed(vk_anykey)) {
              for (let i = 48; i <= 90; i += 1) {
                if (keyboard_check_pressed(i)) {
                  newKey = i;
                  this.control_select_con = 2;
                }
              }
              const extraKeys = [59, vk_delete, 47, 92, 93, 91, 96, vk_insert, 61, vk_left, vk_right, vk_up, vk_down, vk_backspace, vk_alt];
              for (const k of extraKeys) {
                if (keyboard_check_pressed(k)) {
                  newKey = k;
                  this.control_select_con = 2;
                }
              }
              if (keyboard_check_pressed(vk_enter) || keyboard_check_pressed(vk_shift) || keyboard_check_pressed(vk_control) || keyboard_check_pressed(vk_escape)) {
                newKey = -1;
                this.control_select_con = 0;
              }
            }
            this._pendingNewKey = newKey;
          }

          if (button1_p() && this.control_select_con === 0 && this.onebuffer < 0) {
            this.onebuffer = 2;
            const ccoord = global.submenucoord[35];
            if (ccoord < 7) {
              this.control_select_con = 1;
              this.selectnoise = 1;
            } else if (ccoord === 7) {
              snd_play('snd_levelup');
              scr_controls_default();
              scr_ascii_input_names(stringsetloc);
              syncBrowserControlMap(this._engine?.input || getRuntimeRefs().input);
              this.control_flash_timer = 10;
            } else if (ccoord === 8) {
              this.cancelnoise = 1;
              controlsQuitmenu = 1;
            }
          }

          if (this.control_select_con === 0) {
            if (down_p() && controlsQuitmenu === 0 && this.downbuffer < 0) {
              if (global.submenucoord[35] < 8) {
                global.submenucoord[35] += 1;
                this.movenoise = 1;
              }
            }
            if (up_p() && controlsQuitmenu === 0 && this.upbuffer < 0) {
              if (global.submenucoord[35] > 0) {
                global.submenucoord[35] -= 1;
                this.movenoise = 1;
              }
            }
            if (button2_p() && this.twobuffer < 0 && controlsQuitmenu === 0) {
              this.cancelnoise = 1;
              controlsQuitmenu = 1;
            }
          }

          if (this.control_select_con === 2) {
            const newKey = this._pendingNewKey ?? -1;
            if (newKey !== -1) {
              let dupe = -1;
              for (let i = 0; i < 7; i += 1) {
                if (global.input_k[i] === newKey) dupe = i;
              }
              if (dupe >= 0) {
                global.input_k[dupe] = global.input_k[global.submenucoord[35]];
              }
              global.input_k[global.submenucoord[35]] = newKey;
              let entercancel = -1;
              let shiftcancel = -1;
              let ctrlcancel = -1;
              for (let i = 0; i < 7; i += 1) {
                if (global.input_k[i] === vk_enter) { global.input_k[7] = -1; entercancel = 1; }
                if (global.input_k[i] === vk_shift) { global.input_k[8] = -1; shiftcancel = 1; }
                if (global.input_k[i] === vk_control) { global.input_k[9] = -1; ctrlcancel = 1; }
              }
              if (entercancel === -1) global.input_k[7] = vk_enter;
              if (shiftcancel === -1) global.input_k[8] = vk_shift;
              if (ctrlcancel === -1) global.input_k[9] = vk_control;
              syncBrowserControlMap(this._engine?.input || getRuntimeRefs().input);
            }
            this.upbuffer = 2;
            this.downbuffer = 2;
            this.onebuffer = 2;
            this.twobuffer = 2;
            this.selectnoise = 1;
            this.control_select_con = 0;
          }

          if (controlsQuitmenu === 1) {
            this.selectnoise = 1;
            this.onebuffer = 2;
            this.twobuffer = 2;
            controlsQuitmenu = 0;
            this.control_select_con = 0;
            global.submenucoord[35] = 0;
            global.submenu = 30;
          }
        }
      }

      // POWER MENU
      if (global.menuno === 4) {
        if (global.submenu === 21) {
          const charcoord = global.char[global.submenucoord[20]];
          if (up_p()) {
            if (global.submenucoord[21] > 0) {
              global.submenucoord[21] -= 1;
              this.movenoise = 1;
            }
          }
          if (down_p()) {
            if (global.submenucoord[21] < 5) {
              if ((global.spell?.[charcoord]?.[global.submenucoord[21] + 1] ?? 0) !== 0) {
                global.submenucoord[21] += 1;
                this.movenoise = 1;
              }
            }
          }
          if (button1_p() && this.onebuffer < 0) {
            const spIdx = global.submenucoord[21];
            if ((global.spellusable?.[charcoord]?.[spIdx] ?? 0) === 1 && (global.tension ?? 0) >= (global.spellcost?.[charcoord]?.[spIdx] ?? 999)) {
              if (global.spelltarget?.[charcoord]?.[spIdx] === 1) {
                global.submenu = 22;
                this.onebuffer = 2;
                this.twobuffer = 2;
              }
            }
          }
          if (button2_p() && this.twobuffer < 0) {
            this.cancelnoise = 1;
            this.deschaver = 0;
            this.onebuffer = 2;
            this.twobuffer = 2;
            global.submenucoord[21] = 0;
            global.submenu = 20;
          }
        }

        if (global.submenu === 20) {
          if (left_p()) {
            this.movenoise = 1;
            global.submenucoord[20] -= 1;
            if (global.submenucoord[20] < 0) {
              global.submenucoord[20] = Math.max(0, this.chartotal - 1);
            }
            if (this.chartotal >= 2) {
              this.dograndom = Math.ceil(Math.random() * 100);
            }
          }
          if (right_p()) {
            this.movenoise = 1;
            global.submenucoord[20] += 1;
            if (global.submenucoord[20] > (this.chartotal - 1)) {
              global.submenucoord[20] = 0;
            }
            if (this.chartotal >= 2) {
              this.dograndom = Math.ceil(Math.random() * 100);
            }
          }
          global.charselect = global.submenucoord[20];
          if (button1_p() && this.onebuffer < 0) {
            this.selectnoise = 1;
            this.deschaver = 1;
            global.submenu = 21;
            this.onebuffer = 2;
          }
          if (button2_p() && this.twobuffer < 0) {
            this.cancelnoise = 1;
            this.twobuffer = 2;
            global.menuno = 0;
            global.submenu = 0;
            global.charselect = -1;
          }
        }
      }

      // ITEM MENU
      if (global.menuno === 1) {
        if (global.submenu === 2 || global.submenu === 3) {
          if (left_p() || right_p()) {
            const sm = global.submenucoord[2];
            if (sm === 0 || sm === 2 || sm === 4 || sm === 6 || sm === 8 || sm === 10) {
              if ((global.item[sm + 1] ?? 0) !== 0) {
                global.submenucoord[2] += 1;
                this.movenoise = 1;
              }
            } else if (sm === 1 || sm === 3 || sm === 5 || sm === 7 || sm === 9 || sm === 11) {
              global.submenucoord[2] -= 1;
              this.movenoise = 1;
            }
          }
          if (down_p()) {
            const sm = global.submenucoord[2];
            if (sm === 0 || sm === 2 || sm === 4 || sm === 6 || sm === 8) {
              if ((global.item[sm + 2] ?? 0) !== 0) {
                global.submenucoord[2] += 2;
                this.movenoise = 1;
              }
            } else if (sm === 1 || sm === 3 || sm === 5 || sm === 7 || sm === 9) {
              if ((global.item[sm + 2] ?? 0) !== 0) {
                global.submenucoord[2] += 2;
                this.movenoise = 1;
              } else if ((global.item[sm + 1] ?? 0) !== 0) {
                global.submenucoord[2] += 1;
                this.movenoise = 1;
              }
            }
          }
          if (up_p()) {
            const sm = global.submenucoord[2];
            if (sm >= 2 && sm <= 11) {
              global.submenucoord[2] -= 2;
              this.movenoise = 1;
            }
          }
          if (button2_p() && this.twobuffer < 0) {
            this.cancelnoise = 1;
            this.twobuffer = 2;
            this.deschaver = 0;
            global.submenu = 1;
          }
        }

        if (global.submenu === 4) {
          let sm = global.submenucoord[4];
          if (left_p() || right_p()) {
            if (sm === 0 || sm === 2 || sm === 4 || sm === 6 || sm === 8 || sm === 10) {
              if ((global.keyitem[sm + 1] ?? 0) !== 0) {
                global.submenucoord[4] += 1;
                this.movenoise = 1;
              }
            } else if (sm === 1 || sm === 3 || sm === 5 || sm === 7 || sm === 9 || sm === 11) {
              this.movenoise = 1;
              global.submenucoord[4] -= 1;
            }
          }
          if (down_p()) {
            sm = global.submenucoord[4];
            if (sm === 0 || sm === 2 || sm === 4 || sm === 6 || sm === 8) {
              if ((global.keyitem[sm + 2] ?? 0) !== 0) {
                this.movenoise = 1;
                global.submenucoord[4] += 2;
              }
            } else if (sm === 1 || sm === 3 || sm === 5 || sm === 7 || sm === 9) {
              if ((global.keyitem[sm + 2] ?? 0) !== 0) {
                global.submenucoord[4] += 2;
                this.movenoise = 1;
              } else if ((global.keyitem[sm + 1] ?? 0) !== 0) {
                this.movenoise = 1;
                global.submenucoord[4] += 1;
              }
            }
          }
          if (up_p()) {
            sm = global.submenucoord[4];
            if (sm >= 2 && sm <= 11) {
              global.submenucoord[4] -= 2;
              this.movenoise = 1;
            }
          }
          sm = global.submenucoord[4];
          if (button1_p() && this.onebuffer < 0) {
            this.onebuffer = 2;
            this.twobuffer = 1;
            if ((this.keyitemusable[sm] ?? 0) === 1) {
              global.charselect = 3;
              scr_itemuse((global.keyitem[sm] ?? 0) + 300, ctx);
              global.charselect = -1;
            } else {
              snd_play('snd_cantselect');
            }
          }
          if (button2_p() && this.twobuffer < 0) {
            if ((global.chapter ?? 2) === 2) {
              this.withInstances('obj_lancergotchi', (lg) => lg.instance_destroy());
            }
            this.cancelnoise = 1;
            this.twobuffer = 2;
            this.deschaver = 0;
            global.submenu = 1;
          }
        }

        if (global.submenu === 3) {
          if (button1_p() && this.onebuffer < 0) {
            this.selectnoise = 1;
            this.onebuffer = 3;
            global.submenu = 7;
          }
          if ((global.item[global.submenucoord[2]] ?? 0) === 0) {
            if (global.submenucoord[2] === 0) {
              global.submenu = 1;
              this.deschaver = 0;
              this.twobuffer = 2;
              this.onebuffer = 2;
            } else if (global.submenucoord[2] > 0) {
              global.submenucoord[2] -= 1;
            }
          }
        }

        if (global.submenu === 2) {
          if (button1_p() && this.onebuffer < 0 && this.twobuffer < 0) {
            this.onebuffer = 3;
            const info = scr_iteminfo(global.item[global.submenucoord[2]], this, global);
            if (info.itemtarget === 1) {
              this.selectnoise = 1;
              global.submenu = 5;
            }
            if (info.itemtarget === 2) {
              this.selectnoise = 1;
              global.submenu = 6;
            }
          }
          if ((global.item[global.submenucoord[2]] ?? 0) === 0) {
            if (global.submenucoord[2] === 0) {
              global.submenu = 1;
              this.deschaver = 0;
              this.twobuffer = 2;
              this.onebuffer = 2;
            } else if (global.submenucoord[2] > 0) {
              global.submenucoord[2] -= 1;
            }
          }
        }

        if (global.submenu === 1) {
          if (left_p()) {
            this.movenoise = 1;
            global.submenucoord[1] = global.submenucoord[1] === 0 ? 2 : global.submenucoord[1] - 1;
          }
          if (right_p()) {
            this.movenoise = 1;
            global.submenucoord[1] = global.submenucoord[1] === 2 ? 0 : global.submenucoord[1] + 1;
          }
          if (button1_p()) {
            global.submenu = global.submenucoord[1] + 2;
            if (global.submenu === 4) {
              this.selectnoise = 1;
              this.deschaver = 1;
              scr_keyiteminfo_all(this, global, ctx);
              if ((global.chapter ?? 2) === 2 && scr_keyitemcheck(8, global)) {
                if (!this.instance_exists('obj_lancergotchi')) {
                  this.instance_create(this.x, this.y, 'obj_lancergotchi');
                }
              }
            }
            if (global.submenu === 2 || global.submenu === 3) {
              this.deschaver = 1;
              scr_itemdesc(this, global);
              if ((global.item[0] ?? 0) === 0) {
                global.submenu = 1;
                this.deschaver = 0;
              } else {
                this.selectnoise = 1;
              }
            }
          }
          if (button2_p() && this.onebuffer < 0 && this.twobuffer < 0) {
            this.cancelnoise = 1;
            this.twobuffer = 2;
            global.menuno = 0;
            global.submenu = 0;
            global.charselect = -1;
          }
        }
      }

      // EQUIP MENU
      if (global.menuno === 2) {
        if (global.submenu === 12 || global.submenu === 13 || global.submenu === 14) {
          let upPressed = 0;
          if (up_h()) {
            if (up_p()) upPressed = 1;
            this.hold_up += 1;
            if (this.hold_up >= 8) {
              upPressed = 1;
              this.hold_up = 6;
            }
            if (upPressed === 1) {
              if (global.submenucoord[global.submenu] > 0) {
                global.submenucoord[global.submenu] -= 1;
                this.movenoise = 1;
              }
              if (global.submenu === 12 && global.submenucoord[12] < this.pagemax[0]) {
                this.pagemax[0] -= 1;
                this.movenoise = 1;
              }
              if ((global.submenu === 13 || global.submenu === 14) && global.submenucoord[global.submenu] < this.pagemax[1]) {
                this.movenoise = 1;
                this.pagemax[1] -= 1;
              }
            }
          } else {
            this.hold_up = 0;
          }

          let downPressed = 0;
          if (down_h()) {
            if (down_p()) downPressed = 1;
            this.hold_down += 1;
            if (this.hold_down >= 8) {
              downPressed = 1;
              this.hold_down = 6;
            }
            const equipmenumax = 47;
            if (global.submenucoord[global.submenu] < equipmenumax && downPressed === 1) {
              this.movenoise = 1;
              global.submenucoord[global.submenu] += 1;
              if (global.submenu === 12) {
                if (global.submenucoord[12] > (this.pagemax[0] + 5) && this.pagemax[0] < equipmenumax) {
                  this.pagemax[0] += 1;
                  this.movenoise = 1;
                }
              }
              if (global.submenu === 13 || global.submenu === 14) {
                if (global.submenucoord[global.submenu] > (this.pagemax[1] + 5) && this.pagemax[1] < equipmenumax) {
                  this.pagemax[1] += 1;
                  this.movenoise = 1;
                }
              }
            }
          } else {
            this.hold_down = 0;
          }

          if (button1_p() && this.onebuffer < 0) {
            this.onebuffer = 5;
            let canequip = 0;
            const wwho = global.char[global.submenucoord[10]];
            let wmsg = ' ';

            if (global.submenu === 12) {
              const winfo = scr_weaponinfo(global.weapon[global.submenucoord[12]], this, global);
              if (wwho === 2) wmsg = winfo.wmessage2temp;
              if (wwho === 3) wmsg = winfo.wmessage3temp;
              if (wwho === 4) wmsg = winfo.wmessage4temp;
              if (wwho === 1 && winfo.weaponchar1temp === 1) canequip = 1;
              if (wwho === 2 && winfo.weaponchar2temp === 1) canequip = 1;
              if (wwho === 3 && winfo.weaponchar3temp === 1) canequip = 1;
              if (wwho === 4 && winfo.weaponchar4temp === 1) canequip = 1;
            }
            if (global.submenu === 13 || global.submenu === 14) {
              const ainfo = scr_armorinfo(global.armor[global.submenucoord[global.submenu]], this, global);
              if (wwho === 2) wmsg = ainfo.amessage2temp;
              if (wwho === 3) wmsg = ainfo.amessage3temp;
              if (wwho === 4) wmsg = ainfo.amessage4temp;
              if (wwho === 1 && ainfo.armorchar1temp === 1) canequip = 1;
              if (wwho === 2 && ainfo.armorchar2temp === 1) canequip = 1;
              if (wwho === 3 && ainfo.armorchar3temp === 1) canequip = 1;
              if (wwho === 4 && ainfo.armorchar4temp === 1) canequip = 1;
            }

            if (canequip === 1) {
              this.hold_up = 0;
              this.hold_down = 0;
              snd_play('snd_equip');
              if (global.submenu === 12) {
                const oldequip = global.charweapon[wwho];
                const newequip = global.weapon[global.submenucoord[12]];
                global.charweapon[wwho] = newequip;
                global.weapon[global.submenucoord[12]] = oldequip;
                scr_weaponinfo_mine(this, global);
                scr_weaponinfo_all(this, global);
                this._syncBattleDf();
                this.twobuffer = 2;
                global.submenu = 11;
              } else if (global.submenu === 13 || global.submenu === 14) {
                const oldequip = global.submenu === 13 ? global.chararmor1[wwho] : global.chararmor2[wwho];
                const newequip = global.armor[global.submenucoord[global.submenu]];
                if (global.submenu === 13) global.chararmor1[wwho] = newequip;
                if (global.submenu === 14) global.chararmor2[wwho] = newequip;
                global.armor[global.submenucoord[global.submenu]] = oldequip;
                scr_armorinfo_mine(this, global);
                scr_armorinfo_all(this, global);
                this._syncBattleDf();
                this.twobuffer = 2;
                scr_dmenu_armor_selection_match(global);
                global.submenu = 11;
              }
            } else {
              snd_play('snd_cantselect');
            }
            scr_itemcomment(global.submenucoord[10], wmsg, ctx);
          }

          if (button2_p() && this.twobuffer < 0) {
            this.cancelnoise = 1;
            this.hold_up = 0;
            this.hold_down = 0;
            this.twobuffer = 2;
            scr_dmenu_armor_selection_match(global);
            global.submenu = 11;
          }
        }

        if (global.submenu === 11) {
          if (up_p()) {
            this.movenoise = 1;
            global.submenucoord[11] -= 1;
            if (global.submenucoord[11] === -1) global.submenucoord[11] = 2;
          }
          if (down_p()) {
            this.movenoise = 1;
            global.submenucoord[11] += 1;
            if (global.submenucoord[11] === 3) global.submenucoord[11] = 0;
          }
          if (button1_p() && this.onebuffer < 0) {
            this.selectnoise = 1;
            this.onebuffer = 2;
            global.submenu = 12 + global.submenucoord[11];
            scr_dmenu_armor_selection_match(global);
          }
          if (button2_p() && this.twobuffer < 0) {
            this.cancelnoise = 1;
            this.deschaver = 0;
            this.twobuffer = 2;
            global.submenu = 10;
          }
        }

        if (global.submenu === 10) {
          if (left_p()) {
            this.movenoise = 1;
            global.submenucoord[10] -= 1;
            if (global.submenucoord[10] < 0) {
              global.submenucoord[10] = Math.max(0, this.chartotal - 1);
            }
          }
          if (right_p()) {
            this.movenoise = 1;
            global.submenucoord[10] += 1;
            if (global.submenucoord[10] > (this.chartotal - 1)) {
              global.submenucoord[10] = 0;
            }
          }
          global.charselect = global.submenucoord[10];
          if (button1_p() && this.onebuffer < 0) {
            this.selectnoise = 1;
            this.deschaver = 1;
            global.submenucoord[11] = 0;
            global.submenu = 11;
            this.onebuffer = 2;
          }
          if (button2_p() && this.twobuffer < 0) {
            this.cancelnoise = 1;
            this.twobuffer = 2;
            global.menuno = 0;
            global.submenu = 0;
            global.charselect = -1;
          }
        }
      }

      // TOP BAR MENU
      if (global.menuno === 0) {
        global.submenu = 0;
        if (left_p()) {
          if (global.menucoord[0] === 0) {
            global.menucoord[0] = 4;
            this.movenoise = 1;
          } else {
            global.menucoord[0] -= 1;
            if (global.menucoord[0] === 2) global.menucoord[0] -= 1;
            this.movenoise = 1;
          }
        }
        if (right_p()) {
          if (global.menucoord[0] === 4) {
            global.menucoord[0] = 0;
            this.movenoise = 1;
          } else {
            global.menucoord[0] += 1;
            if (global.menucoord[0] === 2) global.menucoord[0] += 1;
            this.movenoise = 1;
          }
        }
        if (button1_p() && this.onebuffer < 0 && this.twobuffer < 0) {
          this.selectnoise = 1;
          this.onebuffer = 2;
          global.menuno = global.menucoord[0] + 1;
          if (global.menuno === 1) {
            global.submenu = 1;
            global.submenucoord[1] = 0;
            global.submenucoord[2] = 0;
            global.submenucoord[3] = 0;
            global.submenucoord[4] = 0;
          } else if (global.menuno === 2) {
            scr_weaponinfo_all(this, global);
            scr_armorinfo_all(this, global);
            scr_weaponinfo_mine(this, global);
            scr_armorinfo_mine(this, global);
            global.submenucoord[10] = 0;
            global.submenucoord[11] = 0;
            global.submenucoord[12] = 0;
            global.submenucoord[13] = 0;
            global.submenucoord[14] = 0;
            this.pagemax[0] = 0;
            this.pagemax[1] = 0;
            global.submenu = 10;
            global.charselect = global.submenucoord[10];
          } else if (global.menuno === 3) {
            global.menuno = 0;
          } else if (global.menuno === 4) {
            global.submenu = 20;
            scr_spellinfo_all(global, ctx);
          } else if (global.menuno === 5) {
            global.submenu = 30;
            global.submenucoord[30] = 0;
          }
        }

        let closeTop = 0;
        if (button2_p() && this.twobuffer < 0) closeTop = 1;
        if (button3_p() && this.threebuffer < 0) closeTop = 1;
        if (closeTop === 1 && global.menuno === 0) {
          global.menuno = -1;
          global.interact = 0;
          this.charcon = 0;
          this.deschaver = 0;
          this.threebuffer = 2;
          this.twobuffer = 2;
          this.withInstances('obj_mainchara', (mc) => {
            mc.threebuffer = 2;
            mc.twobuffer = 2;
          });
        }
      }
    }

    if (global.interact === 6) {
      if (!this.instance_exists('obj_dialoguer')) {
        global.interact = 0;
      }
    }

    // Slide-in / slide-out HUD bars
    if (this.charcon === 1) {
      this._syncPartyRoster();
      this.drawchar = 1;
      this.bpy = 60;
      this.tpy = 80;
      if (global.interact === 5) {
        if (this.tp < (this.tpy - 1)) {
          if ((this.tpy - this.tp) <= 40) {
            this.tp += Math.round((this.tpy - this.tp) / 2.5);
          } else {
            this.tp += 30;
          }
        } else {
          this.tp = this.tpy;
        }
      } else {
        if (this.tp > 0) {
          this.tp = Math.max(0, this.tp - 30);
        }
        // When no Ch2 obj_overworld_bulletarea manages charcon, auto-hide after 60 frames out of battlemode
        if (!this.instance_exists('obj_overworld_bulletarea')) {
          const mc = this.instance_find('obj_mainchara', 0);
          if ((!mc || mc.battlemode === 0) && global.interact === 0) {
            this.chartimer += 1;
            if (this.chartimer >= 60) {
              this.charcon = 0;
              this.chartimer = 0;
            }
          } else {
            this.chartimer = 0;
          }
        }
      }
      if (this.bp < (this.bpy - 1)) {
        if ((this.bpy - this.bp) <= 40) {
          this.bp += Math.round((this.bpy - this.bp) / 2.5);
        } else {
          this.bp += 30;
        }
      } else {
        this.bp = this.bpy;
      }
    } else if (this.charcon === 0) {
      this.chartimer = 0;
      if (this.tp > 0) {
        if (this.tp >= 80) {
          this.tp -= Math.round(this.tp / 2.5);
        } else {
          this.tp -= 30;
        }
      } else {
        this.tp = 0;
      }
      if (this.bp > 0) {
        if (this.bp >= 40) {
          this.bp -= Math.round(this.bp / 2.5);
        } else {
          this.bp -= 30;
        }
      } else {
        this.bp = 0;
      }
      if (this.bp === 0) {
        this.drawchar = 0;
      }
    }

    if (this.movenoise === 1) {
      snd_play('snd_menumove');
      this.movenoise = 0;
    }
    if (this.selectnoise === 1) {
      snd_play('snd_select');
      this.selectnoise = 0;
    }
    if (this.cancelnoise === 1) {
      snd_play('snd_smallswing');
      this.cancelnoise = 0;
    }

    this.onebuffer -= 1;
    this.twobuffer -= 1;
    this.threebuffer -= 1;
    this.upbuffer -= 1;
    this.downbuffer -= 1;
  }

  draw(renderer) {
    if (!renderer) return;
    const xx = camerax();
    const yy = cameray();
    this.xx = xx;
    this.yy = yy;
    this.tpoff = (this.tp - this.tpy) + yy;
    this.bpoff = -this.bp + this.bpy + yy;

    if (this.drawchar === 1) {
      renderer.draw_set_color(c_black);
      renderer.draw_rectangle(xx - 10, (yy + 480) - this.bp - 1, xx + 650, yy + 500, false);
      renderer.draw_set_color(c_black);
      renderer.draw_rectangle(xx - 10, yy + this.tp, xx + 650, yy - 10, false);

      scr_charbox(this, renderer);

      if (global.menuno === 0) {
        this.deschaver = 0;
      }
      if (this.deschaver === 0) {
        renderer.draw_sprite_ext(this.menu_sprite, global.menucoord[0], xx + 20, (yy + this.tp) - 56, 2, 2, 0, c_white, 1);
        const msprite = [
          'spr_darkitembt',
          'spr_darkequipbt',
          'spr_darktalkbt',
          'spr_darktechbt',
          'spr_darkconfigbt',
        ];
        for (let i = 0; i < 5; i += 1) {
          let off = 1;
          if (global.menucoord[0] === i) off = 0;
          if ((global.menuno - 1) === i) off = 2;
          const spritemx = i >= 2 ? -100 : 0;
          if (i !== 2) {
            renderer.draw_sprite_ext(msprite[i], off, xx + 120 + (i * 100) + spritemx, (yy + this.tp) - 60, 2, 2, 0, c_white, 1);
          }
        }
        renderer.draw_set_color(c_white);
        scr_84_set_draw_font(renderer, 'mainbig');
        const goldStr = stringsetsubloc('D$ ~1', String(global.gold), 'obj_darkcontroller_slash_Draw_0_gml_47_0');
        renderer.draw_text(xx + 520, (yy + this.tp) - 60, string_hash_to_newline(goldStr));
      }
    }

    // CONFIG DRAW
    if (global.menuno === 5) {
      const langOff = langopt([90, 410, 420], [85, 412, 422]);
      renderer.draw_set_color(c_black);
      renderer.draw_rectangle(xx + 60, yy + langOff[0], xx + 580, yy + langOff[1], false);
      scr_darkbox(xx + 50, (yy + langOff[0]) - 10, xx + 590, yy + langOff[2], this, renderer);
      scr_84_set_draw_font(renderer, 'mainbig');

      if ((global.submenu >= 30 && global.submenu <= 33) || global.submenu === 36) {
        const xPos = global.lang === 'en' ? (xx + 170) : (xx + 150);
        const heartXPos = global.lang === 'en' ? (xx + 145) : (xx + 125);
        const selectXPos = xx + 430;
        renderer.draw_set_color(c_white);
        renderer.draw_text(xx + 270, yy + 100, string_hash_to_newline(stringsetloc('CONFIG', 'obj_darkcontroller_slash_Draw_0_gml_74_0')));
        const audvol = `${Math.round(Math.abs((global.flag[17] ?? 0.6) * 100))}%`;
        const runoff = global.flag[11] === 1
          ? stringsetloc('ON', 'obj_darkcontroller_slash_Draw_0_gml_82_1')
          : stringsetloc('OFF', 'obj_darkcontroller_slash_Draw_0_gml_82_0');
        const flashoff = global.flag[8] === 1
          ? stringsetloc('ON', 'obj_darkcontroller_slash_Draw_0_gml_83_1')
          : stringsetloc('OFF', 'obj_darkcontroller_slash_Draw_0_gml_83_0');
        const fullscreenoff = window_get_fullscreen()
          ? stringsetloc('ON', 'obj_darkcontroller_slash_Draw_0_gml_87_1')
          : stringsetloc('OFF', 'obj_darkcontroller_slash_Draw_0_gml_87_0');

        renderer.draw_sprite('spr_heart', 0, heartXPos, yy + 160 + (global.submenucoord[30] * 35));
        if (global.submenu === 33) renderer.draw_set_color(c_yellow);
        renderer.draw_text(xPos, yy + 150, string_hash_to_newline(stringsetloc('Master Volume', 'obj_darkcontroller_slash_Draw_0_gml_86_0')));
        renderer.draw_text(selectXPos, yy + 150, string_hash_to_newline(audvol));
        renderer.draw_set_color(c_white);
        renderer.draw_text(xPos, yy + 185, string_hash_to_newline(stringsetloc('Controls', 'obj_darkcontroller_slash_Draw_0_gml_91_0')));
        renderer.draw_text(xPos, yy + 220, string_hash_to_newline(stringsetloc('Simplify VFX', 'obj_darkcontroller_slash_Draw_0_gml_92_0')));
        renderer.draw_text(selectXPos, yy + 220, string_hash_to_newline(flashoff));
        renderer.draw_text(xPos, yy + 255, string_hash_to_newline(stringsetloc('Fullscreen', 'obj_darkcontroller_slash_Draw_0_gml_93_0')));
        renderer.draw_text(xx + 430, yy + 255, string_hash_to_newline(fullscreenoff));
        renderer.draw_text(xPos, yy + 290, string_hash_to_newline(this.autorun_text));
        renderer.draw_text(xx + 430, yy + 290, string_hash_to_newline(runoff));
        renderer.draw_text(xPos, yy + 325, string_hash_to_newline(stringsetloc('Return to Title', 'obj_darkcontroller_slash_Draw_0_gml_95_0')));
        renderer.draw_text(xPos, yy + 360, string_hash_to_newline(this.back_text));
      }

      if (global.submenu === 35) {
        const yOffset = global.lang === 'en' ? 0 : -4;
        renderer.draw_set_color(c_white);
        renderer.draw_text(xx + 105, yy + 100, string_hash_to_newline(stringsetloc('Function', 'obj_darkcontroller_slash_Draw_0_gml_113_0')));
        renderer.draw_text(xx + 325, yy + 100, string_hash_to_newline(stringsetloc('Key', 'obj_darkcontroller_slash_Draw_0_gml_114_0')));

        const myFunction = [
          stringsetloc('DOWN', 'obj_darkcontroller_slash_Draw_0_gml_117_0'),
          stringsetloc('RIGHT', 'obj_darkcontroller_slash_Draw_0_gml_118_0'),
          stringsetloc('UP', 'obj_darkcontroller_slash_Draw_0_gml_119_0'),
          stringsetloc('LEFT', 'obj_darkcontroller_slash_Draw_0_gml_120_0'),
          stringsetloc('CONFIRM', 'obj_darkcontroller_slash_Draw_0_gml_121_0'),
          stringsetloc('CANCEL', 'obj_darkcontroller_slash_Draw_0_gml_122_0'),
          stringsetloc('MENU', 'obj_darkcontroller_slash_Draw_0_gml_123_0'),
          stringsetloc('Reset to default', 'obj_darkcontroller_slash_Draw_0_gml_124_0'),
          stringsetloc('Finish', 'obj_darkcontroller_slash_Draw_0_gml_125_0'),
        ];
        const voff = langopt(0, -8);
        const vspacing = langopt(28, 30);
        const heartOffset = global.lang === 'en' ? 28 : 29;
        renderer.draw_sprite('spr_heart', 0, xx + 80, (yy + 150 + (global.submenucoord[35] * heartOffset) + yOffset) - 2);
        const linePadding = global.lang === 'ja' ? 1 : 0;

        for (let i = 0; i <= 8; i += 1) {
          renderer.draw_set_color(c_white);
          if (global.submenucoord[35] === i) renderer.draw_set_color(c_aqua);
          if (global.submenucoord[35] === i && this.control_select_con === 1) renderer.draw_set_color(c_red);
          if (i === 7 && this.control_flash_timer > 0) {
            renderer.draw_set_color(merge_color(c_aqua, c_yellow, (this.control_flash_timer / 10) - 0.1));
          }
          renderer.draw_text(xx + 105, yy + 140 + (i * (28 + linePadding)) + yOffset, string_hash_to_newline(myFunction[i]));
          if (i < 7) {
            const keyName = global.asc_def?.[global.input_k?.[i]] ?? String(global.input_k?.[i] ?? '');
            renderer.draw_text(xx + 325, yy + voff + 140 + (i * vspacing), string_hash_to_newline(keyName));
          }
        }
      }
    }

    // POWER DRAW
    if (global.menuno === 4) {
      let drawX = xx;
      if (global.lang === 'ja') drawX -= 15;

      renderer.draw_set_color(c_black);
      renderer.draw_rectangle(drawX + 60, yy + 90, drawX + langopt(580, 612), yy + 410, false);
      scr_darkbox(drawX + 50, yy + 80, drawX + langopt(590, 622), yy + 420, this, renderer);

      renderer.draw_set_color(c_white);
      renderer.draw_rectangle(drawX + 60, yy + 216, drawX + 60 + langopt(520, 552), yy + 216 + 5, false);
      renderer.draw_rectangle(drawX + 294, yy + 220, drawX + 294 + 5, (yy + 220 + 195) - 4, false);

      renderer.draw_sprite_ext(this._spr_dmenu_captions, 0, drawX + 124, yy + 84, 2, 2, 0, c_white, 1);
      renderer.draw_sprite_ext(this._spr_dmenu_captions, 4, drawX + 124, yy + 210, 2, 2, 0, c_white, 1);
      renderer.draw_sprite_ext(this._spr_dmenu_captions, 5, drawX + 380, yy + 210, 2, 2, 0, c_white, 1);
      renderer.draw_sprite_ext('spr_dmenu_captions', 6, drawX + langopt(340, 310), yy + 225, 1, 1, 0, c_white, 1);

      const coord = global.submenucoord[20];
      const charcoord = global.char[coord];
      this.menusiner += 1;

      renderer.draw_set_color(c_white);
      scr_84_set_draw_font(renderer, 'mainbig');
      renderer.draw_text(drawX + 130, yy + 105, string_hash_to_newline(global.charname[charcoord]));

      for (let i = 0; i < 3; i += 1) {
        const chosen = i === coord ? 1 : 0.4;
        renderer.draw_sprite_ext('spr_equipchar_ch2', global.char[i], 90 + drawX + (i * 50), 160 + yy, 2, 2, 0, c_white, chosen);
      }
      if (global.submenu === 20) {
        renderer.draw_sprite('spr_heart_harrows', this.menusiner / 20, 100 + drawX + (coord * 50), 141 + yy);
      }

      const chYoff = yy + 230;
      const chVspace = langopt(25, 28);
      let falselv = '1';
      if ((global.chapter ?? 2) === 2) {
        falselv = (global.plot ?? 0) >= 200 ? '3' : '2';
      }
      const chY = [];
      for (let i = 0; i < 6; i += 1) chY[i] = chYoff + (i * chVspace);

      renderer.draw_set_color(c_white);
      renderer.draw_text(drawX + 100, chY[0], string_hash_to_newline(stringsetloc('Attack: ', 'obj_darkcontroller_slash_Draw_0_gml_207_0')));
      draw_item_icon(drawX + 74, chY[0] + 6, 1, renderer);
      renderer.draw_text(drawX + 100, chY[1], string_hash_to_newline(stringsetloc('Defense: ', 'obj_darkcontroller_slash_Draw_0_gml_208_0')));
      draw_item_icon(drawX + 74, chY[1] + 6, 4, renderer);
      renderer.draw_text(drawX + 100, chY[2], string_hash_to_newline(stringsetloc('Magic: ', 'obj_darkcontroller_slash_Draw_0_gml_209_0')));
      draw_item_icon(drawX + 74, chY[2] + 6, 5, renderer);
      renderer.draw_text(drawX + 100, chY[5], string_hash_to_newline(stringsetloc('Guts: ', 'obj_darkcontroller_slash_Draw_0_gml_212_0')));
      draw_item_icon(drawX + 74, chY[5] + 6, 9, renderer);

      let charDesc = stringsetloc('LV1 ', 'obj_darkcontroller_slash_Draw_0_gml_214_0');
      let gutsAmount = 0;
      let fluffAmount = 0;

      if (charcoord === 1) {
        gutsAmount = (global.chapter ?? 2) === 2 ? 2 : 1;
        renderer.draw_set_color(c_dkgray);
        renderer.draw_text(drawX + 100, chY[4], string_hash_to_newline(stringsetloc('???', 'obj_darkcontroller_slash_Draw_0_gml_226_0')));
        if (this.dograndom >= 97) {
          renderer.draw_set_color(c_white);
          renderer.draw_text(drawX + 100, chY[3], string_hash_to_newline(stringsetloc('Dog:', 'obj_darkcontroller_slash_Draw_0_gml_231_0')));
          renderer.draw_sprite_ext('spr_dog_sleep', -this.threebuffer / 30, drawX + 220, chY[3] + 5, 2, 2, 0, c_white, 1);
        } else {
          renderer.draw_text(drawX + 100, chY[3], string_hash_to_newline(stringsetloc('???', 'obj_darkcontroller_slash_Draw_0_gml_236_0')));
        }
        renderer.draw_set_color(c_white);
        charDesc = stringsetsubloc('LV~1 Leader#Commands the party#with various ACTs.', falselv, 'obj_darkcontroller_slash_Draw_0_gml_272_0_b');
        if ((global.plot ?? 0) >= 60) {
          charDesc = stringsetsubloc('LV~1 Tactician#Commands the party#by ACTs. Sometimes.', falselv, 'obj_darkcontroller_slash_Draw_0_gml_273_0');
        }
        if ((global.flag?.[252] ?? 0) === 1) {
          charDesc = stringsetsubloc('LV~1 Bed Inspector#Inspects all beds#inexplicably.', falselv, 'obj_darkcontroller_slash_Draw_0_gml_274_0');
        }
        if ((global.flag?.[920] ?? 0) === 1) {
          charDesc = stringsetsubloc('LV~1 Moss Finder#Basic moss-finding#abilities.', falselv, 'obj_darkcontroller_slash_Draw_0_gml_275_0_b');
        }
        if (scr_sideb_get_phase() > 0) {
          charDesc = stringsetsubloc('LV~1 Leader#Commands.', falselv, 'obj_darkcontroller_slash_Draw_0_gml_276_0');
        }
      } else if (charcoord === 2) {
        gutsAmount = 2;
        const rudeAmount = (global.chapter ?? 2) === 2 ? 89 : 100;
        renderer.draw_text(drawX + 100, chY[3], string_hash_to_newline(stringsetloc('Rudeness ', 'obj_darkcontroller_slash_Draw_0_gml_251_0')));
        draw_item_icon(drawX + 74, chY[3] + 6, 13, renderer);
        renderer.draw_text(drawX + 230, chY[3], string_hash_to_newline(String(rudeAmount)));
        renderer.draw_text_transformed(drawX + 100, chY[4], string_hash_to_newline(stringsetloc('Purple ', 'obj_darkcontroller_slash_Draw_0_gml_311_0')), langopt(0.8, 1), 1, 0);
        draw_item_icon(drawX + 74, chY[4] + 6, 13, renderer);
        renderer.draw_text(drawX + 230, chY[4], string_hash_to_newline(stringsetloc('Yes', 'obj_darkcontroller_slash_Draw_0_gml_312_0')));
        charDesc = stringsetsubloc('LV~1 Dark Knight#Does damage using#dark energy.', falselv, 'obj_darkcontroller_slash_Draw_0_gml_314_0');
        if ((global.plot ?? 0) >= 95) {
          charDesc = stringsetsubloc('LV~1 Healing Master#Can use ultimate#healing. (Losers!)', falselv, 'obj_darkcontroller_slash_Draw_0_gml_315_0');
        }
        if ((global.flag?.[922] ?? 0) === 1) {
          charDesc = stringsetsubloc('LV~1 Moss Enjoyer#Supports those#that find moss.', falselv, 'obj_darkcontroller_slash_Draw_0_gml_316_0');
        }
      } else if (charcoord === 3) {
        gutsAmount = 0;
        fluffAmount = 2;
        charDesc = stringsetsubloc('LV~1 Dark Prince#Dark-World being.#Has friends now.', falselv, 'obj_darkcontroller_slash_Draw_0_gml_356_0');
        if (global.flag?.[325] === 1) charDesc = stringsetsubloc('LV~1 Hug Prince#Receives and#gives many hugs.', falselv, 'obj_darkcontroller_slash_Draw_0_gml_357_0');
        if (global.flag?.[325] === 2) charDesc = stringsetsubloc('LV~1 Pose Prince#Poses for photos#at times.', falselv, 'obj_darkcontroller_slash_Draw_0_gml_358_0');
        if (global.flag?.[325] === 3) charDesc = stringsetsubloc('LV~1 Rude Prince#Friends with a#rude gesturer.', falselv, 'obj_darkcontroller_slash_Draw_0_gml_359_0');
        if (global.flag?.[325] === 4) charDesc = stringsetsubloc("LV~1 Blank Prince#Doesn't even#have a photo.", falselv, 'obj_darkcontroller_slash_Draw_0_gml_360_0');

        renderer.draw_text(drawX + 100, chY[3], string_hash_to_newline(stringsetloc('Sweetness ', 'obj_darkcontroller_slash_Draw_0_gml_362_0')));
        draw_item_icon(drawX + 74, chY[3] + 6, 15, renderer);
        if (global.lang === 'ja') {
          renderer.draw_text((drawX + 230 + 14) - 4, chY[3], ':');
          renderer.draw_text((drawX + 230 + 14 + 16) - 2, chY[3], '97');
        } else {
          renderer.draw_text(drawX + 230, chY[3], '97');
        }
        const scale = global.lang === 'ja' ? 1 : 0.8;
        renderer.draw_text_transformed(drawX + 100, chY[4], string_hash_to_newline(stringsetloc('Fluffiness', 'obj_darkcontroller_slash_Draw_0_gml_286_0')), scale, 1, 0);
        draw_item_icon(drawX + 74, chY[4] + 6, 12, renderer);
        for (let i = 0; i < fluffAmount; i += 1) {
          draw_item_icon(drawX + 230 + (i * 20), chY[4] + 6, 12, renderer);
        }
      } else if (charcoord === 4) {
        gutsAmount = 0;
        charDesc = stringsetloc('LV1 Snowcaster#Might be able to#use some cool moves.', 'obj_darkcontroller_slash_Draw_0_gml_382_0');
        if ((global.flag?.[925] ?? 0) > 0) {
          charDesc = stringsetsubloc('LV~1 Frostmancer#Freezes the enemy.', falselv, 'obj_darkcontroller_slash_Draw_0_gml_383_0');
        }
        if (global.charweapon?.[4] === 13) {
          charDesc = stringsetsubloc('LV~1 Ice Trancer#Receives pain to#become stronger.', falselv, 'obj_darkcontroller_slash_Draw_0_gml_384_0');
        }
        if (global.flag?.[921] === 1 && scr_sideb_get_phase() === 0) {
          charDesc = stringsetsubloc('LV~1 Moss Neutral#Neither chaotic nor#lawful to moss.', falselv, 'obj_darkcontroller_slash_Draw_0_gml_385_0');
        }
        const coldnessAmount = Math.max(47, Math.min(100, 47 + ((global.flag?.[925] ?? 0) * 7)));
        renderer.draw_text(drawX + 100, chY[3], string_hash_to_newline(stringsetloc('Coldness ', 'obj_darkcontroller_slash_Draw_0_gml_388_0')));
        draw_item_icon(drawX + 74, chY[3] + 6, 17, renderer);
        renderer.draw_text(drawX + 230, chY[3], String(coldnessAmount));
        renderer.draw_text_transformed(drawX + 100, chY[4], string_hash_to_newline(stringsetloc('Boldness', 'obj_darkcontroller_slash_Draw_0_gml_391_0')), langopt(0.8, 1), 1, 0);
        draw_item_icon(drawX + 74, chY[4] + 6, 16, renderer);
        const boldnessAmount = Math.min(-12 + (((global.plot ?? 0) - 70) * 3), 100);
        renderer.draw_text(drawX + 230, chY[4], String(boldnessAmount));
      }

      renderer.draw_text(drawX + 320, yy + 105, string_hash_to_newline(charDesc));
      const gutsXoff = langopt(0, 16);
      for (let i = 0; i < gutsAmount; i += 1) {
        draw_item_icon(drawX + 190 + (i * 20) + gutsXoff, chY[5] + 6, 9, renderer);
      }

      const atsum = (global.at[charcoord] ?? 0) + (global.itemat[charcoord]?.[0] ?? 0) + (global.itemat[charcoord]?.[1] ?? 0) + (global.itemat[charcoord]?.[2] ?? 0);
      const dfsum = (global.df[charcoord] ?? 0) + (global.itemdf[charcoord]?.[0] ?? 0) + (global.itemdf[charcoord]?.[1] ?? 0) + (global.itemdf[charcoord]?.[2] ?? 0);
      const magsum = (global.mag[charcoord] ?? 0) + (global.itemmag[charcoord]?.[0] ?? 0) + (global.itemmag[charcoord]?.[1] ?? 0) + (global.itemmag[charcoord]?.[2] ?? 0);

      renderer.draw_text(drawX + 230, chY[0], String(Math.floor(atsum)));
      renderer.draw_text(drawX + 230, chY[1], String(Math.floor(dfsum)));
      renderer.draw_text(drawX + 230, chY[2], String(Math.floor(magsum)));

      const spellXoff = langopt(0, -10);
      for (let i = 0; i < 6; i += 1) {
        if ((global.spell?.[charcoord]?.[i] ?? 0) > 0) {
          let gray = 0;
          if ((global.spellusable?.[charcoord]?.[i] ?? 0) === 0) gray = 1;
          if ((global.spellcost?.[charcoord]?.[i] ?? 0) > (global.tension ?? 0)) gray = 1;
          renderer.draw_set_color(gray === 0 ? c_white : c_gray);
          const pctStr = `${Math.round(((global.spellcost[charcoord][i] ?? 0) / (global.maxtension || 250)) * 100)}%`;
          if (global.lang === 'ja') {
            renderer.draw_text(drawX + 310, chY[i], pctStr);
            renderer.draw_text(drawX + 390 + spellXoff, chY[i], string_hash_to_newline(global.spellname[charcoord][i]));
          } else {
            renderer.draw_text(drawX + 340, chY[i], pctStr);
            renderer.draw_text(drawX + 410 + spellXoff, chY[i], string_hash_to_newline(global.spellname[charcoord][i]));
          }
        }
      }

      if (global.submenu === 21) {
        const jpxoff = global.lang === 'ja' ? 40 : 0;
        renderer.draw_sprite('spr_heart', 0, drawX + 320 + jpxoff, yy + 240 + (global.submenucoord[21] * 25));
      }
      if (this.deschaver === 1) {
        renderer.draw_set_color(c_white);
        renderer.draw_text(drawX + 20, yy + 10, string_hash_to_newline(global.spelldesc?.[charcoord]?.[global.submenucoord[21]] ?? ' '));
      }
    }

    // EQUIP DRAW
    if (global.menuno === 2) {
      let drawX = xx;
      if (global.lang === 'ja') drawX -= 22;

      renderer.draw_set_color(c_black);
      const chVspace = langopt(27, 28);
      const lnXoff1 = langopt(580, 626);
      const lnXoff2 = langopt(590, 636);
      renderer.draw_rectangle(drawX + 60, yy + 90, drawX + lnXoff1, yy + 410, false);
      scr_darkbox(drawX + 50, yy + 80, drawX + lnXoff2, yy + 420, this, renderer);

      renderer.draw_set_color(c_white);
      renderer.draw_rectangle(drawX + 270, yy + 91, drawX + 275, yy + 91 + 135, false);
      const langOff = global.lang === 'en' ? -4 : 0;
      const spr = this._spr_dmenu_captions;
      renderer.draw_rectangle(drawX + 59, yy + 221, drawX + langopt(584, 628) + langOff, yy + 221 + 5, false);
      renderer.draw_rectangle(drawX + 323, yy + 221, drawX + 323 + 5, yy + 221 + 190, false);

      renderer.draw_sprite_ext(spr, 0, drawX + 118, yy + 86, 2, 2, 0, c_white, 1);
      renderer.draw_sprite_ext(spr, 1, drawX + 376, yy + 86, 2, 2, 0, c_white, 1);
      if (global.submenucoord[11] === 1 || global.submenucoord[11] === 2) {
        renderer.draw_sprite_ext(spr, 2, drawX + 372, yy + 216, 2, 2, 0, c_white, 1);
      } else {
        renderer.draw_sprite_ext(spr, 3, drawX + 372, yy + 216, 2, 2, 0, c_white, 1);
      }
      renderer.draw_sprite_ext(spr, 4, drawX + 116, yy + 216, 2, 2, 0, c_white, 1);

      const coord = global.submenucoord[10];
      const charcoord = global.char[coord];
      this.menusiner += 1;

      renderer.draw_set_color(c_white);
      scr_84_set_draw_font(renderer, 'mainbig');
      const charnameXoff = langopt(0, -25);
      renderer.draw_text(drawX + 135 + charnameXoff, yy + 107, string_hash_to_newline(global.charname[charcoord]));

      for (let i = 0; i < 3; i += 1) {
        const chosen = i === coord ? 1 : 0.4;
        renderer.draw_sprite_ext('spr_equipchar_ch2', global.char[i], 90 + drawX + (i * 50), 160 + yy, 2, 2, 0, c_white, chosen);
      }
      if (global.submenu === 10) {
        renderer.draw_sprite('spr_heart_harrows', this.menusiner / 20, 100 + drawX + (coord * 50), 142 + yy);
      }

      const bicon = charcoord === 4 ? 5 : charcoord - 1;
      if (global.submenu !== 11) {
        renderer.draw_sprite_ext('spr_dmenu_equip', bicon, drawX + 302, yy + 108, 2, 2, 0, c_white, 1);
        renderer.draw_sprite_ext('spr_dmenu_equip', 3, drawX + 302, yy + 142, 2, 2, 0, c_white, 1);
        renderer.draw_sprite_ext('spr_dmenu_equip', 4, drawX + 302, yy + 172, 2, 2, 0, c_white, 1);
      } else {
        if (global.submenucoord[11] === 0) {
          renderer.draw_sprite('spr_heart', 0, drawX + 308, yy + 122);
        } else {
          renderer.draw_sprite_ext('spr_dmenu_equip', bicon, drawX + 302, yy + 108, 2, 2, 0, c_white, 1);
        }
        if (global.submenucoord[11] === 1) {
          renderer.draw_sprite('spr_heart', 0, drawX + 308, yy + 152);
        } else {
          renderer.draw_sprite_ext('spr_dmenu_equip', 3, drawX + 302, yy + 142, 2, 2, 0, c_white, 1);
        }
        if (global.submenucoord[11] === 2) {
          renderer.draw_sprite('spr_heart', 0, drawX + 308, yy + 182);
        } else {
          renderer.draw_sprite_ext('spr_dmenu_equip', 4, drawX + 302, yy + 172, 2, 2, 0, c_white, 1);
        }
      }

      if ((this.charweaponname?.[charcoord] ?? ' ') !== ' ') {
        renderer.draw_text(drawX + 365, yy + 112, string_hash_to_newline(this.charweaponname[charcoord]));
        draw_item_icon(drawX + 343, yy + 118, this.charweaponicon[charcoord], renderer);
      } else {
        renderer.draw_set_color(c_dkgray);
        renderer.draw_text(drawX + 365, yy + 112, string_hash_to_newline(stringsetloc('(Nothing)', 'obj_darkcontroller_slash_Draw_0_gml_453_0')));
        renderer.draw_set_color(c_white);
      }

      if ((global.chararmor1?.[charcoord] ?? 0) !== 0) {
        renderer.draw_text(drawX + 365, yy + 142, string_hash_to_newline(this.chararmor1name[charcoord]));
        draw_item_icon(drawX + 343, yy + 148, this.chararmor1icon[charcoord], renderer);
      } else {
        renderer.draw_set_color(c_dkgray);
        renderer.draw_text(drawX + 365, yy + 142, string_hash_to_newline(stringsetloc('(Nothing)', 'obj_darkcontroller_slash_Draw_0_gml_465_0')));
        renderer.draw_set_color(c_white);
      }

      if ((global.chararmor2?.[charcoord] ?? 0) !== 0) {
        renderer.draw_text(drawX + 365, yy + 172, string_hash_to_newline(this.chararmor2name[charcoord]));
        draw_item_icon(drawX + 343, yy + 178, this.chararmor2icon[charcoord], renderer);
      } else {
        renderer.draw_set_color(c_dkgray);
        renderer.draw_text(drawX + 365, yy + 172, string_hash_to_newline(stringsetloc('(Nothing)', 'obj_darkcontroller_slash_Draw_0_gml_477_0')));
        renderer.draw_set_color(c_white);
      }

      const eqXoff = langopt(0, -6);
      if (global.submenucoord[11] === 0) {
        let j = 0;
        for (let i = this.pagemax[0]; i < (this.pagemax[0] + 6); i += 1) {
          let g = 0;
          if (charcoord === 1 && this.weaponchar1[i] === 0) g = 1;
          if (charcoord === 2 && this.weaponchar2[i] === 0) g = 1;
          if (charcoord === 3 && this.weaponchar3[i] === 0) g = 1;
          if (charcoord === 4 && this.weaponchar4[i] === 0) g = 1;
          renderer.draw_set_color(g === 0 ? c_white : c_gray);
          draw_item_icon(drawX + 364 + eqXoff, yy + 236 + (j * chVspace), this.weaponicon[i], renderer);
          if ((global.weapon[i] ?? 0) !== 0) {
            renderer.draw_text(drawX + 384 + eqXoff, yy + 230 + (j * chVspace), string_hash_to_newline(this.weaponname[i]));
          } else {
            renderer.draw_set_color(c_dkgray);
            renderer.draw_text(drawX + 384 + eqXoff, yy + 230 + (j * chVspace), string_hash_to_newline(stringsetloc('---------', 'obj_darkcontroller_slash_Draw_0_gml_585_0')));
          }
          j += 1;
        }
      }

      if (global.submenucoord[11] === 1 || global.submenucoord[11] === 2) {
        let j = 0;
        for (let i = this.pagemax[1]; i < (6 + this.pagemax[1]); i += 1) {
          let g = 0;
          if (charcoord === 1 && this.armorchar1[i] === 0) g = 1;
          if (charcoord === 2 && this.armorchar2[i] === 0) g = 1;
          if (charcoord === 3 && this.armorchar3[i] === 0) g = 1;
          if (charcoord === 4 && this.armorchar4[i] === 0) g = 1;
          renderer.draw_set_color(g === 0 ? c_white : c_gray);
          draw_item_icon(drawX + 364, yy + 236 + (j * chVspace), this.armoricon[i], renderer);
          if ((global.armor[i] ?? 0) !== 0) {
            renderer.draw_text(drawX + 384, yy + 230 + (j * chVspace), string_hash_to_newline(this.armorname[i]));
          } else {
            renderer.draw_set_color(c_dkgray);
            renderer.draw_text(drawX + 384, yy + 230 + (j * chVspace), string_hash_to_newline(stringsetloc('---------', 'obj_darkcontroller_slash_Draw_0_gml_609_0')));
          }
          j += 1;
        }
      }

      if (global.submenu === 12 || global.submenu === 13 || global.submenu === 14) {
        const equipmenumax = 47;
        const scrollXoff = langopt(0, 50);
        const pm = global.submenu === 12 ? 0 : 1;
        renderer.draw_sprite('spr_heart', 0, drawX + 344 + eqXoff, yy + 240 + ((global.submenucoord[global.submenu] - this.pagemax[pm]) * 27));
        renderer.draw_set_color(c_dkgray);
        renderer.draw_rectangle(drawX + 555 + scrollXoff, yy + 260, drawX + 560 + scrollXoff, yy + 263 + 115, false);
        renderer.draw_set_color(c_white);
        const thumbY = this.pagemax[pm] * 2.738095238095238;
        renderer.draw_rectangle(drawX + 555 + scrollXoff, (yy + 260 + thumbY) - 1, drawX + 560 + scrollXoff, yy + 263 + thumbY + 1, false);
        if (this.pagemax[pm] > 0) {
          renderer.draw_sprite_ext('spr_morearrow', 0, drawX + 551 + scrollXoff, (yy + 250) - (Math.sin(this.cur_jewel / 12) * 3), 1, -1, 0, c_white, 1);
        }
        if ((5 + this.pagemax[pm]) < equipmenumax) {
          renderer.draw_sprite_ext('spr_morearrow', 0, drawX + 551 + scrollXoff, yy + 385 + (Math.sin(this.cur_jewel / 12) * 3), 1, 1, 0, c_white, 1);
        }
      }

      renderer.draw_set_color(c_white);
      const descoff = global.lang === 'en' ? 0 : 20;
      let txt = '';
      if (global.submenu === 11) {
        if (global.submenucoord[11] === 0) txt = this.charweapondesc[charcoord];
        if (global.submenucoord[11] === 1) txt = this.chararmor1desc[charcoord];
        if (global.submenucoord[11] === 2) txt = this.chararmor2desc[charcoord];
      }
      if (global.submenu === 12) txt = this.weapondesc[global.submenucoord[12]];
      if (global.submenu === 13 || global.submenu === 14) txt = this.armordesc[global.submenucoord[global.submenu]];
      if (txt !== '') {
        renderer.draw_text(drawX + 20 + descoff, yy + 10, string_hash_to_newline(txt));
      }

      renderer.draw_set_color(c_white);
      renderer.draw_text(drawX + 100, yy + 230 + (chVspace * 0), string_hash_to_newline(stringsetloc('Attack: ', 'obj_darkcontroller_slash_Draw_0_gml_586_0')));
      draw_item_icon(drawX + 74, yy + 236 + (chVspace * 0), 1, renderer);
      renderer.draw_text(drawX + 100, yy + 230 + (chVspace * 1), string_hash_to_newline(stringsetloc('Defense: ', 'obj_darkcontroller_slash_Draw_0_gml_587_0')));
      draw_item_icon(drawX + 74, yy + 236 + (chVspace * 1), 4, renderer);
      renderer.draw_text(drawX + 100, yy + 230 + (chVspace * 2), string_hash_to_newline(stringsetloc('Magic: ', 'obj_darkcontroller_slash_Draw_0_gml_588_0')));
      draw_item_icon(drawX + 74, yy + 236 + (chVspace * 2), 5, renderer);

      const atsum = Math.floor((global.at[charcoord] ?? 0) + (global.itemat[charcoord]?.[0] ?? 0) + (global.itemat[charcoord]?.[1] ?? 0) + (global.itemat[charcoord]?.[2] ?? 0));
      const dfsum = Math.floor((global.df[charcoord] ?? 0) + (global.itemdf[charcoord]?.[0] ?? 0) + (global.itemdf[charcoord]?.[1] ?? 0) + (global.itemdf[charcoord]?.[2] ?? 0));
      const magsum = Math.floor((global.mag[charcoord] ?? 0) + (global.itemmag[charcoord]?.[0] ?? 0) + (global.itemmag[charcoord]?.[1] ?? 0) + (global.itemmag[charcoord]?.[2] ?? 0));

      if (global.submenu === 12 || global.submenu === 13 || global.submenu === 14) {
        const cur = global.submenucoord[global.submenu];
        let g = 0;
        if (global.submenu === 12) {
          if (charcoord === 1 && this.weaponchar1[cur] === 0) g = 1;
          if (charcoord === 2 && this.weaponchar2[cur] === 0) g = 1;
          if (charcoord === 3 && this.weaponchar3[cur] === 0) g = 1;
          if (charcoord === 4 && this.weaponchar4[cur] === 0) g = 1;
        } else {
          if (charcoord === 1 && this.armorchar1[cur] === 0) g = 1;
          if (charcoord === 2 && this.armorchar2[cur] === 0) g = 1;
          if (charcoord === 3 && this.armorchar3[cur] === 0) g = 1;
          if (charcoord === 4 && this.armorchar4[cur] === 0) g = 1;
        }

        const abilitytext = [
          this.charweaponability[charcoord],
          this.chararmor1ability[charcoord],
          this.chararmor2ability[charcoord],
        ];
        const abilitycolor = [4210752, 4210752, 4210752];
        const abilityicon = [
          this.charweaponabilityicon[charcoord],
          this.chararmor1abilityicon[charcoord],
          this.chararmor2abilityicon[charcoord],
        ];

        if (g === 0 && global.submenu === 12) {
          const atup = this.weaponat[cur] - (global.itemat[charcoord]?.[0] ?? 0);
          const dfup = this.weapondf[cur] - (global.itemdf[charcoord]?.[0] ?? 0);
          const magup = this.weaponmag[cur] - (global.itemmag[charcoord]?.[0] ?? 0);
          abilitycolor[0] = 16777215;
          abilityicon[0] = this.weaponabilityicon[cur];
          if (this.weaponability[cur] !== abilitytext[0]) {
            abilitycolor[0] = 65535;
            if (this.weaponability[cur] === ' ') abilitycolor[0] = 255;
          }
          abilitytext[0] = this.weaponability[cur];

          renderer.draw_set_color(c_white);
          let atupsign = '';
          if (atup > 0) { renderer.draw_set_color(c_yellow); atupsign = '+'; }
          if (atup < 0) renderer.draw_set_color(c_red);
          const s1String = langopt(`${atsum + atup}(${atupsign}${atup})`, String(atsum + atup));
          renderer.draw_text(drawX + 230, yy + 230 + (chVspace * 0), s1String);

          renderer.draw_set_color(c_white);
          if (dfup > 0) renderer.draw_set_color(c_yellow);
          if (dfup < 0) renderer.draw_set_color(c_red);
          renderer.draw_text(drawX + 230, yy + 230 + (chVspace * 1), String(dfsum + dfup));

          renderer.draw_set_color(c_white);
          if (magup > 0) renderer.draw_set_color(c_yellow);
          if (magup < 0) renderer.draw_set_color(c_red);
          renderer.draw_text(drawX + 230, yy + 230 + (chVspace * 2), String(magsum + magup));
        }

        if (g === 0 && (global.submenu === 13 || global.submenu === 14)) {
          const arno = global.submenu - 12;
          const atup = this.armorat[cur] - (global.itemat[charcoord]?.[arno] ?? 0);
          const dfup = this.armordf[cur] - (global.itemdf[charcoord]?.[arno] ?? 0);
          const magup = this.armormag[cur] - (global.itemmag[charcoord]?.[arno] ?? 0);
          abilitycolor[arno] = 16777215;
          abilityicon[arno] = this.armorabilityicon[cur];
          if (this.armorability[cur] !== abilitytext[arno]) {
            abilitycolor[arno] = 65535;
            if (this.armorability[cur] === ' ') abilitycolor[arno] = 255;
          }
          abilitytext[arno] = this.armorability[cur];

          renderer.draw_set_color(c_white);
          if (atup > 0) renderer.draw_set_color(c_yellow);
          if (atup < 0) renderer.draw_set_color(c_red);
          renderer.draw_text(drawX + 230, yy + 230 + (chVspace * 0), String(atsum + atup));

          renderer.draw_set_color(c_white);
          if (dfup > 0) renderer.draw_set_color(c_yellow);
          if (dfup < 0) renderer.draw_set_color(c_red);
          renderer.draw_text(drawX + 230, yy + 230 + (chVspace * 1), String(dfsum + dfup));

          renderer.draw_set_color(c_white);
          if (magup > 0) renderer.draw_set_color(c_yellow);
          if (magup < 0) renderer.draw_set_color(c_red);
          renderer.draw_text(drawX + 230, yy + 230 + (chVspace * 2), String(magsum + magup));
        }

        if (g === 1) {
          renderer.draw_text(drawX + 230, yy + 230 + (chVspace * 0), String(atsum));
          renderer.draw_text(drawX + 230, yy + 230 + (chVspace * 1), String(dfsum));
          renderer.draw_text(drawX + 230, yy + 230 + (chVspace * 2), String(magsum));
        }

        for (let i = 0; i < 3; i += 1) {
          if (abilitytext[i] === ' ') {
            renderer.draw_set_color(abilitycolor[i]);
            renderer.draw_text(drawX + 100, yy + 230 + (chVspace * (i + 3)), string_hash_to_newline(stringsetloc('(No ability.)', 'obj_darkcontroller_slash_Draw_0_gml_766_0')));
          } else {
            renderer.draw_set_color(abilitycolor[i]);
            renderer.draw_text(drawX + 100, yy + 230 + (chVspace * (i + 3)), string_hash_to_newline(abilitytext[i]));
            renderer.draw_set_color(c_orange);
            draw_item_icon(drawX + 74, yy + 238 + (chVspace * (i + 3)), abilityicon[i], renderer);
          }
        }
      } else {
        renderer.draw_text(drawX + 230, yy + 230 + (chVspace * 0), String(atsum));
        renderer.draw_text(drawX + 230, yy + 230 + (chVspace * 1), String(dfsum));
        renderer.draw_text(drawX + 230, yy + 230 + (chVspace * 2), String(magsum));

        const abilitytext = [
          this.charweaponability[charcoord],
          this.chararmor1ability[charcoord],
          this.chararmor2ability[charcoord],
        ];
        const abilityicon = [
          this.charweaponabilityicon[charcoord],
          this.chararmor1abilityicon[charcoord],
          this.chararmor2abilityicon[charcoord],
        ];
        for (let i = 0; i < 3; i += 1) {
          if (abilitytext[i] === ' ') {
            renderer.draw_set_color(c_dkgray);
            renderer.draw_text(drawX + 100, yy + 230 + (chVspace * (i + 3)), string_hash_to_newline(stringsetloc('(No ability.)', 'obj_darkcontroller_slash_Draw_0_gml_803_0')));
          } else {
            renderer.draw_set_color(16777215);
            renderer.draw_text(drawX + 100, yy + 230 + (chVspace * (i + 3)), string_hash_to_newline(abilitytext[i]));
            renderer.draw_set_color(c_orange);
            draw_item_icon(drawX + 74, yy + 238 + (chVspace * (i + 3)), abilityicon[i], renderer);
          }
        }
      }
    }

    // ITEM DRAW
    if (global.menuno === 1) {
      renderer.draw_set_color(c_black);
      renderer.draw_rectangle(xx + langopt(70, 46), yy + 90, xx + langopt(570, 594), yy + 360, false);
      scr_darkbox(xx + langopt(60, 36), yy + 80, xx + langopt(580, 604), yy + 370, this, renderer);
      scr_84_set_draw_font(renderer, 'mainbig');
      scr_itemname(global);

      if (global.submenu === 1) {
        renderer.draw_sprite('spr_heart', 0, xx + langopt(155, 134) + (120 * global.submenucoord[1]), yy + 120);
      }

      renderer.draw_set_color(c_white);
      const itemoff = langopt([180, 300, 420], [158, 278, 398]);
      const tabKeys = [
        stringsetloc('USE', 'obj_darkcontroller_slash_Draw_0_gml_837_0'),
        stringsetloc('TOSS', 'obj_darkcontroller_slash_Draw_0_gml_839_0'),
        stringsetloc('KEY', 'obj_darkcontroller_slash_Draw_0_gml_841_0'),
      ];
      for (let t = 0; t < 3; t += 1) {
        if (global.submenu > 1) {
          renderer.draw_set_color(global.submenucoord[1] === t ? c_orange : c_gray);
        } else {
          renderer.draw_set_color(c_white);
        }
        renderer.draw_text(xx + itemoff[t], yy + 110, string_hash_to_newline(tabKeys[t]));
      }

      if (global.submenu >= 2 && global.submenu <= 6 && global.submenu !== 4) {
        const sm = global.submenucoord[2];
        const yheart = (Math.floor(sm / 2) * 30) + 162 + yy;
        let xheart = langopt(120, 72) + xx;
        if (sm === 1 || sm === 3 || sm === 5 || sm === 7 || sm === 9 || sm === 11) {
          xheart = langopt(330, 334) + xx;
        }
        if (global.submenu === 2 || global.submenu === 3) {
          renderer.draw_sprite('spr_heart', 0, xheart, yheart);
        }
        renderer.draw_set_color(c_white);
        renderer.draw_text(xx + 20, yy + 10, string_hash_to_newline(this.itemdesc[sm]));
      }

      if (global.submenu === 7) {
        renderer.draw_set_color(c_white);
        const tossMsg = stringsetsubloc(
          'Really throw away the#~1?',
          global.itemname[global.submenucoord[2]],
          'obj_darkcontroller_slash_Draw_0_gml_956_0',
        );
        renderer.draw_text(xx + 20, yy + 10, string_hash_to_newline(tossMsg));
      }

      if (global.submenucoord[1] !== 2) {
        renderer.draw_set_color(this.bcolor);
        for (let i = 0; i < 6; i += 1) {
          renderer.draw_text(xx + langopt(148, 94), yy + 154 + (30 * i), string_hash_to_newline(global.itemname[i * 2]));
          renderer.draw_text(xx + 358, yy + 154 + (30 * i), string_hash_to_newline(global.itemname[(i * 2) + 1]));
        }
        renderer.draw_set_color(global.submenu === 1 ? c_gray : c_white);
        for (let i = 0; i < 6; i += 1) {
          renderer.draw_text(xx + langopt(146, 92), yy + 152 + (30 * i), string_hash_to_newline(global.itemname[i * 2]));
          renderer.draw_text(xx + 356, yy + 152 + (30 * i), string_hash_to_newline(global.itemname[(i * 2) + 1]));
        }
      }

      if (global.submenucoord[1] === 2) {
        scr_keyiteminfo_all(this, global, this._buildCtx());
        renderer.draw_set_color(this.bcolor);
        for (let i = 0; i < 6; i += 1) {
          renderer.draw_text(xx + langopt(148, 94), yy + 154 + (30 * i), string_hash_to_newline(this.keyitemname[i * 2]));
          renderer.draw_text(xx + 358, yy + 154 + (30 * i), string_hash_to_newline(this.keyitemname[(i * 2) + 1]));
        }
        renderer.draw_set_color(global.submenu === 1 ? c_gray : c_white);
        for (let i = 0; i < 6; i += 1) {
          if (global.submenu === 4) {
            renderer.draw_set_color(this.keyitemusable[i * 2] === 1 ? c_white : c_ltgray);
          }
          renderer.draw_text(xx + langopt(146, 92), yy + 152 + (30 * i), string_hash_to_newline(this.keyitemname[i * 2]));
          if (global.submenu === 4) {
            renderer.draw_set_color(this.keyitemusable[(i * 2) + 1] === 1 ? c_white : c_ltgray);
          }
          renderer.draw_text(xx + 356, yy + 152 + (30 * i), string_hash_to_newline(this.keyitemname[(i * 2) + 1]));
        }
        if (global.submenu === 4) {
          const sm = global.submenucoord[4];
          const yheart = (Math.floor(sm / 2) * 30) + 162 + yy;
          let xheart = langopt(120, 72) + xx;
          if (sm === 1 || sm === 3 || sm === 5 || sm === 7 || sm === 9 || sm === 11) {
            xheart = langopt(330, 334) + xx;
          }
          renderer.draw_sprite('spr_heart', 0, xheart, yheart);
          renderer.draw_set_color(c_white);
          renderer.draw_text(xx + 20, yy + 10, string_hash_to_newline(this.keyitemdesc[sm]));
        }
      }
    }

    renderer.resetDrawState();
  }
}

export {
  initItemDatabases,
  registerDarkMenuObjects,
  obj_healwriter,
  obj_menuwriter,
  obj_lancergotchi,
  scr_debug,
};
