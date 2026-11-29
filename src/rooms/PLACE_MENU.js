/**
 * Chapter 2 `PLACE_MENU` Room (Save File Select & Name Entry).
 * 1:1 with `raw_dump/rooms_meta.json` (`viewWidth: 320, viewHeight: 240`, scaled 2x -> 640x480).
 */

import { c_black } from '../engine/Renderer.js';
import { global, setRuntimeRefs } from '../gml/globals.js';
import {
  setLangGlobals,
  setLangRenderer,
  scr_84_init_localization,
} from '../gml/scripts/scr_lang.js';
import { registerMusicObjects } from '../gml/scripts/scr_music.js';
import { registerDialogueObjects } from '../gml/objects/obj_dialoguer.js';
import { registerDoorObjects } from '../gml/objects/obj_door.js';
import { DEVICE_OBACK_4 } from '../gml/objects/DEVICE_OBACK_4.js';
import { DEVICE_CHOICE } from '../gml/objects/DEVICE_CHOICE.js';
import { DEVICE_NAMER } from '../gml/objects/DEVICE_NAMER.js';
import { DEVICE_MENU, obj_fadein } from '../gml/objects/DEVICE_MENU.js';

export const PLACE_MENU = {
  name: 'PLACE_MENU',
  width: 320,
  height: 240,
  backgroundColor: c_black,
  drawBackgroundColor: true,
  camera: {
    x: 0,
    y: 0,
    width: 320,
    height: 240,
    clampToRoom: true,
  },
  instances: [],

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
      roomManager.instances.registerObjects({
        DEVICE_OBACK_4,
        DEVICE_CHOICE,
        DEVICE_NAMER,
        DEVICE_MENU,
        obj_fadein,
      });
      registerDialogueObjects(roomManager.instances);
      registerMusicObjects(roomManager.instances);
      registerDoorObjects(roomManager.instances);
    }

    scr_84_init_localization(global.lang || 'en');

    global.darkzone = 0;
    global.interact = 0;
    global.room_name = 'PLACE_MENU';
    global.currentroom = 20000;

    if (roomManager?.instances && !roomManager.instances.instance_exists('DEVICE_MENU')) {
      roomManager.instances.instance_create(0, 0, DEVICE_MENU);
    }
  },
};

export function registerPlaceMenuRoom(roomManager) {
  if (!roomManager) return;
  roomManager.registerRoom('PLACE_MENU', PLACE_MENU);
}

export default PLACE_MENU;
