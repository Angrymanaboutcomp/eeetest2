/**
 * Dialogue portrait object (`obj_face` and parent `obj_face_parent`).
 * 1:1 port of Deltarune Chapter 2 `obj_face` (Create, Step, Draw).
 */

import { GMObject } from '../../engine/Instance.js';
import { c_white } from '../../engine/Renderer.js';
import { getLangGlobals, scr_84_get_sprite } from '../scripts/scr_lang.js';

export class obj_face_parent extends GMObject {
  static objectName = 'obj_face_parent';
}

export class obj_face extends obj_face_parent {
  static objectName = 'obj_face';

  create() {
    const g = getLangGlobals();
    this.mouthmove = 0;
    this.mouthtimer = 0;
    this.face_index = 0;
    this.image_speed = 0;
    this.nowface = Number(g.fc) || 0;
    this.facechange = 2;
    this.rate = 1;
    this.buffer = 4;
    this.f = (Number(g.darkzone) || 0) === 1 ? 2 : 1;
    this.face = null;
  }

  step() {
    this.buffer -= 1;
    if (this.buffer < 0) {
      if (this.mouthmove === 1 && this.mouthtimer === 0) {
        this.mouthtimer = 1;
        this.face_index = 1;
      }
    }
    if (this.mouthtimer > 0) {
      this.mouthtimer += this.rate;
    }
    if (this.mouthtimer >= 1 && this.mouthtimer <= 5) {
      this.face_index = 1;
    } else {
      this.face_index = 0;
    }
    if (this.mouthtimer >= 9) {
      this.mouthtimer = 0;
      this.mouthmove = 0;
    }
  }

  draw(renderer) {
    if (!renderer) return;
    const g = getLangGlobals();
    const fc = Number(g.fc) || 0;
    const fe = Number(g.fe) || 0;
    const chapter = g.chapter ?? 2;
    const darkzone = Number(g.darkzone) || 0;
    const f = this.f;

    this.facechange -= 1;
    if (this.nowface !== fc) {
      this.facechange = 3;
    }

    if (this.facechange <= 0) {
      if (fc === 1) {
        const flag29 = g.flag?.[29] ?? 0;
        if (flag29 === 0 || chapter <= 1) {
          const susieFaces = [
            'spr_face_s0', 'spr_face_s1', 'spr_face_s2', 'spr_face_s3',
            'spr_face_s4', 'spr_face_s5', 'spr_face_s6', 'spr_face_s7',
            'spr_face_s8', 'spr_face_s9', 'spr_face_sA', 'spr_face_sB',
            'spr_face_sC', 'spr_face_sD',
          ];
          this.face = susieFaces[fe] || 'spr_face_s0';
          renderer.draw_sprite_ext(this.face, this.face_index, this.x - 5, this.y, f, f, 0, c_white, 1);
        }
        if (flag29 !== 0 || chapter > 1) {
          this.face = 'spr_face_susie_alt';
          this.face_index = fe;
          renderer.draw_sprite_ext(this.face, this.face_index, this.x - 5, this.y, f, f, 0, c_white, 1);
        }
      } else if (fc === 2) {
        const flag30 = g.flag?.[30] ?? 0;
        this.face = 'spr_face_r_dark';
        if (flag30 === 1) {
          this.face = 'spr_face_r_hood';
        }
        if (flag30 === 2 || chapter > 1) {
          this.face = 'spr_face_r_nohat';
        }
        this.face_index = fe;
        renderer.draw_sprite_ext(this.face, this.face_index, this.x - 15, this.y - 10, f, f, 0, c_white, 1);
      } else if (fc === 3) {
        const noelleFaces = [
          'spr_face_n0', 'spr_face_n1', 'spr_face_n2', 'spr_face_n3', 'spr_face_n4',
          'spr_face_n5', 'spr_face_n6', 'spr_face_n7', 'spr_face_n8', 'spr_face_n9',
        ];
        this.face = noelleFaces[fe] || 'spr_face_n0';
        if (chapter >= 2) {
          this.face = 'spr_face_n_matome';
          this.face_index = fe;
        }
        renderer.draw_sprite_ext(this.face, this.face_index, this.x - 12, this.y - 10, f, f, 0, c_white, 1);
      } else if (fc === 4) {
        renderer.draw_sprite_ext('spr_face_tbody', 0, this.x - 7, this.y + 29, f, f, 0, c_white, 1);
        const torielFaces = [
          'spr_face_t0', 'spr_face_t1', 'spr_face_t2', 'spr_face_t3', 'spr_face_t4',
          'spr_face_t5', 'spr_face_t6', 'spr_face_t7', 'spr_face_t8', 'spr_face_t9',
        ];
        this.face = torielFaces[fe] || 'spr_face_t0';
        renderer.draw_sprite_ext(this.face, this.face_index, this.x, this.y, f, f, 0, c_white, 1);
      } else if (fc === 5) {
        this.face = 'spr_face_l0';
        this.face_index = fe;
        renderer.draw_sprite_ext(this.face, this.face_index, this.x - 15, this.y - 10, f, f, 0, c_white, 1);
      } else if (fc === 6) {
        const sansFaces = [
          'spr_face_sans0', 'spr_face_sans1', 'spr_face_sans2',
          'spr_face_sans3', 'spr_face_sans4', 'spr_face_sans5',
        ];
        this.face = sansFaces[fe] || 'spr_face_sans0';
        renderer.draw_sprite_ext(this.face, this.face_index, this.x, this.y, f, f, 0, c_white, 1);
      } else if (fc === 9) {
        this.face = 'spr_face_undyne';
        this.face_index = fe;
        renderer.draw_sprite_ext(this.face, this.face_index, this.x - 10, this.y, f, f, 0, c_white, 1);
      } else if (fc === 10) {
        const asgoreFaces = [
          'spr_face_asgore0', 'spr_face_asgore1', 'spr_face_asgore2',
          'spr_face_asgore3', 'spr_face_asgore4', 'spr_face_asgore5',
          'spr_face_asgore6', 'spr_face_asgore7', 'spr_face_asgore8',
        ];
        this.face = asgoreFaces[fe] || 'spr_face_asgore0';
        renderer.draw_sprite_ext(this.face, this.face_index, this.x - 10, this.y, f, f, 0, c_white, 1);
      } else if (fc === 11) {
        this.face = 'spr_alphysface';
        this.face_index = fe;
        renderer.draw_sprite_ext(this.face, this.face_index, this.x - 10, this.y, f, f, 0, c_white, 1);
      } else if (fc === 12) {
        if (darkzone === 1) {
          this.face = 'spr_face_berdly_dark';
          this.face_index = fe;
        } else {
          const berdlyFaces = [
            'spr_face_b0', 'spr_face_b1', 'spr_face_b2', 'spr_face_b3', 'spr_face_b4', 'spr_face_b5',
            'spr_face_b1', 'spr_face_b1', 'spr_face_b1', 'spr_face_b1',
          ];
          this.face = berdlyFaces[fe] || 'spr_face_b0';
        }
        renderer.draw_sprite_ext(this.face, this.face_index, this.x - 10, this.y, f, f, 0, c_white, 1);
      } else if (fc === 13) {
        const cattiFaces = ['spr_face_c0', 'spr_face_c1', 'spr_face_c2'];
        this.face = cattiFaces[fe] || 'spr_face_c0';
        renderer.draw_sprite_ext(this.face, this.face_index, this.x - 10, this.y, f, f, 0, c_white, 1);
      } else if (fc === 14) {
        this.face = fe === 1 ? 'spr_face_jock9' : 'spr_face_jock0';
        renderer.draw_sprite_ext(this.face, this.face_index, this.x - 10, this.y, f, f, 0, c_white, 1);
      } else if (fc === 15) {
        this.face = 'spr_face_rudy';
        this.face_index = fe;
        renderer.draw_sprite_ext(this.face, this.face_index, this.x - 12, this.y - 10, f, f, 0, c_white, 1);
      } else if (fc === 16) {
        this.face = 'spr_face_catty';
        this.face_index = fe;
        renderer.draw_sprite_ext(this.face, this.face_index, this.x - 10, this.y, f, f, 0, c_white, 1);
      } else if (fc === 17) {
        this.face = 'spr_face_bratty';
        this.face_index = fe;
        renderer.draw_sprite_ext(this.face, this.face_index, this.x - 5, this.y + 2, f, f, 0, c_white, 1);
      } else if (fc === 18) {
        this.face = 'spr_face_rurus';
        this.face_index = fe;
        renderer.draw_sprite_ext(this.face, this.face_index, this.x - 10, this.y, f, f, 0, c_white, 1);
        if ((g.flag?.[326] ?? 0) === 1) {
          renderer.draw_sprite_ext(
            'spr_face_rurus_piratehat',
            this.face_index,
            this.x - 10 - (3 * f),
            this.y - (4 * f),
            f,
            f,
            0,
            c_white,
            1,
          );
        }
      } else if (fc === 19) {
        this.face = 'spr_face_burgerpants';
        this.face_index = fe;
        renderer.draw_sprite_ext(this.face, this.face_index, this.x - 5, this.y - 5, f, f, 0, c_white, 1);
      } else if (fc === 20) {
        this.face = 'spr_face_king';
        this.face_index = fe;
        renderer.draw_sprite_ext(this.face, this.face_index, this.x - 5, this.y - 5, f, f, 0, c_white, 1);
      } else if (fc === 21) {
        this.face = scr_84_get_sprite('spr_face_queen');
        this.face_index = fe;
        renderer.draw_sprite_ext(this.face, this.face_index, this.x, this.y, f, f, 0, c_white, 1);
      }
    }

    this.nowface = fc;
  }
}
