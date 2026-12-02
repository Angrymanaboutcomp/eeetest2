/**
 * DELTARUNE Chapter 2 Cutscene Tester room (`rm_cutscene_tester` / `room_cutscene_tester`).
 * Source: raw_dump/rooms_meta.json (`room_cutscene_tester`, 1280x480 Dark World).
 * - Connected south of `rm_white_test` via a centered north doorway (`x = 180..260`, `y = 0..50`)
 *   returning to `rm_white_test` (`doorEntrance: 6 -> obj_markerE`, `doorFacing: 2`).
 * - Includes all `room_cutscene_tester` mechanics: `obj_npc_sign` (multi-face `scr_smallface` showcase),
 *   `obj_darkslide_new` + `obj_slidedust`, `obj_soliddark`, `obj_forcefield`, `obj_conveyorbelt` (x4),
 *   `obj_sticky_example` (x2), `obj_swordobj_example` (x3), and `obj_example_cutscene` ("Test Sprite").
 */

import { c_black } from '../engine/Renderer.js';
import {
  global,
  initDarkWorldTestParty,
  setRuntimeRefs,
} from '../gml/globals.js';
import {
  instance_create,
  instance_find,
  i_ex,
} from '../gml/scripts/gml_helpers.js';
import {
  scr_84_init_localization,
  setLangGlobals,
  setLangRenderer,
} from '../gml/scripts/scr_lang.js';
import {
  scr_makecaterpillar,
  scr_caterpillar_stackandinterpolate,
  scr_caterpillar_facing,
} from '../gml/scripts/scr_caterpillar.js';
import { registerMusicObjects } from '../gml/scripts/scr_music.js';
import { registerDialogueObjects } from '../gml/objects/obj_dialoguer.js';
import { registerDoorObjects } from '../gml/objects/obj_door.js';
import { registerCutsceneObjects } from '../gml/scripts/scr_cutscene.js';
import { registerCutsceneTesterObjects } from '../gml/objects/obj_cutscene_tester_objs.js';
import { registerTimeObjects } from '../gml/scripts/scr_save.js';
import {
  triggerRalseiTestDialogue,
  triggerSusieTestDialogue,
} from './rm_white_test.js';

export const rm_cutscene_tester = {
  name: 'rm_cutscene_tester',
  width: 1280,
  height: 480,
  backgroundColor: c_black,
  drawBackgroundColor: true,
  camera: {
    x: 0,
    y: 0,
    width: 640,
    height: 480,
    clampToRoom: true,
  },
  instances: [
    // Split top edge walls (y = 0..50) leaving north doorway (x = 180..260)
    { object: 'obj_solidblock', x: 0, y: 0, props: { image_xscale: 9, image_yscale: 2.5 } },
    { object: 'obj_solidblock', x: 260, y: 0, props: { image_xscale: 51, image_yscale: 2.5 } },
    // North doorway returning to rm_white_test (entrance = 6 -> obj_markerE, facing up)
    {
      object: 'obj_doorC_musfade',
      x: 180,
      y: 0,
      props: {
        image_xscale: 4,
        image_yscale: 2.5,
        doorRoom: 'rm_white_test',
        doorEntrance: 6,
        doorFacing: 2,
      },
    },
    // Arrival marker when entering from rm_white_test (entrance = 6 -> obj_markerE)
    { object: 'obj_markerE', x: 200, y: 65 },
    // Outer boundary walls (bottom y=480, left x=-20, right x=1280)
    { object: 'obj_solidblock', x: 0, y: 480, props: { image_xscale: 64, image_yscale: 1 } },
    { object: 'obj_solidblock', x: -20, y: 0, props: { image_xscale: 1, image_yscale: 24 } },
    { object: 'obj_solidblock', x: 1280, y: 0, props: { image_xscale: 1, image_yscale: 24 } },

    // room_cutscene_tester objects (Source: raw_dump/rooms_meta.json)
    { object: 'obj_npc_sign', x: 360, y: 160, props: { image_xscale: 2, image_yscale: 2 } },
    { object: 'obj_darkslide_new', x: 160, y: 160, props: { image_xscale: 4, image_yscale: 10 } },
    { object: 'obj_soliddark', x: 240, y: 160, props: { image_xscale: 1, image_yscale: 5 } },
    { object: 'obj_soliddark', x: 120, y: 160, props: { image_xscale: 1, image_yscale: 1 } },
    { object: 'obj_soliddark', x: 120, y: 280, props: { image_xscale: 1, image_yscale: 2 } },
    { object: 'obj_forcefield', x: 40, y: 40, props: { image_xscale: 2, image_yscale: 8 } },
    { object: 'obj_forcefield', x: 400, y: 80, props: { image_xscale: 8, image_yscale: 2, canttalk: 1 } },
    { object: 'obj_conveyorbelt', x: 40, y: 240, props: { image_xscale: 6, image_yscale: 2, xspeed: -2, yspeed: 0 } },
    { object: 'obj_conveyorbelt', x: 280, y: 280, props: { image_xscale: 2, image_yscale: 8, xspeed: 0, yspeed: 4 } },
    { object: 'obj_conveyorbelt', x: 360, y: 280, props: { image_xscale: 2, image_yscale: 8, xspeed: 0, yspeed: -2 } },
    { object: 'obj_conveyorbelt', x: 40, y: 200, props: { image_xscale: 6, image_yscale: 2, xspeed: 2, yspeed: 0 } },
    { object: 'obj_sticky_example', x: 720, y: 240 },
    { object: 'obj_sticky_example', x: 680, y: 80 },
    { object: 'obj_swordobj_example', x: 440, y: 200 },
    { object: 'obj_swordobj_example', x: 520, y: 280 },
    { object: 'obj_swordobj_example', x: 640, y: 200 },
    { object: 'obj_example_cutscene', x: 880, y: 200 },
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
    if (roomManager?.renderer) {
      setLangRenderer(roomManager.renderer);
    }
    if (roomManager?.instances) {
      registerDialogueObjects(roomManager.instances);
      registerMusicObjects(roomManager.instances);
      registerDoorObjects(roomManager.instances);
      registerTimeObjects(roomManager.instances);
      registerCutsceneObjects(roomManager.instances);
      registerCutsceneTesterObjects(roomManager.instances);
    }
    scr_84_init_localization(global.lang || 'en');

    initDarkWorldTestParty(global);

    if (!i_ex(instance_find('obj_time', 0))) {
      instance_create(0, 0, 'obj_time');
    }

    if (Array.isArray(global._savedParty) && global._savedParty.length >= 3) {
      global.char = [...global._savedParty];
      global._savedParty = null;
    } else if (global.char?.[1] === 0 && global.char?.[2] === 0) {
      global.char = [1, 2, 3];
    }

    global.currentroom = 4;
    global.room_name = 'rm_cutscene_tester';

    const loadedSpawn = (global._loadedSpawn && global._loadedSpawn.roomName === 'rm_cutscene_tester')
      ? global._loadedSpawn
      : null;
    if (loadedSpawn) {
      global._loadedSpawn = null;
      global.facing = loadedSpawn.facing ?? 0;
    }

    const krisStartX = loadedSpawn ? loadedSpawn.x : 280;
    const krisStartY = loadedSpawn ? loadedSpawn.y : 200;

    const kris = instance_create(krisStartX, krisStartY, 'obj_mainchara');
    if (kris) {
      const susie = scr_makecaterpillar(kris.x - 6, kris.y - 16, 2, 0);
      if (susie) {
        susie.interactable = true;
        susie.onInteract = () => triggerSusieTestDialogue(susie);
      }

      const ralsei = scr_makecaterpillar(kris.x - 2, kris.y - 12, 3, 1);
      if (ralsei) {
        ralsei.interactable = true;
        ralsei.onInteract = () => triggerRalseiTestDialogue(ralsei);
      }

      scr_caterpillar_stackandinterpolate();
      scr_caterpillar_facing(global.facing);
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

export function createCutsceneTesterRoom() {
  return rm_cutscene_tester;
}

export function registerCutsceneTesterRoom(roomManager) {
  if (!roomManager) return;
  roomManager.registerRoom('rm_cutscene_tester', rm_cutscene_tester);
}
