/**
 * Deltarune Chapter 2 cutscene actor and runtime helper objects (30 FPS).
 * 1:1 port of:
 * - gml_Object_obj_actor_Create_0.gml, Step_0.gml, Draw_0.gml
 * - gml_Object_obj_move_actor_Create_0.gml, Step_0.gml, Other_18.gml
 * - gml_Object_obj_move_to_point_Create_0.gml, Step_0.gml
 * - gml_Object_obj_lerpvar_Create_0.gml, Step_0.gml
 * - gml_Object_obj_panner_Create_0.gml, Step_0.gml
 * - gml_Object_obj_cutscene_delaycmd_Create_0.gml, Alarm_0.gml, Other_10.gml
 * - gml_Object_obj_afterimage_Create_0.gml, Step_0.gml
 * - gml_Object_obj_afterimage_cut_Create_0.gml, Other_10.gml, Draw_0.gml
 * - gml_Object_obj_excblcon_Create_0.gml, Alarm_0.gml, Step_0.gml
 * - gml_Object_obj_stickto_Create_0.gml, Alarm_0.gml, Step_2.gml, Other_10.gml
 * - gml_Object_obj_script_delayed_Create_0.gml, Alarm_0.gml, Step_0.gml, Other_10.gml
 * - gml_Object_obj_shakeobj_Create_0.gml, Step_0.gml, Other_10.gml
 * - gml_Object_obj_shake_Create_0.gml, Alarm_0.gml, Step_0.gml, Destroy_0.gml
 * - gml_Object_obj_jump_to_point_Create_0.gml, Step_0.gml, Destroy_0.gml, Draw_0.gml
 * - gml_Object_obj_animation_Other_7.gml
 * - gml_Object_obj_animator_Create_0.gml, Step_0.gml, Draw_64.gml
 * - gml_Object_obj_lerppitch_Create_0.gml, Step_0.gml, Other_10.gml
 * - gml_Object_obj_doom_Alarm_0.gml
 * - obj_marker
 */

import { GMObject } from '../../engine/Instance.js';
import { c_black, c_white } from '../../engine/Renderer.js';
import { global, getRuntimeRefs } from '../globals.js';
import {
  e__VW,
  __view_get,
  __view_set,
  abs,
  cos,
  i_ex,
  instance_number,
  is_string,
  lengthdir_x,
  lengthdir_y,
  lerp,
  point_direction,
  point_distance,
  scr_dark_marker,
  scr_depth,
  sin,
  snd_pitch,
  snd_play,
} from '../scripts/gml_helpers.js';
import { button3_h } from '../scripts/scr_controls.js';
import { scr_caterpillar_interpolate } from '../scripts/scr_caterpillar.js';
import { scr_cutscene_commands } from './obj_cutscene_master.js';
import {
  executeCutsceneScript,
  lerp_ease_in,
  lerp_ease_inout,
  lerp_ease_out,
  scr_doom,
  scr_marker,
} from '../scripts/scr_cutscene.js';

function getSpriteMeta(inst, spriteName) {
  if (!spriteName) return null;
  const sprites = inst?._manager?.manifest?.sprites || getRuntimeRefs().manifest?.sprites;
  return sprites?.[spriteName] || null;
}

function getSpriteWidth(inst, spriteName) {
  return Number(getSpriteMeta(inst, spriteName)?.width) || 0;
}

function getSpriteHeight(inst, spriteName) {
  return Number(getSpriteMeta(inst, spriteName)?.height) || 0;
}

function getSpriteXOffset(inst, spriteName) {
  return Number(getSpriteMeta(inst, spriteName)?.xorigin) || 0;
}

function hasValidSprite(spr) {
  return (typeof spr === 'string' && spr.length > 0) || (typeof spr === 'number' && spr > 0);
}

function randomRange(minVal, maxVal) {
  return minVal + Math.random() * (maxVal - minVal);
}

// Source: raw_dump/gml/gml_Object_obj_actor_Create_0.gml, Step_0.gml, Draw_0.gml
// Metadata (objects_meta.json): sprite="spr_susied_party", depth=0, solid=false, persistent=false, visible=true
export class obj_actor extends GMObject {
  static objectName = 'obj_actor';

  create() {
    this.sprite_index = this.sprite_index || 'spr_susied_party';
    scr_depth(this);
    this.image_speed = 0;
    this.walk = 1;
    this.auto_walk = 1;
    this.auto_facing = 1;
    this.auto_depth = 1;
    this.stopped = 0;
    this.depthbonus = 0;
    this.active = 0;
    this.facing = 'd';
    this.usprite = 'spr_susieu_dark';
    this.rsprite = 'spr_susier_dark';
    this.dsprite = 'spr_susied_dark';
    this.lsprite = 'spr_susiel_dark';
    this.name = 'susie';
    this.number = -1;
    this.spinspeed = 0;
    this.spintimer = 0;
    this.dz = 1;
    if (global.darkzone === 1) {
      this.dz = 2;
      this.image_xscale = 2;
      this.image_yscale = 2;
    }
    this.fake_speed = 0;
    this.fake_direction = 0;
    this.debug_killtimer = -1;
    this.specialspriteno = 0;
    this.specialsprite = new Array(10).fill(this.dsprite);
    this.sprite_palette = -1;
    this.current_pal = 0;
    this.color_blend = c_white;
    this.siner0 = 0;
    this.siner_add0 = 0;
    this.siner_amplitude0 = 0;
    this.siner_direction0 = 0;
    this.siner_type0 = 'sin';
    this.siner_visual0 = 1;
    this.siner1 = 0;
    this.siner_add1 = 0;
    this.siner_amplitude1 = 0;
    this.siner_direction1 = 270;
    this.siner_type1 = 'cos';
    this.siner_visual1 = 1;
    this.siner2 = 0;
    this.siner_add2 = 0;
    this.siner_amplitude2 = 0;
    this.siner_direction2 = 0;
    this.siner_type2 = 'sin';
    this.siner_visual2 = 1;
    this.sinerx = 0;
    this.sinery = 0;
    this.shakeamt = 0;
    this.shaketime = 1;
    this.shaketimer = 0;
    this.shakex = 0;
    this.shakey = 0;
    this.stepsound = 0;
    this.stepsound_count = 0;
  }

  step() {
    if (this.auto_walk === 1) {
      if (this.walk === 1) {
        let v_speed = 0;
        if (this.fake_speed !== 0) {
          v_speed = this.fake_speed;
        }
        if (this.speed !== 0) {
          v_speed = this.speed;
        }
        if (v_speed > 0) {
          const new_image_speed = v_speed / (10 * this.dz);
          this.image_speed = new_image_speed;
          if (new_image_speed <= 0.25) {
            this.image_speed = 0.25;
          }
          if (new_image_speed >= 1) {
            this.image_speed = 0.5;
          }
          if (this.stopped === 1) {
            this.image_index = 1;
            this.stopped = 0;
          }
        }
        if (v_speed === 0) {
          this.stopped = 1;
          this.image_index = 0;
          this.image_speed = 0;
        }
      }
    }

    if (this.auto_facing === 1) {
      let v_vspeed = 0;
      let v_hspeed = 0;
      if (this.fake_speed !== 0) {
        v_vspeed = lengthdir_y(this.fake_speed, this.fake_direction);
        v_hspeed = lengthdir_x(this.fake_speed, this.fake_direction);
      }
      if (this.hspeed !== 0) {
        v_hspeed = this.hspeed;
      }
      if (this.vspeed !== 0) {
        v_vspeed = this.vspeed;
      }
      if (v_vspeed > 0.05) {
        this.sprite_index = this.dsprite;
      }
      if (v_vspeed < -0.05) {
        this.sprite_index = this.usprite;
      }
      if (abs(v_hspeed) > abs(v_vspeed) && v_hspeed > 0.05) {
        this.sprite_index = this.rsprite;
      }
      if (abs(v_hspeed) > abs(v_vspeed) && v_hspeed < -0.05) {
        this.sprite_index = this.lsprite;
      }
    }

    if (this.spinspeed !== 0) {
      this.spintimer += 1 / this.spinspeed;
      if (this.spintimer >= 1) {
        if (this.facing === 'd') this.facing = 'l';
        else if (this.facing === 'l') this.facing = 'u';
        else if (this.facing === 'u') this.facing = 'r';
        else if (this.facing === 'r') this.facing = 'd';
        this.spintimer = 0;
      }
      if (this.spintimer <= -1) {
        if (this.facing === 'd') this.facing = 'r';
        else if (this.facing === 'l') this.facing = 'd';
        else if (this.facing === 'u') this.facing = 'l';
        else if (this.facing === 'r') this.facing = 'u';
        this.spintimer = 0;
      }
      if (this.facing === 'd') this.sprite_index = this.dsprite;
      if (this.facing === 'r') this.sprite_index = this.rsprite;
      if (this.facing === 'u') this.sprite_index = this.usprite;
      if (this.facing === 'l') this.sprite_index = this.lsprite;
    } else {
      this.spintimer = 0;
    }

    if (this.debug_killtimer > 0) {
      this.debug_killtimer -= 1;
      if (this.debug_killtimer <= 0) {
        this.instance_destroy();
        return;
      }
    }

    if (this.auto_depth === 1) {
      scr_depth(this);
      this.depth += this.depthbonus;
    }

    this.sinerx = 0;
    this.sinery = 0;
    if (this.siner_add0 !== 0) {
      this.siner0 += this.siner_add0;
      const sinmove = this.siner_type0 === 'sin'
        ? sin(this.siner0) * this.siner_amplitude0
        : cos(this.siner0) * this.siner_amplitude0;
      if (this.siner_visual0 === 1) {
        this.sinerx += lengthdir_x(sinmove, this.siner_direction0);
        this.sinery += lengthdir_y(sinmove, this.siner_direction0);
      } else {
        this.x += lengthdir_x(sinmove, this.siner_direction0);
        this.y += lengthdir_y(sinmove, this.siner_direction0);
      }
    }

    if (this.siner_add1 !== 0) {
      this.siner1 += this.siner_add1;
      const sinmove = this.siner_type1 === 'sin'
        ? sin(this.siner1) * this.siner_amplitude1
        : cos(this.siner1) * this.siner_amplitude1;
      if (this.siner_visual1 === 1) {
        this.sinerx += lengthdir_x(sinmove, this.siner_direction1);
        this.sinery += lengthdir_y(sinmove, this.siner_direction1);
      } else {
        this.x += lengthdir_x(sinmove, this.siner_direction1);
        this.y += lengthdir_y(sinmove, this.siner_direction1);
      }
    }

    if (this.shakeamt > 0) {
      this.shaketimer -= 1;
      if (this.shaketimer <= 0) {
        this.shakex = randomRange(-this.shakeamt, this.shakeamt);
        this.shakey = randomRange(-this.shakeamt, this.shakeamt);
        this.shaketimer = this.shaketime;
      }
    } else {
      this.shakex = 0;
      this.shakey = 0;
    }

    if (this.stepsound === 1) {
      if (this.stepsound_count === 0) {
        snd_play('snd_step1');
        this.stepsound_count = 1;
      } else if (this.stepsound_count === 1) {
        snd_play('snd_step2');
        this.stepsound_count = 0;
      }
      this.stepsound = 0;
    }
  }

  draw(renderer) {
    if (!this.sprite_index || !renderer) return;
    const blend = this.sprite_palette !== -1 ? this.image_blend : this.color_blend;
    renderer.draw_sprite_ext(
      this.sprite_index,
      this.image_index,
      this.x + this.sinerx + this.shakex,
      this.y + this.sinery + this.shakey,
      this.image_xscale,
      this.image_yscale,
      this.image_angle,
      blend,
      this.image_alpha,
    );
  }
}

// Source: raw_dump/gml/gml_Object_obj_move_actor_Create_0.gml, Step_0.gml, Other_18.gml
export class obj_move_actor extends GMObject {
  static objectName = 'obj_move_actor';

  create() {
    this.speed = 1;
    this.direction = 0;
    this.direction_word = 'nothing';
    this.init = 0;
    this.timer = 0;
    this.time = 0;
    this.target = 389438493;
  }

  _applyInitialMovement() {
    if (this.init !== 0) return;
    this.init = 1;
    if (this.direction_word !== 'nothing') {
      if (this.direction_word === 'l') this.direction = 180;
      if (this.direction_word === 'd') this.direction = 270;
      if (this.direction_word === 'r') this.direction = 0;
      if (this.direction_word === 'u') this.direction = 90;
    }
    if (i_ex(this.target)) {
      this.target.speed = this.speed;
      this.target.direction = this.direction;
    }
  }

  step() {
    if (i_ex(this.target)) {
      this._applyInitialMovement();
      this.timer += 1;
      if (this.timer >= this.time) {
        this.target.speed = 0;
        this.target.image_index = 0;
        this.target.image_speed = 0;
        this.instance_destroy();
      }
    } else {
      this.instance_destroy();
    }
  }

  event_user(num) {
    if (num !== 8) return;
    let dothis = 1;
    if (global.chapter === 2) {
      if ((Number(global.plot) || 0) < 6) dothis = 0;
      if (this.instance_exists('obj_ch2_scene4')) dothis = 0;
      if (this.instance_exists('obj_ch2_scene6')) dothis = 0;
      if (this.instance_exists('obj_ch2_scene7')) dothis = 0;
    }
    if (dothis === 1) {
      this._applyInitialMovement();
    }
  }
}

// Source: raw_dump/gml/gml_Object_obj_move_to_point_Create_0.gml, Step_0.gml
export class obj_move_to_point extends GMObject {
  static objectName = 'obj_move_to_point';

  create() {
    this.target = obj_move_to_point;
    this.moved = 0;
    this.movetimer = 0;
    this.movex = 0;
    this.movey = 0;
    this.movemax = 10;
    this.charmarker = 0;
    this.dist = 0;
    this.dir = 0;
    this.amt = 0;
    this.xadd = 0;
    this.yadd = 0;
  }

  step() {
    if (this.target === obj_move_to_point || !i_ex(this.target)) {
      this.instance_destroy();
      return;
    }

    const maxFrames = Number(this.movemax) || 0;
    if (maxFrames <= 0) {
      this.target.x = this.movex;
      this.target.y = this.movey;
      if (this.target instanceof obj_actor || this.target.objectName === 'obj_actor') {
        this.target.fake_speed = 0;
      }
      this.instance_destroy();
      return;
    }

    if (this.moved === 0) {
      this.x = this.target.x;
      this.y = this.target.y;
      this.dist = point_distance(this.x, this.y, this.movex, this.movey);
      this.dir = point_direction(this.x, this.y, this.movex, this.movey);
      this.amt = this.dist / maxFrames;
      this.xadd = lengthdir_x(this.amt, this.dir);
      this.yadd = lengthdir_y(this.amt, this.dir);
      this.moved = 1;
    }

    this.target.x += this.xadd;
    this.target.y += this.yadd;
    const isActor = this.target instanceof obj_actor || this.target.objectName === 'obj_actor';
    if (isActor) {
      this.target.fake_speed = this.amt;
      this.target.fake_direction = this.dir;
    }

    this.movetimer += 1;
    this.target.x = lerp(this.x, this.movex, this.movetimer / maxFrames);
    this.target.y = lerp(this.y, this.movey, this.movetimer / maxFrames);

    if (this.movetimer >= maxFrames) {
      if (isActor) {
        this.target.fake_speed = 0;
      }
      if (this.charmarker === 1) {
        this.target.fun = 0;
      }
      if (this.charmarker === 2) {
        this.target.follow = 1;
        this.target.fun = 0;
        scr_caterpillar_interpolate(this.target);
      }
      this.instance_destroy();
    }
  }
}

// Source: raw_dump/gml/gml_Object_obj_lerpvar_Create_0.gml, Step_0.gml
export class obj_lerpvar extends GMObject {
  static objectName = 'obj_lerpvar';

  create() {
    this.variable = 0;
    this.varname = 'variable';
    this.pointa = 0;
    this.pointb = 0;
    this.time = 0;
    this.maxtime = 30;
    this.target = -1;
    this.init = 0;
    this.easetype = 0;
    this.easeinout = 'out';
  }

  step() {
    if (!i_ex(this.target)) {
      this.instance_destroy();
      return;
    }

    if (this.init === 0) {
      if (is_string(this.pointa)) {
        this.pointa = this.target[this.varname] ?? 0;
      }
      this.init = 1;
    }

    const maxT = Number(this.maxtime) || 1;
    this.time += 1;
    const progress = this.time / maxT;

    if (this.easetype === 0) {
      this.target[this.varname] = lerp(this.pointa, this.pointb, progress);
    } else if (this.easeinout === 'out') {
      this.target[this.varname] = lerp_ease_out(this.pointa, this.pointb, progress, this.easetype);
    } else if (this.easeinout === 'in') {
      this.target[this.varname] = lerp_ease_in(this.pointa, this.pointb, progress, this.easetype);
    } else if (this.easeinout === 'inout') {
      this.target[this.varname] = lerp_ease_inout(this.pointa, this.pointb, progress, this.easetype);
    }

    if (this.time >= maxT) {
      this.instance_destroy();
    }
  }
}

// Source: raw_dump/gml/gml_Object_obj_panner_Create_0.gml, Step_0.gml
export class obj_panner extends GMObject {
  static objectName = 'obj_panner';

  create() {
    this.panx = 0;
    this.pany = 0;
    this.startx = __view_get(e__VW.XView, 0);
    this.starty = __view_get(e__VW.YView, 0);
    this.finalx = this.x;
    this.finaly = this.y;
    this.panmax = 1;
    this.pantimer = 0;
    this.type = 0;
  }

  step() {
    if (this.type === 0) {
      __view_set(e__VW.XView, 0, __view_get(e__VW.XView, 0) + this.panx);
      __view_set(e__VW.YView, 0, __view_get(e__VW.YView, 0) + this.pany);
    }
    this.pantimer += 1;
    if (this.type === 1) {
      const denom = this.panmax || 1;
      __view_set(e__VW.XView, 0, lerp(this.startx, this.finalx, this.pantimer / denom));
      __view_set(e__VW.YView, 0, lerp(this.starty, this.finaly, this.pantimer / denom));
    }
    if (this.pantimer >= this.panmax) {
      this.instance_destroy();
    }
  }
}

// Source: raw_dump/gml/gml_Object_obj_cutscene_delaycmd_Create_0.gml, Alarm_0.gml, Other_10.gml
export class obj_cutscene_delaycmd extends GMObject {
  static objectName = 'obj_cutscene_delaycmd';

  create() {
    this.instant = 0;
    this.command_arg1 = [0];
    this.command_arg2 = [0];
    this.command_arg3 = [0];
    this.command_arg4 = [0];
    this.command_arg5 = [0];
    this.command_arg6 = [0];
    this._c = 'none';
    this.command_actor = [43894389];
    this.master_object = 4839438;
    this.i = 0;
    this.msgside = -1;
    this.zurasu = 0;
    this.mysound = -1;
    this.alarm[0] = 1;
  }

  onAlarm(index) {
    if (index === 0) {
      this.event_user(0);
    }
  }

  event_user(num) {
    if (num !== 0) return;
    this.i = 0;
    if (i_ex(this.command_actor[0])) {
      scr_cutscene_commands(this);
    }
    this.instance_destroy();
  }
}

// Source: raw_dump/gml/gml_Object_obj_afterimage_Create_0.gml, Step_0.gml
export class obj_afterimage extends GMObject {
  static objectName = 'obj_afterimage';

  create() {
    this.fadeSpeed = 0.04;
  }

  step() {
    this.image_alpha -= this.fadeSpeed;
    if (this.image_alpha < 0) {
      this.instance_destroy();
    }
  }
}

// Source: raw_dump/gml/gml_Object_obj_afterimage_cut_Create_0.gml, Other_10.gml, Draw_0.gml
export class obj_afterimage_cut extends GMObject {
  static objectName = 'obj_afterimage_cut';

  create() {
    this.faderate = 0.1;
    this.siner = 0;
    this.sprite_index = 'spr_pxwhite';
    this.image_speed = 0;
    this.width = 0;
    this.height = 0;
    this.xo = 0;
    this.yo = 0;
    this.event_user(0);
    this.flash = false;
  }

  event_user(num) {
    if (num !== 0) return;
    this.width = getSpriteWidth(this, this.sprite_index);
    this.height = getSpriteWidth(this, this.sprite_index);
    this.xo = getSpriteXOffset(this, this.sprite_index);
    this.yo = Number(getSpriteMeta(this, this.sprite_index)?.yorigin) || 0;
  }

  draw(renderer) {
    if (!renderer || !this.sprite_index) return;
    if (this.flash) {
      this.draw_self(renderer);
      this.flash = false;
      return;
    }
    this.siner += 1;
    const hw = this.width / 2;
    const hh = this.height / 2;
    const m = lerp_ease_out(0, this.sprite_height / 2, (this.siner + 2) / 10, 1);
    this.image_alpha -= this.faderate;
    const ox = (this.xo * this.image_xscale) / 2;
    const oy = (this.yo * this.image_yscale) / 2;
    renderer.draw_sprite_part_ext(
      this.sprite_index, this.image_index, 0, 0, hw, hh,
      this.x - m - ox, this.y - m - oy,
      this.image_xscale, this.image_yscale, this.image_blend, this.image_alpha,
    );
    renderer.draw_sprite_part_ext(
      this.sprite_index, this.image_index, hw, 0, hw, hh,
      (this.x + m) - ox, this.y - m - oy,
      this.image_xscale, this.image_yscale, this.image_blend, this.image_alpha,
    );
    renderer.draw_sprite_part_ext(
      this.sprite_index, this.image_index, 0, hh, hw, hh,
      this.x - m - ox, (this.y + m) - oy,
      this.image_xscale, this.image_yscale, this.image_blend, this.image_alpha,
    );
    renderer.draw_sprite_part_ext(
      this.sprite_index, this.image_index, hw, hh, hw, hh,
      (this.x + m) - ox, (this.y + m) - oy,
      this.image_xscale, this.image_yscale, this.image_blend, this.image_alpha,
    );
    if (this.image_alpha < 0) {
      this.instance_destroy();
    }
  }
}

// Source: raw_dump/gml/gml_Object_obj_excblcon_Create_0.gml, Alarm_0.gml, Step_0.gml
// Metadata (objects_meta.json): sprite="spr_exc", depth=0, solid=false, persistent=false, visible=true
export class obj_excblcon extends GMObject {
  static objectName = 'obj_excblcon';

  create() {
    this.sprite_index = this.sprite_index || 'spr_exc';
    this.alarm[0] = 20;
    this.image_speed = 0.1;
    if (global.darkzone === 1) {
      this.image_xscale = 2;
      this.image_yscale = 2;
    }
  }

  onAlarm(index) {
    if (index === 0) {
      this.instance_destroy();
    }
  }

  step() {
    if (button3_h()) {
      const onesec = scr_marker(this.x, this.y, this.sprite_index);
      if (onesec) {
        onesec.image_xscale = this.image_xscale;
        onesec.image_yscale = this.image_yscale;
        onesec.depth = this.depth;
        onesec.image_index = this.image_index;
        onesec.image_speed = this.image_speed;
        scr_doom(onesec, 2);
      }
      this.instance_destroy();
    }
  }
}

// Source: raw_dump/gml/gml_Object_obj_stickto_Create_0.gml, Alarm_0.gml, Step_2.gml, Other_10.gml
export class obj_stickto extends GMObject {
  static objectName = 'obj_stickto';

  create() {
    this.stickingobj = -100;
    this.stucktoobj = -100;
    this.relativedepth = -6;
    this.init = 0;
    this.alarm[0] = 1;
    this.relx = 0;
    this.rely = 0;
  }

  onAlarm(index) {
    if (index === 0) {
      this.event_user(0);
    }
  }

  event_user(num) {
    if (num !== 0) return;
    if (!i_ex(this.stickingobj) || !i_ex(this.stucktoobj)) {
      this.instance_destroy();
      return;
    }
    this.relx = this.stickingobj.x - this.stucktoobj.x;
    this.rely = this.stickingobj.y - this.stucktoobj.y;
    this.init = 1;
  }

  endStep() {
    if (i_ex(this.stickingobj) && i_ex(this.stucktoobj)) {
      this.stickingobj.depth = this.stucktoobj.depth + this.relativedepth;
      this.stickingobj.x = this.stucktoobj.x + this.relx;
      this.stickingobj.y = this.stucktoobj.y + this.rely;
    } else {
      this.instance_destroy();
    }
  }
}

// Source: raw_dump/gml/gml_Object_obj_script_delayed_Create_0.gml, Alarm_0.gml, Step_0.gml, Other_10.gml
export class obj_script_delayed extends GMObject {
  static objectName = 'obj_script_delayed';

  create() {
    this.script = -1;
    this.target = -1;
    this.rate = 1;
    this.alarm[0] = 1;
    this.script_arg = new Array(13).fill(0);
    this.arg_count = 0;
    this.constant = 0;
    this.max_time = 0;
    this.timer = 999;
    this.totaltimer = 0;
  }

  onAlarm(index) {
    if (index === 0) {
      this.event_user(0);
      this.instance_destroy();
    }
  }

  step() {
    if (this.constant === 1) {
      if (this.max_time === -1) {
        this.totaltimer = -10;
      }
      this.timer += 1;
      if (this.timer >= this.rate) {
        if (i_ex(this.target) && this.totaltimer < this.max_time) {
          this.event_user(0);
          this.timer = 0;
        } else {
          this.instance_destroy();
        }
      }
      this.totaltimer += 1;
    }
  }

  event_user(num) {
    if (num !== 0) return;
    if (i_ex(this.target)) {
      this.target.__scipt = this.script;
      this.target.__scipt_arg = this.script_arg.slice(0, 10);
      const args = this.script_arg.slice(0, this.arg_count);
      executeCutsceneScript(this.target, this.script, ...args);
    }
  }
}

// Source: raw_dump/gml/gml_Object_obj_shakeobj_Create_0.gml, Step_0.gml, Other_10.gml
// Metadata (objects_meta.json): visible=false
export class obj_shakeobj extends GMObject {
  static objectName = 'obj_shakeobj';

  create() {
    this.visible = false;
    this.active = 0;
    this.target = 0;
    this.shakeamt = 10;
    this.shakereduct = 2;
    if (global.darkzone === 0) {
      this.shakeamt = 5;
      this.shakereduct = 1;
    }
    this.shakespeed = 1;
    this.nowx = 0;
    this.nowy = 0;
    this.on = 1;
    this.timer = 0;
  }

  event_user(num) {
    if (num !== 0) return;
    if (i_ex(this.target)) {
      this.active = 1;
      this.nowx = this.target.x;
      this.nowy = this.target.y;
    } else {
      this.instance_destroy();
    }
  }

  step() {
    if (this.active === 0) {
      this.instance_destroy();
      return;
    }
    if (this.active === 1) {
      if (i_ex(this.target)) {
        this.shakeamt -= this.shakereduct;
        this.on *= -1;
        this.target.x = this.nowx + (this.shakeamt * this.on);
        if (this.shakeamt <= 0) {
          this.instance_destroy();
        }
      } else {
        this.instance_destroy();
      }
    }
  }
}

// Source: raw_dump/gml/gml_Object_obj_shake_Create_0.gml, Alarm_0.gml, Step_0.gml, Destroy_0.gml
export class obj_shake extends GMObject {
  static objectName = 'obj_shake';

  create() {
    this.camera = 0;
    this.shakespeed = 1;
    this.shakesign = 1;
    this.shakex = 4;
    this.shakey = 4;
    this.siner = 0;
    this.active = 0;
    this.permashake = 0;
    this.beenset = 0;
    this.mycamerax = 0;
    this.mycameray = 0;
    if (instance_number(obj_shake) >= 2) {
      this.active = -1;
      this.instance_destroy();
    }
  }

  onAlarm(index) {
    if (index !== 0) return;
    if ((global.flag?.[12] ?? 0) === 0) {
      __view_set(e__VW.XView, this.camera, this.mycamerax + (this.shakex * this.shakesign));
      __view_set(e__VW.YView, this.camera, this.mycameray + (this.shakey * this.shakesign));
    }
    if (this.permashake === 0) {
      if (this.shakex > 0) this.shakex -= 1;
      if (this.shakey > 0) this.shakey -= 1;
    }
    this.shakesign = -this.shakesign;
    this.alarm[0] = this.shakespeed;
    if (this.shakex === 0 && this.shakey === 0) {
      this.instance_destroy();
    }
  }

  step() {
    if (this.active === 0) {
      this.beenset = 1;
      this.mycamerax = __view_get(e__VW.XView, this.camera);
      this.mycameray = __view_get(e__VW.YView, this.camera);
      if ((global.flag?.[12] ?? 0) === 0) {
        __view_set(e__VW.XView, this.camera, this.mycamerax + this.shakex);
        __view_set(e__VW.YView, this.camera, this.mycameray + this.shakey);
      }
      this.shakesign = -this.shakesign;
      this.active = 1;
      this.alarm[0] = this.shakespeed;
    }
  }

  destroy() {
    if (this.beenset) {
      __view_set(e__VW.XView, this.camera, this.mycamerax);
      __view_set(e__VW.YView, this.camera, this.mycameray);
    }
  }
}

// Source: raw_dump/gml/gml_Object_obj_jump_to_point_Create_0.gml, Step_0.gml, Destroy_0.gml, Draw_0.gml
export class obj_jump_to_point extends GMObject {
  static objectName = 'obj_jump_to_point';

  create() {
    this.target = -10;
    this.body_obj = -32322;
    this.init = 0;
    this.startx = this.x;
    this.starty = this.y;
    this.endx = this.x;
    this.endy = this.y;
    this.jumptime = 30;
    this.jumpspeed = 0;
    this.fakegravity = 0;
    this.jumpy = 0;
    this.timer = 0;
    this.nowy = 0;
    this.drawshadow = 0;
    this.dark = global.darkzone + 1;
    this.usesprites = 0;
    this.usespritestimer = 0;
    this.con = 0;
    this.jumpsprite = 0;
    this.landsprite = 0;
    this.ignoredepth = 0;
    this.falseendx = this.x;
    this.falseendy = this.y;
    this.shadowoffx = 0;
    this.shadowoffy = 0;
    this.shadowheight = 0;
  }

  step() {
    if (i_ex(this.target)) {
      if (this.init === 0) {
        this.dark = global.darkzone + 1;
        this.fakegravity = this.jumpspeed / (this.jumptime * 0.5);
        this.ignoredepth = 0;
        this.init = 1;
        this.body_obj = scr_dark_marker(this.target.x, this.target.y, this.target.sprite_index);
        if (this.body_obj) {
          this.body_obj.sprite_index = this.target.sprite_index;
          this.body_obj.image_index = this.target.image_index;
          this.body_obj.image_speed = this.target.image_speed;
          this.body_obj.image_xscale = this.target.image_xscale;
          this.body_obj.image_yscale = this.target.image_yscale;
          this.body_obj.depth = this.target.depth;
        }
        const checksprite = this.body_obj ? this.body_obj.sprite_index : this.target.sprite_index;
        let depthcheck = 0;
        if (this.body_obj) {
          const remdepth = this.body_obj.depth;
          scr_depth(this.body_obj);
          if (remdepth !== this.body_obj.depth) {
            depthcheck = 1;
          }
          this.body_obj.depth = remdepth;
        }
        if (depthcheck === 1) {
          this.ignoredepth = 1;
        }
        const remy = this.y;
        this.shadowoffx = 0;
        this.shadowoffy = 0;
        this.shadowheight = getSpriteHeight(this, checksprite);
        this.y = this.endy;
        scr_depth(this);
        this.y = remy;
        this.target.visible = 0;
        this.falseendx = this.endx;
        this.falseendy = this.endy;

        if (this.usesprites === 1) {
          this.usespritestimer = 0;
          if (hasValidSprite(this.landsprite) && this.body_obj) {
            this.body_obj.sprite_index = this.landsprite;
            this.body_obj.image_speed = 0;
            this.body_obj.image_index = 0;
            if (this.landsprite === 'spr_kris_dw_landed') {
              this.body_obj.x -= 2 * this.dark;
              this.body_obj.y += 1 * this.dark;
              this.falseendx -= 4 * this.dark;
              this.startx -= 4 * this.dark;
              this.starty -= 4 * this.dark;
            }
            if (this.landsprite === 'spr_susie_dw_landed') {
              this.body_obj.x -= 4 * this.dark;
              this.falseendx -= 4 * this.dark;
              this.startx += 6 * this.dark;
              this.starty -= 6 * this.dark;
            }
            if (this.landsprite === 'spr_teacup_ralsei_land') {
              this.body_obj.y += 2 * this.dark;
              this.starty += 4;
              this.startx -= 6;
              this.falseendx -= 6;
              this.falseendy += 2 * this.dark;
            }
            if (this.jumpsprite === 'spr_ralsei_jump') {
              this.shadowoffx -= 10;
              this.shadowoffy -= 4;
            }
          }
          this.con = 1;
        } else {
          this.con = 2;
        }
      }

      if (this.con === 1) {
        this.usespritestimer += 1;
        if (this.usespritestimer >= 5) {
          if (this.body_obj) {
            this.body_obj.sprite_index = this.jumpsprite;
            this.body_obj.image_speed = 0.25;
          }
          this.con = 2;
        }
      }

      if (this.con === 2) {
        this.timer += 1;
        this.jumpspeed -= this.fakegravity;
        this.jumpy -= this.jumpspeed;
        const t = this.jumptime > 0 ? this.timer / this.jumptime : 1;
        this.x = lerp(this.startx, this.falseendx, t);
        this.nowy = lerp(this.starty, this.falseendy, t);
        this.y = this.nowy;
        this.target.x = this.x;
        this.target.y = this.nowy;
        if (this.body_obj) {
          this.body_obj.x = this.x;
          this.body_obj.y = this.nowy + this.jumpy;
        }
        if (this.ignoredepth === 0) {
          scr_depth(this);
          this.depth -= 5000;
          if (this.body_obj) {
            this.body_obj.depth = this.depth;
          }
        }
        if (this.timer >= this.jumptime) {
          if (this.body_obj) {
            this.body_obj.x = this.falseendx;
            this.body_obj.y = this.falseendy;
          }
          this.target.x = this.endx;
          this.target.y = this.endy;
          this.con = 3;
          this.usespritestimer = 0;
        }
      }

      if (this.con === 3) {
        if (this.usesprites === 1) {
          if (this.body_obj) {
            this.body_obj.sprite_index = this.landsprite;
          }
          this.usespritestimer += 1;
        } else {
          this.usespritestimer = 10;
        }
        if (this.usespritestimer >= 5) {
          this.target.visible = 1;
          this.instance_destroy();
        }
      }
    } else {
      this.instance_destroy();
    }

    if (i_ex(this.body_obj)) {
      this.body_obj.image_alpha = this.image_alpha;
    }
  }

  destroy() {
    if (this.init === 1) {
      if (i_ex(this.body_obj)) {
        this.body_obj.instance_destroy();
      }
      if (i_ex(this.target)) {
        this.target.visible = 1;
        this.target.x = this.endx;
        this.target.y = this.endy;
      }
    }
  }

  draw(renderer) {
    if (!renderer) return;
    if (this.drawshadow === 1 && this.con === 2 && this.init === 1) {
      if (i_ex(this.body_obj)) {
        renderer.draw_sprite_ext(
          this.body_obj.sprite_index,
          this.body_obj.image_index,
          this.x + this.shadowoffx,
          this.y + (this.shadowheight * (this.image_yscale + 1)) + this.shadowoffy,
          this.body_obj.image_xscale,
          this.body_obj.image_yscale / 4,
          0,
          c_black,
          this.image_alpha,
        );
      }
    }
  }
}

// Source: raw_dump/gml/gml_Object_obj_animation_Other_7.gml
export class obj_animation extends GMObject {
  static objectName = 'obj_animation';

  endStep() {
    if (!this.sprite_index) return;
    const count = this.image_number;
    if (count > 0 && this.image_speed > 0) {
      // Detect animation wrap (AnimationEnd equivalent)
      const spr = getSpriteMeta(this, this.sprite_index);
      let framesPerStep = 1;
      if (spr && typeof spr.playbackSpeed === 'number') {
        const isPerGameFrame = spr.playbackSpeedType === 1 || spr.playbackSpeedType === 'FramesPerGameFrame';
        framesPerStep = isPerGameFrame ? spr.playbackSpeed : spr.playbackSpeed / 30;
      }
      if (this.image_index < this.image_speed * framesPerStep && this._animStarted) {
        this.instance_destroy();
      }
      this._animStarted = true;
    }
  }
}

// Source: raw_dump/gml/gml_Object_obj_animator_Create_0.gml, Step_0.gml, Draw_64.gml
export class obj_animator extends GMObject {
  static objectName = 'obj_animator';

  create() {
    this.con = 0;
    this.initframe = -1;
    this.endframe = -1;
    this.target = -1;
    this.sprite = -1;
    this.fake_image_speed = 0.25;
    this.fake_image_index = 0;
    this.fake_image_index_max = 0;
    this.timer = 0;
  }

  step() {
    if (i_ex(this.target)) {
      if (this.con === 0) {
        this.target.image_index = 0;
        this.target.image_speed = 0;
        if (hasValidSprite(this.sprite)) {
          this.target.sprite_index = this.sprite;
        }
        if (this.initframe >= 0) {
          this.target.image_index = this.initframe;
        }
        this.fake_image_index_max = this.endframe;
        if (this.endframe === 0) {
          this.fake_image_index_max = this.target.image_number - 1 - this.target.image_index;
        }
        if (this.endframe === -1) {
          this.fake_image_index_max = this.target.image_number - this.target.image_index;
        }
        this.con = 1;
      }
      if (this.con === 1) {
        this.fake_image_index += this.fake_image_speed;
        this.target.image_index = this.fake_image_index;
        if (this.fake_image_index >= this.fake_image_index_max) {
          this.instance_destroy();
        }
      }
    } else {
      this.instance_destroy();
    }
  }

  drawGUI() {
    // Source: gml_Object_obj_animator_Draw_64.gml (exit;)
  }
}

// Source: raw_dump/gml/gml_Object_obj_lerppitch_Create_0.gml, Step_0.gml, Other_10.gml
export class obj_lerppitch extends GMObject {
  static objectName = 'obj_lerppitch';

  create() {
    this.sndtarget = -1;
    this.targetpitch = 1;
    this.frames = 0;
    this.maxframes = 10;
    this.initpitch = 1;
  }

  event_user(num) {
    if (num !== 0) return;
    if (this.sndtarget && typeof this.sndtarget === 'object' && this.sndtarget._state) {
      this.initpitch = Number(this.sndtarget._state.pitch) || 1;
    } else {
      this.initpitch = 1;
    }
  }

  step() {
    this.frames += 1;
    const denom = this.maxframes || 1;
    const newpitch = lerp(this.initpitch, this.targetpitch, this.frames / denom);
    snd_pitch(this.sndtarget, newpitch);
    if (this.frames >= this.maxframes) {
      this.instance_destroy();
    }
  }
}

// Source: raw_dump/gml/gml_Object_obj_doom_Alarm_0.gml
export class obj_doom extends GMObject {
  static objectName = 'obj_doom';

  create() {
    this.target = -1;
  }

  onAlarm(index) {
    if (index === 0) {
      if (i_ex(this.target)) {
        this.target.instance_destroy();
      }
      this.instance_destroy();
    }
  }
}

// Source: objects_meta.json (obj_marker)
export class obj_marker extends GMObject {
  static objectName = 'obj_marker';
}

export const ACTOR_HELPER_CLASSES = [
  obj_actor,
  obj_move_actor,
  obj_move_to_point,
  obj_lerpvar,
  obj_panner,
  obj_cutscene_delaycmd,
  obj_afterimage,
  obj_afterimage_cut,
  obj_excblcon,
  obj_stickto,
  obj_script_delayed,
  obj_shakeobj,
  obj_shake,
  obj_jump_to_point,
  obj_animation,
  obj_animator,
  obj_lerppitch,
  obj_doom,
  obj_marker,
];

export function registerActorObjects(instances) {
  if (!instances || typeof instances.registerObjectClass !== 'function') return;
  for (const cls of ACTOR_HELPER_CLASSES) {
    if (!instances.resolveClass(cls.objectName)) {
      instances.registerObjectClass(cls.objectName, cls);
    }
  }
}
