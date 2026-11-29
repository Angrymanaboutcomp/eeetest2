/**
 * Deltarune Chapter 2 caterpillar party management scripts.
 * 1:1 port of:
 * - gml_GlobalScript_scr_makecaterpillar.gml
 * - gml_GlobalScript_scr_caterpillar_interpolate.gml
 * - gml_GlobalScript_scr_caterpillar_facing.gml
 * - gml_GlobalScript_scr_caterpillar_facing_single.gml
 * - gml_GlobalScript_scr_caterpillar_stackandinterpolate.gml
 */

import { global } from '../globals.js';
import {
  i_ex,
  instance_create,
  instance_destroy,
  instance_find,
  withInstances,
  lerp,
  point_direction,
  scr_facing_letter_to_number,
  scr_get_cardinal_direction,
} from './gml_helpers.js';

/**
 * GML scr_makecaterpillar(x, y, charId, slotIndex)
 * Creates an obj_caterpillarchara for the given party member at global.cinstance[slotIndex].
 */
export function scr_makecaterpillar(x, y, charId, slotIndex) {
  if (i_ex(global.cinstance[slotIndex])) {
    instance_destroy(global.cinstance[slotIndex]);
  }

  const inst = instance_create(x, y, 'obj_caterpillarchara');
  global.cinstance[slotIndex] = inst;
  if (!inst) return null;

  inst.target = 12 + (slotIndex * 12);

  // Note: charId === 2 (Susie) uses the default sprite setup from obj_caterpillarchara Create_0
  if (charId === 3) {
    inst.usprite = 'spr_ralseiu';
    inst.dsprite = 'spr_ralseid';
    inst.rsprite = 'spr_ralseir';
    inst.lsprite = 'spr_ralseil';
    inst.slidesprite = 'spr_ralsei_slide';
    if (global.chapter >= 2) {
      inst.name = 'ralsei';
      inst.usprite = 'spr_ralsei_walk_up';
      inst.dsprite = 'spr_ralsei_walk_down';
      inst.rsprite = 'spr_ralsei_walk_right';
      inst.lsprite = 'spr_ralsei_walk_left';
    }
    inst._applyFacingSprite(global.facing);
  }

  if (charId === 4) {
    inst.name = 'noelle';
    inst.usprite = 'spr_noelle_walk_up_dw';
    inst.dsprite = 'spr_noelle_walk_down_dw';
    inst.rsprite = 'spr_noelle_walk_right_dw';
    inst.lsprite = 'spr_noelle_walk_left_dw';
    inst.slidesprite = 'spr_noelle_walk_down_dw';
    if (global.chapter === 2 && global.plot === 95) {
      inst.dsprite = 'spr_noelle_walk_down_blush_dw';
      inst.rsprite = 'spr_noelle_walk_right_blush_dw';
      inst.lsprite = 'spr_noelle_walk_left_blush_dw';
    }
    inst._applyFacingSprite(global.facing);
  }

  if (charId === 5) {
    inst.name = 'berdly';
    inst.usprite = 'spr_berdly_walk_up_dw';
    inst.dsprite = 'spr_berdly_walk_down_dw';
    inst.rsprite = 'spr_berdly_walk_right_dw';
    inst.lsprite = 'spr_berdly_walk_left_dw';
    inst._applyFacingSprite(global.facing);
  }

  if (charId === 6) {
    inst.name = 'starwalker';
    inst.usprite = 'spr_npc_originalstarwalker';
    inst.dsprite = 'spr_npc_originalstarwalker';
    inst.rsprite = 'spr_npc_originalstarwalker';
    inst.lsprite = 'spr_npc_originalstarwalker';
    inst._applyFacingSprite(global.facing);
  }

  const mc = instance_find('obj_mainchara', 0);
  if (mc) {
    global.charinstance[0] = mc;
  }
  global.charinstance[slotIndex + 1] = inst;

  return inst;
}

function _interpolateOne(inst) {
  const mc = instance_find('obj_mainchara', 0);
  if (!inst || !mc) return;

  const _newfacing = scr_facing_letter_to_number(
    scr_get_cardinal_direction(point_direction(inst.x, inst.y, mc.x, mc.y)),
  );
  inst.remx[0] = mc.x;
  inst.remy[0] = mc.y;
  inst.facing[0] = _newfacing;

  for (let _iaia = inst.target; _iaia > 0; _iaia -= 1) {
    inst.remx[_iaia] = lerp(mc.x, inst.x, _iaia / inst.target);
    if (global.darkzone === 1) {
      inst.remy[_iaia] = lerp(mc.y, inst.y + 16, _iaia / inst.target);
    } else {
      inst.remy[_iaia] = lerp(mc.y, inst.y + 6, _iaia / inst.target);
    }
    inst.facing[_iaia] = _newfacing;
  }
}

/**
 * GML scr_caterpillar_interpolate()
 * Interpolates remx/remy history between obj_mainchara and caterpillar position(s).
 */
export function scr_caterpillar_interpolate(targetInst = null) {
  if (targetInst) {
    _interpolateOne(targetInst);
    return;
  }
  withInstances('obj_caterpillarchara', _interpolateOne);
}

/**
 * GML scr_caterpillar_facing(dirNumber)
 */
export function scr_caterpillar_facing(dirNumber) {
  withInstances('obj_caterpillarchara', (inst) => {
    for (let i = 0; i < 25; i += 1) {
      inst.facing[i] = dirNumber;
    }
    inst.dir = dirNumber;
    if (inst.fun === 0 && inst.slided === 0 && typeof inst._applyFacingSprite === 'function') {
      inst._applyFacingSprite(dirNumber);
    }
  });
}

/**
 * GML scr_caterpillar_facing_single(name, dirLetterOrNumber)
 */
export function scr_caterpillar_facing_single(charName, dirLetterOrNum) {
  const dirNum = typeof dirLetterOrNum === 'string'
    ? scr_facing_letter_to_number(dirLetterOrNum)
    : Number(dirLetterOrNum) || 0;

  withInstances('obj_caterpillarchara', (inst) => {
    if (inst.name === charName) {
      for (let i = 0; i < 25; i += 1) {
        inst.facing[i] = dirNum;
      }
      inst.dir = dirNum;
      if (inst.fun === 0 && inst.slided === 0 && typeof inst._applyFacingSprite === 'function') {
        inst._applyFacingSprite(dirNum);
      }
    }
  });
}

/**
 * GML scr_caterpillar_stackandinterpolate()
 */
export function scr_caterpillar_stackandinterpolate() {
  const mc = instance_find('obj_mainchara', 0);
  if (!mc) return;

  withInstances('obj_caterpillarchara', (inst) => {
    if (inst.name === 'susie') {
      inst.x = mc.x - 6;
      inst.y = mc.y - 16;
    }
    if (inst.name === 'ralsei') {
      inst.x = mc.x - 2;
      inst.y = mc.y - 12;
    }
    if (inst.name === 'noelle') {
      inst.x = mc.x - 4;
      inst.y = mc.y - 18;
    }
    for (let i = 0; i < inst.remx.length; i++) {
      inst.remx[i] = mc.x;
      inst.remy[i] = mc.y;
    }
  });
}
