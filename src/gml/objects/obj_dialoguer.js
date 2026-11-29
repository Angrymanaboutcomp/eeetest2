/**
 * Dialogue box controller (`obj_dialoguer`) and launch helpers (`d_make`, `scr_itemdialoguer`).
 * 1:1 port of Deltarune Chapter 2 `obj_dialoguer` (Create, Destroy, Alarm_0, Other_10, Draw_72, Draw_0).
 */

import { GMObject } from '../../engine/Instance.js';
import { c_red } from '../../engine/Renderer.js';
import { getRuntimeRefs } from '../globals.js';
import { getLangGlobals, scr_84_set_draw_font } from '../scripts/scr_lang.js';
import { scr_dbox, scr_facechoice } from '../scripts/scr_texttype.js';
import { obj_face, obj_face_parent } from './obj_face.js';
import { obj_choicer_neo, obj_choicer_old, obj_smallface, obj_writer } from './obj_writer.js';

function iEx(manager, target) {
  if (!manager || !target) return false;
  if (typeof target === 'number') {
    if (target <= 0 || target > 10000000) return false;
    return manager.instances.some((inst) => !inst.destroyed && inst.id === target);
  }
  return manager.instance_exists(target);
}

/**
 * Registers all dialogue-owned GMObject subclasses on an InstanceManager.
 */
export function registerDialogueObjects(instances) {
  if (!instances || typeof instances.registerObjectClass !== 'function') return;
  const classes = [
    obj_dialoguer,
    obj_writer,
    obj_face_parent,
    obj_face,
    obj_smallface,
    obj_choicer_neo,
    obj_choicer_old,
  ];
  for (const cls of classes) {
    if (!instances.resolveClass(cls.objectName)) {
      instances.registerObjectClass(cls.objectName, cls);
    }
  }
}

export class obj_dialoguer extends GMObject {
  static objectName = 'obj_dialoguer';

  create() {
    const g = getLangGlobals();
    registerDialogueObjects(this._manager || getRuntimeRefs().instances);

    const roomMgr = this._engine?.roomManager || getRuntimeRefs().roomManager;
    this.cur_jewel = 0;
    this.active = 0;
    this.alarm[0] = 1;
    this.skippable = 1;
    this.free = 0;

    // Lock overworld movement automatically if caller didn't pre-lock global.interact
    if ((Number(g.interact) || 0) === 0) {
      g.interact = 1;
      this.free = 1;
    }

    this.zurasu = 0;
    this.zurasucon = 0;
    this.xxx = roomMgr ? roomMgr.camera_get_view_x() : 0;
    this.yyy = roomMgr ? roomMgr.camera_get_view_y() : 0;
    this.writer = 432432;
    this.side = 1;
    this.remfacex = 0;
    this.remfacey = 0;
    this.remwriterx = 0;
    this.remwritery = 0;
    this.myface = -4;
    this.jpspecial = 0;

    const mainchara = this.instance_find('obj_mainchara', 0);
    const darkzone = Number(g.darkzone) || 0;
    if (mainchara) {
      if (darkzone === 0 && mainchara.y > (this.yyy + 130)) {
        this.side = 0;
      }
      if (darkzone === 1 && mainchara.y > (this.yyy + 250)) {
        this.side = 0;
      }
    }

    this.f = darkzone === 1 ? 2 : 1;
    this.drawdebug = 0;
    this.drawdebugdialoguer = 0;
  }

  destroy() {
    const g = getLangGlobals();
    if (this.free === 1) {
      g.interact = 0;
    }
    if (iEx(this._manager, this.myface)) {
      this.myface.instance_destroy();
    }
    if (iEx(this._manager, this.writer)) {
      this.writer.instance_destroy();
    }
  }

  onAlarm(index) {
    if (index === 0) {
      this.other10();
    }
  }

  other10() {
    const g = getLangGlobals();
    const roomMgr = this._engine?.roomManager || getRuntimeRefs().roomManager;
    this.active = 1;
    this.xx = Math.round((19 * this.f) + (roomMgr ? roomMgr.camera_get_view_x() : 0));
    this.yy = Math.round((20 * this.f) + (roomMgr ? roomMgr.camera_get_view_y() : 0));

    if (this.side === 0) {
      this.writer = this.instance_create(this.xx + (10 * this.f), this.yy - (5 * this.f), obj_writer);
      if (this.writer) {
        this.writer.skippable = this.skippable;
        this.writer.dialoguer = 1;
        this.writer.jpspecial = this.jpspecial;
      }
      scr_facechoice(this, obj_face);
    } else if (this.side === 1) {
      this.writer = this.instance_create(this.xx + (10 * this.f), this.yy + (150 * this.f), obj_writer);
      if (this.writer) {
        this.writer.skippable = this.skippable;
        this.writer.dialoguer = 1;
        this.writer.jpspecial = this.jpspecial;
      }
      scr_facechoice(this, obj_face);
    }

    if (iEx(this._manager, this.writer) && (Number(g.fc) || 0) !== 0) {
      this.writer.dialoguer = 1;
      if (this.writer.originalcharline === 33) {
        this.writer.charline = 26;
      }
      this.writer.jpspecial = this.jpspecial;
    }
    this.zurasucon = 1;
  }

  _drawBegin() {
    const g = getLangGlobals();
    const roomMgr = this._engine?.roomManager || getRuntimeRefs().roomManager;
    const camX = roomMgr ? roomMgr.camera_get_view_x() : 0;
    const camY = roomMgr ? roomMgr.camera_get_view_y() : 0;

    if (this.zurasu === 1 && this.zurasucon > 0) {
      if (this.zurasucon === 1) {
        if (iEx(this._manager, this.writer)) {
          this.remwriterx = this.writer.writingx - camX;
          this.remwritery = this.writer.writingy - camY;
        }
        if ((Number(g.fc) || 0) !== 0) {
          const faceInst = iEx(this._manager, this.myface) ? this.myface : this.instance_find('obj_face', 0);
          if (faceInst) {
            this.remfacex = faceInst.x - camX;
            this.remfacey = faceInst.y - camY;
          }
        }
        this.zurasucon = 2;
      }
      if (this.zurasucon === 2 && iEx(this._manager, this.writer)) {
        this.writer.writingx = this.remwriterx + camX;
        this.writer.writingy = this.remwritery + camY;
        if ((Number(g.fc) || 0) !== 0) {
          const faceInst = iEx(this._manager, this.myface) ? this.myface : this.instance_find('obj_face', 0);
          if (faceInst) {
            faceInst.x = this.remfacex + camX;
            faceInst.y = this.remfacey + camY;
          }
          this.writer.writingx += 58 * this.f;
        }
      }
    }
  }

  draw(renderer) {
    if (!renderer) return;
    this._drawBegin();

    const g = getLangGlobals();
    if (this.active === 1) {
      if ((g.tempflag?.[19] ?? 0) === 0) {
        scr_dbox(this, renderer);
      }
      if (!iEx(this._manager, this.writer)) {
        this.instance_destroy();
      } else if ((g.tempflag?.[19] ?? 0) === 1) {
        const roomMgr = this._engine?.roomManager || getRuntimeRefs().roomManager;
        const camX = roomMgr ? roomMgr.camera_get_view_x() : 0;
        const camY = roomMgr ? roomMgr.camera_get_view_y() : 0;
        renderer.draw_set_color(c_red);
        scr_84_set_draw_font(renderer, 'mainbig');
        renderer.draw_text(
          camX + 16,
          camY + (174 * ((Number(g.darkzone) || 0) + 1)),
          String(this.writer.msgno),
        );
      }
    }
  }
}

/**
 * GML d_make(instancesOrCaller?)
 * Creates an `obj_dialoguer` instance using either an InstanceManager or caller GMObject.
 */
export function d_make(instancesOrCaller = null) {
  const manager = instancesOrCaller?._manager || instancesOrCaller;
  if (!manager || typeof manager.instance_create !== 'function') return null;
  registerDialogueObjects(manager);
  return manager.instance_create(0, 0, obj_dialoguer);
}

/**
 * GML scr_itemdialoguer(instancesOrCaller?)
 * Called by Dark World menu items/spells to show dialogue while pausing menu navigation.
 */
export function scr_itemdialoguer(instancesOrCaller = null) {
  const g = getLangGlobals();
  const manager = instancesOrCaller?._manager || instancesOrCaller;
  g.interact = 6;
  if (manager && typeof manager.withInstances === 'function') {
    manager.withInstances('obj_darkcontroller', (dc) => {
      dc.charcon = 0;
    });
  }
  g.menuno = -1;
  if (instancesOrCaller && typeof instancesOrCaller === 'object' && 'charcon' in instancesOrCaller) {
    instancesOrCaller.charcon = 0;
  }
  return d_make(manager);
}
