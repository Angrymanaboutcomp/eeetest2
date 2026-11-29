/**
 * Blank black Dark World test room (`rm_black_test`).
 * - Pure #000000 background, 640x480 Dark World coordinate space (2x party sprites, 640x480 UI).
 * - Positioned directly to the right of `rm_white_test`:
 *   Invisible `obj_solidblock` walls on top, bottom, and right edges; left edge is open with
 *   an `obj_doorB_musfade` trigger returning to `rm_white_test` (`entrance = 2`, facing left).
 * - Plays `basement.ogg` via `obj_musicer`.
 * - Preserves party HP, inventory, equipment, and stats from `rm_white_test`.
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
  scr_caterpillar_stackandinterpolate,
  scr_caterpillar_facing,
} from '../gml/scripts/scr_caterpillar.js';
import { registerMusicObjects } from '../gml/scripts/scr_music.js';
import { obj_dialoguer, registerDialogueObjects } from '../gml/objects/obj_dialoguer.js';
import { registerDoorObjects } from '../gml/objects/obj_door.js';
import { registerMusicerObjects } from '../gml/objects/obj_musicer.js';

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

function triggerSusieBlackRoomDialogue(susieInst) {
  if (!susieInst || global.interact !== 0) return;

  const talkCount = susieInst._talkCount || 0;
  susieInst._talkCount = talkCount + 1;

  global.msc = 0;
  global.fc = 1; // Susie
  global.fe = 0;
  global.typer = 30;
  global.interact = 1;

  if (talkCount % 2 === 0) {
    msgset(0, '* Whoa...^1 now everything&is pitch black!?/');
    msgnext('\\E2* Wait, can you hear&that creepy music...?/');
    msgnext('\\E6* Walk left to head back&to the white room./%');
  } else {
    global.fe = 5;
    msgset(0, '\\E5* Hey, did our HP and&items stay the same?/');
    msgnext("\\EA* Sweet!^1 Let's keep&testing!/%");
  }

  const dlg = instance_create(0, 0, obj_dialoguer);
  if (dlg) {
    dlg.free = 1;
    _waitForDialogueCleanup(susieInst, dlg);
  } else {
    global.interact = 0;
  }
}

function triggerRalseiBlackRoomDialogue(ralseiInst) {
  if (!ralseiInst || global.interact !== 0) return;

  const talkCount = ralseiInst._talkCount || 0;
  ralseiInst._talkCount = talkCount + 1;

  global.msc = 0;
  global.fc = 2; // Ralsei
  global.fe = 0;
  global.typer = 31;
  global.interact = 1;

  if (talkCount % 2 === 0) {
    msgset(0, '* Oh my!^1 This must be the&\\cBBlack Test Room\\c0!/');
    msgnext('\\E8* The music faded in&smoothly when we crossed&the doorway./');
    msgnext('\\E1* Head back left whenever&you want to return!/%');
  } else {
    global.fe = 6;
    msgset(0, "\\E6* Even in the dark,^1 I'm&glad we're all together!/%");
  }

  const dlg = instance_create(0, 0, obj_dialoguer);
  if (dlg) {
    dlg.free = 1;
    _waitForDialogueCleanup(ralseiInst, dlg);
  } else {
    global.interact = 0;
  }
}

export const rm_black_test = {
  name: 'rm_black_test',
  width: 640,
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
  // Invisible solid walls on top, bottom, right; left edge is open back to rm_white_test
  instances: [
    // Top edge wall (y = 0..50)
    { object: 'obj_solidblock', x: 0, y: 0, props: { image_xscale: 32, image_yscale: 2.5 } },
    // Bottom edge wall (y = 480..500)
    { object: 'obj_solidblock', x: 0, y: 480, props: { image_xscale: 32, image_yscale: 1 } },
    // Right edge wall (x = 640..660)
    { object: 'obj_solidblock', x: 640, y: 0, props: { image_xscale: 1, image_yscale: 24 } },
    // Left doorway returning to rm_white_test (entrance = 2, facing left)
    {
      object: 'obj_doorB_musfade',
      x: -4,
      y: 0,
      props: {
        image_xscale: 1,
        image_yscale: 24,
        doorRoom: 'rm_white_test',
        doorEntrance: 2,
        doorFacing: 3,
      },
    },
    // Entrance marker when arriving from rm_white_test (entrance = 1)
    { object: 'obj_markerA', x: 40, y: 220 },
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
    }
    scr_84_init_localization(global.lang || 'en');

    // Only initializes if boot skipped rm_white_test; preserves party HP/inventory otherwise
    initDarkWorldTestParty(global);
    global.currentroom = 1;
    global.room_name = 'rm_black_test';

    // Spawn room music controller (plays basement.ogg)
    if (!i_ex(instance_find('obj_musicer', 0))) {
      instance_create(0, 0, 'obj_musicer', {
        songName: 'basement.ogg',
        volume: 1,
        pitch: 1,
      });
    }

    if (global.entrance === 0) {
      global.facing = 1;
    }

    // Spawn Kris (obj_mainchara.create() handles global.entrance === 1 -> obj_markerA)
    const kris = instance_create(40, 220, 'obj_mainchara');

    // Stack Susie and Ralsei cleanly at the doorway behind Kris
    const susie = scr_makecaterpillar(kris.x - 6, kris.y - 16, 2, 0);
    if (susie) {
      susie.interactable = true;
      susie.onInteract = () => triggerSusieBlackRoomDialogue(susie);
    }

    const ralsei = scr_makecaterpillar(kris.x - 2, kris.y - 12, 3, 1);
    if (ralsei) {
      ralsei.interactable = true;
      ralsei.onInteract = () => triggerRalseiBlackRoomDialogue(ralsei);
    }

    scr_caterpillar_stackandinterpolate();
    scr_caterpillar_facing(global.facing);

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

export function createBlackTestRoom() {
  return rm_black_test;
}

export function registerBlackTestRoom(roomManager) {
  if (!roomManager) return;
  roomManager.registerRoom('rm_black_test', rm_black_test);
}

export { triggerSusieBlackRoomDialogue, triggerRalseiBlackRoomDialogue };
