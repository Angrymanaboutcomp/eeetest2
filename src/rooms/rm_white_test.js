/**
 * Blank white Dark World test room (`rm_white_test`).
 * - Pure #FFFFFF background, 640x480 Dark World coordinate space (2x party sprites, 640x480 UI).
 * - Invisible `obj_solidblock` walls on top, bottom, and left edges; right edge is open with
 *   an `obj_doorA_musfade` trigger leading to `rm_black_test`.
 * - Plays `castletown.ogg` via `obj_musicer`.
 * - Spawns Kris (`obj_mainchara`), Susie & Ralsei (`obj_caterpillarchara` via `scr_makecaterpillar`),
 *   and `obj_darkcontroller` with a persistent Dark World test party & Ch2 inventory.
 * - Pressing Z (`button1_p`) while facing Susie or Ralsei triggers Ch2 test dialogues via `obj_dialoguer`.
 */

import { c_white } from '../engine/Renderer.js';
import {
  global,
  initDarkWorldTestParty,
  setRuntimeRefs,
} from '../gml/globals.js';
import {
  instance_create,
  instance_find,
  withInstances,
  i_ex,
} from '../gml/scripts/gml_helpers.js';
import {
  msgset,
  msgnext,
  scr_84_init_localization,
  setLangGlobals,
  setLangRenderer,
} from '../gml/scripts/scr_lang.js';
import {
  scr_makecaterpillar,
  scr_caterpillar_interpolate,
  scr_caterpillar_stackandinterpolate,
  scr_caterpillar_facing,
} from '../gml/scripts/scr_caterpillar.js';
import { registerMusicObjects } from '../gml/scripts/scr_music.js';
import { obj_dialoguer, registerDialogueObjects } from '../gml/objects/obj_dialoguer.js';
import { registerDoorObjects } from '../gml/objects/obj_door.js';
import { registerMusicerObjects } from '../gml/objects/obj_musicer.js';
import { registerSaveObjects } from '../gml/objects/obj_savepoint.js';
import { registerTimeObjects } from '../gml/scripts/scr_save.js';

function _waitForDialogueCleanup(charInst, dlg) {
  if (!charInst) return;
  charInst.myinteract = 3;
  charInst._activeDialogue = dlg;
  if (dlg && typeof dlg === 'object') {
    const origDestroy = dlg.destroy ? dlg.destroy.bind(dlg) : null;
    dlg.destroy = () => {
      if (origDestroy) origDestroy();
      global.interact = 0;
      charInst.myinteract = 0;
      charInst._activeDialogue = null;
      withInstances('obj_mainchara', (mc) => {
        mc.onebuffer = 5;
      });
    };
  }
}

function triggerSusieTestDialogue(susieInst) {
  if (!susieInst || global.interact !== 0) return;

  const talkCount = susieInst._talkCount || 0;
  susieInst._talkCount = talkCount + 1;

  global.msc = 0;
  global.fc = 1; // Susie (spr_face_susie_alt)
  global.fe = 0;
  global.typer = 30; // Dark World Susie (mainbig + snd_txtsus)
  global.interact = 1;

  if (talkCount % 2 === 0) {
    msgset(0, '* Hey, Kris.^1&* Where the heck are we?/');
    msgnext("\\E2* Everything's \\cYwhite\\c0...^1&* Did Ralsei forget the&floor?/");
    msgnext('\\E5* Wait...^1&\\E6* Press \\cRC\\c0 for gear, or&hold \\cGX\\c0 to sprint!/');
    msgnext("\\EA* Hahaha!^1 Alright, let's&test this place out!/%");
  } else {
    global.fe = 6;
    msgset(0, '\\E6* What?^1 Wanna check out&my \\cYMane Ax\\c0?/');
    msgnext('\\E2* Open the menu with \\cRC\\c0&for \\cGEQUIP\\c0 or \\cBPOWER\\c0./');
    msgnext("\\E0* Got any \\cYDark Candy\\c0?&* I'm not saying no!/%");
  }

  const dlg = instance_create(0, 0, obj_dialoguer);
  if (dlg) {
    dlg.free = 1;
    _waitForDialogueCleanup(susieInst, dlg);
  } else {
    global.interact = 0;
  }
}

function triggerRalseiTestDialogue(ralseiInst) {
  if (!ralseiInst || global.interact !== 0) return;

  const talkCount = ralseiInst._talkCount || 0;
  ralseiInst._talkCount = talkCount + 1;

  global.msc = 0;
  global.fc = 2; // Ralsei (spr_face_r_nohat)
  global.fe = 0;
  global.typer = 31; // Dark World Ralsei (mainbig + snd_txtral)
  global.interact = 1;

  if (talkCount % 2 === 0) {
    msgset(0, '* Oh, hello Kris!^1&* Welcome to the \\cBWhite&Test Room\\c0!/');
    msgnext('\\E2* Press \\cYX\\c0 to run, \\cYC\\c0 for&the menu, or \\cYZ\\c0 to talk&with us./');
    msgnext('\\E8* I packed \\cGDark Candy\\c0,&\\cGTop Cake\\c0, and even&\\cRHeal Prayer\\c0 for you!/');
    msgnext("\\E1* Let's do our best&today, Kris!/%");
  } else {
    global.fe = 8;
    msgset(0, '\\E8* By the way, Kris...^1&* I brought the \\cYManual\\c0!/');
    msgnext("\\E3* Please don't drop it&from \\cRTOSS\\c0...^1 \\E6Okay?/");
    msgnext('\\EA* Unless you want to see&what happens!/%');
  }

  const dlg = instance_create(0, 0, obj_dialoguer);
  if (dlg) {
    dlg.free = 1;
    _waitForDialogueCleanup(ralseiInst, dlg);
  } else {
    global.interact = 0;
  }
}

export const rm_white_test = {
  name: 'rm_white_test',
  width: 640,
  height: 480,
  backgroundColor: c_white,
  drawBackgroundColor: true,
  camera: {
    x: 0,
    y: 0,
    width: 640,
    height: 480,
    clampToRoom: true,
  },
  // Invisible solid walls on bottom/left and split top wall with north doorway to rm_man_tree;
  // right edge is open into rm_black_test.
  instances: [
    // Split top edge walls (y = 0..50) leaving centered north doorway (x = 280..360)
    { object: 'obj_solidblock', x: 0, y: 0, props: { image_xscale: 14, image_yscale: 2.5 } },
    { object: 'obj_solidblock', x: 360, y: 0, props: { image_xscale: 14, image_yscale: 2.5 } },
    // North doorway leading to rm_man_tree (entrance = 3, facing up)
    {
      object: 'obj_doorC_musfade',
      x: 280,
      y: 0,
      props: {
        image_xscale: 4,
        image_yscale: 2.5,
        doorRoom: 'rm_man_tree',
        doorEntrance: 3,
        doorFacing: 2,
      },
    },
    // Return marker when arriving from rm_man_tree (entrance = 4)
    { object: 'obj_markerC', x: 300, y: 14 },
    // Split bottom edge walls (y = 480..500) leaving centered south doorway (x = 280..360)
    { object: 'obj_solidblock', x: 0, y: 480, props: { image_xscale: 14, image_yscale: 1 } },
    { object: 'obj_solidblock', x: 360, y: 480, props: { image_xscale: 14, image_yscale: 1 } },
    // South doorway leading to rm_cutscene_tester (entrance = 6 -> obj_markerE, facing down)
    {
      object: 'obj_doorD_musfade',
      x: 280,
      y: 468,
      props: {
        image_xscale: 4,
        image_yscale: 1.1,
        doorRoom: 'rm_cutscene_tester',
        doorEntrance: 6,
        doorFacing: 0,
      },
    },
    // Return marker when arriving from rm_cutscene_tester (entrance = 6 -> obj_markerE)
    { object: 'obj_markerE', x: 300, y: 385 },
    // Split left edge walls (x = -20..0) leaving centered west doorway (y = 180..280)
    { object: 'obj_solidblock', x: -20, y: 0, props: { image_xscale: 1, image_yscale: 9 } },
    { object: 'obj_solidblock', x: -20, y: 280, props: { image_xscale: 1, image_yscale: 10 } },
    // West doorway leading to rm_cliffs (entrance = 2 -> obj_markerB, facing left)
    {
      object: 'obj_doorE_musfade',
      x: -4,
      y: 180,
      props: {
        image_xscale: 1,
        image_yscale: 5,
        doorRoom: 'rm_cliffs',
        doorEntrance: 2,
        doorFacing: 3,
      },
    },
    // Return marker when arriving from rm_cliffs (entrance = 5)
    { object: 'obj_markerD', x: 40, y: 220 },
    // Right doorway leading to rm_black_test (entrance = 1, facing right)
    {
      object: 'obj_doorA_musfade',
      x: 624,
      y: 0,
      props: {
        image_xscale: 1,
        image_yscale: 24,
        doorRoom: 'rm_black_test',
        doorEntrance: 1,
        doorFacing: 1,
      },
    },
    // Return marker when arriving from rm_black_test (entrance = 2)
    { object: 'obj_markerB', x: 560, y: 220 },
    // Dark World Save Point (40x38 at 2x scale, clear walking space around it)
    { object: 'obj_savepoint', x: 480, y: 160 },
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
      registerMusicerObjects(roomManager.instances);
      registerSaveObjects(roomManager.instances);
      registerTimeObjects(roomManager.instances);
    }
    scr_84_init_localization(global.lang || 'en');

    // Initialize Ch2 Dark World party & inventory on first boot only (persists across doors & saves)
    initDarkWorldTestParty(global);

    // Ensure persistent game-time counter exists
    if (!i_ex(instance_find('obj_time', 0))) {
      instance_create(0, 0, 'obj_time');
    }

    // Restore full party if returning from solo Man Behind the Tree room
    if (Array.isArray(global._savedParty) && global._savedParty.length >= 3) {
      global.char = [...global._savedParty];
      global._savedParty = null;
    } else if (global.char?.[1] === 0 && global.char?.[2] === 0) {
      global.char = [1, 2, 3];
    }

    global.currentroom = 0;
    global.room_name = 'rm_white_test';

    // Spawn room music controller (plays castletown.ogg)
    if (!i_ex(instance_find('obj_musicer', 0))) {
      instance_create(0, 0, 'obj_musicer', {
        songName: 'castletown.ogg',
        volume: 1,
        pitch: 1,
      });
    }

    const loadedSpawn = (global._loadedSpawn && global._loadedSpawn.roomName === 'rm_white_test')
      ? global._loadedSpawn
      : null;
    if (loadedSpawn) {
      global._loadedSpawn = null;
      global.facing = loadedSpawn.facing ?? 0;
    }

    const krisStartX = loadedSpawn ? loadedSpawn.x : 340;
    const krisStartY = loadedSpawn ? loadedSpawn.y : 210;

    // Spawn Kris (obj_mainchara.create() handles entrance 2 -> obj_markerB, 4 -> obj_markerC, 5 -> obj_markerD, 6 -> obj_markerE)
    const kris = instance_create(krisStartX, krisStartY, 'obj_mainchara');
    const returningViaDoor = kris && (
      kris.cameFromEntrance === 2 ||
      kris.cameFromEntrance === 4 ||
      kris.cameFromEntrance === 5 ||
      kris.cameFromEntrance === 6
    );

    if (returningViaDoor || loadedSpawn) {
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
    } else {
      const susie = scr_makecaterpillar(276, 194, 2, 0);
      if (susie) {
        susie.interactable = true;
        susie.onInteract = () => triggerSusieTestDialogue(susie);
        scr_caterpillar_interpolate(susie);
      }

      const ralsei = scr_makecaterpillar(218, 198, 3, 1);
      if (ralsei) {
        ralsei.interactable = true;
        ralsei.onInteract = () => triggerRalseiTestDialogue(ralsei);
        scr_caterpillar_interpolate(ralsei);
      }

      scr_caterpillar_facing(0);
    }

    // Ensure darkcontroller spawns cleanly (without duplicating caterpillars)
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

export function createWhiteTestRoom() {
  return rm_white_test;
}

export function registerWhiteTestRoom(roomManager) {
  if (!roomManager) return;
  roomManager.registerRoom('rm_white_test', rm_white_test);
}

export { triggerSusieTestDialogue, triggerRalseiTestDialogue };
