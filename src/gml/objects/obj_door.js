/**
 * Deltarune Chapter 2 door transition, screen fade, and entrance marker objects.
 * 1:1 port of:
 * - gml_Object_obj_fadeout_*.gml & gml_GlobalScript_scr_fadeout.gml
 * - gml_Object_obj_persistentfadein_*.gml & gml_GlobalScript_scr_fadein.gml
 * - gml_Object_obj_doorparent_*.gml
 * - gml_Object_obj_doorA_*.gml, obj_doorB_*.gml, obj_doorC_*.gml, obj_doorD_*.gml, obj_doorE_*.gml
 * - gml_Object_obj_doorA_musfade_*.gml, obj_doorB_musfade_*.gml, obj_doorE_musfade
 * - obj_markerA..F, obj_markerAny
 */

import { GMObject } from '../../engine/Instance.js';
import { c_black } from '../../engine/Renderer.js';
import { global, getRuntimeRefs } from '../globals.js';
import {
  getRoomWidth,
  getRoomHeight,
  instance_create,
  i_ex,
  room_goto,
  snd_play,
  withInstances,
} from '../scripts/gml_helpers.js';
import { button2_h, button3_h } from '../scripts/scr_controls.js';
import {
  mus_volume,
  snd_free,
  snd_is_playing,
} from '../scripts/scr_music.js';

function drawFullScreenFade(inst, renderer) {
  const alpha = Math.max(0, Math.min(1, Number(inst.image_alpha) || 0));
  if (!renderer || alpha <= 0) return;

  const prevColor = renderer.draw_get_color();
  const prevAlpha = renderer.draw_get_alpha();
  renderer.draw_set_color(inst.image_blend ?? c_black);
  renderer.draw_set_alpha(alpha);
  const w = typeof renderer.display_get_gui_width === 'function' ? renderer.display_get_gui_width() : 640;
  const h = typeof renderer.display_get_gui_height === 'function' ? renderer.display_get_gui_height() : 480;
  renderer.draw_rectangle(-20, -20, w + 20, h + 20, false);
  renderer.draw_set_alpha(prevAlpha);
  renderer.draw_set_color(prevColor);
}

export class obj_fadeout extends GMObject {
  static objectName = 'obj_fadeout';

  create() {
    this.sprite_index = 'spr_pixel_white';
    this.image_blend = c_black;
    this.fadespeed = 0.08;
    this.image_alpha = 0;
    this.length = 10 + (getRoomWidth() / 4);
    this.height = 10 + (getRoomHeight() / 4);
    this.x = -20;
    this.y = -20;
    this.fadein = 0;
    this.depth = -99999;
    this.persistent = false;
    this.visible = true;
  }

  step() {
    this.image_alpha = Math.max(0, Math.min(1, (Number(this.image_alpha) || 0) + (Number(this.fadespeed) || 0)));
    if (this.fadein === 1 && this.image_alpha <= 0) {
      this.instance_destroy();
    }
  }

  roomEnd() {
    this.instance_destroy();
  }

  drawGUI(renderer) {
    drawFullScreenFade(this, renderer);
  }
}

export class obj_persistentfadein extends GMObject {
  static objectName = 'obj_persistentfadein';

  create() {
    this.sprite_index = 'spr_pixel_white';
    this.image_blend = c_black;
    this.fadespeed = -0.08;
    this.image_alpha = 1;
    this.length = 10 + (getRoomWidth() / 4);
    this.height = 10 + (getRoomHeight() / 4);
    this.x = -20;
    this.y = -20;
    this.fadein = 1;
    this.depth = -99999;
    this.persistent = true;
    this.visible = true;
  }

  roomStart() {
    this.length = 10 + (getRoomWidth() / 4);
    this.height = 10 + (getRoomHeight() / 4);
  }

  step() {
    this.image_alpha = Math.max(0, (Number(this.image_alpha) || 0) + (Number(this.fadespeed) || 0));
    if (this.image_alpha <= 0) {
      this.instance_destroy();
    }
  }

  drawGUI(renderer) {
    drawFullScreenFade(this, renderer);
  }
}

export function scr_fadeout(frames = 15) {
  registerDoorObjects(getRuntimeRefs().instances);
  const fade = instance_create(-20, -20, obj_fadeout);
  if (fade) {
    const f = Math.max(1, Number(frames) || 15);
    fade.fadespeed = 1 / f;
    fade.depth = -99999;
  }
  return fade;
}

export function scr_fadein(frames = 15) {
  registerDoorObjects(getRuntimeRefs().instances);
  const fade = instance_create(0, 0, obj_persistentfadein);
  if (fade) {
    const f = Math.max(1, Number(frames) || 15);
    fade.fadespeed = -1 / f;
    fade.depth = -99999;
  }
  return fade;
}

class MarkerBase extends GMObject {
  create() {
    this.visible = false;
    this.solid = false;
    this.persistent = false;
  }
}

export class obj_markerA extends MarkerBase {
  static objectName = 'obj_markerA';
  create() {
    super.create();
    this.sprite_index = 'spr_markerA';
  }
}

export class obj_markerB extends MarkerBase {
  static objectName = 'obj_markerB';
  create() {
    super.create();
    this.sprite_index = 'spr_markerB';
  }
}

export class obj_markerC extends MarkerBase {
  static objectName = 'obj_markerC';
}

export class obj_markerD extends MarkerBase {
  static objectName = 'obj_markerD';
}

export class obj_markerE extends MarkerBase {
  static objectName = 'obj_markerE';
}

export class obj_markerF extends MarkerBase {
  static objectName = 'obj_markerF';
}

export class obj_markerAny extends MarkerBase {
  static objectName = 'obj_markerAny';
}

export class obj_doorparent extends GMObject {
  static objectName = 'obj_doorparent';

  create() {
    this.visible = false;
    this.solid = false;
    this.persistent = false;
    if (!this.sprite_index) {
      this.sprite_index = 'spr_doorA';
    }
    this.touched = 0;
    if (this.doorRoom === undefined) this.doorRoom = this.targetRoom ?? null;
    if (this.doorEntrance === undefined) this.doorEntrance = -1;
    if (this.doorFadeMusic === undefined) this.doorFadeMusic = -1;
    if (this.doorFadeMusicTime === undefined) this.doorFadeMusicTime = 14;
    if (this.doorFacing === undefined) this.doorFacing = -1;
    if (this.doorPreset === undefined) this.doorPreset = -1;
    if (this.doorSound === undefined) this.doorSound = -1;
    if (this.doorSound2 === undefined) this.doorSound2 = -1;
    if (this.doorDelay === undefined) this.doorDelay = -1;
    if (this.doorPostDelay === undefined) this.doorPostDelay = -1;
  }

  onAlarm(index) {
    if (index === 3) {
      snd_free(global.currentsong?.[0]);
    }
  }

  _resolveTargetRoom(relativeOffset = 1) {
    const explicit = this.doorRoom || this.targetRoom;
    if (typeof explicit === 'string' && explicit.length > 0) {
      return explicit;
    }
    const rm = getRuntimeRefs().roomManager;
    if (rm && rm.rooms instanceof Map) {
      const names = Array.from(rm.rooms.keys());
      const curIdx = names.indexOf(rm.currentRoomName);
      if (curIdx !== -1) {
        const nextIdx = curIdx + relativeOffset;
        if (nextIdx >= 0 && nextIdx < names.length) {
          return names[nextIdx];
        }
      }
    }
    return null;
  }

  _goToTargetRoom(relativeOffset = 1) {
    const target = this._resolveTargetRoom(relativeOffset);
    if (target) {
      room_goto(target);
    }
  }

  event_user(num) {
    if (num === 7) {
      if (typeof this.doorEntrance === 'number') {
        if (this.doorEntrance !== -1) {
          global.entrance = this.doorEntrance;
        }
      } else if (typeof this.doorEntrance === 'string' && this.doorEntrance.length > 0) {
        global.entrance = (this.doorEntrance.toUpperCase().charCodeAt(0) - 65) + 1;
      }
      if (this.doorSound2 !== -1 && this.doorSound2 !== null && this.doorSound2 !== undefined) {
        snd_play(this.doorSound2);
      }
      if (this.doorFacing !== -1 && this.doorFacing !== null && this.doorFacing !== undefined) {
        global.facing = this.doorFacing;
      }
      if (this.doorPostDelay > 1) {
        global.flag[21] = this.doorPostDelay;
      } else {
        global.flag[21] = -10;
      }
      return;
    }

    if (num === 8) {
      if (!(button3_h() && button2_h())) {
        withInstances('obj_mainchara', (mc) => {
          mc.roomenterfreezeend = 1;
        });
      }
      if (this.doorPreset > 0) {
        if (this.doorPreset === 1) {
          this.doorDelay = 14;
          this.doorPostDelay = 6;
          this.doorSound = 'snd_dooropen';
          this.doorSound2 = 'snd_doorclose';
        } else if (this.doorPreset === 2) {
          this.doorDelay = 16;
          this.doorPostDelay = 6;
          this.doorSound = 'snd_escaped';
        }
      }
      if (this.doorFadeMusic > 0) {
        this.alarm[3] = this.doorFadeMusicTime;
        mus_volume(global.currentsong?.[1], 0, this.alarm[3]);
        if (this.doorDelay <= this.doorFadeMusicTime) {
          this.doorDelay = this.doorFadeMusicTime + 1;
        }
      }
      if (this.doorDelay > 0) {
        this.alarm[2] = this.doorDelay;
      }
      if (this.doorSound !== -1 && this.doorSound !== null && this.doorSound !== undefined) {
        snd_play(this.doorSound);
      }
      if (i_ex('obj_fadeout') && this.alarm[2] > 0) {
        withInstances('obj_fadeout', (fade) => {
          fade.fadespeed = 1 / this.alarm[2];
        });
      }
      withInstances('obj_overworldbulletparent', (b) => {
        b.active = 0;
      });
    }
  }
}

function triggerDoorFade(doorInst, { musfade = false } = {}) {
  if (doorInst.touched !== 0) return;
  if (global.interact !== 0 && global.interact !== 3) return;

  registerDoorObjects(doorInst._manager);
  if (!musfade) {
    withInstances('obj_overworldbulletparent', (b) => {
      b.active = 0;
    });
  }
  global.interact = 3;
  doorInst.instance_create(0, 0, obj_fadeout);
  if (musfade) {
    if (snd_is_playing(global.currentsong?.[1])) {
      mus_volume(global.currentsong[1], 0, 14);
    }
    doorInst.alarm[3] = 14;
    doorInst.alarm[2] = 15;
  } else {
    doorInst.alarm[2] = 8;
  }
  doorInst.event_user(8);
  doorInst.touched = 1;
}

function finishDoorTransition(doorInst, entranceNum, roomOffset) {
  global.entrance = entranceNum;
  doorInst.instance_create(0, 0, obj_persistentfadein);
  doorInst.event_user(7);
  doorInst._goToTargetRoom(roomOffset);
}

export class obj_doorA extends obj_doorparent {
  static objectName = 'obj_doorA';

  create() {
    this.sprite_index = 'spr_doorA';
    super.create();
    this.touched = 0;
  }

  onAlarm(index) {
    if (index === 2) {
      finishDoorTransition(this, 1, 1);
      return;
    }
    super.onAlarm(index);
  }

  event_user(num) {
    if (num === 9) {
      triggerDoorFade(this, { musfade: false });
      return;
    }
    super.event_user(num);
  }
}

export class obj_doorB extends obj_doorparent {
  static objectName = 'obj_doorB';

  create() {
    this.sprite_index = 'spr_doorB';
    super.create();
    this.touched = 0;
  }

  onAlarm(index) {
    if (index === 2) {
      finishDoorTransition(this, 2, -1);
      return;
    }
    super.onAlarm(index);
  }

  event_user(num) {
    if (num === 9) {
      triggerDoorFade(this, { musfade: false });
      return;
    }
    super.event_user(num);
  }
}

export class obj_doorC extends obj_doorparent {
  static objectName = 'obj_doorC';

  create() {
    this.sprite_index = 'spr_doorA';
    super.create();
    this.touched = 0;
  }

  onAlarm(index) {
    if (index === 2) {
      finishDoorTransition(this, 3, 2);
      return;
    }
    super.onAlarm(index);
  }

  event_user(num) {
    if (num === 9) {
      triggerDoorFade(this, { musfade: false });
      return;
    }
    super.event_user(num);
  }
}

export class obj_doorD extends obj_doorparent {
  static objectName = 'obj_doorD';

  create() {
    this.sprite_index = 'spr_doorB';
    super.create();
    this.touched = 0;
  }

  onAlarm(index) {
    if (index === 2) {
      finishDoorTransition(this, 4, -2);
      return;
    }
    super.onAlarm(index);
  }

  event_user(num) {
    if (num === 9) {
      triggerDoorFade(this, { musfade: false });
      return;
    }
    super.event_user(num);
  }
}

export class obj_doorA_musfade extends obj_doorparent {
  static objectName = 'obj_doorA_musfade';

  create() {
    this.sprite_index = 'spr_doorA';
    super.create();
    this.touched = 0;
  }

  onAlarm(index) {
    if (index === 3) {
      snd_free(global.currentsong?.[0]);
      return;
    }
    if (index === 2) {
      finishDoorTransition(this, 1, 1);
      return;
    }
    super.onAlarm(index);
  }

  event_user(num) {
    if (num === 9) {
      triggerDoorFade(this, { musfade: true });
      return;
    }
    super.event_user(num);
  }
}

export class obj_doorB_musfade extends obj_doorparent {
  static objectName = 'obj_doorB_musfade';

  create() {
    this.sprite_index = 'spr_doorB';
    super.create();
    this.touched = 0;
  }

  onAlarm(index) {
    if (index === 3) {
      snd_free(global.currentsong?.[0]);
      return;
    }
    if (index === 2) {
      finishDoorTransition(this, 2, -1);
      return;
    }
    super.onAlarm(index);
  }

  event_user(num) {
    if (num === 9) {
      triggerDoorFade(this, { musfade: true });
      return;
    }
    super.event_user(num);
  }
}

export class obj_doorC_musfade extends obj_doorparent {
  static objectName = 'obj_doorC_musfade';

  create() {
    this.sprite_index = 'spr_doorA';
    super.create();
    this.touched = 0;
  }

  onAlarm(index) {
    if (index === 3) {
      snd_free(global.currentsong?.[0]);
      return;
    }
    if (index === 2) {
      finishDoorTransition(this, 3, 2);
      return;
    }
    super.onAlarm(index);
  }

  event_user(num) {
    if (num === 9) {
      triggerDoorFade(this, { musfade: true });
      return;
    }
    super.event_user(num);
  }
}

export class obj_doorD_musfade extends obj_doorparent {
  static objectName = 'obj_doorD_musfade';

  create() {
    this.sprite_index = 'spr_doorB';
    super.create();
    this.touched = 0;
  }

  onAlarm(index) {
    if (index === 3) {
      snd_free(global.currentsong?.[0]);
      return;
    }
    if (index === 2) {
      finishDoorTransition(this, 4, -2);
      return;
    }
    super.onAlarm(index);
  }

  event_user(num) {
    if (num === 9) {
      triggerDoorFade(this, { musfade: true });
      return;
    }
    super.event_user(num);
  }
}

// Source: raw_dump/gml/gml_Object_obj_doorE_Create_0.gml, Alarm_2.gml, Other_19.gml
export class obj_doorE extends obj_doorparent {
  static objectName = 'obj_doorE';

  create() {
    this.sprite_index = 'spr_doorE';
    super.create();
    this.touched = 0;
  }

  onAlarm(index) {
    if (index === 2) {
      finishDoorTransition(this, 5, 3);
      return;
    }
    super.onAlarm(index);
  }

  event_user(num) {
    if (num === 9) {
      triggerDoorFade(this, { musfade: false });
      return;
    }
    super.event_user(num);
  }
}

export class obj_doorE_musfade extends obj_doorparent {
  static objectName = 'obj_doorE_musfade';

  create() {
    this.sprite_index = 'spr_doorE';
    super.create();
    this.touched = 0;
  }

  onAlarm(index) {
    if (index === 3) {
      snd_free(global.currentsong?.[0]);
      return;
    }
    if (index === 2) {
      finishDoorTransition(this, 5, 3);
      return;
    }
    super.onAlarm(index);
  }

  event_user(num) {
    if (num === 9) {
      triggerDoorFade(this, { musfade: true });
      return;
    }
    super.event_user(num);
  }
}

export function registerDoorObjects(instances) {
  if (!instances || typeof instances.registerObjectClass !== 'function') return;
  const classes = [
    obj_fadeout,
    obj_persistentfadein,
    obj_markerA,
    obj_markerB,
    obj_markerC,
    obj_markerD,
    obj_markerE,
    obj_markerF,
    obj_markerAny,
    obj_doorparent,
    obj_doorA,
    obj_doorB,
    obj_doorC,
    obj_doorD,
    obj_doorE,
    obj_doorA_musfade,
    obj_doorB_musfade,
    obj_doorC_musfade,
    obj_doorD_musfade,
    obj_doorE_musfade,
  ];
  for (const cls of classes) {
    if (!instances.resolveClass(cls.objectName)) {
      instances.registerObjectClass(cls.objectName, cls);
    }
  }
}
