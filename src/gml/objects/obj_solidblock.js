/**
 * Invisible solid collision wall and interactable solid objects.
 * Port of obj_solidblock, obj_solidall, obj_interactable, and obj_interactablesolid.
 */

import { GMObject } from '../../engine/Instance.js';
import { global } from '../globals.js';
import { i_ex, scr_depth, scr_talk } from '../scripts/gml_helpers.js';

export class obj_solidblock extends GMObject {
  static objectName = 'obj_solidblock';

  constructor(options = {}) {
    super(options);
    this.solid = true;
    this.visible = false;
    if (!this.sprite_index) {
      this.sprite_index = 'spr_solidsmall';
    }
    if (options.width !== undefined) {
      this.image_xscale = (Number(options.width) || 20) / 20;
    }
    if (options.height !== undefined) {
      this.image_yscale = (Number(options.height) || 20) / 20;
    }
    this.onInteract = typeof options.onInteract === 'function' ? options.onInteract : null;
  }

  create() {
    this.solid = true;
    this.visible = false;
    if (!this.sprite_index) {
      this.sprite_index = 'spr_solidsmall';
    }
  }

  event_user(num) {
    if (num === 0 && typeof this.onInteract === 'function') {
      this.onInteract(this);
    }
  }
}

export class obj_solidall extends obj_solidblock {
  static objectName = 'obj_solidall';
}

export class obj_interactable extends GMObject {
  static objectName = 'obj_interactable';

  constructor(options = {}) {
    super(options);
    this.visible = options.visible !== undefined ? Boolean(options.visible) : false;
    if (!this.sprite_index) {
      this.sprite_index = 'spr_interactable';
    }
    if (options.width !== undefined) {
      this.image_xscale = (Number(options.width) || 20) / 20;
    }
    if (options.height !== undefined) {
      this.image_yscale = (Number(options.height) || 20) / 20;
    }
    this.onInteract = typeof options.onInteract === 'function' ? options.onInteract : null;
  }

  create() {
    this.myinteract = 0;
    this.mydialoguer = null;
  }

  step() {
    if (this.myinteract === 3 && !i_ex(this.mydialoguer)) {
      global.interact = 0;
      this.myinteract = 0;
      this.withInstances('obj_mainchara', (mc) => {
        mc.onebuffer = 5;
      });
    }
  }

  event_user(num) {
    if (num === 0 && typeof this.onInteract === 'function') {
      this.onInteract(this);
    }
  }
}

export class obj_interactablesolid extends obj_solidblock {
  static objectName = 'obj_interactablesolid';

  create() {
    this.solid = true;
    this.visible = false;
    if (!this.sprite_index || this.sprite_index === 'spr_solidsmall') {
      this.sprite_index = 'spr_interactable';
    }
    this.myinteract = 0;
    this.image_speed = 0;
    scr_depth(this);
    this.extflag = 0;
    this.mydialoguer = null;
  }

  step() {
    if (this.myinteract === 3) {
      if (!i_ex(this.mydialoguer)) {
        global.interact = 0;
        this.myinteract = 0;
        this.withInstances('obj_mainchara', (mc) => {
          mc.onebuffer = 5;
        });
      }
    }
  }

  event_user(num) {
    if (num === 0) {
      if (typeof this.onInteract === 'function') {
        this.onInteract(this);
        return;
      }
      this.myinteract = 3;
      this.mydialoguer = scr_talk('* Can you see me...?/%', {
        typer: 5,
        fc: 0,
        msc: 0,
        interact: 1,
      });
    }
  }
}
