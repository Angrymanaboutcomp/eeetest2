/**
 * Deltarune Chapter 2 per-room music controller objects.
 * 1:1 port of:
 * - obj_musicer (base controller)
 * - gml_Object_obj_musicer_darkcastle_Create_0.gml
 * - gml_Object_obj_musicer_field_Create_0.gml
 * - gml_Object_obj_musicer_town_Create_0.gml
 */

import { GMObject } from '../../engine/Instance.js';
import { global, getRuntimeRefs } from '../globals.js';
import {
  getMusicTrackName,
  mus_loop_ext,
  registerMusicObjects,
  snd_free_all,
  snd_init,
  snd_is_playing,
} from '../scripts/scr_music.js';

export class obj_musicer extends GMObject {
  static objectName = 'obj_musicer';

  create() {
    this.visible = false;
    this.solid = false;
    this.persistent = false;
    if (this.songName === undefined) this.songName = '';
    if (this.volume === undefined) this.volume = 1;
    if (this.pitch === undefined) this.pitch = 1;
    this._played = false;

    this.ensureRoomMusic();
  }

  ensureRoomMusic() {
    const targetSong = getMusicTrackName(this.songName);
    if (!targetSong) return;

    registerMusicObjects(this._manager || getRuntimeRefs().instances);

    const currentSong =
      getMusicTrackName(global.currentsong?.[0]) ||
      getMusicTrackName(global.currentsong?.[1]);
    const isPlaying = snd_is_playing(global.currentsong?.[1]);

    if (!isPlaying || currentSong !== targetSong) {
      if (isPlaying) {
        snd_free_all();
      }
      global.currentsong[0] = snd_init(targetSong);
      global.currentsong[1] = mus_loop_ext(
        global.currentsong[0],
        Number(this.volume ?? 1),
        Number(this.pitch ?? 1),
      );
    }
    this._played = true;
  }
}

export class obj_musicer_darkcastle extends obj_musicer {
  static objectName = 'obj_musicer_darkcastle';

  create() {
    let song = 'castletown.ogg';
    if (global.chapter <= 1) {
      song = (global.plot ?? 0) <= 30 ? 'creepydoor.ogg' : 'castletown_empty.ogg';
    } else if (global.chapter === 2) {
      if (global.plot === 8) {
        song = 'castletown_empty.ogg';
      } else if ((global.plot ?? 0) >= 200 && typeof global.tempflag?.[11] === 'string') {
        song = global.tempflag[11];
      } else {
        song = 'castletown.ogg';
      }
    }
    if (!this.songName) this.songName = song;
    if (this.volume === undefined) this.volume = 1;
    if (this.pitch === undefined) this.pitch = 1;
    super.create();
  }
}

export class obj_musicer_field extends obj_musicer {
  static objectName = 'obj_musicer_field';

  create() {
    global.flag[31] = 1;
    if (!this.songName) this.songName = 'field_of_hopes.ogg';
    if (this.volume === undefined) this.volume = 0.7;
    if (this.pitch === undefined) this.pitch = 1;
    super.create();
  }
}

export class obj_musicer_town extends obj_musicer {
  static objectName = 'obj_musicer_town';

  create() {
    if (!this.songName) {
      if (global.chapter === 2 && (global.plot ?? 0) >= 17 && (global.plot ?? 0) <= 25) {
        this.songName = 'honksong.ogg';
      } else {
        this.songName = 'town.ogg';
      }
    }
    if (this.volume === undefined) {
      this.volume = global.chapter === 1 ? 0.8 : 1;
    }
    if (this.pitch === undefined) this.pitch = 0.97;
    super.create();
  }
}

export function registerMusicerObjects(instances) {
  if (!instances || typeof instances.registerObjectClass !== 'function') return;
  const classes = [
    obj_musicer,
    obj_musicer_darkcastle,
    obj_musicer_field,
    obj_musicer_town,
  ];
  for (const cls of classes) {
    if (!instances.resolveClass(cls.objectName)) {
      instances.registerObjectClass(cls.objectName, cls);
    }
  }
}
