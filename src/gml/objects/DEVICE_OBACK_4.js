/**
 * Deltarune Chapter 2 `DEVICE_OBACK_4` depth-layer background VFX object.
 * 1:1 port of:
 * - gml_Object_DEVICE_OBACK_4_Create_0.gml
 * - gml_Object_DEVICE_OBACK_4_Step_0.gml
 * - gml_Object_DEVICE_OBACK_4_Draw_0.gml
 */

import { GMObject } from '../../engine/Instance.js';

export class DEVICE_OBACK_4 extends GMObject {
  static objectName = 'DEVICE_OBACK_4';

  create() {
    this.siner = 0;
    this.alpha = 0.2;
    this.xstretch = 1;
    this.ystretch = 1;
    this.o_insurance = 0;
    this.depth = 4 + this.instance_number('DEVICE_OBACK_4');
    if (this.OBSPEED === undefined) {
      this.OBSPEED = 0.02;
    }
    this.b_insurance = -0.2;
  }

  step() {
    this.siner += 1;
    if (this.OBSPEED > 0) {
      this.alpha = Math.sin(this.siner / 34) * 0.2;
    }
    this.ystretch += this.OBSPEED;
    this.xstretch += this.OBSPEED;
    if (this.b_insurance < 0) {
      this.b_insurance += 0.01;
    }
    if (this.ystretch > 2) {
      this.o_insurance += 0.01;
      if (this.o_insurance >= 0.5) {
        this.instance_destroy();
      }
    }
  }

  draw(renderer) {
    if (!renderer || this.siner <= 2) return;
    const drawAlpha = ((0.2 + this.alpha) - this.o_insurance) + this.b_insurance;
    if (drawAlpha <= 0) return;

    const bg = 'IMAGE_DEPTH';
    if (typeof renderer.draw_background_ext === 'function') {
      renderer.draw_background_ext(bg, 160, 120, 1 + this.xstretch, 1 + this.ystretch, 0, this.image_blend, drawAlpha);
      renderer.draw_background_ext(bg, 160, 120, -1 - this.xstretch, 1 + this.ystretch, 0, this.image_blend, drawAlpha);
      renderer.draw_background_ext(bg, 160, 120, -1 - this.xstretch, -1 - this.ystretch, 0, this.image_blend, drawAlpha);
      renderer.draw_background_ext(bg, 160, 120, 1 + this.xstretch, -1 - this.ystretch, 0, this.image_blend, drawAlpha);
    } else {
      renderer.draw_sprite_ext(bg, 0, 160, 120, 1 + this.xstretch, 1 + this.ystretch, 0, this.image_blend, drawAlpha);
      renderer.draw_sprite_ext(bg, 0, 160, 120, -1 - this.xstretch, 1 + this.ystretch, 0, this.image_blend, drawAlpha);
      renderer.draw_sprite_ext(bg, 0, 160, 120, -1 - this.xstretch, -1 - this.ystretch, 0, this.image_blend, drawAlpha);
      renderer.draw_sprite_ext(bg, 0, 160, 120, 1 + this.xstretch, -1 - this.ystretch, 0, this.image_blend, drawAlpha);
    }
  }
}

export default DEVICE_OBACK_4;
