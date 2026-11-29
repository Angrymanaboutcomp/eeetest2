/**
 * Deltarune Chapter 2 `obj_blocktree_bg` and falling particle `obj_blocktree_block`.
 * 1:1 port of:
 * - gml_Object_obj_blocktree_bg_Create_0.gml
 * - gml_Object_obj_blocktree_bg_Step_0.gml
 * - gml_Object_obj_blocktree_bg_Draw_0.gml
 */

import { GMObject } from '../../engine/Instance.js';
import { c_black, c_white, merge_color } from '../../engine/Renderer.js';
import { random, scr_depth } from '../scripts/gml_helpers.js';

export class obj_blocktree_block extends GMObject {
  static objectName = 'obj_blocktree_block';

  create() {
    if (!this.sprite_index) {
      this.sprite_index = 'spr_blocktree_block';
    }
    this.image_speed = 0;
    if (this.image_xscale === 1) this.image_xscale = 2;
    if (this.image_yscale === 1) this.image_yscale = 2;
    if (this.gravity === undefined) this.gravity = 0;
    if (this.gravity_direction === undefined) this.gravity_direction = 0;
    if (this.friction === undefined) this.friction = 0;
  }

  step() {
    // Emulate GML friction and gravity since GameLoop integrates hspeed/vspeed only.
    if (this.friction !== 0 && this.speed !== 0) {
      if (this.friction > 0) {
        if (Math.abs(this.speed) <= this.friction) {
          this.speed = 0;
        } else {
          this.speed -= Math.sign(this.speed) * this.friction;
        }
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

export class obj_blocktree_bg extends GMObject {
  static objectName = 'obj_blocktree_bg';

  create() {
    if (!this.sprite_index) {
      this.sprite_index = 'spr_blocktree_parts';
    }
    this.image_xscale = 2;
    this.image_yscale = 2;
    scr_depth(this);
    this.siner = random(600);
    this.blocktimer = 0;
    this.image_speed = 0;
    this.spec = 0;
    this.remdepth = this.depth;
    this.oo = 0;
    this.block = null;
  }

  destroy() {
    if (this.block && !this.block.destroyed) {
      this.block.instance_destroy();
    }
    this.block = null;
  }

  step() {
    this.oo = 0;
    if (this.spec < 2) {
      this.blocktimer += 1;
    }

    if (this.blocktimer === 20) {
      const xv = this.x + (this.sprite_width / 4) + random(this.sprite_width / 2);
      const yv = this.y + (this.sprite_height / 4) + random(this.sprite_height / 4);
      const block = this.instance_create(xv, yv, 'obj_blocktree_block');
      this.block = block || null;
      if (block) {
        block.sprite_index = 'spr_blocktree_block';
        block.image_speed = 0;
        block.image_xscale = 2;
        block.image_yscale = 2;
        block.hspeed = 0.4 + random(1);
        block.vspeed = 0.7 + random(1.5);
        block.gravity_direction = 0;
        block.gravity = 0.1;
        block.image_alpha = 0;
        block.friction = -0.1;
        block.depth = this.depth - 1;
        block.image_blend = merge_color(c_white, c_black, this.oo);
        if (this.oo >= 0.8) {
          block.instance_destroy();
          this.block = null;
        }
      }
    }

    if (this.blocktimer >= 20 && this.blocktimer <= 30) {
      if (this.block && !this.block.destroyed && this.block.image_alpha < 1) {
        this.block.image_alpha = Math.min(1, this.block.image_alpha + 0.2);
      }
    }

    if (this.blocktimer >= 38) {
      if (this.block && !this.block.destroyed) {
        this.block.image_alpha = Math.max(0, this.block.image_alpha - 0.1);
      }
    }

    if (this.blocktimer >= 48) {
      this.blocktimer = 0;
      if (this.block && !this.block.destroyed) {
        this.block.instance_destroy();
      }
      this.block = null;
    }
  }

  draw(renderer) {
    this.siner += 1;
    if (!renderer) return;

    if (this.spec < 2) {
      renderer.draw_sprite_ext('spr_blocktree_parts', 1, this.x, this.y, 2, 2, 0, this.image_blend, 1);
      renderer.draw_sprite_ext(
        'spr_blocktree_parts',
        2,
        this.x + (Math.sin(this.siner / 12) * 2),
        this.y + (Math.cos(this.siner / 20) * 2),
        2,
        2,
        0,
        this.image_blend,
        1,
      );
      renderer.draw_sprite_ext(
        'spr_blocktree_parts',
        3,
        this.x + (Math.sin(this.siner / 14) * 1),
        this.y + (Math.cos(this.siner / 24) * 1),
        2,
        2,
        0,
        this.image_blend,
        1,
      );
    } else {
      renderer.draw_sprite_ext('spr_blocktree_switch', this.siner / 6, this.x, this.y, 2, 2, 0, this.image_blend, 1);
    }
  }
}

export function registerBlocktreeObjects(instances) {
  if (!instances || typeof instances.registerObjectClass !== 'function') return;
  for (const cls of [obj_blocktree_block, obj_blocktree_bg]) {
    if (!instances.resolveClass(cls.objectName)) {
      instances.registerObjectClass(cls.objectName, cls);
    }
  }
}
