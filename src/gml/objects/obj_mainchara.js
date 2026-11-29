/**
 * Deltarune Chapter 2 player character object (Kris).
 * 1:1 port of:
 * - gml_Object_obj_mainchara_Create_0.gml
 * - gml_Object_obj_mainchara_Alarm_1.gml
 * - gml_Object_obj_mainchara_Step_0.gml
 * - gml_Object_obj_mainchara_Step_2.gml
 * - gml_Object_obj_mainchara_Draw_0.gml
 */

import { GMObject, noone } from '../../engine/Instance.js';
import { global, scr_initialize_charnames } from '../globals.js';
import {
  scr_controls,
  left_h,
  right_h,
  up_h,
  down_h,
  button1_p,
  button2_h,
  button3_p,
} from '../scripts/scr_controls.js';
import {
  c_lime,
  c_red,
  c_white,
  e__VW,
  __view_get,
  __view_set,
  getRoomWidth,
  getRoomHeight,
  i_ex,
  snd_play,
  draw_set_color,
  draw_set_alpha,
  draw_rectangle,
  draw_line,
  draw_sprite_ext,
  scr_depth,
  scr_dark_marker,
  scr_interact,
  scr_debug,
} from '../scripts/gml_helpers.js';

export class obj_mainchara extends GMObject {
  static objectName = 'obj_mainchara';

  create() {
    scr_depth(this);
    global.currentroom = 0;
    scr_initialize_charnames();

    this.autorun = 0;
    this.bg = 0;
    if (this.instance_exists('obj_backgrounderparent')) {
      this.bg = 1;
    }

    this.stepping = 0;
    this.stepped = 0;
    this.drawbattlemode = 1;
    this.battlemode = 0;
    this.battleheart = this.instance_create(this.x, this.y, 'obj_overworldheart');
    if (this.battleheart) {
      this.battleheart.sprite_index = 'spr_heart_outline2';
      this.battleheart.depth = 0;
      this.battleheart.image_alpha = 0;
      this.battleheart.image_speed = 0;
    }
    this.battlealpha = 0;
    this.becamebattle = 0;
    this.hurt = 0;
    this.hurttimer = 0;
    this.sliding = 0;
    this.becamesword = 0;
    this.swordmode = 0;
    this.swordcon = 0;
    this.swordtimer = 0;
    this.slashmarker = null;
    this.swordhitbox = null;
    this.stop_movement = 0;
    this.roomenterfreezeend = 0;

    this.darkmode = global.darkzone;
    if (this.darkmode === 1) {
      this.stepping = 1;
      this.image_xscale = 2;
      this.image_yscale = 2;
    }

    this.cutscene = 0;
    this.press_l = 0;
    this.press_r = 0;
    this.press_d = 0;
    this.press_u = 0;
    this.nopress = 1;
    this.px = 0;
    this.py = 0;
    this.wallcheck = 0;
    this.wspeed = 3;
    this.bwspeed = 3;
    if (this.darkmode === 1) {
      this.bwspeed = 4;
      this.wspeed = 4;
    }

    this.run = 0;
    this.runtimer = 0;
    this.runcounter = 0;
    this.runmove = 0;
    this.subxspeed = 0;
    this.subyspeed = 0;
    this.subx = 0;
    this.suby = 0;
    this.walk = 0;
    this.walkanim = 0;
    this.walkbuffer = 0;
    this.walktimer = 0;
    this.image_speed = 0;

    this.dsprite = 'spr_krisd';
    this.rsprite = 'spr_krisr';
    this.usprite = 'spr_krisu';
    this.lsprite = 'spr_krisl';
    if (global.darkzone === 1) {
      this.dsprite = 'spr_krisd_dark';
      this.rsprite = 'spr_krisr_dark';
      this.lsprite = 'spr_krisl_dark';
      this.usprite = 'spr_krisu_dark';
    }

    this.swordfacing = 1;
    this.swordsprite = this.rsprite;
    this.fun = 0;

    this._applyFacingSprite();

    this.onebuffer = 0;
    this.twobuffer = 0;
    this.threebuffer = 0;
    global.menuno = 0;
    for (let i = 0; i < 10; i += 1) {
      global.menucoord[i] = 0;
    }

    this.cameFromEntrance = global.entrance;
    if (global.interact === 3) {
      let noentrancefound = 0;
      if (global.entrance > 0) {
        if (global.flag[21] <= 0) {
          global.interact = 0;
          global.flag[21] = -10;
          this.roomenterfreezeend = 1;
        }
        const markerCandidates = {
          1: ['obj_markerA'],
          2: ['obj_markerB'],
          3: ['obj_markerC'],
          // Ch1 maps entrance 4 -> obj_markerC, 5 -> obj_markerD, 6 -> obj_markerE, 7 -> obj_markerF;
          // fall back to Ch2 ordering if Ch1 marker isn't present in the room.
          4: ['obj_markerC', 'obj_markerD'],
          5: ['obj_markerD', 'obj_markerE'],
          6: ['obj_markerE', 'obj_markerF'],
          7: ['obj_markerF'],
          18: ['obj_markerr'],
          19: ['obj_markers'],
          20: ['obj_markert'],
          21: ['obj_markeru'],
          22: ['obj_markerv'],
          23: ['obj_markerw'],
          24: ['obj_markerX'],
        };
        const candidates = markerCandidates[global.entrance] || [];
        let markerInst = noone;
        for (let i = 0; i < candidates.length; i += 1) {
          markerInst = this.instance_find(candidates[i], 0);
          if (markerInst) break;
        }
        if (markerInst) {
          this.x = markerInst.x;
          this.y = markerInst.y;
        } else {
          noentrancefound = 1;
        }

        if (noentrancefound === 1) {
          if (this.instance_exists('obj_markerAny')) {
            this.withInstances('obj_markerAny', (m) => {
              if (m.image_index === global.entrance) {
                this.x = m.x;
                this.y = m.y;
              }
            });
          } else {
            this.x = getRoomWidth() / 2;
            this.y = getRoomHeight() / 2;
          }
        }
      }
    }

    this.initwd = this.sprite_width;
    this.initht = this.sprite_height;
    this.mywidth = this.sprite_width;
    this.myheight = this.sprite_height;

    for (let i = 0; i < 3; i += 1) {
      const c = global.char[i];
      global.battledf[i] = global.df[c] + global.itemdf[c][0] + global.itemdf[c][1] + global.itemdf[c][2];
    }

    global.charinstance[0] = this;
    global.remx.fill(this.x);
    global.remy.fill(this.y);
    global.remfacing.fill(global.facing);
  }

  _applyFacingSprite() {
    if (global.facing === 0) this.sprite_index = this.dsprite;
    else if (global.facing === 1) this.sprite_index = this.rsprite;
    else if (global.facing === 2) this.sprite_index = this.usprite;
    else if (global.facing === 3) this.sprite_index = this.lsprite;
  }

  onAlarm(index) {
    if (index === 1) {
      if (global.interact === 1) {
        global.interact = 0;
      }
    }
  }

  _findInteractTarget(x1, y1, x2, y2) {
    const minX = Math.min(x1, x2);
    const maxX = Math.max(x1, x2);
    const minY = Math.min(y1, y2);
    const maxY = Math.max(y1, y2);

    const hitInteractable = this.collision_rectangle(minX, minY, maxX, maxY, 'obj_interactable', false, true);
    if (hitInteractable) return hitInteractable;

    const hitSolid = this.collision_rectangle(minX, minY, maxX, maxY, 'obj_interactablesolid', false, true);
    if (hitSolid) return hitSolid;

    // Also allow interacting with party caterpillars that register an onInteract handler (e.g. rm_white_test)
    if (this._manager) {
      const cats = this._manager.findMatching('obj_caterpillarchara');
      const queryBox = {
        minX,
        maxX: maxX > minX ? maxX : minX + 1e-6,
        minY,
        maxY: maxY > minY ? maxY : minY + 1e-6,
      };
      for (let i = 0; i < cats.length; i++) {
        const cat = cats[i];
        if (!cat || cat.destroyed) continue;
        if (!cat.interactable && typeof cat.onInteract !== 'function') continue;
        const box = cat.getBoundingBox();
        if (box && queryBox.minX < box.maxX && queryBox.maxX > box.minX && queryBox.minY < box.maxY && queryBox.maxY > box.minY) {
          return cat;
        }
      }
    }
    return noone;
  }

  _segmentIntersectsBox(x1, y1, x2, y2, box) {
    if (!box) return false;
    let t0 = 0;
    let t1 = 1;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const checks = [
      [-dx, x1 - box.minX],
      [dx, box.maxX - x1],
      [-dy, y1 - box.minY],
      [dy, box.maxY - y1],
    ];
    for (let i = 0; i < 4; i += 1) {
      const p = checks[i][0];
      const q = checks[i][1];
      if (Math.abs(p) < 1e-9) {
        if (q < 0) return false;
      } else {
        const r = q / p;
        if (p < 0) {
          if (r > t1) return false;
          if (r > t0) t0 = r;
        } else {
          if (r < t0) return false;
          if (r < t1) t1 = r;
        }
      }
    }
    return t0 <= t1;
  }

  _checkOverworldBulletHits() {
    if (!this._manager) return;
    const bullets = this._manager.findMatching('obj_overworldbulletparent');
    if (!bullets.length) return;

    const rectBox = {
      minX: this.x + 12,
      maxX: this.x + 27,
      minY: this.y + 40,
      maxY: this.y + 49,
    };
    const l1x1 = this.x + 12;
    const l1y1 = this.y + 49;
    const l2x1 = this.x + 26;
    const l2y1 = this.y + 49;
    const tipX = this.x + 19;
    const tipY = this.y + 57;

    for (let i = 0; i < bullets.length; i += 1) {
      if ((global.inv ?? 0) >= 0) break;
      const b = bullets[i];
      if (!b || b.destroyed || b.active !== 1) continue;
      const bBox = b.getBoundingBox();
      if (!bBox) continue;

      const hitRect =
        rectBox.minX < bBox.maxX &&
        rectBox.maxX > bBox.minX &&
        rectBox.minY < bBox.maxY &&
        rectBox.maxY > bBox.minY;
      const hitTriangle =
        hitRect ||
        this._segmentIntersectsBox(l1x1, l1y1, tipX, tipY, bBox) ||
        this._segmentIntersectsBox(l2x1, l2y1, tipX, tipY, bBox);

      if (hitTriangle && typeof b.event_user === 'function') {
        b.event_user(5);
      }
    }
  }

  _triggerInteract(target, oppositeFacing) {
    if (!target) return;
    if (typeof target.turnToFacing === 'function') {
      target.turnToFacing(oppositeFacing);
    } else if (!Array.isArray(target.facing)) {
      target.facing = oppositeFacing;
    }
    scr_interact(target, this);
  }

  step() {
    scr_controls();
    scr_depth(this);
    this.wallcheck = 0;
    const nowx = this.x;
    const nowy = this.y;

    if (this.press_d === 0 && this.press_l === 0 && this.press_u === 0 && this.press_r === 0) {
      this.nopress = 1;
    }
    this.press_l = 0;
    this.press_r = 0;
    this.press_d = 0;
    this.press_u = 0;
    this.bkx = 0;
    this.bky = 0;
    this.bkxy = 0;
    this.jelly = 2;

    if (!this.roomenterfreezeend) {
      if (global.interact === 3) {
        if (global.flag[21] > 0) {
          global.flag[21] -= 1;
        } else {
          this.roomenterfreezeend = 1;
          global.interact = 0;
          global.flag[21] = -10;
        }
      }
    }

    // Open Dark World / Overworld menu with C (button3_p)
    if (global.interact === 0) {
      if (button3_p() && this.threebuffer < 0) {
        if (global.flag[7] === 0 && this.battlemode === 0 && this.swordmode === 0) {
          this.withInstances('obj_darkcontroller', (dc) => {
            dc.threebuffer = 2;
            dc.twobuffer = 2;
          });
          this.withInstances('obj_overworldc', (owc) => {
            owc.movenoise = 1;
            owc.threebuffer = 2;
          });
          global.menuno = 0;
          global.interact = 5;
          this.threebuffer = 2;
          this.twobuffer = 2;
        }
      }
    }

    if (this.swordcon === 1) {
      this.swordtimer += 1;
      if (this.swordtimer >= 15) {
        if (i_ex(this.slashmarker)) {
          this.instance_destroy(this.slashmarker);
        }
        this.swordcon = 0;
        this.swordsprite = this.rsprite;
        this.fun = 0;
        if (global.interact === 4) {
          global.interact = 0;
        }
        this.swordtimer = 0;
        this.image_speed = 0;
        this.image_index = 0;
        this.image_alpha = 1;
      }
    }

    if (global.interact === 0) {
      // Sprint / Run logic (global.flag[11] is Auto-Run)
      if (global.flag[11] === 1) {
        if (button2_h() && this.twobuffer < 0) {
          this.run = 0;
        } else {
          this.run = 1;
        }
      } else if (button2_h() && this.twobuffer < 0) {
        this.run = 1;
      } else {
        this.run = 0;
      }

      if (this.autorun > 0) {
        if (this.autorun === 1) {
          this.run = 1;
          this.runtimer = 200;
        }
        if (this.autorun === 2) {
          this.run = 1;
          this.runtimer = 50;
        }
      }

      if (this.run === 1) {
        if (this.darkmode === 0) {
          this.wspeed = this.bwspeed + 1;
          if (this.runtimer > 10) this.wspeed = this.bwspeed + 2;
          if (this.runtimer > 60) this.wspeed = this.bwspeed + 3;
        }
        if (this.darkmode === 1) {
          this.wspeed = this.bwspeed + 2;
          if (this.runtimer > 10) this.wspeed = this.bwspeed + 4;
          if (this.runtimer > 60) this.wspeed = this.bwspeed + 5;
        }
      } else {
        this.wspeed = this.bwspeed;
      }

      if (left_h()) this.press_l = 1;
      if (right_h()) this.press_r = 1;
      if (up_h()) this.press_u = 1;
      if (down_h()) this.press_d = 1;

      this.px = 0;
      this.py = 0;
      let pressdir = -1;

      if (this.press_r === 1) {
        this.px = this.wspeed;
        pressdir = 1;
      }
      if (this.press_l === 1) {
        this.px = -this.wspeed;
        pressdir = 3;
      }
      if (this.press_d === 1) {
        this.py = this.wspeed;
        pressdir = 0;
      }
      if (this.press_u === 1) {
        this.py = -this.wspeed;
        pressdir = 2;
      }

      if (this.nopress === 1 && pressdir !== -1) {
        global.facing = pressdir;
      }
      if (global.facing === 2) {
        if (this.press_d === 1) global.facing = 0;
        if (this.press_u === 0 && pressdir !== -1) global.facing = pressdir;
      }
      if (global.facing === 0) {
        if (this.press_u === 1) global.facing = 2;
        if (this.press_d === 0 && pressdir !== -1) global.facing = pressdir;
      }
      if (global.facing === 3) {
        if (this.press_r === 1) global.facing = 1;
        if (this.press_l === 0 && pressdir !== -1) global.facing = pressdir;
      }
      if (global.facing === 1) {
        if (this.press_l === 1) global.facing = 3;
        if (this.press_r === 0 && pressdir !== -1) global.facing = pressdir;
      }

      if (this.press_r === 1) this.swordfacing = 1;
      if (this.press_l === 1) this.swordfacing = -1;

      if (this.swordmode === 1) {
        if (button1_p() && this.swordcon === 0 && global.interact === 0) {
          global.interact = 4;
          this.swordsprite = this.rsprite;
          this.slashmarker = scr_dark_marker(this.x, this.y, this.rsprite);
          if (this.slashmarker) {
            this.slashmarker.depth = this.depth;
            this.slashmarker.image_speed = 1;
            if (this.swordfacing === -1) {
              this.slashmarker.x += this.sprite_width;
              this.slashmarker.image_xscale = -this.image_xscale;
            }
          }
          this.image_alpha = 0;
          this.fun = 1;
          snd_play('snd_laz_c');
          this.image_index = 0;
          this.image_speed = 0.5;
          this.swordtimer = 0;
          this.swordcon = 1;
          this.press_l = 0;
          this.press_r = 0;
          this.press_u = 0;
          this.press_d = 0;
          if (this.slashmarker) {
            this.swordhitbox = this.instance_create(this.slashmarker.x, this.slashmarker.y, 'obj_swordhitbox');
            if (this.swordhitbox) {
              this.swordhitbox.image_xscale = this.slashmarker.image_xscale;
              this.swordhitbox.image_yscale = this.image_yscale;
            }
          }
        }
      }

      this.nopress = 0;
      let xmeet = 0;
      let ymeet = 0;
      let xymeet = 0;

      if (this.place_meeting(this.x + this.px, this.y + this.py, 'obj_solidblock')) {
        xymeet = 1;
      }

      // Horizontal wall collision & corner sliding
      if (this.place_meeting(this.x + this.px, this.y, 'obj_solidblock')) {
        for (let g = this.wspeed; g > 0; g -= 1) {
          let mvd = 0;
          if (this.press_d === 0 && !this.place_meeting(this.x + this.px, this.y - g, 'obj_solidblock')) {
            this.y -= g;
            this.py = 0;
            mvd = 1;
            break;
          }
          if (this.press_u === 0 && mvd === 0 && !this.place_meeting(this.x + this.px, this.y + g, 'obj_solidblock')) {
            this.y += g;
            this.py = 0;
            break;
          }
        }
        xmeet = 1;
        this.bkx = 0;
        if (this.px > 0) {
          for (let i = this.px; i >= 0; i -= 1) {
            if (!this.place_meeting(this.x + i, this.y, 'obj_solidblock')) {
              this.px = i;
              this.bkx = 1;
              break;
            }
          }
        }
        if (this.px < 0) {
          for (let i = this.px; i <= 0; i += 1) {
            if (!this.place_meeting(this.x + i, this.y, 'obj_solidblock')) {
              this.px = i;
              this.bkx = 1;
              break;
            }
          }
        }
        if (this.bkx === 0) {
          this.px = 0;
        }
      }

      // Vertical wall collision & corner sliding
      if (this.place_meeting(this.x, this.y + this.py, 'obj_solidblock')) {
        ymeet = 1;
        this.bky = 0;
        for (let g = this.wspeed; g > 0; g -= 1) {
          let mvd = 0;
          if (this.press_r === 0 && !this.place_meeting(this.x - g, this.y + this.py, 'obj_solidblock')) {
            this.x -= g;
            this.px = 0;
            mvd = 1;
            break;
          }
          if (mvd === 0 && this.press_l === 0 && !this.place_meeting(this.x + g, this.y + this.py, 'obj_solidblock')) {
            this.x += g;
            this.px = 0;
            break;
          }
        }
        if (this.py > 0) {
          for (let i = this.py; i >= 0; i -= 1) {
            if (!this.place_meeting(this.x, this.y + i, 'obj_solidblock')) {
              this.py = i;
              this.bky = 1;
              break;
            }
          }
        }
        if (this.py < 0) {
          for (let i = this.py; i <= 0; i += 1) {
            if (!this.place_meeting(this.x, this.y + i, 'obj_solidblock')) {
              this.py = i;
              this.bky = 1;
              break;
            }
          }
        }
        if (this.bky === 0) {
          this.py = 0;
        }
      }

      // Diagonal solid collision resolution
      if (this.place_meeting(this.x + this.px, this.y + this.py, 'obj_solidblock')) {
        xymeet = 1;
        this.bkxy = 0;
        let i = this.px;
        let j = this.py;
        while (j !== 0 || i !== 0) {
          if (!this.place_meeting(this.x + i, this.y + j, 'obj_solidblock')) {
            this.px = i;
            this.py = j;
            this.bkxy = 1;
            break;
          }
          if (Math.abs(j) >= 1) {
            if (j > 0) j -= 1;
            else if (j < 0) j += 1;
          } else {
            j = 0;
          }
          if (Math.abs(i) >= 1) {
            if (i > 0) i -= 1;
            else if (i < 0) i += 1;
          } else {
            i = 0;
          }
        }
        if (this.bkxy === 0) {
          this.px = 0;
          this.py = 0;
        }
      }

      this.runmove = 0;
      if (this.run === 1 && xmeet === 0 && ymeet === 0 && xymeet === 0) {
        if (Math.abs(this.px) > 0 || Math.abs(this.py) > 0) {
          this.runmove = 1;
          this.runtimer += 1;
          this.runcounter += 1;
        } else {
          this.runtimer = 0;
        }
      } else {
        this.runtimer = 0;
      }

      this.x += this.px;
      this.y += this.py;
    }

    // Keep global.remx/remy/remfacing synchronized with Kris's movement history
    if (this.x !== nowx || this.y !== nowy) {
      for (let i = 75; i > 0; i -= 1) {
        global.remx[i] = global.remx[i - 1];
        global.remy[i] = global.remy[i - 1];
        global.remfacing[i] = global.remfacing[i - 1];
      }
      global.remx[0] = this.x;
      global.remy[0] = this.y;
      global.remfacing[0] = global.facing;
    }

    // Walk cycle animation
    if (this.fun === 0) {
      this.walk = 0;
      if (this.x !== nowx && this.nopress === 0) this.walk = 1;
      if (this.y !== nowy && this.nopress === 0) this.walk = 1;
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
    }

    if (this.fun === 0) {
      this._applyFacingSprite();
    }

    // Footsteps
    if (this.stepping === 1 && this.fun === 0) {
      if (this.image_index === 1 && this.stepped === 0) {
        if (global.flag[31] === 0) {
          snd_play('snd_step1');
        }
        this.stepped = 1;
      }
      if (this.image_index === 0 || this.image_index === 2) {
        this.stepped = 0;
      }
      if (this.image_index === 3 && this.stepped === 0) {
        this.stepped = 1;
        if (global.flag[31] === 0) {
          snd_play('snd_step2');
        }
      }
    }

    // Front interaction check (Z / Enter / button1_p)
    if (this.onebuffer < 0) {
      if (global.interact === 0) {
        if (button1_p()) {
          const d = global.darkzone + 1;
          let interactedobject = noone;

          if (global.facing === 1) {
            interactedobject = this._findInteractTarget(
              this.x + (this.sprite_width / 2),
              this.y + (6 * d) + (this.sprite_height / 2),
              this.x + this.sprite_width + (13 * d),
              this.y + this.sprite_height,
            );
            if (interactedobject) {
              this._triggerInteract(interactedobject, 3);
            }
          } else if (global.facing === 3) {
            interactedobject = this._findInteractTarget(
              this.x + (this.sprite_width / 2),
              this.y + (6 * d) + (this.sprite_height / 2),
              this.x - (13 * d),
              this.y + this.sprite_height,
            );
            if (interactedobject) {
              this._triggerInteract(interactedobject, 1);
            }
          } else if (global.facing === 0) {
            interactedobject = this._findInteractTarget(
              this.x + (4 * d),
              this.y + (28 * d),
              (this.x + this.sprite_width) - (4 * d),
              this.y + this.sprite_height + (15 * d),
            );
            if (interactedobject) {
              this._triggerInteract(interactedobject, 2);
            }
          } else if (global.facing === 2) {
            interactedobject = this._findInteractTarget(
              this.x + (3 * d),
              (this.y + this.sprite_height) - (5 * d),
              (this.x + this.sprite_width) - (5 * d),
              this.y + (5 * d),
            );
            if (interactedobject) {
              this._triggerInteract(interactedobject, 0);
            }
          }
        }
      }
    }

    this.onebuffer -= 1;
    this.twobuffer -= 1;
    this.threebuffer -= 1;

    // Door parent collision
    if (global.interact === 0 || global.interact === 3) {
      const doorHit = this.collision_rectangle(this.bbox_left, this.bbox_top, this.bbox_right, this.bbox_bottom, 'obj_doorparent', false, false);
      if (doorHit && typeof doorHit.event_user === 'function') {
        doorHit.event_user(9);
      }
    }

    if (this.hurt === 1) {
      this.hurttimer += 1;
      if (this.hurttimer > 15) {
        this.hurttimer = 0;
        this.hurt = 0;
      }
    }

    // Overworld bullet / heart hitbox collision (Source: obj_mainchara_Step_0.gml)
    if (this.battlemode === 1) {
      global.inv -= 1;
      if (global.inv < 0 && global.interact !== 3) {
        this._checkOverworldBulletHits();
      }
    }
  }

  endStep() {
    if (this.battlemode === 1) {
      this.becamebattle = 1;
      if (this.battlealpha < 0.8 && this.drawbattlemode) {
        this.battlealpha = Math.min(0.8, this.battlealpha + 0.04);
      }
      global.heartx = (this.x + 12) - __view_get(e__VW.XView, 0);
      global.hearty = (this.y + 40) - __view_get(e__VW.YView, 0);
    } else if (this.battlealpha > 0) {
      this.battlealpha = Math.max(0, this.battlealpha - 0.08);
    }

    if (this.battleheart) {
      this.battleheart.image_alpha = this.battlealpha;
      this.battleheart.x = this.x + 12;
      this.battleheart.y = this.y + 40;
    }
    if (global.chapter === 2 && this.instance_exists('obj_gigaqueen_enemy')) {
      return;
    }

    const viewW = __view_get(e__VW.WView, 0);
    const viewH = __view_get(e__VW.HView, 0);
    const rmW = getRoomWidth();
    const rmH = getRoomHeight();

    if (global.darkzone === 1) {
      if (this.instance_exists('obj_camera_advanced')) {
        this.withInstances('obj_camera_advanced', (cam) => {
          cam.cutscene = this.cutscene;
          if (typeof cam.event_user === 'function') cam.event_user(0);
        });
      } else if (this.cutscene === 0 && !this.instance_exists('obj_shake')) {
        const wd = this.x - Math.floor((viewW / 2) - (this.initwd / 2));
        const ht = this.y - Math.floor((viewH / 2) - (this.initht / 2));
        __view_set(e__VW.XView, 0, Math.max(0, Math.min(Math.max(0, rmW - viewW), wd)));
        __view_set(e__VW.YView, 0, Math.max(0, Math.min(Math.max(0, rmH - viewH), ht)));
      }
    }

    if (global.darkzone === 0) {
      if (global.plot >= 245 || global.chapter >= 2) {
        if (this.instance_exists('obj_camera_advanced')) {
          this.withInstances('obj_camera_advanced', (cam) => {
            cam.cutscene = this.cutscene;
            if (typeof cam.event_user === 'function') cam.event_user(0);
          });
        } else if (this.cutscene === 0 && !this.instance_exists('obj_shake')) {
          __view_set(e__VW.Object, 0, -4);
          const wd = (this.x - Math.floor(viewW / 2)) + 11;
          const ht = (this.y - Math.floor(viewH / 2)) + 17;
          __view_set(e__VW.XView, 0, Math.max(0, Math.min(Math.max(0, rmW - viewW), wd)));
          __view_set(e__VW.YView, 0, Math.max(0, Math.min(Math.max(0, rmH - viewH), ht)));
        }
      }
    }

    if (this.bg === 1) {
      this.withInstances('obj_backgrounderparent', (b) => {
        if (typeof b.event_user === 'function') b.event_user(0);
      });
    }
  }

  draw(renderer) {
    const hurtFlash = this.hurt === 1 && (Math.floor(this.hurttimer / 2) % 2 === 0);
    const prevBlend = this.image_blend;
    if (hurtFlash) {
      this.image_blend = c_red;
    }

    if (this.swordmode === 0) {
      this.draw_self(renderer);
    }

    if (button1_p() && scr_debug()) {
      draw_set_color(c_red);
      const d = global.darkzone === 1 ? 2 : 1;
      if (global.facing === 1) {
        draw_rectangle(this.x + (this.sprite_width / 2), this.y + (6 * d) + (this.sprite_height / 2), this.x + this.sprite_width + (13 * d), this.y + this.sprite_height, true);
      } else if (global.facing === 3) {
        draw_rectangle(this.x + (this.sprite_width / 2), this.y + (6 * d) + (this.sprite_height / 2), this.x - (13 * d), this.y + this.sprite_height, true);
      } else if (global.facing === 0) {
        draw_rectangle(this.x + 4, this.y + (28 * d), (this.x + this.sprite_width) - (4 * d), this.y + this.sprite_height + (15 * d), true);
      } else if (global.facing === 2) {
        draw_rectangle(this.x + 3, (this.y + this.sprite_height) - (5 * d), (this.x + this.sprite_width) - (5 * d), this.y + (5 * d), true);
      }
    }

    if (this.battlemode === 1) {
      global.heartx = (this.x + 12) - __view_get(e__VW.XView, 0);
      global.hearty = (this.y + 40) - __view_get(e__VW.YView, 0);
    }

    if (this.battleheart) {
      this.battleheart.image_alpha = this.battlealpha;
      this.battleheart.x = this.x + 12;
      this.battleheart.y = this.y + 40;
    }

    if (this.battlealpha > 0 && this.swordmode === 0) {
      if (this.fun === 0) {
        if (global.facing === 0) draw_sprite_ext('spr_krisd_heart', this.image_index, this.x, this.y, this.image_xscale, this.image_yscale, 0, this.image_blend, this.battlealpha);
        if (global.facing === 1) draw_sprite_ext('spr_krisr_heart', this.image_index, this.x, this.y, this.image_xscale, this.image_yscale, 0, this.image_blend, this.battlealpha);
        if (global.facing === 2) draw_sprite_ext('spr_krisu_heart', this.image_index, this.x, this.y, this.image_xscale, this.image_yscale, 0, this.image_blend, this.battlealpha);
        if (global.facing === 3) draw_sprite_ext('spr_krisl_heart', this.image_index, this.x, this.y, this.image_xscale, this.image_yscale, 0, this.image_blend, this.battlealpha);
      } else if (this.sprite_index === 'spr_krisd_slide') {
        draw_sprite_ext('spr_krisd_slide_heart', this.image_index, this.x, this.y, this.image_xscale, this.image_yscale, 0, this.image_blend, this.battlealpha);
      }
      const invBlink = (global.inv ?? 0) > 0 && (Math.floor(global.inv / 2) % 2 === 1);
      const outlineAlpha = invBlink ? this.battlealpha * 0.6 : this.battlealpha * 2;
      draw_sprite_ext('spr_heart_outline2', 0, this.x + 12, this.y + 40, 1, 1, 0, hurtFlash ? c_red : c_white, outlineAlpha);
    }

    if (hurtFlash) {
      this.image_blend = prevBlend;
    }

    if (this.battlemode === 4) {
      draw_set_color(c_lime);
      draw_set_alpha(0.5);
      draw_rectangle(this.x + 12, this.y + 40, this.x + 27, this.y + 49, false);
      draw_line(this.x + 12, this.y + 49, this.x + 19, this.y + 57);
      draw_line(this.x + 26, this.y + 49, this.x + 19, this.y + 57);
      draw_set_alpha(1);
    }

    if (this.swordmode === 1) {
      if (this.swordfacing === 1) {
        draw_sprite_ext(this.swordsprite, this.image_index, this.x, this.y, this.image_xscale, this.image_yscale, this.image_angle, this.image_blend, this.image_alpha);
      }
      if (this.swordfacing === -1) {
        draw_sprite_ext(this.swordsprite, this.image_index, this.x + this.sprite_width, this.y, -this.image_xscale, this.image_yscale, this.image_angle, this.image_blend, this.image_alpha);
      }
    }
  }
}
