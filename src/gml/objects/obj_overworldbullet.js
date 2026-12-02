/**
 * Deltarune Overworld Hazards, Bullets, Shooters, Heart Hitbox, and Battle Overlay.
 * 1:1 port of:
 * - Ch1: raw_dump/ch1/raw_dump/gml/gml_Object_obj_wobblything_*.gml
 * - Ch1: raw_dump/ch1/raw_dump/gml/gml_Object_obj_wobblything_evil_*.gml
 * - Ch1/Ch2: obj_battlealphaer, obj_overworldbulletparent, obj_overworld_spade
 * - Ch2: obj_overworld_spade_homing, obj_overworld_spademaker, obj_overworld_bulletarea, obj_overworldheart
 */

import { GMObject } from '../../engine/Instance.js';
import { c_black, c_white, merge_color } from '../../engine/Renderer.js';
import { global, getRuntimeRefs } from '../globals.js';
import {
  camerax,
  cameray,
  choose,
  getRoomHeight,
  lengthdir_x,
  lengthdir_y,
  point_direction,
  random,
  scr_debug,
  scr_depth,
  snd_pitch,
  snd_play,
  snd_stop,
  __view_get,
  e__VW,
} from '../scripts/gml_helpers.js';
import {
  scr_damage,
  scr_damage_all_overworld,
  registerDamageObjects,
} from '../scripts/scr_damage.js';

// Source: raw_dump/gml/gml_GlobalScript_scr_onscreen_tolerance.gml
export function scr_onscreen_tolerance(obj, spacer = 0) {
  if (!obj) return false;
  const cx = camerax();
  const cy = cameray();
  const w = Number(obj.sprite_width) || 0;
  const h = Number(obj.sprite_height) || 0;
  if (
    (obj.x + w + spacer) < cx ||
    (obj.x - spacer) > (cx + 640) ||
    (obj.y + h + spacer) < cy ||
    (obj.y - spacer) > (cy + 480)
  ) {
    return false;
  }
  return true;
}

// Source: raw_dump/gml/gml_Object_obj_overworldbulletparent_PreCreate_0.gml, Create_0.gml, Other_15.gml, Step_2.gml
// and raw_dump/ch1/raw_dump/gml/gml_Object_obj_overworldbulletparent_Other_15.gml
export class obj_overworldbulletparent extends GMObject {
  static objectName = 'obj_overworldbulletparent';

  create() {
    this.destroyoffscreen = true;
    this.tolerance = 32;
    this.active = 0;
    this.image_alpha = 0;
    this.timer = 0;
    this.damage = 12;
    this.target = 0;
    this.hit = 0;
    this.gravity = 0;
    this.gravity_direction = 270;
    this.friction = 0;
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
      const rad = ((this.gravity_direction ?? 270) * Math.PI) / 180;
      this.hspeed += this.gravity * Math.cos(rad);
      this.vspeed -= this.gravity * Math.sin(rad);
    }
  }

  endStep() {
    if (this.destroyoffscreen === true) {
      if (!scr_onscreen_tolerance(this, this.tolerance)) {
        this.instance_destroy();
      }
    }
  }

  event_user(num) {
    // GMS2 Other_15 corresponds to event_user(5); accept 15 as alias
    if (num === 5 || num === 15) {
      if (this.active === 1 && (global.inv ?? 0) < 0 && !global._gameoverPending) {
        snd_stop('snd_hurt1');
        snd_play('snd_hurt1');
        if (this.target !== 3) {
          scr_damage(this);
        } else {
          scr_damage_all_overworld(this);
        }
        if (!global._gameoverPending) {
          this.withInstances('obj_darkcontroller', (dc) => {
            dc.charcon = 1;
          });
          global.interact = 1;
          this.withInstances('obj_mainchara', (mc) => {
            mc.alarm[1] = 7;
          });
        }
        this.hit = 1;
      }
    }
  }
}

// Source: raw_dump/ch1/raw_dump/gml/gml_Object_obj_overworld_spade_Create_0.gml & Step_0.gml
// and raw_dump/gml/gml_Object_obj_overworld_spade_Create_0.gml & Step_0.gml
// Depth 10 from gml_GlobalScript___global_object_depths.gml
export class obj_overworld_spade extends obj_overworldbulletparent {
  static objectName = 'obj_overworld_spade';

  create() {
    super.create();
    this.sprite_index = 'spr_spadebullet';
    this.depth = 10;
    this.destroyoffscreen = false;
    this.tolerance = 0;
    this.active = 0;
    this.image_alpha = 0;
    this.timer = 0;
    this.damage = 18;
    this.target = 0;
  }

  step() {
    super.step();
    this.timer += 1;
    if (this.timer >= 2) {
      if (this.image_alpha < 1) {
        // Snap decimal increments to match GM2 math_set_epsilon (0.7 + 0.1*3 == 1)
        this.image_alpha = Math.min(1, Math.round((this.image_alpha + 0.1) * 1e6) / 1e6);
      }
      if (this.image_alpha >= 1 - 1e-6) {
        this.image_alpha = 1;
        this.active = 1;
      }
    }

    const vx = __view_get(e__VW.XView, 0);
    const vy = __view_get(e__VW.YView, 0);

    if (global.room_name === 'room_dark_chase2') {
      if (this.x > 680 || this.x < -40) {
        this.instance_destroy();
      }
    } else {
      if (global.room_name === 'room_dark_chase1') {
        if (this.x >= vx + 800) this.x -= 900;
        if (this.x <= vx - 200) this.x += 900;
      }
      if (this.y > vy + 600 || this.y < vy - 800) {
        this.instance_destroy();
      }
    }
  }
}

// Source: raw_dump/gml/gml_Object_obj_overworld_spade_homing_Create_0.gml & Step_0.gml
// Depth 10 from gml_GlobalScript___global_object_depths.gml
export class obj_overworld_spade_homing extends obj_overworldbulletparent {
  static objectName = 'obj_overworld_spade_homing';

  create() {
    super.create();
    this.sprite_index = 'spr_spadebullet';
    this.depth = 10;
    this.destroyoffscreen = false;
    this.tolerance = 0;
    this.active = 0;
    this.image_alpha = 0;
    this.timer = 0;
    this.damage = 20;
    this.target = 0;
  }

  step() {
    super.step();
    this.timer += 1;
    if (this.timer >= 2) {
      if (this.image_alpha < 1) {
        this.image_alpha = Math.min(1, Math.round((this.image_alpha + 0.1) * 1e6) / 1e6);
      }
      if (this.image_alpha >= 1 - 1e-6) {
        this.image_alpha = 1;
        this.active = 1;
      }
    }
    if (this.timer === 2) {
      const mc = this.instance_find('obj_mainchara', 0);
      if (mc) {
        this.direction = point_direction(this.x, this.y, mc.x + 20, mc.y + 50);
        this.speed = 8;
        this.image_angle = this.direction;
      }
    }
    const vx = __view_get(e__VW.XView, 0);
    const vy = __view_get(e__VW.YView, 0);
    if (this.x >= vx + 800 || this.x <= vx - 200 || this.y > vy + 600 || this.y < vy - 600) {
      this.instance_destroy();
    }
  }
}

// Source: raw_dump/gml/gml_Object_obj_overworld_spademaker_Create_0.gml, Alarm_0.gml, Draw_0.gml
export class obj_overworld_spademaker extends GMObject {
  static objectName = 'obj_overworld_spademaker';

  create() {
    this.sprite_index = 'spr_spadebullet';
    this.depth = 100000;
    this.timer = 0;
    this.darkamt = 0;
    this.withInstances('obj_mainchara', (mc) => {
      mc.battlemode = 1;
    });
    global.charinstance[0] = this.instance_find('obj_mainchara', 0);
    this.alarm[0] = 5;
    this.side = 0;
    this.homing = 0;
    this.sidespade = [null, null];
    this.intensity = 0;
    this.tile_fade = 0;
  }

  onAlarm(index) {
    if (index !== 0) return;
    const mc = this.instance_find('obj_mainchara', 0);
    const vx = __view_get(e__VW.XView, 0);
    const vy = __view_get(e__VW.YView, 0);

    if (this.homing === 1 && mc) {
      const dir = random(360);
      const radius = 200 + random(40);
      const xx = lengthdir_x(radius, dir) + mc.x + 10;
      const yy = lengthdir_y(radius, dir) + mc.y + 40;
      this.instance_create(xx, yy, 'obj_overworld_spade_homing');
      this.alarm[0] = 10;
    } else if (this.homing === 0 && mc) {
      let radius = -300 + random(1000);
      if (global.facing === 3) radius *= -1;
      this.alarm[0] = 5;
      const fallspade = this.instance_create(mc.x + radius, vy - 500, 'obj_overworld_spade');
      if (fallspade) {
        fallspade.image_angle = 270;
        fallspade.gravity = 0.08;
        fallspade.speed = 0;
        fallspade.vspeed = 6;
        fallspade.hspeed = -0.8 + random(1.6);
      }
    } else if (this.homing === 2) {
      const alarmamt = Math.max(5, Math.round(10 - (this.intensity / 20)));
      const prev = this.sidespade[this.side];
      if (prev && !prev.destroyed) {
        prev.speed = 11;
      }
      this.alarm[0] = alarmamt;
      const radius = this.side === 0 ? 80 : 560;
      const sp = this.instance_create(radius, vy + 30 + random(420), 'obj_overworld_spade');
      if (sp) {
        sp.direction = this.side === 0 ? 0 : 180;
        sp.damage = (global.hp?.[1] ?? 100) <= 40 ? 13 : 17;
        sp.image_angle = sp.direction;
        this.sidespade[this.side] = sp;
      }
      this.intensity += 1;
    } else if (this.homing === 3 && mc) {
      let radius = 100 + random(900);
      if (global.facing === 3) radius -= 500;
      this.alarm[0] = 7;
      const spawnY = choose(vy + 550, vy - 100);
      const fallspade = this.instance_create(mc.x + radius, spawnY, 'obj_overworld_spade');
      if (fallspade) {
        fallspade.damage -= 4;
        fallspade.damage += ((global.battledf?.[0] ?? 0) * 2);
        fallspade.image_xscale = 1.5;
        fallspade.image_yscale = 1.5;
        fallspade.friction = -0.1;
        fallspade.sprite_index = 'spr_diamondbullet';
        if (fallspade.y >= getRoomHeight() / 2) {
          fallspade.image_angle = 135;
          fallspade.vspeed = -5;
          fallspade.hspeed = -5;
        } else {
          fallspade.image_angle = 225;
          fallspade.vspeed = 5;
          fallspade.hspeed = -5;
        }
      }
    } else if (this.homing === 4 && mc) {
      const slowBonus = 1 - ((global.hp?.[1] ?? 1) / Math.max(1, global.maxhp?.[1] ?? 1));
      this.alarm[0] = Math.round(20 + (15 * slowBonus));
      this.side = choose(0, 1);
      if (mc.y >= 400) {
        for (let i = 0; i < 6; i += 1) {
          const fallspade = this.instance_create(220 + (20 * i) + (this.side * 120), vy + 500, 'obj_overworld_spade');
          if (fallspade) {
            fallspade.damage -= 4;
            fallspade.damage += ((global.battledf?.[0] ?? 0) * 2);
            fallspade.image_angle = 90;
            fallspade.image_xscale = 1.5;
            fallspade.image_yscale = 1.5;
            fallspade.vspeed = -10 + (3 * slowBonus);
            fallspade.friction = -0.5 + (0.2 * slowBonus);
            fallspade.sprite_index = 'spr_diamondbullet';
          }
        }
      }
    }

    this.side = this.side === 0 ? 1 : 0;
  }

  step() {
    if (this.darkamt < 0.6) {
      this.darkamt = Math.min(0.6, this.darkamt + 0.04);
    }
  }

  draw(renderer) {
    if (!renderer) return;
    const vx = __view_get(e__VW.XView, 0);
    const vy = __view_get(e__VW.YView, 0);
    renderer.draw_set_alpha(this.darkamt);
    renderer.draw_set_color(c_black);
    renderer.draw_rectangle(vx - 10, vy - 10, vx + 650, vy + 650, false);
    renderer.draw_set_alpha(1);
  }
}

// Source: raw_dump/gml/gml_Object_obj_overworld_bulletarea_Create_0.gml, Step_0.gml, Destroy_0.gml
export class obj_overworld_bulletarea extends GMObject {
  static objectName = 'obj_overworld_bulletarea';

  create() {
    this.sprite_index = 'spr_swordarea';
    this.showArea = scr_debug() ? 1 : 0;
    this.image_alpha = 0;
    this.depth = 777777;
    this.keepHidden = 0;
    this.active = 0;
    this.cancel = 0;
    this.onlyActiveIfBulletsExist = 0;
    this.onlyActiveIfSpecialObjectExists = 0;
    this.specialObject = null;
    this.checkid = this.id;
    this.extflag = 0;
    this.timer = 0;
    this.ignorebuffer = 0;

    if (!this.instance_exists('obj_battlealphaer')) {
      this.instance_create(0, 0, 'obj_battlealphaer');
    }
    if (this.showArea === 1 && scr_debug()) {
      this.image_alpha = 0.1;
    }
  }

  step() {
    const mc = this.instance_find('obj_mainchara', 0);
    if (mc && this.ignorebuffer < 0) {
      mc.battlemode = 0;
      this.cancel = 0;
      if (this.onlyActiveIfBulletsExist && !this.instance_exists('obj_overworldbulletparent')) {
        this.cancel = 1;
      }
      if (this.onlyActiveIfSpecialObjectExists && (!this.specialObject || !this.instance_exists(this.specialObject))) {
        this.cancel = 1;
      }
      if (this.cancel === 0) {
        if (
          mc.bbox_right >= this.x &&
          mc.bbox_left <= (this.x + this.sprite_width) &&
          mc.bbox_bottom >= this.y &&
          mc.bbox_top <= (this.y + this.sprite_height)
        ) {
          this.withInstances('obj_overworld_bulletarea', (area) => {
            if (area.id !== this.id) {
              area.ignorebuffer = 2;
            }
          });
          mc.battlemode = 1;
          if (this.keepHidden === 0 && scr_debug()) {
            this.withInstances('obj_overworld_bulletarea', (area) => {
              area.showArea = 1;
            });
          }
        }
      }
    }
    this.ignorebuffer -= 1;

    if (!mc || mc.battlemode === 0) {
      this.timer += 1;
    } else {
      this.timer = 0;
    }
    if (this.timer >= 60) {
      this.withInstances('obj_darkcontroller', (dc) => {
        dc.charcon = 0;
      });
    }
    this.image_alpha = 0;
  }

  destroy() {
    this.withInstances('obj_mainchara', (mc) => {
      mc.battlemode = 0;
    });
  }
}

// Source: raw_dump/objects_meta.json (`obj_overworldheart`) & gml_GlobalScript___global_object_depths.gml
export class obj_overworldheart extends GMObject {
  static objectName = 'obj_overworldheart';

  create() {
    this.sprite_index = 'spr_heart_outline2';
    this.depth = 1000;
    this.visible = true;
    this.image_speed = 0;
  }
}

// Source: raw_dump/ch1/raw_dump/gml/gml_Object_obj_battlealphaer_Create_0.gml & Draw_0.gml
// and raw_dump/gml/gml_Object_obj_battlealphaer_Create_0.gml & Draw_0.gml
// Default depth 950000 from gml_GlobalScript___global_object_depths.gml
export class obj_battlealphaer extends GMObject {
  static objectName = 'obj_battlealphaer';

  create() {
    const mc = this.instance_find('obj_mainchara', 0);
    if (mc) global.charinstance[0] = mc;
    global.charinstance[1] = global.cinstance?.[0] || null;
    global.charinstance[2] = global.cinstance?.[1] || null;
    this.depth = 950000;
    this.battlealpha = 0;
    this.alpha = 0;
    this.darkamt = 0;
    this.active = 0;
    this.tile_fade = 0;
    this.fadeplease = 0;
    if (global.room_name === 'rm_cliffs' || global.room_name === 'room_dark_wobbles') {
      this.fadeplease = 1;
      this.tile_fade = 1;
    }
    this.autobattle = 0;
  }

  step() {
    const mc = this.instance_find('obj_mainchara', 0);
    if (this.autobattle === 1 && mc) {
      mc.battlemode = this.instance_exists('obj_overworldbulletparent') ? 1 : 0;
    }

    // Update battlealpha at exact 30 FPS step rate
    if (mc && mc.battlemode === 1) {
      if (this.battlealpha < 0.5) {
        this.battlealpha = Math.min(0.5, this.battlealpha + 0.04);
      }
    } else if (this.battlealpha > 0) {
      this.battlealpha = Math.max(0, this.battlealpha - 0.04);
    }

    this.alpha = this.battlealpha;
    this.darkamt = this.battlealpha;

    this.withInstances('obj_caterpillarchara', (cat) => {
      cat.image_blend = this.battlealpha <= 0
        ? c_white
        : merge_color(c_white, c_black, this.battlealpha);
    });
  }

  draw(renderer) {
    if (!renderer || this.battlealpha <= 0) return;
    const vx = __view_get(e__VW.XView, 0);
    const vy = __view_get(e__VW.YView, 0);
    renderer.draw_set_alpha(this.battlealpha);
    renderer.draw_set_color(c_black);
    renderer.draw_rectangle(vx - 100, vy - 100, vx + 740, vy + 540, false);
    renderer.draw_set_alpha(1);
  }
}

// Source: raw_dump/ch1/raw_dump/gml/gml_Object_obj_wobblything_Create_0.gml & Step_0.gml
export class obj_wobblything extends GMObject {
  static objectName = 'obj_wobblything';

  create() {
    this.sprite_index = 'spr_wobblything';
    this.image_speed = 0;
    this.image_xscale = 2;
    this.image_yscale = 2;
    scr_depth(this);
    this.wobbled = 0;
  }

  step() {
    if (this.wobbled === 0) {
      const mc = this.instance_find('obj_mainchara', 0);
      if (mc && mc.x > (this.x - 10) && mc.x < (this.x + 50)) {
        const s = snd_play('snd_wobbler');
        if (s) snd_pitch(s, 0.8 + random(0.3));
        this.image_speed = 0.2;
        this.wobbled = 1;
      }
    }
  }
}

// Source: raw_dump/ch1/raw_dump/gml/gml_Object_obj_wobblything_evil_Create_0.gml & Step_0.gml
export class obj_wobblything_evil extends GMObject {
  static objectName = 'obj_wobblything_evil';

  create() {
    const mc = this.instance_find('obj_mainchara', 0);
    if (mc) global.charinstance[0] = mc;
    this.sprite_index = 'spr_wobblything_evil';
    this.image_speed = 0;
    this.image_xscale = 2;
    this.image_yscale = 2;
    scr_depth(this);
    this.wobbled = 0;
  }

  step() {
    if (this.wobbled === 0) {
      const mc = this.instance_find('obj_mainchara', 0);
      if (mc && global.interact === 0) {
        if (mc.x > (this.x - 20) && mc.x < (this.x + 50)) {
          if (!this.instance_exists('obj_battlealphaer')) {
            const d = this.instance_create(0, 0, 'obj_battlealphaer');
            if (d) d.depth = 800000;
          }
          mc.battlemode = 1;
          mc.threebuffer = 2;

          const s = snd_play('snd_wobbler');
          if (s) snd_pitch(s, 0.5 + random(0.2));
          const s2 = snd_play('snd_wobbler');
          if (s2) snd_pitch(s2, 0.9 + random(0.2));

          this.image_speed = 0.2;
          this.wobbled = 1;

          for (let i = 0; i < 3; i += 1) {
            const dbullet = this.instance_create(this.x, this.y, 'obj_overworld_spade');
            if (dbullet) {
              dbullet.damage = 15;
              dbullet.sprite_index = 'spr_wobblebullet';
              dbullet.image_alpha = 0.7;
              dbullet.image_xscale = 2;
              dbullet.image_yscale = 2;
              dbullet.speed = 10;
              dbullet.direction = 250 + (i * 20);
            }
          }
        }
      }
    }
  }
}

export function registerHazardObjects(instances = getRuntimeRefs().instances) {
  if (!instances || typeof instances.registerObjectClass !== 'function') return;
  registerDamageObjects(instances);
  const classes = [
    obj_overworldbulletparent,
    obj_overworld_spade,
    obj_overworld_spade_homing,
    obj_overworld_spademaker,
    obj_overworld_bulletarea,
    obj_overworldheart,
    obj_battlealphaer,
    obj_wobblything,
    obj_wobblything_evil,
  ];
  for (const cls of classes) {
    if (!instances.resolveClass(cls.objectName)) {
      instances.registerObjectClass(cls.objectName, cls);
    }
  }
}
