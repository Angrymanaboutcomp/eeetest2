/**
 * Game Over Choice & Defeat Screen Room (`PLACE_FAILURE`).
 * 1:1 with `raw_dump/rooms_meta.json` (`viewWidth: 320, viewHeight: 240`, scaled 2x -> 640x480)
 * and `DEVICE_FAILURE` (`(288, 160)`).
 */

import { c_black } from '../engine/Renderer.js';
import { global, setRuntimeRefs } from '../gml/globals.js';
import {
  scr_84_init_localization,
  setLangGlobals,
  setLangRenderer,
} from '../gml/scripts/scr_lang.js';
import { registerMusicObjects } from '../gml/scripts/scr_music.js';
import { registerFailureObjects } from '../gml/objects/DEVICE_FAILURE.js';

export const PLACE_FAILURE = {
  name: 'PLACE_FAILURE',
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
  instances: [
    { object: 'DEVICE_FAILURE', x: 288, y: 160 },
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
      registerFailureObjects(roomManager.instances);
      registerMusicObjects(roomManager.instances);
    }

    scr_84_init_localization(global.lang || 'en');

    global.darkzone = 0;
    global.room_name = 'PLACE_FAILURE';

    if (roomManager?.instances && !roomManager.instances.instance_exists('DEVICE_FAILURE')) {
      roomManager.instances.instance_create(288, 160, 'DEVICE_FAILURE');
    }
  },
};

export function createPlaceFailureRoom() {
  return PLACE_FAILURE;
}

export function registerPlaceFailureRoom(roomManager) {
  if (!roomManager) return;
  if (roomManager.instances) {
    registerFailureObjects(roomManager.instances);
  }
  roomManager.registerRoom('PLACE_FAILURE', PLACE_FAILURE);
}

export default PLACE_FAILURE;
