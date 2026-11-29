/**
 * Man Behind the Tree room (`rm_man_tree`), ported 1:1 from Ch2 `room_dw_city_man`.
 * - Dark navy-blue #04041C background, 640x480 Dark World coordinate space.
 * - Positioned directly above (north of) `rm_white_test`, entered via `obj_doorC_musfade`
 *   and exited south via `obj_doorD_musfade` (`entrance = 4`, facing down).
 * - Solo Kris party (`global.char = [1, 0, 0]`, caterpillars destroyed) via `obj_ch2_room_city_man`.
 * - Plays `man.ogg` via `obj_ch2_room_city_man`.
 * - Centered `obj_blocktree_bg` with `obj_soliddark` trunk, front tree hint interactable,
 *   and hidden behind-the-leaves Egg choice interactable (`scr_text(1173)` -> `1174`).
 */

import {
  global,
  initDarkWorldTestParty,
  setRuntimeRefs,
} from '../gml/globals.js';
import {
  hexcolor,
  i_ex,
  instance_create,
  instance_find,
  withInstances,
} from '../gml/scripts/gml_helpers.js';
import {
  msgset,
  msgsetloc,
  scr_84_init_localization,
  setLangGlobals,
  setLangRenderer,
} from '../gml/scripts/scr_lang.js';
import { registerMusicObjects } from '../gml/scripts/scr_music.js';
import { scr_speaker } from '../gml/scripts/scr_texttype.js';
import { scr_text } from '../gml/scripts/scr_text.js';
import { d_make, registerDialogueObjects } from '../gml/objects/obj_dialoguer.js';
import { registerDoorObjects } from '../gml/objects/obj_door.js';
import { registerBlocktreeObjects } from '../gml/objects/obj_blocktree_bg.js';
import { registerCityManObjects } from '../gml/objects/obj_ch2_room_city_man.js';

const TREE_X = 215;
const TREE_Y = 120;
const MAN_ROOM_BG = hexcolor('#04041C');

function attachDialogueCleanup(interactInst, dlg) {
  if (!interactInst) return;
  interactInst.myinteract = 3;
  interactInst.mydialoguer = dlg;
  if (dlg && typeof dlg === 'object') {
    dlg.free = 1;
    const origDestroy = dlg.destroy ? dlg.destroy.bind(dlg) : null;
    dlg.destroy = () => {
      if (origDestroy) origDestroy();
      global.interact = 0;
      interactInst.myinteract = 0;
      interactInst.mydialoguer = null;
      withInstances('obj_mainchara', (mc) => {
        mc.onebuffer = 5;
      });
    };
  }
}

function triggerBehindTreeDialogue(interactInst) {
  if (!interactInst || global.interact !== 0) return;

  global.interact = 1;
  global.fc = 0;
  global.fe = 0;
  global.typer = 6;

  if ((global.flag[917] ?? 0) < 3) {
    global.msc = 1173;
    scr_text(global.msc);
  } else {
    global.msc = 0;
    scr_speaker('no_name');
    msgsetloc(0, '* Well^1, there was not a man here./%', 'obj_readable_room1_slash_Other_10_gml_2609_0');
  }

  const dlg = d_make(interactInst);
  if (dlg) {
    attachDialogueCleanup(interactInst, dlg);
  } else {
    global.interact = 0;
    interactInst.myinteract = 0;
  }
}

function triggerFrontTreeDialogue(interactInst, interactor) {
  if (!interactInst || global.interact !== 0) return;
  const mc = (interactor && interactor !== interactInst)
    ? interactor
    : instance_find('obj_mainchara', 0);
  // Only trigger from in front of the trunk, never when behind the leaves
  if (mc && (mc.bbox_top ?? mc.y + 50) < 300) {
    return;
  }

  global.interact = 1;
  global.msc = 0;
  global.fc = 0;
  global.fe = 0;
  global.typer = 6;
  scr_speaker('no_name');
  msgset(0, '* (He is behind the tree.)/%');

  const dlg = d_make(interactInst);
  if (dlg) {
    attachDialogueCleanup(interactInst, dlg);
  } else {
    global.interact = 0;
    interactInst.myinteract = 0;
  }
}

export const rm_man_tree = {
  name: 'rm_man_tree',
  width: 640,
  height: 480,
  backgroundColor: MAN_ROOM_BG,
  drawBackgroundColor: true,
  camera: {
    x: 0,
    y: 0,
    width: 640,
    height: 480,
    clampToRoom: true,
  },
  instances: [
    // Top, left, right walls
    { object: 'obj_solidblock', x: 0, y: 0, props: { image_xscale: 32, image_yscale: 2.5 } },
    { object: 'obj_solidblock', x: -20, y: 0, props: { image_xscale: 1, image_yscale: 24 } },
    { object: 'obj_solidblock', x: 640, y: 0, props: { image_xscale: 1, image_yscale: 24 } },
    // Split bottom walls leaving centered south doorway (x = 280..360)
    { object: 'obj_solidblock', x: 0, y: 480, props: { image_xscale: 14, image_yscale: 1 } },
    { object: 'obj_solidblock', x: 360, y: 480, props: { image_xscale: 14, image_yscale: 1 } },
    // Centered south doorway returning to rm_white_test (entrance = 4, facing down)
    {
      object: 'obj_doorD_musfade',
      x: 280,
      y: 468,
      props: {
        image_xscale: 4,
        image_yscale: 1.1,
        doorRoom: 'rm_white_test',
        doorEntrance: 4,
        doorFacing: 0,
      },
    },
    // Entrance marker when arriving from rm_white_test (entrance = 3)
    { object: 'obj_markerC', x: 300, y: 380 },
    // Centered Ch2 block tree (210x182 at scale 2)
    { object: 'obj_blocktree_bg', x: TREE_X, y: TREE_Y, props: { image_xscale: 2, image_yscale: 2 } },
    // Trunk solid collision (+39, +157 from tree origin, 118x29 matching room_dw_city_man)
    {
      object: 'obj_soliddark',
      x: TREE_X + 39,
      y: TREE_Y + 157,
      props: { image_xscale: 2.95, image_yscale: 0.725 },
    },
    // Hidden behind-the-leaves interactable (+106, +61 from tree origin, 36x62 matching room_dw_city_man)
    {
      object: 'obj_interactable',
      x: TREE_X + 106,
      y: TREE_Y + 61,
      props: { image_xscale: 1.8, image_yscale: 3.1 },
      init: (inst) => {
        inst.onInteract = () => triggerBehindTreeDialogue(inst);
      },
    },
    // Front trunk interactable
    {
      object: 'obj_interactable',
      x: TREE_X + 39,
      y: TREE_Y + 188,
      props: { image_xscale: 5.9, image_yscale: 0.4 },
      init: (inst) => {
        inst.onInteract = (interactor) => triggerFrontTreeDialogue(inst, interactor);
      },
    },
  ],

  onEnter(roomManager) {
    setRuntimeRefs({
      roomManager,
      instances: roomManager?.instances || null,
      renderer: roomManager?.renderer || null,
      audio: roomManager?.audio || null,
      input: roomManager?.input || null,
      gameLoop: roomManager?.gameLoop || null,
    });

    setLangGlobals(global);
    global.scr_text = scr_text;
    if (roomManager?.renderer) {
      setLangRenderer(roomManager.renderer);
    }
    if (roomManager?.instances) {
      registerDialogueObjects(roomManager.instances);
      registerMusicObjects(roomManager.instances);
      registerDoorObjects(roomManager.instances);
      registerBlocktreeObjects(roomManager.instances);
      registerCityManObjects(roomManager.instances);
    }
    scr_84_init_localization(global.lang || 'en');

    initDarkWorldTestParty(global);
    global.currentroom = 2;
    global.room_name = 'rm_man_tree';

    if (global.entrance === 0) {
      global.facing = 2;
    }

    // Spawn Kris (obj_mainchara.create() handles entrance === 3 -> obj_markerC)
    const kris = instance_create(300, 380, 'obj_mainchara');

    // Run obj_ch2_room_city_man after initDarkWorldTestParty so solo party & man.ogg take effect cleanly
    if (!i_ex(instance_find('obj_ch2_room_city_man', 0))) {
      instance_create(0, 40, 'obj_ch2_room_city_man');
    }

    if (!i_ex(instance_find('obj_darkcontroller', 0))) {
      instance_create(0, 0, 'obj_darkcontroller');
    }

    if (kris && roomManager) {
      roomManager.camera_set_follow(kris, {
        width: 640,
        height: 480,
        clampToRoom: true,
      });
    }
  },
};

export function createManTreeRoom() {
  return rm_man_tree;
}

export function registerManTreeRoom(roomManager) {
  if (!roomManager) return;
  roomManager.registerRoom('rm_man_tree', rm_man_tree);
}

export { triggerBehindTreeDialogue, triggerFrontTreeDialogue };
