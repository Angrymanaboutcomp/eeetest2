/**
 * Deltarune Chapter 2 `room_cutscene_tester` mechanics and test cutscene objects.
 * 1:1 port of:
 * - obj_soliddark (re-exported from obj_ch2_room_city_man.js, parent obj_solidblock)
 * - gml_Object_obj_npc_sign_Create_0.gml, Step_1.gml, Step_0.gml, Other_10.gml
 * - gml_Object_obj_readable_Create_0.gml, Step_0.gml, Other_10.gml
 * - gml_Object_obj_forcefield_PreCreate_0.gml, Create_0.gml, Destroy_0.gml, Alarm_3.gml, Step_0.gml, Other_10.gml, Draw_0.gml
 * - gml_Object_obj_conveyorbelt_PreCreate_0.gml, Create_0.gml, Alarm_0.gml, Step_0.gml, Draw_0.gml
 * - gml_Object_obj_darkslide_new_Create_0.gml, Step_0.gml, Collision_obj_mainchara.gml
 * - gml_Object_obj_slidedust_Create_0.gml, Alarm_5.gml
 * - gml_Object_obj_sticky_example_Create_0.gml, Step_0.gml, Collision_obj_mainchara.gml
 * - gml_Object_obj_swordobjparent_Create_0.gml, Other_11.gml
 * - gml_Object_obj_swordobj_example_Create_0.gml, Other_11.gml
 * - gml_Object_obj_animation_Other_7.gml
 * - gml_Object_obj_doorAny_PreCreate_0.gml, Create_0.gml, Alarm_2.gml, Step_0.gml, Other_19.gml
 * - gml_Object_obj_example_cutscene_Create_0.gml, Step_0.gml
 * - gml_Object_obj_cutscene_test_Create_0.gml, Step_0.gml
 */

import { GMObject, noone } from '../../engine/Instance.js';
import { c_black, c_white } from '../../engine/Renderer.js';
import { global } from '../globals.js';
import {
  camerax,
  choose,
  clamp,
  i_ex,
  instance_find,
  random,
  room_goto,
  scr_debug,
  scr_depth,
  snd_free_all,
  snd_loop,
  snd_play,
  snd_stop,
  withInstances,
} from '../scripts/gml_helpers.js';
import { button1_p, left_h, right_h } from '../scripts/scr_controls.js';
import { msgsetloc, stringsetloc } from '../scripts/scr_lang.js';
import { scr_smallface, scr_speaker } from '../scripts/scr_texttype.js';
import {
  scr_caterpillar_facing,
  scr_caterpillar_stackandinterpolate,
} from '../scripts/scr_caterpillar.js';
import {
  c_actortocaterpillar,
  c_actortokris,
  c_autowalk,
  c_delayfacing,
  c_emote,
  c_facenext,
  c_facing,
  c_fadein,
  c_fadeout_color,
  c_flip,
  c_imagespeed,
  c_msgnextloc,
  c_msgsetloc,
  c_msgside,
  c_msgzurasu,
  c_mus,
  c_mus2,
  c_pannable,
  c_panobj,
  c_panspeed,
  c_panspeed_wait,
  c_script_instance,
  c_script_instance_stop,
  c_sel,
  c_shakestep,
  c_shakestep_x,
  c_soundplay,
  c_speaker,
  c_specialsprite,
  c_spin,
  c_sprite,
  c_talk,
  c_talk_wait,
  c_terminatekillactors,
  c_var,
  c_var_instance,
  c_var_lerp,
  c_var_lerp_instance,
  c_visible,
  c_wait,
  c_wait_box,
  c_wait_talk,
  c_walk_wait,
  c_walkdirect,
  c_walkdirect_wait,
  registerCutsceneObjects,
  scr_actor_setup,
  scr_afterimage,
  scr_cutscene_make,
  scr_emote,
  scr_flip,
  scr_maincharacters_actors,
  scr_stickto,
  scr_stickto_stop,
  snd_play_pitch,
} from '../scripts/scr_cutscene.js';
import { obj_ch2_room_city_man, obj_soliddark } from './obj_ch2_room_city_man.js';
import { obj_doorparent } from './obj_door.js';
import { obj_interactable, obj_interactablesolid } from './obj_solidblock.js';

export { obj_soliddark };

function distanceToObject(inst, target) {
  if (!inst || inst.destroyed) return Infinity;
  const other = typeof target === 'string' ? inst.instance_find(target, 0) : target;
  if (!other || other.destroyed) return Infinity;
  const a = inst.getBoundingBox();
  const b = other.getBoundingBox();
  if (!a || !b) return Math.hypot(inst.x - other.x, inst.y - other.y);
  const dx = Math.max(0, a.minX - b.maxX, b.minX - a.maxX);
  const dy = Math.max(0, a.minY - b.maxY, b.minY - a.maxY);
  return Math.hypot(dx, dy);
}

// Source: raw_dump/gml/gml_Object_obj_readable_Create_0.gml, Step_0.gml, Other_10.gml
export class obj_readable extends obj_interactable {
  static objectName = 'obj_readable';

  create() {
    super.create();
    this.myinteract = 0;
    this.image_speed = 0;
    this.mydialoguer = null;
  }

  step() {
    if (this.myinteract === 3 && !i_ex(this.mydialoguer)) {
      global.interact = 0;
      this.myinteract = 0;
      withInstances('obj_mainchara', (mc) => {
        mc.onebuffer = 5;
      });
    }
  }

  event_user(num) {
    if (num === 0) {
      if (typeof this.onInteract === 'function') {
        this.onInteract(this);
        return;
      }
      global.msg[0] = stringsetloc('* Can you see me...?/%', 'obj_readable_slash_Other_10_gml_2_0');
      this.myinteract = 3;
      global.msc = 0;
      global.typer = 5;
      global.fc = 0;
      global.interact = 1;
      this.mydialoguer = this.instance_create(0, 0, 'obj_dialoguer');
    }
  }
}

// Source: raw_dump/gml/gml_Object_obj_npc_sign_Create_0.gml, Step_1.gml, Step_0.gml, Other_10.gml
export class obj_npc_sign extends obj_interactablesolid {
  static objectName = 'obj_npc_sign';

  create() {
    super.create();
    this.sprite_index = 'spr_npc_sign';
    this.visible = true;
    this.myinteract = 0;
    this.mydialoguer = null;
    this.image_speed = 0;
    this.setdepth = 1;
    this.read = 0;
    this.depthbonus = 0;
    this.skip = 0;
    this.extflag = 0;
    this.doafter = 0;
    this.docon = 0;
    if (global.darkzone === 1) {
      this.image_xscale = 2;
      this.image_yscale = 2;
    }
    if (this.setdepth === 1) {
      scr_depth(this);
    }
    this.depth += this.depthbonus;
  }

  beginStep() {
    if (this.setdepth === 1) {
      scr_depth(this);
      this.depth += this.depthbonus;
    }
  }

  step() {
    if (this.myinteract === 3 && this.skip === 0) {
      if (!i_ex(this.mydialoguer)) {
        global.interact = 0;
        this.myinteract = 0;
        withInstances('obj_mainchara', (mc) => {
          mc.onebuffer = 5;
        });
        if (this.doafter !== 0) {
          this.docon = 1;
        }
      }
    }
  }

  event_user(num) {
    if (num !== 0) return;
    if (typeof this.onInteract === 'function') {
      this.onInteract(this);
      return;
    }
    global.msc = 0;
    global.typer = global.darkzone === 1 ? 6 : 5;
    global.fc = 0;
    global.fe = 0;
    global.interact = 1;
    global.msg[0] = stringsetloc(
      "* You can't read these symbols...&* Or maybe it's the handwriting./%",
      'obj_npc_sign_slash_Other_10_gml_10_0',
    );
    if (scr_debug()) {
      global.msg[0] = '* [NO TEXT] (obj_npc_sign)/%';
    }
    if (global.room_name === 'rm_cutscene_tester' || global.room_name === 'room_cutscene_tester') {
      scr_smallface(0, 'susie', 6, 'left', 'bottom', stringsetloc('BottomLeft', 'obj_npc_sign_slash_Other_10_gml_15_0'));
      scr_smallface(1, 'ralsei', 1, 'right', 'top', stringsetloc('RightTop', 'obj_npc_sign_slash_Other_10_gml_16_0'));
      scr_smallface(2, 'noelle', 0, 'mid', 'mid', stringsetloc('MidMid ', 'obj_npc_sign_slash_Other_10_gml_17_0'));
      scr_smallface(3, 'susie', 6, 'right', 'bottommid', stringsetloc('Right BottomMid', 'obj_npc_sign_slash_Other_10_gml_18_0'));
      scr_smallface(4, 'susie', 6, 'rightmid', 'bottommid', stringsetloc('rightmid BottomMid', 'obj_npc_sign_slash_Other_10_gml_19_0'));
      scr_smallface(5, 'susie', 6, 'leftmid', 'bottommid', stringsetloc('leftmid BottomMid', 'obj_npc_sign_slash_Other_10_gml_20_0'));
      msgsetloc(
        0,
        '* ENEMY - AT 1 DF 1&* Susceptible to Brainshock.\\f0 ^1 \\f1 ^1 \\f2 ^1 \\f3 /',
        'obj_npc_sign_slash_Other_10_gml_22_0',
      );
      msgsetloc(1, '\\f0 \\f1 \\f2 \\f3 \\f4 \\f5 /%', 'obj_npc_sign_slash_Other_10_gml_23_0');
    }
    this.mydialoguer = this.instance_create(0, 0, 'obj_dialoguer');
    this.myinteract = 3;
    this.read += 1;
  }
}

// Source: raw_dump/gml/gml_Object_obj_forcefield_*.gml
export class obj_forcefield extends obj_readable {
  static objectName = 'obj_forcefield';

  constructor(options = {}) {
    super(options);
    this.canttalk = false;
    this.disableflag = 0;
    this.disableplot = 0;
    this.stayVisible = 0;
    this.visible = true;
  }

  create() {
    super.create();
    this.sprite_index = 'spr_forcefield_top';
    this.visible = true;
    this.myinteract = 0;
    if (this.image_xscale < 2) this.image_xscale = 2;
    if (this.image_yscale < 2) this.image_yscale = 2;
    this.alarm[3] = 1;
    this.siner = 0;
    this.basic = 1;
    this.disable = 0;
    this.f = 2;
    this.sold = 0;
    this.solid1 = null;
    this.black_override = 0;
    if (this.stayVisible === undefined) this.stayVisible = 0;
    this.skip = 0;
    this.ignorealpha = 0;
    this.depth = 900000;

    if (this.disableflag > 0 && global.flag?.[this.disableflag] === 1) {
      this.instance_destroy();
      return;
    }
    if (this.disableplot > 0 && (global.plot ?? 0) >= this.disableplot) {
      this.instance_destroy();
    }
  }

  onAlarm(index) {
    if (index === 3) {
      this.solid1 = this.instance_create(this.x, this.y, 'obj_solidblock');
      if (this.solid1) {
        this.solid1.image_yscale = this.image_yscale;
        this.solid1.image_xscale = this.image_xscale;
      }
      this.sold = 1;
    }
  }

  destroy() {
    if (this.sold === 1 && i_ex(this.solid1)) {
      this.instance_destroy(this.solid1);
    }
  }

  step() {
    if (!this.canttalk && this.myinteract === 3) {
      if (!i_ex(this.mydialoguer)) {
        global.interact = 0;
        this.myinteract = 0;
        withInstances('obj_mainchara', (mc) => {
          mc.onebuffer = 5;
        });
      }
    }
  }

  event_user(num) {
    if (num !== 0) return;
    if (this.skip === 0 && !this.canttalk && global.interact === 0) {
      global.msc = 0;
      global.typer = 5;
      global.fc = 0;
      global.facechoice = 0;
      scr_speaker('noone');
      global.fc = 0;
      msgsetloc(0, '* (It appears to be some kind of forcefield.)/%', 'obj_forcefield_slash_Other_10_gml_8_0');
      this.mydialoguer = this.instance_create(0, 0, 'obj_dialoguer');
      this.myinteract = 3;
      global.interact = 1;
    }
  }

  draw(renderer) {
    if (!renderer) return;
    if (this.black_override === 1) {
      const prevColor = renderer.draw_get_color();
      renderer.draw_set_color(c_black);
      renderer.draw_rectangle(this.x, this.y, this.x + this.sprite_width, this.y + this.sprite_height, false);
      renderer.draw_set_color(prevColor);
      return;
    }

    if (this.basic === 1 && this.ignorealpha === 0) {
      let cl = distanceToObject(this, 'obj_mainchara') / this.f;
      if (cl > 40) cl = 40;
      if (cl < 10) cl = 10;
      this.image_alpha = 1 - ((cl - 10) / 30);
    }
    if (this.stayVisible === 1 && this.ignorealpha === 0) {
      this.image_alpha = 1;
    }

    const f = this.f;
    const height = this.image_yscale / f;
    if (this.image_yscale > 2) {
      for (let i = 0; i < height; i += 1) {
        if (i === 0) {
          renderer.draw_sprite_ext('spr_forcefield_top', this.siner / 3, this.x, this.y + (i * 20 * f), 1 * f, 1 * f, 0, c_white, this.image_alpha);
        } else if ((i + 1) >= height) {
          renderer.draw_sprite_ext('spr_forcefield_top', this.siner / 3, this.x, this.y + (i * 20 * f) + (20 * f), 1 * f, -1 * f, 0, c_white, this.image_alpha);
        } else {
          renderer.draw_sprite_ext('spr_forcefield_middle', this.siner / 3, this.x, this.y + (i * 20 * f), 1 * f, 1 * f, 0, c_white, this.image_alpha);
        }
      }
    }

    const width = this.image_xscale / f;
    if (this.image_xscale > 2) {
      for (let j = 0; j < width; j += 1) {
        if (j === 0) {
          renderer.draw_sprite_ext('spr_forcefield_right', this.siner / 3, this.x + (j * 20 * f), this.y, 1 * f, 1 * f, 0, c_white, this.image_alpha);
        } else if ((j + 1) >= width) {
          renderer.draw_sprite_ext('spr_forcefield_right', this.siner / 3, this.x + (j * 20 * f) + (20 * f), this.y, -1 * f, 1 * f, 0, c_white, this.image_alpha);
        } else {
          renderer.draw_sprite_ext('spr_forcefield_right_middle', this.siner / 3, this.x + (j * 20 * f) + (20 * f), this.y, -1 * f, 1 * f, 0, c_white, this.image_alpha);
        }
      }
    }

    this.siner += (global.flag?.[8] ?? 0) === 0 ? 1 : 0.25;
  }
}

// Source: raw_dump/gml/gml_Object_obj_conveyorbelt_*.gml
export class obj_conveyorbelt extends GMObject {
  static objectName = 'obj_conveyorbelt';

  constructor(options = {}) {
    super(options);
    this.hsprite = 'spr_conveyorbelt_r_blue';
    this.vsprite = 'spr_conveyorbelt_d_blue';
    this.xspeed = -2;
    this.yspeed = 0;
    this.depth = 900000;
    this.visible = true;
  }

  create() {
    this.img = 0;
    this.alarm[0] = 1;
    this.image_speed = 0;
    if (this.xspeed !== 0) this.sprite_index = this.hsprite;
    if (this.yspeed !== 0) this.sprite_index = this.vsprite;
  }

  onAlarm(index) {
    if (index === 0) {
      if (this.xspeed !== 0) this.sprite_index = this.hsprite;
      if (this.yspeed !== 0) this.sprite_index = this.vsprite;
    }
  }

  step() {
    if (global.interact === 0) {
      const hit = this.collision_rectangle(
        this.x + 20,
        this.y + 5,
        (this.x + this.sprite_width) - 20,
        (this.y + this.sprite_height) - 20,
        'obj_mainchara',
        false,
        true,
      );
      if (hit) {
        const _xs = this.xspeed;
        const _ys = this.yspeed;
        withInstances('obj_mainchara', (mc) => {
          if (!mc.place_meeting(mc.x + _xs, mc.y + _ys, 'obj_solidblock')) {
            mc.x += _xs;
            mc.y += _ys;
          }
        });
      }
    }
  }

  draw(renderer) {
    if (!renderer) return;
    if (this.xspeed !== 0) {
      this.image_speed = clamp(this.xspeed, -1, 1);
    }
    if (this.yspeed !== 0) {
      this.image_speed = clamp(this.yspeed, -1, 1);
    }
    const ht = this.image_yscale / 2;
    const wd = this.image_xscale / 2;
    for (let i = 0; i < ht; i += 1) {
      for (let j = 0; j < wd; j += 1) {
        renderer.draw_sprite_ext(
          this.sprite_index,
          this.image_index,
          this.x + (j * 40),
          this.y + (i * 40),
          2,
          2,
          0,
          c_white,
          this.image_alpha,
        );
      }
    }
  }
}

// Source: raw_dump/gml/gml_Object_obj_slidedust_Create_0.gml, Alarm_5.gml
export class obj_slidedust extends GMObject {
  static objectName = 'obj_slidedust';

  create() {
    this.sprite_index = 'spr_slidedust';
    this.visible = true;
    this.image_speed = 0.5;
    this.alarm[5] = 10;
    this.image_xscale = 2;
    this.image_yscale = 2;
  }

  onAlarm(index) {
    if (index === 5) {
      this.instance_destroy();
    }
  }
}

// Source: raw_dump/gml/gml_Object_obj_darkslide_new_Create_0.gml, Step_0.gml, Collision_obj_mainchara.gml
export class obj_darkslide_new extends GMObject {
  static objectName = 'obj_darkslide_new';

  create() {
    this.sprite_index = 'spr_solidtall';
    this.visible = false;
    this.solid = false;
    this.collide = 0;
    this.collidetimer = -1;
    this.cancollide = 0;
    this.collider = 0;
    this.slidetimer = 0;
    this.abovey = 0;
    this.sliding = 0;
    this.instant_end_sliding = 0;
    this.move_lr_enabled = (global.chapter ?? 2) >= 2 ? 1 : 0;
    this.slide_noise = null;
  }

  destroy() {
    if (this.slide_noise) {
      snd_stop(this.slide_noise);
      this.slide_noise = null;
    }
    if (this.sliding === 1) {
      this.sliding = 0;
      if (global.interact === 1) global.interact = 0;
      withInstances('obj_mainchara', (mc) => {
        mc.sliding = 0;
        mc.fun = 0;
      });
    }
  }

  step() {
    // 1. Step_0
    this.collidetimer -= 1;
    if (((this.collidetimer < 0 && this.sliding === 1) || this.instant_end_sliding) && global.interact === 1) {
      this.sliding = 0;
      global.interact = 0;
      withInstances('obj_mainchara', (mc) => {
        mc.sliding = 0;
        mc.fun = 0;
        mc.sprite_index = 'spr_krisd_slide';
      });
      if (this.slide_noise) {
        snd_stop(this.slide_noise);
        this.slide_noise = null;
      }
      this.instant_end_sliding = 0;
    }

    // 2. Collision_obj_mainchara
    const mc = this.instance_place(this.x, this.y, 'obj_mainchara');
    if (!mc) return;

    let solidcheck = 0;
    this.cancollide = 0;
    if (this.sliding === 0 && global.interact === 0) {
      if (mc.y < ((this.y + this.sprite_height) - mc.sprite_height)) {
        if (mc.place_meeting(mc.x, mc.y + 20, 'obj_solidblock')) {
          solidcheck = 1;
        }
        if (solidcheck === 0) {
          snd_play('snd_noise');
          if (global.room_name === 'room_dw_cyber_teacup_final') {
            snd_play('snd_paper_surf');
          } else {
            this.slide_noise = snd_loop('snd_paper_surf');
          }
          mc.sliding = 1;
          mc.fun = 1;
          mc.sprite_index = 'spr_krisd_slide';
          this.sliding = 1;
        }
      } else {
        mc.y = (this.y + this.sprite_height) - 48;
      }
    }

    if (this.sliding === 1) {
      this.collide = 1;
      global.interact = 1;
      mc.y += 12;
      this.collidetimer = 1;
      this.collider += 1;
      if (this.slidetimer === 0) {
        const dust = this.instance_create(mc.x + 20, mc.y + 30, 'obj_slidedust');
        if (dust) {
          dust.vspeed = -6;
          dust.hspeed = -1 + random(2);
        }
        this.slidetimer = -3;
      }
      this.slidetimer += 1;
      if (this.slidetimer >= 1) {
        this.slidetimer = -3;
      }
      if (this.move_lr_enabled) {
        if (left_h()) {
          const _px = -6;
          if (!mc.place_meeting(mc.x + _px, mc.y, 'obj_solidblock')) {
            mc.x += _px;
          }
        }
        if (right_h()) {
          const _px = 6;
          if (!mc.place_meeting(mc.x + _px, mc.y, 'obj_solidblock')) {
            mc.x += _px;
          }
        }
        solidcheck = 0;
        if (mc.place_meeting(mc.x, mc.y + 20, 'obj_solidblock')) {
          solidcheck = 1;
        }
        if (solidcheck === 1) {
          this.instant_end_sliding = 1;
        }
      }
    }
  }
}

// Source: raw_dump/gml/gml_Object_obj_sticky_example_Create_0.gml, Step_0.gml, Collision_obj_mainchara.gml
export class obj_sticky_example extends GMObject {
  static objectName = 'obj_sticky_example';

  create() {
    this.sprite_index = 'spr_thrashweapon_duck1';
    this.visible = true;
    this.stuck = 0;
    this.stuckbuffer = 0;
  }

  step() {
    if (button1_p() && this.stuck === 1) {
      this.stuck = 0;
      scr_stickto_stop(this);
      this.stuckbuffer = 8;
    }
    this.stuckbuffer -= 1;

    if (this.stuck === 0 && this.stuckbuffer < 0) {
      const mc = this.instance_place(this.x, this.y, 'obj_mainchara');
      if (mc) {
        scr_stickto(this, mc, -20);
        this.stuck = 1;
      }
    }
  }
}

// Source: raw_dump/gml/gml_Object_obj_swordobjparent_Create_0.gml, Other_11.gml
export class obj_swordobjparent extends GMObject {
  static objectName = 'obj_swordobjparent';

  create() {
    this.sprite_index = 'spr_solidcircle';
    this.visible = true;
    this.active = 1;
    this.invincible = 0;
    this.invincibletimer = 0;
    this.destroyhitbox = 0;
  }

  event_user(_num) {}
}

// Source: raw_dump/gml/gml_Object_obj_swordobj_example_Create_0.gml, Other_11.gml
export class obj_swordobj_example extends obj_swordobjparent {
  static objectName = 'obj_swordobj_example';

  create() {
    super.create();
    this.sprite_index = 'spr_solidcircle';
    this.visible = true;
    this.exploded = 0;
    scr_depth(this);
  }

  other11() {
    if (this.exploded) return;
    this.exploded = 1;
    const anim = this.instance_create(this.x + 15, this.y + 15, 'obj_animation');
    snd_play('snd_badexplosion');
    if (anim) {
      anim.sprite_index = 'spr_realisticexplosion';
    }
    this.instance_destroy();
  }

  event_user(num) {
    if (num === 1 || num === 0) {
      this.other11();
    }
  }

  onInteract() {
    this.other11();
  }

  step() {
    if (this.exploded) return;

    // Collision with obj_swordhitbox (if Kris is in swordmode)
    const swordHit = this.instance_place(this.x, this.y, 'obj_swordhitbox');
    if (swordHit) {
      if (this.destroyhitbox === 1) {
        swordHit.instance_destroy();
      }
      this.other11();
      return;
    }

    // Fallback interaction trigger when pressing Z facing the object
    if (global.interact === 0 && button1_p()) {
      const mc = this.instance_find('obj_mainchara', 0);
      if (mc && mc.onebuffer < 0) {
        const d = global.darkzone + 1;
        let x1 = 0;
        let y1 = 0;
        let x2 = 0;
        let y2 = 0;
        if (global.facing === 1) {
          x1 = mc.x + (mc.sprite_width / 2);
          y1 = mc.y + (6 * d) + (mc.sprite_height / 2);
          x2 = mc.x + mc.sprite_width + (13 * d);
          y2 = mc.y + mc.sprite_height;
        } else if (global.facing === 3) {
          x1 = mc.x + (mc.sprite_width / 2);
          y1 = mc.y + (6 * d) + (mc.sprite_height / 2);
          x2 = mc.x - (13 * d);
          y2 = mc.y + mc.sprite_height;
        } else if (global.facing === 0) {
          x1 = mc.x + (4 * d);
          y1 = mc.y + (28 * d);
          x2 = (mc.x + mc.sprite_width) - (4 * d);
          y2 = mc.y + mc.sprite_height + (15 * d);
        } else {
          x1 = mc.x + (3 * d);
          y1 = (mc.y + mc.sprite_height) - (5 * d);
          x2 = (mc.x + mc.sprite_width) - (5 * d);
          y2 = mc.y + (5 * d);
        }
        const hit = this.collision_rectangle(x1, y1, x2, y2, this, false, false);
        if (hit === this) {
          this.other11();
        }
      }
    }
  }
}

// Source: raw_dump/gml/gml_Object_obj_doorAny_*.gml
export class obj_doorAny extends obj_doorparent {
  static objectName = 'obj_doorAny';

  constructor(options = {}) {
    super(options);
    this.doorSpecial = 'none';
  }

  create() {
    this.sprite_index = 'spr_doorAny';
    super.create();
    this.touched = 0;
    this.init = 0;
    this.image_speed = 0;
  }

  step() {
    if (this.init === 0) {
      if (this.image_index !== 0 && (this.doorEntrance === undefined || this.doorEntrance === -1)) {
        this.doorEntrance = this.image_index;
      }
      this.init = 1;
    }
  }

  onAlarm(index) {
    if (index === 2) {
      if (typeof this.doorEntrance === 'number' && this.doorEntrance !== -1) {
        global.entrance = this.doorEntrance;
      } else if (typeof this.doorEntrance === 'string' && this.doorEntrance.length > 0) {
        global.entrance = (this.doorEntrance.toUpperCase().charCodeAt(0) - 65) + 1;
      } else {
        global.entrance = 1;
      }
      this.event_user(7);
      this.instance_create(0, 0, 'obj_persistentfadein');
      if (this.doorRoom) {
        room_goto(this.doorRoom);
      }
      return;
    }
    super.onAlarm(index);
  }

  event_user(num) {
    if (num === 9) {
      if (this.touched === 0) {
        global.interact = 3;
        this.instance_create(0, 0, 'obj_fadeout');
        this.alarm[2] = 8;
        this.event_user(8);
        this.touched = 1;
      }
      return;
    }
    super.event_user(num);
  }
}

// Source: raw_dump/gml/gml_Object_obj_example_cutscene_Create_0.gml, Step_0.gml
export class obj_example_cutscene extends GMObject {
  static objectName = 'obj_example_cutscene';

  create() {
    this.sprite_index = 'spr_event';
    this.visible = true;
    this.con = 0;
    this.bon = 0;
    this.honkcon = 0;
    this.honkcount = 0;
    this.kr = 0;
    this.kr_actor = null;
    this.su = 1;
    this.su_actor = null;
    this.cutscene_master = null;
  }

  step() {
    const mc = this.instance_find('obj_mainchara', 0);
    if (!mc) return;

    if (this.bon === 0 && mc.x >= (this.x - 100) && global.interact === 0) {
      this.bon = 1;
    }
    if (this.con === 0 && mc.x >= this.x && global.interact === 0) {
      this.con = 1;
      global.interact = 1;
    }

    if (this.con === 1) {
      this.con = 2;
      this.cutscene_master = scr_cutscene_make();
      this.kr = 0;
      this.kr_actor = this.instance_create(mc.x, mc.y, 'obj_actor');
      scr_actor_setup(this.kr, this.kr_actor, 'kris');
      this.kr_actor.sprite_index = 'spr_krisr_dark';
      mc.visible = false;

      // Hide caterpillar followers cleanly while cutscene actors are on screen
      withInstances('obj_caterpillarchara', (cat) => {
        cat.visible = false;
      });

      this.su = 1;
      this.su_actor = this.instance_create(mc.x + 300, mc.y, 'obj_actor');
      scr_actor_setup(this.su, this.su_actor, 'susie');
      this.su_actor.sprite_index = 'spr_susiel_dark';
      if (!Array.isArray(this.su_actor.specialsprite)) {
        this.su_actor.specialsprite = [];
      }
      this.su_actor.specialsprite[6] = 'spr_cutscene_03b_susie_shock_lw';

      scr_emote(this.kr_actor, '!', 30);

      c_sel(this.su);
      c_speaker('susie');
      c_msgsetloc(0, '* Pee pee town./', 'obj_example_cutscene_slash_Step_0_gml_34_0');
      c_msgnextloc(' * Box 1/', 'obj_example_cutscene_slash_Step_0_gml_35_0');
      c_msgnextloc(' * Box 2/', 'obj_example_cutscene_slash_Step_0_gml_36_0_b');
      c_msgnextloc(' * Box 3/', 'obj_example_cutscene_slash_Step_0_gml_37_0');
      c_facenext('ralsei', 0);
      c_msgnextloc('* Funny./%', 'obj_example_cutscene_slash_Step_0_gml_36_0');
      c_talk();

      c_sel(this.kr);
      c_wait_box(1);
      c_facing('d');
      c_emote('!', 30);
      c_script_instance(this.kr_actor, scr_afterimage, 3);
      c_var_lerp_instance(this.kr_actor, 'x', this.kr_actor.x, camerax() + 100, 30, 1);

      c_wait_box(2);
      c_script_instance_stop(this.kr_actor, scr_afterimage);
      c_facing('l');
      c_var_lerp_instance(this.kr_actor, 'x', this.kr_actor.x, camerax() + 100, 30, 2, 'out');

      c_wait_box(3);
      c_facing('u');
      c_var_lerp_instance(this.kr_actor, 'x', this.kr_actor.x, camerax() + 100, 30, 3, 'in');

      c_wait_talk();
      c_facing('r');
      c_emote('!', 30, 0);
      c_sel(this.kr);
      // Sound index 57 in data.win = snd_squeaky
      c_script_instance(this, snd_play_pitch, 25, 'snd_squeaky', 0.5 + random(1.2));
      c_shakestep_x(15, -4, 15, 25, 5, 1);
      c_wait(150);
      c_script_instance_stop(this, snd_play_pitch);
      c_shakestep(-15, 0);
      c_wait(30);
      c_flip('y');
      c_pannable(1);
      c_panspeed_wait(2.9, 0, 80);

      c_sel(1);
      c_var_lerp('image_angle', 'init', 180, 30);
      c_walkdirect_wait(968, 182, 70);
      c_var('image_angle', 0);
      c_var_lerp('image_xscale', 'init', 4, 30);
      c_wait(30);

      c_speaker('susie');
      c_msgsetloc(0, "\\E3* ..^1. Man^1, it got late^1, didn't it...?/%", 'obj_example_cutscene_slash_Step_0_gml_55_0');
      c_talk_wait();

      c_var_instance(this, 'honkcon', 1);
      c_speaker('susie');
      c_msgsetloc(0, "\\E0* Well. Guess you should go home^1, huh?/%", 'obj_example_cutscene_slash_Step_0_gml_60_0');
      c_talk_wait();
      c_speaker('susie');
      c_msgsetloc(0, "\\EQ* Alright^1, you don't have to say it./%", 'obj_example_cutscene_slash_Step_0_gml_64_0');
      c_talk_wait();
      c_speaker('susie');
      c_msgsetloc(0, "\\E2* Don't wanna walk home by yourself^1, huh?/%", 'obj_example_cutscene_slash_Step_0_gml_68_0');
      c_talk_wait();
      c_speaker('susie');
      c_msgsetloc(0, "\\EQ* Well^1, if you're gonna MAKE me^1, I guess.../%", 'obj_example_cutscene_slash_Step_0_gml_72_0');
      c_talk_wait();
      c_speaker('susie');
      c_msgsetloc(0, '\\E9* Let\'s go./%', 'obj_example_cutscene_slash_Step_0_gml_76_0');
      c_talk_wait();

      c_fadeout_color(4, 16777215);
      c_wait(5);
      c_specialsprite(5);
      c_wait(1);
      c_fadein(4);
      c_wait(30);
      c_walk_wait('r', 4, 43.75);

      c_sel(0);
      c_walk_wait('r', 4, 39.25);
      c_wait(30);

      c_sel(1);
      c_specialsprite(3);
      c_wait(30);
      c_specialsprite(0);
      c_wait(30);
      c_specialsprite(1);
      c_wait(30);
      c_msgsetloc(0, "* I'm going home/%", 'obj_example_cutscene_slash_Step_0_gml_95_0');
      c_talk_wait();

      c_walkdirect_wait(1446, 142, 50);
      c_sel(0);
      c_specialsprite(0);
      c_panobj(this.kr_actor, 30);
      c_wait(30);
      c_pannable(0);
      c_actortokris();
    }

    if (this.con === 2 && !i_ex('obj_cutscene_master')) {
      this.con = 3;
      this.honkcon = 2;
      if (i_ex(this.kr_actor)) this.instance_destroy(this.kr_actor);
      if (i_ex(this.su_actor)) this.instance_destroy(this.su_actor);
      mc.visible = true;
      withInstances('obj_caterpillarchara', (cat) => {
        cat.visible = true;
      });
      scr_caterpillar_stackandinterpolate();
      scr_caterpillar_facing(global.facing);
      global.interact = 0;
    }

    if (this.honkcon === 1) {
      this.honkcount += 1;
      if (this.honkcount >= 30) {
        this.honkcon = 2;
      } else {
        snd_play('snd_cantselect');
      }
      if (i_ex(this.su_actor)) {
        scr_flip(this.su_actor, choose('x', 'y'));
      }
    }
  }
}

// Source: raw_dump/gml/gml_Object_obj_cutscene_test_Create_0.gml, Step_0.gml
export class obj_cutscene_test extends GMObject {
  static objectName = 'obj_cutscene_test';

  create() {
    this.sprite_index = 'spr_event';
    this.visible = true;
    this.con = 0;
    this.kr = 0;
    this.su = 1;
    this.ra = 2;
    this.kr_actor = null;
    this.su_actor = null;
    this.ra_actor = null;
    this.la = 5;
    this.la_actor = null;
    this.nl = 6;
    this.nl_actor = null;
    this.cutscene_master = null;
  }

  step() {
    const mc = this.instance_find('obj_mainchara', 0);
    if (!mc) return;

    if (this.con === 0 && mc.x >= this.x && global.interact === 0) {
      this.con = 1;
      global.interact = 1;
    }

    if (this.con === 1) {
      this.con = 2;
      this.cutscene_master = scr_cutscene_make();
      scr_maincharacters_actors(this);

      this.la = 5;
      this.la_actor = this.instance_create(1220, 184, 'obj_actor');
      scr_actor_setup(this.la, this.la_actor, 'lancer');
      this.la_actor.sprite_index = 'spr_lancer_ut';
      c_sel(this.la);
      c_autowalk(0);

      this.nl = 6;
      this.nl_actor = this.instance_create(mc.x - 500, mc.y - 80, 'obj_actor');
      scr_actor_setup(this.nl, this.nl_actor, 'lancer');
      this.nl_actor.sprite_index = 'spr_lancer_rt';
      c_sel(this.nl);
      c_autowalk(0);
      snd_free_all();

      // Note: con == 2 runs on the very next step (or queue immediately matching GML if con=2 falls through)
      c_wait(15);
      c_sel(this.kr);
      c_emote('!', 30);
      c_sel(this.su);
      c_emote('!', 30);
      c_sel(this.ra);
      c_emote('!', 30);
      c_speaker('susie');
      c_msgsetloc(0, '\\E7* Hey^1, is that...  Lancer!?/%', 'obj_cutscene_test_slash_Step_0_gml_51_0');
      c_talk_wait();

      c_msgzurasu(1);
      c_pannable(1);
      c_panspeed(5, 0, 35);
      c_sel(this.kr);
      c_walkdirect(936, 240, 15);
      c_delayfacing(16, 'r');
      c_sel(this.su);
      c_walkdirect(976, 186, 15);
      c_delayfacing(16, 'r');
      c_sel(this.ra);
      c_walkdirect(930, 138, 15);
      c_delayfacing(16, 'r');
      c_wait(16);

      c_msgside('bottom');
      c_speaker('susie');
      c_msgsetloc(0, '\\E2* What are you up to^1, buddy?/%', 'obj_cutscene_test_slash_Step_0_gml_78_0');
      c_talk_wait();

      c_sel(this.la);
      c_facing('l');
      c_speaker('lancer');
      c_msgsetloc(0, '\\E1* Lancer?/%', 'obj_cutscene_test_slash_Step_0_gml_87_0');
      c_talk_wait();

      c_var_lerp('image_angle', 'init', 360, 30);
      c_soundplay('snd_lancerwhistle');
      c_mus2('initloop', 'lancer.ogg', 0);
      c_speaker('lancer');
      c_msgsetloc(0, '\\E2* Ho ho ho!!^1! Susie!!!/%', 'obj_cutscene_test_slash_Step_0_gml_96_0');
      c_talk_wait();

      c_wait(60);
      c_mus('stop');
      c_mus('free_all');
      c_soundplay('snd_hypnosis');
      c_speaker('lancer');
      c_msgsetloc(0, "\\E1* Who says I'm Lancer?/", 'obj_cutscene_test_slash_Step_0_gml_107_0');
      c_facenext('susie', 0);
      c_msgnextloc("\\E0* Of course you're Lancer.../", 'obj_cutscene_test_slash_Step_0_gml_109_0');
      c_facenext('lancer', 3);
      c_msgnextloc("\\E3* ..^1. then who's that?/%", 'obj_cutscene_test_slash_Step_0_gml_111_0');
      c_talk_wait();

      c_wait(15);
      c_panspeed(-5, 0, 10);
      c_sel(this.nl);
      c_walkdirect(760, 210, 15);
      c_wait(30);

      c_sel(this.kr);
      c_facing('l');
      c_emote('!', 30);
      c_sel(this.su);
      c_facing('l');
      c_emote('!', 30);
      c_sel(this.ra);
      c_facing('l');
      c_emote('!', 30);
      c_wait(30);

      c_speaker('lancer');
      c_msgsetloc(0, '\\E1* Hoho!/%', 'obj_cutscene_test_slash_Step_0_gml_139_0');
      c_talk_wait();
      c_speaker('susie');
      c_msgsetloc(0, '\\E0* Alright^1, are you Lancer then!?/', 'obj_cutscene_test_slash_Step_0_gml_145_0');
      c_facenext('lancer', 8);
      c_msgnextloc('\\E8* Yes I am!/%', 'obj_cutscene_test_slash_Step_0_gml_147_0');
      c_talk_wait();

      c_sel(this.ra);
      c_sprite('spr_ralsei_hurt_overworld');
      c_speaker('ralsei');
      c_msgsetloc(0, '\\EL* Which one of you said that!?/%', 'obj_cutscene_test_slash_Step_0_gml_156_0');
      c_talk_wait();

      c_sel(this.la);
      c_spin(5);
      c_sel(this.nl);
      c_var_lerp('image_angle', 'init', 360, 30);
      c_wait(30);

      c_sel(this.la);
      c_spin(0);
      c_facing('l');
      c_speaker('lancer');
      c_msgsetloc(0, '\\E1* I did!/', 'obj_cutscene_test_slash_Step_0_gml_174_0');
      c_facenext('susie', 4);
      c_msgnextloc("\\E4* That's it^1, I'm taking a closer look!/%", 'obj_cutscene_test_slash_Step_0_gml_176_0');
      c_talk_wait();

      c_sel(this.la);
      c_facing('l');
      c_sel(this.ra);
      c_facing('d');
      c_sel(this.kr);
      c_facing('d');
      c_sel(this.su);
      c_walkdirect(mc.x + 280, mc.y - 80, 20);
      c_wait(60);
      c_walkdirect(826, 190, 30);
      c_wait(60);
      c_walkdirect(976, 186, 30);
      c_delayfacing(31, 'd');
      c_wait(60);

      c_speaker('ralsei');
      c_msgsetloc(0, '\\E0* Umm^1, so what did you figure out?/', 'obj_cutscene_test_slash_Step_0_gml_209_0');
      c_facenext('susie', 3);
      c_msgnextloc('\\E3* Uhhh.../%', 'obj_cutscene_test_slash_Step_0_gml_211_0');
      c_talk_wait();

      c_sel(this.su);
      c_sprite('spr_susie_pose');
      c_speaker('susie');
      c_msgsetloc(0, "\\E9* I'll just be friends with both of them!/%", 'obj_cutscene_test_slash_Step_0_gml_220_0');
      c_talk_wait();

      c_sel(this.ra);
      c_sprite('spr_ralsei_laugh');
      c_autowalk(0);
      c_imagespeed(0.25);
      c_speaker('ralsei');
      c_msgsetloc(0, "\\E2* That's the attitude!/", 'obj_cutscene_test_slash_Step_0_gml_231_0');
      c_facenext('lancer', 1);
      c_msgnextloc('\\E1* Hohoho^1! Yeah^1, it is!/%', 'obj_cutscene_test_slash_Step_0_gml_233_0');
      c_talk_wait();

      c_sel(this.la);
      c_sprite('spr_realisticexplosion');
      c_autowalk(0);
      c_imagespeed(0.5);
      c_soundplay('snd_badexplosion');
      c_wait(34);

      c_sel(this.ra);
      c_sprite('spr_ralsei_hurt_overworld');
      c_sel(this.su);
      c_sprite('spr_susie_shock_r');
      c_sel(this.kr);
      c_facing('r');
      c_sel(this.la);
      c_visible(0);
      c_speaker('susie');
      c_msgsetloc(0, '\\ER* What the!?/', 'obj_cutscene_test_slash_Step_0_gml_259_0');
      c_msgnextloc('\\EZ* L-Lancer!?/%', 'obj_cutscene_test_slash_Step_0_gml_260_0');
      c_talk_wait();

      c_sel(this.kr);
      c_facing('l');
      c_sel(this.su);
      c_facing('l');
      c_sel(this.ra);
      c_autowalk(1);
      c_facing('l');
      c_speaker('lancer');
      c_msgsetloc(0, '\\E2* That was the fake one./', 'obj_cutscene_test_slash_Step_0_gml_274_0');
      c_facenext('ralsei', 2);
      c_msgnextloc('\\E2* Oh^1, okay./%', 'obj_cutscene_test_slash_Step_0_gml_276_0');
      c_talk_wait();

      c_sel(this.nl);
      c_walkdirect(450, 205, 15);
      c_wait(30);
      c_actortokris();
      c_actortocaterpillar();
      c_panobj(this.kr_actor, 10);
      c_wait(10);
      c_pannable(0);
      c_terminatekillactors();
    }

    if (this.con === 2 && !i_ex('obj_cutscene_master')) {
      this.con = 3;
      global.interact = 0;
      global.facing = 0;
    }
  }
}

export function registerCutsceneTesterObjects(instances) {
  if (!instances || typeof instances.registerObjectClass !== 'function') return;
  registerCutsceneObjects(instances);
  const classes = [
    obj_soliddark,
    obj_readable,
    obj_npc_sign,
    obj_forcefield,
    obj_conveyorbelt,
    obj_slidedust,
    obj_darkslide_new,
    obj_sticky_example,
    obj_swordobjparent,
    obj_swordobj_example,
    obj_doorAny,
    obj_example_cutscene,
    obj_cutscene_test,
  ];
  for (const cls of classes) {
    if (!instances.resolveClass(cls.objectName)) {
      instances.registerObjectClass(cls.objectName, cls);
    }
  }
}
