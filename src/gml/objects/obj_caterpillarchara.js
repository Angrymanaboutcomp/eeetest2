/**
 * Deltarune Chapter 2 caterpillar party follower object.
 * 1:1 port of gml_Object_obj_caterpillarchara_Create_0.gml and
 * gml_Object_obj_caterpillarchara_Step_2.gml, plus optional test interactability.
 */

import { GMObject } from '../../engine/Instance.js';
import { c_red } from '../../engine/Renderer.js';
import { global } from '../globals.js';
import {
  scr_depth,
  instance_find,
} from '../scripts/gml_helpers.js';

export class obj_caterpillarchara extends GMObject {
  static objectName = 'obj_caterpillarchara';

  create() {
    scr_depth(this);
    this.image_speed = 0;

    this.darkmode = global.darkzone;
    if (this.darkmode === 1) {
      this.image_xscale = 2;
      this.image_yscale = 2;
    }

    this.walk = 0;
    this.fun = 0;
    this.follow = 1;
    this.runmove = 0;
    this.dir = 0;
    this.walkbuffer = 0;
    this.walktimer = 0;
    this.slided = 0;
    this.blushtimer = 0;

    this.name = 'susie';
    this.target = 12;

    this.usprite = 'spr_susieu_dark';
    this.dsprite = 'spr_susied_dark';
    this.rsprite = 'spr_susier_dark';
    this.lsprite = 'spr_susiel_dark';
    this.slidesprite = 'spr_susie_slide';

    if (global.chapter >= 2) {
      this.usprite = 'spr_susie_walk_up_dw';
      this.rsprite = 'spr_susie_walk_right_dw';
      this.lsprite = 'spr_susie_walk_left_dw';
      this.dsprite = 'spr_susie_walk_down_dw';
      if (global.darkzone === 0) {
        this.usprite = 'spr_susie_walk_up_lw';
        this.rsprite = 'spr_susie_walk_right_lw';
        this.lsprite = 'spr_susie_walk_left_lw';
        this.dsprite = 'spr_susie_walk_down_lw';
      }
    }

    this.usprite_blush = 'spr_ralseiu';
    this.dsprite_blush = 'spr_ralseid';
    this.rsprite_blush = 'spr_ralseir_blush';
    this.lsprite_blush = 'spr_ralseil_blush';
    if (global.chapter >= 2) {
      this.usprite_blush = 'spr_ralsei_walk_up';
      this.dsprite_blush = 'spr_ralsei_walk_down_blush';
      this.rsprite_blush = 'spr_ralsei_walk_right_blush';
      this.lsprite_blush = 'spr_ralsei_walk_left_blush';
    }

    const mc = instance_find('obj_mainchara', 0);
    this.parent = mc;
    if (mc) {
      this.pd = mc.dsprite;
      this.pr = mc.rsprite;
      this.pl = mc.lsprite;
      this.pu = mc.usprite;
    }

    const initX = mc ? mc.x : this.x;
    const initY = mc ? mc.y : this.y;

    // GML loops 0..74 in Create and 75..1 in Step_2 (length 76 covers index 75 safely)
    this.remx = new Array(76).fill(initX);
    this.remy = new Array(76).fill(initY);
    this.facing = new Array(76).fill(global.facing);
    this.sliding = new Array(76).fill(0);

    this.depth = (mc ? mc.depth : 0) + 5;
    this._applyFacingSprite(global.facing);
    this.mywidth = this.sprite_width;
    this.myheight = this.sprite_height;
    this.xoffset = 0;
    this.yoffset = 0;
    this.init = 0;
    this.forget = 0;
    this.ignoredepth = 0;
    this.hurt = 0;
    this.hurttimer = 0;

    // Optional interaction support (used in rm_white_test for party talks)
    this.myinteract = 0;
    this.interactable = false;
    this.onInteract = null;
  }

  _syncCharInstanceSlot() {
    if (!Array.isArray(global.charinstance)) return;
    if (Array.isArray(global.cinstance)) {
      const idx = global.cinstance.indexOf(this);
      if (idx !== -1) {
        global.charinstance[idx + 1] = this;
        return;
      }
    }
    const slot = this.target === 24 ? 1 : (this.target === 12 ? 0 : -1);
    if (slot >= 0) {
      global.charinstance[slot + 1] = this;
    }
  }

  _applyFacingSprite(dirVal) {
    if (dirVal === 0) this.sprite_index = this.dsprite;
    else if (dirVal === 1) this.sprite_index = this.rsprite;
    else if (dirVal === 2) this.sprite_index = this.usprite;
    else if (dirVal === 3) this.sprite_index = this.lsprite;
  }

  /**
   * Safely turns this caterpillar character to face a direction without overwriting
   * the `facing[]` history array.
   */
  turnToFacing(dirVal) {
    const d = Number(dirVal) || 0;
    this.dir = d;
    if (Array.isArray(this.facing)) {
      const idx = Math.max(0, Math.min(this.facing.length - 1, this.target || 0));
      this.facing[idx] = d;
    }
    if (this.fun === 0 && this.slided === 0) {
      this._applyFacingSprite(d);
    }
  }

  event_user(num) {
    if (num === 0 && typeof this.onInteract === 'function') {
      this.onInteract(this);
    }
  }

  endStep() {
    if (!this.init) {
      this.ignoredepth = 0;
      this.init = 1;
    }

    if (!this.ignoredepth) {
      scr_depth(this);
      this.depth += 5;
      if (this.name === 'ralsei') {
        this.depth -= 80;
      }
      if (this.name === 'susie' && global.darkzone === 1) {
        this.depth -= 60;
      }
      if (this.name === 'noelle') {
        this.depth -= 5;
      }
    }

    const nowx = this.x;
    const nowy = this.y;
    let moved = 0;
    this.walk = 0;
    this.runmove = 0;
    this.slided = 0;

    const mc = instance_find('obj_mainchara', 0);
    if (mc) {
      this.parent = mc;
      if (mc.x !== this.remx[0]) moved = 1;
      if (mc.y !== this.remy[0]) moved = 1;
    }
    if (this.sliding[this.target] === 1) {
      moved = 1;
    }

    if (moved === 1 && this.follow === 1 && this.myinteract === 0 && mc) {
      this.blushtimer = 0;
      for (let i = 75; i > 0; i -= 1) {
        this.remx[i] = this.remx[i - 1];
        this.remy[i] = this.remy[i - 1];
        this.facing[i] = this.facing[i - 1];
        this.sliding[i] = this.sliding[i - 1];
      }
      this.remx[0] = mc.x;
      this.remy[0] = mc.y;
      this.sliding[0] = mc.sliding || 0;
      this.facing[0] = global.facing;

      const t = this.target;
      if (this.usprite === 'spr_susieu_dark') {
        this.x = this.remx[t] - 6;
      } else if (this.usprite === 'spr_susie_walk_up_dw') {
        this.x = this.remx[t] - 6;
      } else if (this.usprite === 'spr_susie_walk_up_lw') {
        this.x = this.remx[t] - 3;
      } else if (this.usprite === 'spr_noelle_walk_up_dw') {
        this.x = this.remx[t] - 4;
      } else {
        this.x = this.remx[t] - 2;
      }

      if (this.usprite === 'spr_susieu_dark') {
        this.y = this.remy[t] - 16;
      } else if (this.usprite === 'spr_susie_walk_up_dw') {
        this.y = this.remy[t] - 16;
      } else if (this.usprite === 'spr_susie_walk_up_lw') {
        this.y = this.remy[t] - 6;
      } else if (this.usprite === 'spr_noelle_walk_up_dw') {
        this.y = this.remy[t] - 20;
      } else {
        this.y = this.remy[t] - 12;
      }

      if (this.sliding[t] === 1) {
        this.x = this.remx[t];
        this.y = this.remy[t];
        this.sprite_index = this.slidesprite;
        this.slided = 1;
      }

      if (Math.abs(this.remx[t + 1] - this.remx[t]) > 4) {
        this.runmove = 1;
      }
      if (Math.abs(this.remy[t + 1] - this.remy[t]) > 4) {
        this.runmove = 1;
      }
      this.dir = this.facing[t];
    }

    if (this.x !== nowx) this.walk = 1;
    if (this.y !== nowy) this.walk = 1;
    if (this.walk === 1) this.walkbuffer = 6;

    if (this.walkbuffer > 3 && this.fun === 0) {
      this.walktimer += 1.5;
      if (this.runmove === 1) {
        this.walktimer += 1.5;
      }
      if (this.walktimer >= 40) {
        this.walktimer -= 40;
      }
      if (this.walktimer < 10) this.image_index = 0;
      if (this.walktimer >= 10) this.image_index = 1;
      if (this.walktimer >= 20) this.image_index = 2;
      if (this.walktimer >= 30) this.image_index = 3;
    }

    if (this.walkbuffer <= 0 && this.fun === 0) {
      if (this.walktimer < 10) this.walktimer = 9.5;
      if (this.walktimer >= 10 && this.walktimer < 20) this.walktimer = 19.5;
      if (this.walktimer >= 20 && this.walktimer < 30) this.walktimer = 29.5;
      if (this.walktimer >= 30) this.walktimer = 39.5;
      this.image_index = 0;
    }

    this.walkbuffer -= 0.75;

    if (this.fun === 0 && this.slided === 0) {
      this._applyFacingSprite(this.facing[this.target]);
    }

    // Ralsei blush Easter egg when Kris stands nearby facing him for 300 frames (10s @ 30fps)
    if (
      (this.dsprite === 'spr_ralseid' || this.dsprite === 'spr_ralsei_walk_down') &&
      global.interact === 0 &&
      this.fun === 0 &&
      mc
    ) {
      const distfrommcx = mc.x - (this.x + 2);
      const distfrommcy = mc.y - (this.y + 12);
      if (Math.abs(distfrommcy) <= 14 && Math.abs(distfrommcx) <= 20) {
        if (distfrommcx <= 0 && global.facing === 1) this.blushtimer += 1;
        if (distfrommcx >= 0 && global.facing === 3) this.blushtimer += 1;
      } else {
        this.blushtimer = 0;
      }
      if (this.blushtimer >= 300) {
        if (this.sprite_index === this.dsprite) this.sprite_index = this.dsprite_blush;
        if (this.sprite_index === this.rsprite) this.sprite_index = this.rsprite_blush;
        if (this.sprite_index === this.usprite) this.sprite_index = this.usprite_blush;
        if (this.sprite_index === this.lsprite) this.sprite_index = this.lsprite_blush;
      }
    } else {
      this.blushtimer = 0;
    }

    if (this.name === 'ralsei') {
      if (this.sprite_index === this.dsprite) {
        this.depth += 20;
      }
    }

    this._syncCharInstanceSlot();
    if (this.sprite_height > 0) {
      this.myheight = this.sprite_height;
    }
    if (this.hurt === 1) {
      this.hurttimer += 1;
      if (this.hurttimer > 15) {
        this.hurttimer = 0;
        this.hurt = 0;
      }
    }
  }

  draw(renderer) {
    if (!renderer) return;
    const hurtFlash = this.hurt === 1 && (Math.floor(this.hurttimer / 2) % 2 === 0);
    if (hurtFlash) {
      const prevBlend = this.image_blend;
      this.image_blend = c_red;
      this.draw_self(renderer);
      this.image_blend = prevBlend;
      return;
    }
    this.draw_self(renderer);
  }
}
