/**
 * Blank white Dark World test room (`rm_white_test`).
 * - Pure #FFFFFF background, 640x480 Dark World coordinate space (2x party sprites, 640x480 UI).
 * - Invisible `obj_solidblock` walls right at the 4 screen edges.
 * - Spawns Kris (`obj_mainchara`), Susie & Ralsei (`obj_caterpillarchara` via `scr_makecaterpillar`),
 *   and `obj_darkcontroller` with a full Dark World test party & Ch2 inventory.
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
  scr_caterpillar_facing,
} from '../gml/scripts/scr_caterpillar.js';
import { obj_dialoguer, registerDialogueObjects } from '../gml/objects/obj_dialoguer.js';

function _waitForDialogueCleanup(charInst, dlg) {
  if (!charInst) return;
  charInst.myinteract = 3;
  charInst._activeDialogue = dlg;
  // Poll via lightweight hook or rely on obj_dialoguer.free = 1 + onebuffer guard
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
  // Invisible solid boundary walls right at the 4 screen edges
  instances: [
    // Top edge wall (y = 0..50, keeps Kris sprite y >= 0 fully visible)
    { object: 'obj_solidblock', x: 0, y: 0, props: { image_xscale: 32, image_yscale: 2.5 } },
    // Bottom edge wall (y = 480..500)
    { object: 'obj_solidblock', x: 0, y: 480, props: { image_xscale: 32, image_yscale: 1 } },
    // Left edge wall (x = -20..0)
    { object: 'obj_solidblock', x: -20, y: 0, props: { image_xscale: 1, image_yscale: 24 } },
    // Right edge wall (x = 640..660)
    { object: 'obj_solidblock', x: 640, y: 0, props: { image_xscale: 1, image_yscale: 24 } },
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
    }
    scr_84_init_localization(global.lang || 'en');

    // Initialize Ch2 Dark World party & rich test inventory BEFORE spawning Kris/party/controller
    initDarkWorldTestParty(global);
    global.currentroom = 0;
    global.room_name = 'rm_white_test';

    // Spawn Kris near center-right so Kris, Susie, and Ralsei are framed side-by-side
    const kris = instance_create(340, 210, 'obj_mainchara');

    // Spawn Susie (slot 0, char 2) and Ralsei (slot 1, char 3) via scr_makecaterpillar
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

    // Face all party members forward (down) initially
    scr_caterpillar_facing(0);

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
