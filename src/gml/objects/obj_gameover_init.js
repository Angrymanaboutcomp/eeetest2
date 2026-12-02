/**
 * Deltarune Chapter 2 Game Over sequence objects & `scr_gameover` entry point.
 * 1:1 port of:
 * - raw_dump/gml/gml_GlobalScript_scr_gameover.gml
 * - raw_dump/gml/gml_GlobalScript_scr_marker.gml
 * - raw_dump/gml/gml_Object_obj_gameover_init_Create_0.gml & Step_0.gml
 * - raw_dump/ch1/raw_dump/gml/gml_Object_obj_gameover_init_Create_0.gml & Step_0.gml
 * - raw_dump/gml/gml_Object_obj_gameoverbg_Create_0.gml & Step_0.gml
 * - raw_dump/gml/gml_Object_obj_fadeout_Create_0.gml, Draw_0.gml, Other_5.gml (re-exported from obj_door.js)
 */

import { GMObject } from '../../engine/Instance.js';
import { global, getRuntimeRefs } from '../globals.js';
import { button1_p } from '../scripts/scr_controls.js';
import {
  camerax,
  cameray,
  i_ex,
  instance_create,
  instance_find,
  random,
  room_goto,
  snd_play,
  snd_stop_all,
  __view_get,
  e__VW,
} from '../scripts/gml_helpers.js';
import { snd_free_all } from '../scripts/scr_music.js';
import { scr_tempload } from '../scripts/scr_save.js';
import { obj_fadeout, registerDoorObjects } from './obj_door.js';

export { obj_fadeout };

/**
 * Generic visual marker object (`obj_marker`) with GM2 speed/gravity/friction physics at 30 FPS.
 * Source: raw_dump/objects_meta.json (`obj_marker`), raw_dump/gml/gml_GlobalScript_scr_marker.gml
 */
export class obj_marker extends GMObject {
  static objectName = 'obj_marker';

  create() {
    this.image_speed = 0;
    if (this.gravity === undefined) this.gravity = 0;
    if (this.gravity_direction === undefined) this.gravity_direction = 0;
    if (this.friction === undefined) this.friction = 0;
  }

  step() {
    if (this.friction !== 0 && this.speed !== 0) {
      if (this.friction > 0 && Math.abs(this.speed) <= this.friction) {
        this.speed = 0;
      } else {
        this.speed -= Math.sign(this.speed) * this.friction;
      }
    }
    if (this.gravity !== 0) {
      const rad = ((Number(this.gravity_direction) || 0) * Math.PI) / 180;
      this.hspeed += this.gravity * Math.cos(rad);
      this.vspeed -= this.gravity * Math.sin(rad);
    }
  }
}

/**
 * 1:1 port of GML `scr_marker(x, y, sprite)`.
 * Source: raw_dump/gml/gml_GlobalScript_scr_marker.gml
 */
export function scr_marker(x, y, sprite) {
  registerGameOverObjects(getRuntimeRefs().instances);
  const thismarker = instance_create(x, y, obj_marker);
  if (thismarker) {
    thismarker.sprite_index = sprite;
    thismarker.image_speed = 0;
  }
  return thismarker;
}

/**
 * Frees a dynamic sprite (e.g. `global.screenshot`) registered on Renderer.
 */
export function sprite_delete(spriteName) {
  if (!spriteName) return false;
  const renderer = getRuntimeRefs().renderer;
  if (renderer && typeof renderer.deleteSprite === 'function') {
    return renderer.deleteSprite(spriteName);
  }
  return false;
}

/**
 * Chapter 2 Game Over background image (`spr_gameoverbg_neo` fading in at 0.02/frame at 30 FPS).
 * Source: raw_dump/gml/gml_Object_obj_gameoverbg_Create_0.gml & Step_0.gml
 */
export class obj_gameoverbg extends GMObject {
  static objectName = 'obj_gameoverbg';

  create() {
    this.sprite_index = 'spr_gameoverbg_neo';
    this.image_alpha = 0;
    this.image_speed = 0;
  }

  step() {
    if (this.image_alpha < 1) {
      this.image_alpha = Math.min(1, this.image_alpha + 0.02);
    }
  }
}

/**
 * Heart shatter + screenshot transition controller in `room_gameover`.
 * Source:
 * - raw_dump/gml/gml_Object_obj_gameover_init_Create_0.gml
 * - raw_dump/gml/gml_Object_obj_gameover_init_Step_0.gml
 * - raw_dump/ch1/raw_dump/gml/gml_Object_obj_gameover_init_Create_0.gml & Step_0.gml
 */
export class obj_gameover_init extends GMObject {
  static objectName = 'obj_gameover_init';

  create() {
    registerGameOverObjects(this._manager || getRuntimeRefs().instances);
    this.sprite_index = 'spr_heart';
    this.image_speed = 0;
    this.visible = false;
    this.bg = scr_marker(0, 0, global.screenshot);
    this.timer = 0;
    this.Z_COUNT = 0;
    global.interact = 0;
  }

  roomEnd() {
    if (global.screenshot) {
      sprite_delete(global.screenshot);
      global.screenshot = null;
    }
  }

  step() {
    this.timer += 1;

    if (this.timer === 1) {
      snd_free_all();
    }

    if (this.timer === 30) {
      if (this.bg && !this.bg.destroyed) {
        this.bg.instance_destroy();
      }
      this.visible = true;
      this.x = Number(global.heartx) || 0;
      this.y = Number(global.hearty) || 0;
    }

    if (this.timer === 31) {
      sprite_delete(global.screenshot);
      global.screenshot = null;
    }

    if (this.timer === 50) {
      snd_play('snd_break1');
      this.sprite_index = 'spr_heartbreak';
      this.x -= 2;
    }

    if (this.timer === 90) {
      snd_play('snd_break2');
      this.visible = false;
      const shPositions = [
        [this.x - 2, this.y],
        [this.x, this.y + 3],
        [this.x + 2, this.y + 6],
        [this.x + 8, this.y],
        [this.x + 10, this.y + 3],
        [this.x + 12, this.y + 6],
      ];
      this.sh = [];
      for (let i = 0; i < 6; i += 1) {
        const shard = this.instance_create(shPositions[i][0], shPositions[i][1], obj_marker);
        if (shard) {
          shard.direction = random(360);
          shard.speed = 7;
          shard.gravity_direction = 270;
          shard.gravity = 0.2;
          shard.sprite_index = 'spr_heartshards';
          shard.image_speed = 0.2;
        }
        this.sh.push(shard);
      }
      if ((global.tempflag?.[3] ?? 0) >= 1) {
        this.timer += 15;
      }
    }

    if (this.timer === 140) {
      this.instance_create(0, 0, obj_fadeout);
    }

    if (this.timer >= 80 && this.timer < 150) {
      if (button1_p()) {
        this.Z_COUNT += 1;
      }
      if (this.Z_COUNT >= 4) {
        if (global.screenshot) {
          sprite_delete(global.screenshot);
          global.screenshot = null;
        }
        scr_tempload();
        return;
      }
    }

    if (this.timer === 150) {
      room_goto('PLACE_FAILURE');
    }
  }
}

/**
 * 1:1 port of GML `scr_gameover()`.
 * Source: raw_dump/gml/gml_GlobalScript_scr_gameover.gml
 */
export function scr_gameover_port() {
  const refs = getRuntimeRefs();
  const rm = refs.roomManager;
  const curRoom = rm?.currentRoomName || global.room_name || '';

  if ((Number(global.chapter) || 2) === 2) {
    if (curRoom === 'room_dw_mansion_b_west_2f') {
      global.tempflag[33] = (global.tempflag[33] || 0) + 1;
    }
    if (curRoom === 'room_dw_mansion_east_4f_d' && i_ex('obj_queen_enemy')) {
      global.hp[1] = global.maxhp[1];
      global.hp[2] = global.maxhp[2];
      global.hp[3] = global.maxhp[3];
    }
    if (i_ex('obj_spamton_neo_enemy')) {
      global.tempflag[37] = (global.tempflag[37] || 0) + 1;
    }
  }

  const flag35 = Number(global.flag?.[35]) || 0;

  if (flag35 === 0) {
    if (global._gameoverPending) return;
    global._gameoverPending = true;

    // Ensure global.heartx/hearty hold accurate 640x480 view-relative coords before leaving the room
    const mc = instance_find('obj_mainchara', 0);
    if (mc) {
      const vw = __view_get(e__VW.WView, 0) || 640;
      const vh = __view_get(e__VW.HView, 0) || 480;
      const sx = 640 / vw;
      const sy = 480 / vh;
      global.heartx = ((mc.x + 12) - camerax()) * sx;
      global.hearty = ((mc.y + 40) - cameray()) * sy;
    } else if (!(global.heartx || global.hearty)) {
      global.heartx = 320;
      global.hearty = 224;
    }

    snd_stop_all();
    snd_play('snd_hurt1');

    const renderer = refs.renderer;
    global.screenshot = renderer && typeof renderer.captureScreenshotSprite === 'function'
      ? renderer.captureScreenshotSprite('__gameover_screenshot__', 640, 480)
      : null;

    snd_free_all();
    registerGameOverObjects(refs.instances);
    room_goto('room_gameover');
    return;
  }

  if (flag35 === 1) {
    global.turntimer = -1;
    global.flag[36] = 1;
    global.flag[39] = 1;
    return;
  }

  if (flag35 === 2) {
    snd_stop_all();
    snd_play('snd_hurt1');
    snd_free_all();
    global.entrance = 0;
    global.tempflag[9] = 1;
    global.fighting = 0;
    global.interact = 0;
    global.hp[0] = 1;
    global.hp[1] = 1;
    global.hp[2] = 1;
    global.hp[3] = 1;
    if ((Number(global.chapter) || 2) === 2 && refs.instances) {
      registerDoorObjects(refs.instances);
      const fade = instance_create(0, 0, 'obj_persistentfadein');
      if (fade) {
        fade.image_alpha = 1.2;
      }
    }
    if (curRoom) {
      room_goto(curRoom);
    }
  }
}

globalThis.__scr_gameover_handler = scr_gameover_port;
globalThis.__scr_gameover_port = scr_gameover_port;

export function registerGameOverObjects(instances = getRuntimeRefs().instances) {
  if (!instances || typeof instances.registerObjectClass !== 'function') return;
  registerDoorObjects(instances);
  const classes = [
    obj_marker,
    obj_gameoverbg,
    obj_gameover_init,
    obj_fadeout,
  ];
  for (const cls of classes) {
    if (!instances.resolveClass(cls.objectName)) {
      instances.registerObjectClass(cls.objectName, cls);
    }
  }
}

export default obj_gameover_init;
