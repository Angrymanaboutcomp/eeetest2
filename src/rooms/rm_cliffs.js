/**
 * Chapter 1 Cliffs Hazard Room (`rm_cliffs` — 1:1 port of `room_dark_wobbles`).
 *
 * Sources:
 * - raw_dump/ch1/raw_dump/dark_rooms_layout.json (`room_dark_wobbles` dimensions, 3 tile layers: 777777, 960000, 1000000)
 * - raw_dump/ch1/raw_dump/rooms_meta.json (`room_dark_wobbles` gameObjects & 640x480 camera)
 * - raw_dump/ch1/raw_dump/gml/gml_Object_obj_musicer_darkcliff_Create_0.gml (`creepylandscape.ogg`, vol 0.5, pitch 0.95)
 * - raw_dump/ch1/raw_dump/gml/gml_Object_obj_battlealphaer_Create_0.gml & Draw_0.gml (depth 777777 outline tile alpha = battlealpha * 2)
 */

import { GMObject } from '../engine/Instance.js';
import { c_black, c_white } from '../engine/Renderer.js';
import {
  getRuntimeRefs,
  global,
  initDarkWorldTestParty,
  setRuntimeRefs,
} from '../gml/globals.js';
import {
  i_ex,
  instance_create,
  instance_find,
  withInstances,
} from '../gml/scripts/gml_helpers.js';
import {
  msgnext,
  msgset,
  scr_84_init_localization,
  setLangGlobals,
  setLangRenderer,
} from '../gml/scripts/scr_lang.js';
import {
  scr_caterpillar_facing,
  scr_caterpillar_stackandinterpolate,
  scr_makecaterpillar,
} from '../gml/scripts/scr_caterpillar.js';
import { registerMusicObjects } from '../gml/scripts/scr_music.js';
import { obj_dialoguer, registerDialogueObjects } from '../gml/objects/obj_dialoguer.js';
import { registerDoorObjects } from '../gml/objects/obj_door.js';
import { obj_musicer, registerMusicerObjects } from '../gml/objects/obj_musicer.js';
import { registerCityManObjects } from '../gml/objects/obj_ch2_room_city_man.js';
import { registerHazardObjects } from '../gml/objects/obj_overworldbullet.js';
import { registerTimeObjects } from '../gml/scripts/scr_save.js';

// Exact Ch1 `room_dark_wobbles` tile arrays [x, y, sourceX, sourceY] (40x40 tiles)
// Source: raw_dump/ch1/raw_dump/dark_rooms_layout.json
const CLIFFS_TILES_1000000 = [
  [-40, 320, 80, 0], [640, 320, 80, 0], [680, 320, 80, 0], [720, 320, 80, 0],
  [760, 320, 80, 0], [800, 320, 80, 0], [840, 320, 80, 0], [880, 320, 80, 0],
  [920, 320, 80, 0], [960, 320, 80, 0], [-40, 360, 80, 80], [0, 360, 80, 80],
  [40, 360, 80, 80], [80, 360, 80, 80], [120, 360, 80, 80], [160, 360, 80, 80],
  [200, 360, 80, 80], [240, 360, 80, 80], [280, 360, 80, 80], [320, 360, 80, 80],
  [360, 360, 80, 80], [400, 360, 80, 80], [440, 360, 80, 80], [480, 360, 80, 80],
  [520, 360, 80, 80], [560, 360, 80, 80], [600, 360, 80, 80], [640, 360, 80, 80],
  [880, 360, 80, 80], [680, 360, 80, 80], [720, 360, 80, 80], [760, 360, 80, 80],
  [800, 360, 80, 80], [840, 360, 80, 80], [920, 360, 80, 80], [960, 360, 80, 80],
  [320, 120, 40, 0], [360, 120, 120, 0], [360, 160, 120, 80], [320, 160, 40, 80],
  [720, 120, 40, 0], [760, 120, 120, 0], [720, 160, 40, 80], [760, 160, 120, 80],
  [920, 120, 40, 0], [960, 120, 120, 0], [960, 160, 120, 80], [920, 160, 40, 80],
  [1000, 320, 80, 0], [1040, 320, 80, 0], [1080, 320, 80, 0], [1120, 320, 80, 0],
  [1000, 360, 80, 80], [1040, 360, 80, 80], [1080, 360, 80, 80], [1120, 360, 80, 80],
  [1160, 320, 80, 0], [1200, 320, 80, 0], [1240, 320, 80, 0], [1280, 320, 80, 0],
  [1160, 360, 80, 80], [1200, 360, 80, 80], [1240, 360, 80, 80], [1280, 360, 80, 80],
  [320, 200, 40, 120], [360, 200, 120, 120], [320, 240, 40, 160], [360, 240, 120, 160],
  [720, 240, 40, 160], [760, 240, 120, 160], [720, 200, 40, 120], [920, 200, 40, 120],
  [760, 200, 120, 120], [960, 200, 120, 120], [920, 240, 40, 160], [960, 240, 120, 160],
  [0, 320, 80, 0], [40, 320, 80, 0], [80, 320, 80, 0], [120, 320, 80, 0],
  [160, 320, 80, 0], [200, 320, 80, 0], [240, 320, 80, 0], [280, 320, 80, 0],
  [320, 320, 80, 0], [360, 320, 80, 0], [400, 320, 80, 0], [440, 320, 80, 0],
  [480, 320, 80, 0], [520, 320, 80, 0], [560, 320, 80, 0], [600, 320, 80, 0],
  [0, 400, 80, 120], [40, 400, 80, 120], [80, 400, 80, 120], [120, 400, 80, 120],
  [160, 400, 80, 120], [200, 400, 80, 120], [240, 400, 80, 120], [280, 400, 80, 120],
  [320, 400, 80, 120], [360, 400, 80, 120], [400, 400, 80, 120], [440, 400, 80, 120],
  [480, 400, 80, 120], [520, 400, 80, 120], [560, 400, 80, 120], [600, 400, 80, 120],
  [640, 400, 80, 120], [680, 400, 80, 120], [720, 400, 80, 120], [760, 400, 80, 120],
  [800, 400, 80, 120], [840, 400, 80, 120], [880, 400, 80, 120], [920, 400, 80, 120],
  [960, 400, 80, 120], [1000, 400, 80, 120], [1040, 400, 80, 120], [1080, 400, 80, 120],
  [1120, 400, 80, 120], [1160, 400, 80, 120], [1200, 400, 80, 120], [1240, 400, 80, 120],
  [1280, 400, 80, 120], [0, 440, 80, 160], [40, 440, 80, 160], [80, 440, 80, 160],
  [120, 440, 80, 160], [160, 440, 80, 160], [200, 440, 80, 160], [240, 440, 80, 160],
  [280, 440, 80, 160], [320, 440, 80, 160], [360, 440, 80, 160], [400, 440, 80, 160],
  [440, 440, 80, 160], [480, 440, 80, 160], [520, 440, 80, 160], [560, 440, 80, 160],
  [600, 440, 80, 160], [640, 440, 80, 160], [680, 440, 80, 160], [720, 440, 80, 160],
  [760, 440, 80, 160], [800, 440, 80, 160], [840, 440, 80, 160], [880, 440, 80, 160],
  [920, 440, 80, 160], [960, 440, 80, 160], [1000, 440, 80, 160], [1040, 440, 80, 160],
  [1080, 440, 80, 160], [1120, 440, 80, 160], [1160, 440, 80, 160], [1200, 440, 80, 160],
  [1240, 440, 80, 160], [1280, 440, 80, 160],
];

const CLIFFS_TILES_960000 = [
  [320, 240, 0, 600], [360, 240, 0, 600],
  [720, 240, 0, 600], [760, 240, 0, 600],
  [920, 240, 0, 600], [960, 240, 0, 600],
  [320, 360, 160, 200], [720, 360, 160, 200], [920, 360, 160, 200],
];

const CLIFFS_TILES_777777 = [
  [0, 320, 40, 0], [40, 320, 40, 0], [80, 320, 40, 0], [120, 320, 40, 0],
  [160, 320, 40, 0], [200, 320, 40, 0], [240, 320, 40, 0], [280, 320, 40, 0],
  [320, 320, 40, 0], [360, 320, 40, 0], [400, 320, 40, 0], [440, 320, 40, 0],
  [480, 320, 40, 0], [520, 320, 40, 0], [560, 320, 40, 0], [600, 320, 40, 0],
  [640, 320, 40, 0], [680, 320, 40, 0], [720, 320, 40, 0], [760, 320, 40, 0],
  [800, 320, 40, 0], [840, 320, 40, 0], [880, 320, 40, 0], [920, 320, 40, 0],
  [960, 320, 40, 0], [1000, 320, 40, 0], [1040, 320, 40, 0], [1080, 320, 40, 0],
  [1120, 320, 40, 0], [1160, 320, 40, 0], [1200, 320, 40, 0], [1240, 320, 40, 0],
  [1280, 320, 40, 0], [-120, 240, 40, 80],
  [0, 400, 40, 120], [40, 400, 40, 120], [80, 400, 40, 120], [120, 400, 40, 120],
  [160, 400, 40, 120], [200, 400, 40, 120], [240, 400, 40, 120], [280, 400, 40, 120],
  [320, 400, 40, 120], [360, 400, 40, 120], [400, 400, 40, 120], [440, 400, 40, 120],
  [480, 400, 40, 120], [520, 400, 40, 120], [560, 400, 40, 120], [600, 400, 40, 120],
  [640, 400, 40, 120], [680, 400, 40, 120], [720, 400, 40, 120], [760, 400, 40, 120],
  [800, 400, 40, 120], [840, 400, 40, 120], [880, 400, 40, 120], [920, 400, 40, 120],
  [960, 400, 40, 120], [1000, 400, 40, 120], [1040, 400, 40, 120], [1080, 400, 40, 120],
  [1120, 400, 40, 120], [1160, 400, 40, 120], [1200, 400, 40, 120], [1240, 400, 40, 120],
  [1280, 400, 40, 120],
];

/**
 * Tile-layer renderer for `room_dark_wobbles` (`bg_darktiles1` / `bg_darkoutline_tiles`).
 * Depth 777777 fades in (`Math.min(1, battlealpha * 2)`) during `battlemode === 1`
 * matching `gml_Object_obj_battlealphaer_Draw_0.gml`.
 */
export class obj_cliffs_tiles extends GMObject {
  static objectName = 'obj_cliffs_tiles';

  create() {
    this.visible = true;
    this.solid = false;
    this.persistent = false;
    if (!this.spriteName) this.spriteName = 'bg_darktiles1';
    if (!Array.isArray(this.tiles)) this.tiles = [];
    this.isOutlineLayer = Boolean(this.isOutlineLayer);
  }

  draw(renderer) {
    if (!renderer || !this.tiles.length) return;

    let alpha = 1;
    if (this.isOutlineLayer) {
      const ba = this.instance_find('obj_battlealphaer', 0);
      if (ba) {
        alpha = Math.max(0, Math.min(1, (Number(ba.battlealpha) || 0) * 2));
      } else {
        const mc = this.instance_find('obj_mainchara', 0);
        alpha = mc && mc.battlemode === 1
          ? Math.max(0, Math.min(1, (Number(mc.battlealpha) || 0) * 2))
          : 0;
      }
      if (alpha <= 0) return;
    }

    const cam = getRuntimeRefs().roomManager?.camera;
    const minX = cam ? cam.x - 40 : -Infinity;
    const maxX = cam ? cam.x + cam.width + 40 : Infinity;

    for (let i = 0; i < this.tiles.length; i += 1) {
      const t = this.tiles[i];
      const tx = t[0];
      if (tx + 40 < minX || tx > maxX) continue;
      renderer.draw_sprite_part_ext(
        this.spriteName,
        0,
        t[2],
        t[3],
        40,
        40,
        tx,
        t[1],
        1,
        1,
        c_white,
        alpha,
      );
    }
  }
}

/**
 * Source: raw_dump/ch1/raw_dump/gml/gml_Object_obj_musicer_darkcliff_Create_0.gml
 */
export class obj_musicer_darkcliff extends obj_musicer {
  static objectName = 'obj_musicer_darkcliff';

  create() {
    if (!this.songName) this.songName = 'creepylandscape.ogg';
    if (this.volume === undefined) this.volume = 0.5;
    if (this.pitch === undefined) this.pitch = 0.95;
    super.create();
  }
}

export function registerCliffsObjects(instances) {
  if (!instances || typeof instances.registerObjectClass !== 'function') return;
  for (const cls of [obj_cliffs_tiles, obj_musicer_darkcliff]) {
    if (!instances.resolveClass(cls.objectName)) {
      instances.registerObjectClass(cls.objectName, cls);
    }
  }
}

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

function triggerSusieCliffsDialogue(susieInst) {
  if (!susieInst || global.interact !== 0) return;

  const talkCount = susieInst._talkCount || 0;
  susieInst._talkCount = talkCount + 1;

  global.msc = 0;
  global.fc = 1;
  global.fe = 0;
  global.typer = 30;
  global.interact = 1;

  if (talkCount % 2 === 0) {
    msgset(0, '\\E5* Hey, Kris...^1&* Those weird pillars up&there.../');
    msgnext('\\E7* Watch out when they&wobble!^1 Those bullets&actually hurt!/');
    msgnext('\\EA* Let\'s sprint past \'em&with \\cYX\\c0!/%');
  } else {
    global.fe = 2;
    msgset(0, '\\E2* What kind of creepy&place is this anyway?/');
    msgnext('\\E0* Head right whenever you&wanna go back to the&white room./%');
  }

  const dlg = instance_create(0, 0, obj_dialoguer);
  if (dlg) {
    dlg.free = 1;
    _waitForDialogueCleanup(susieInst, dlg);
  } else {
    global.interact = 0;
  }
}

function triggerRalseiCliffsDialogue(ralseiInst) {
  if (!ralseiInst || global.interact !== 0) return;

  const talkCount = ralseiInst._talkCount || 0;
  ralseiInst._talkCount = talkCount + 1;

  global.msc = 0;
  global.fc = 2;
  global.fe = 0;
  global.typer = 31;
  global.interact = 1;

  if (talkCount % 2 === 0) {
    msgset(0, '\\E3* Careful, Kris!^1&* When your \\cRSOUL\\c0 appears,&bullets can hit us!/');
    msgnext('\\E8* Look at the glowing&lines on the cliff floor&to dodge them./');
    msgnext('\\E1* And remember,^1 you can&heal in the \\cGC\\c0 menu&if we take damage!/%');
  } else {
    global.fe = 6;
    msgset(0, '\\E6* These cliffs remind me&of the very start of&our journey.../%');
  }

  const dlg = instance_create(0, 0, obj_dialoguer);
  if (dlg) {
    dlg.free = 1;
    _waitForDialogueCleanup(ralseiInst, dlg);
  } else {
    global.interact = 0;
  }
}

export const rm_cliffs = {
  name: 'rm_cliffs',
  width: 1320,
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
    // Exact Ch1 tile layers (depths 1000000, 960000, 777777)
    {
      object: 'obj_cliffs_tiles',
      x: 0,
      y: 0,
      depth: 1000000,
      props: {
        spriteName: 'bg_darktiles1',
        tiles: CLIFFS_TILES_1000000,
        isOutlineLayer: false,
      },
    },
    {
      object: 'obj_cliffs_tiles',
      x: 0,
      y: 0,
      depth: 960000,
      props: {
        spriteName: 'bg_darktiles1',
        tiles: CLIFFS_TILES_960000,
        isOutlineLayer: false,
      },
    },
    {
      object: 'obj_cliffs_tiles',
      x: 0,
      y: 0,
      depth: 777777,
      props: {
        spriteName: 'bg_darkoutline_tiles',
        tiles: CLIFFS_TILES_777777,
        isOutlineLayer: true,
      },
    },
    // Exact Ch1 corridor collision walls (obj_soliddark = 40x40)
    // Top wall: (0, 280) scale (33, 1.025641) -> y = 280..321
    { object: 'obj_soliddark', x: 0, y: 280, props: { image_xscale: 33, image_yscale: 1.025641 } },
    // Bottom wall: (0, 400) scale (33, 1) -> y = 400..440
    { object: 'obj_soliddark', x: 0, y: 400, props: { image_xscale: 33, image_yscale: 1 } },
    // Left seal wall: (-40, 280) scale (1, 4) -> seals x = 0 cleanly
    { object: 'obj_soliddark', x: -40, y: 280, props: { image_xscale: 1, image_yscale: 4 } },
    // Right exit door returning to rm_white_test (entrance = 5 -> obj_markerD, facing right)
    {
      object: 'obj_doorA_musfade',
      x: 1304,
      y: 300,
      props: {
        image_xscale: 1,
        image_yscale: 5,
        doorRoom: 'rm_white_test',
        doorEntrance: 5,
        doorFacing: 1,
      },
    },
    // Arrival marker when entering from rm_white_test (entrance = 2, facing left)
    { object: 'obj_markerB', x: 1240, y: 300 },
    // 3-Bullet Top Shooters (obj_wobblything_evil at exact Ch1 coordinates, scale 2x2)
    { object: 'obj_wobblything_evil', x: 342, y: 90, props: { image_xscale: 2, image_yscale: 2 } },
    { object: 'obj_wobblything_evil', x: 738, y: 92, props: { image_xscale: 2, image_yscale: 2 } },
    { object: 'obj_wobblything_evil', x: 940, y: 94, props: { image_xscale: 2, image_yscale: 2 } },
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
      registerCityManObjects(roomManager.instances);
      registerHazardObjects(roomManager.instances);
      registerTimeObjects(roomManager.instances);
      registerCliffsObjects(roomManager.instances);
    }
    scr_84_init_localization(global.lang || 'en');

    initDarkWorldTestParty(global);

    if (!i_ex(instance_find('obj_time', 0))) {
      instance_create(0, 0, 'obj_time');
    }

    // Restore full 3-member party [1, 2, 3]
    if (Array.isArray(global._savedParty) && global._savedParty.length >= 3) {
      global.char = [...global._savedParty];
      global._savedParty = null;
    } else if (!Array.isArray(global.char) || (global.char[1] === 0 && global.char[2] === 0)) {
      global.char = [1, 2, 3];
    }

    global.currentroom = 3;
    global.room_name = 'rm_cliffs';

    // Port of obj_musicer_darkcliff (creepylandscape.ogg, volume 0.5, pitch 0.95)
    if (!i_ex(instance_find('obj_musicer_darkcliff', 0))) {
      instance_create(0, 0, 'obj_musicer_darkcliff');
    }

    const loadedSpawn = (global._loadedSpawn && global._loadedSpawn.roomName === 'rm_cliffs')
      ? global._loadedSpawn
      : null;
    if (loadedSpawn) {
      global._loadedSpawn = null;
      global.facing = loadedSpawn.facing ?? 3;
    } else if (global.entrance === 0) {
      global.facing = 3;
    }

    const krisStartX = loadedSpawn ? loadedSpawn.x : 1240;
    const krisStartY = loadedSpawn ? loadedSpawn.y : 300;

    // Spawn Kris (obj_mainchara.create() handles entrance 2 -> obj_markerB at 1240, 300)
    const kris = instance_create(krisStartX, krisStartY, 'obj_mainchara');

    const susie = scr_makecaterpillar((kris?.x ?? krisStartX) + 16, kris?.y ?? krisStartY, 2, 0);
    if (susie) {
      susie.interactable = true;
      susie.onInteract = () => triggerSusieCliffsDialogue(susie);
    }

    const ralsei = scr_makecaterpillar((kris?.x ?? krisStartX) + 32, kris?.y ?? krisStartY, 3, 1);
    if (ralsei) {
      ralsei.interactable = true;
      ralsei.onInteract = () => triggerRalseiCliffsDialogue(ralsei);
    }

    scr_caterpillar_stackandinterpolate();
    scr_caterpillar_facing(global.facing);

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

export function createCliffsRoom() {
  return rm_cliffs;
}

export function registerCliffsRoom(roomManager) {
  if (!roomManager) return;
  if (roomManager.instances) {
    registerCliffsObjects(roomManager.instances);
  }
  roomManager.registerRoom('rm_cliffs', rm_cliffs);
}

export { triggerSusieCliffsDialogue, triggerRalseiCliffsDialogue };
