/**
 * Deltarune Chapter 2 Man Behind the Tree room controller (`obj_ch2_room_city_man`)
 * and `obj_soliddark` solid collider.
 * 1:1 port of:
 * - gml_Object_obj_ch2_room_city_man_Create_0.gml
 * - obj_soliddark (child of obj_solidblock with spr_soliddark)
 */

import { GMObject } from '../../engine/Instance.js';
import { global } from '../globals.js';
import { i_ex, instance_find, withInstances } from '../scripts/gml_helpers.js';
import {
  getMusicTrackName,
  mus_loop_ext,
  snd_free_all,
  snd_init,
  snd_is_playing,
} from '../scripts/scr_music.js';
import { obj_solidblock } from './obj_solidblock.js';

export class obj_soliddark extends obj_solidblock {
  static objectName = 'obj_soliddark';

  create() {
    super.create();
    this.solid = true;
    this.visible = false;
    this.sprite_index = 'spr_soliddark';
  }
}

export class obj_ch2_room_city_man extends GMObject {
  static objectName = 'obj_ch2_room_city_man';

  create() {
    this.visible = false;
    this.solid = false;
    this.persistent = false;

    // Advance flag[917] to 2 on entry without resetting 3 (post-Egg/No) on re-visit
    if ((global.flag[917] ?? 0) < 2) {
      global.flag[917] = 2;
    }

    // Save multi-member party before isolating Kris solo in the Man Behind the Tree room
    if (Array.isArray(global.char) && (global.char[1] !== 0 || global.char[2] !== 0)) {
      global._savedParty = [...global.char];
    }
    global.char = [1, 0, 0];

    // Destroy all caterpillar followers (Susie and Ralsei are not present here)
    if (i_ex('obj_caterpillarchara')) {
      withInstances('obj_caterpillarchara', (inst) => {
        inst.instance_destroy();
      });
    }
    const mc = instance_find('obj_mainchara', 0);
    global.cinstance = [null, null, null];
    global.charinstance = [mc || null, null, null];

    withInstances('obj_darkcontroller', (dc) => {
      if (typeof dc._syncPartyRoster === 'function') {
        dc._syncPartyRoster();
      }
    });

    // Switch music cleanly to man.ogg
    const currentSongName =
      getMusicTrackName(global.currentsong?.[0]) ||
      getMusicTrackName(global.currentsong?.[1]);
    if (!snd_is_playing(global.currentsong?.[1]) || currentSongName !== 'man.ogg') {
      snd_free_all();
      global.currentsong[0] = snd_init('man.ogg');
      global.currentsong[1] = mus_loop_ext(global.currentsong[0], 1, 1);
    }
  }
}

export function registerCityManObjects(instances) {
  if (!instances || typeof instances.registerObjectClass !== 'function') return;
  for (const cls of [obj_soliddark, obj_ch2_room_city_man]) {
    if (!instances.resolveClass(cls.objectName)) {
      instances.registerObjectClass(cls.objectName, cls);
    }
  }
}
