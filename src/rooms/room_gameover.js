/**
 * Game Over Shatter Room (`room_gameover`).
 * 1:1 with `raw_dump/rooms_meta.json` (`640x480`, views disabled -> 1:1 640x480 screen coordinates)
 * and `obj_gameover_init` (`(320, 224)`).
 */

import { c_black } from '../engine/Renderer.js';
import { global, setRuntimeRefs } from '../gml/globals.js';
import { setLangGlobals, setLangRenderer } from '../gml/scripts/scr_lang.js';
import { registerMusicObjects } from '../gml/scripts/scr_music.js';
import { registerGameOverObjects } from '../gml/objects/obj_gameover_init.js';

export const room_gameover = {
  name: 'room_gameover',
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
  instances: [
    { object: 'obj_gameover_init', x: 320, y: 224 },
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
      registerGameOverObjects(roomManager.instances);
      registerMusicObjects(roomManager.instances);
      // Clear any leftover persistent transition fade from a mid-door death
      roomManager.instances.withInstances('obj_persistentfadein', (inst) => {
        inst.instance_destroy();
      });
    }

    global.room_name = 'room_gameover';
    global.interact = 0;

    if (roomManager?.instances && !roomManager.instances.instance_exists('obj_gameover_init')) {
      roomManager.instances.instance_create(320, 224, 'obj_gameover_init');
    }
  },
};

export function createGameOverRoom() {
  return room_gameover;
}

export function registerGameOverRoom(roomManager) {
  if (!roomManager) return;
  if (roomManager.instances) {
    registerGameOverObjects(roomManager.instances);
  }
  roomManager.registerRoom('room_gameover', room_gameover);
}

export default room_gameover;
