/**
 * Example Mod for the Deltarune Overworld Web Port.
 *
 * Disabled by default (`ENABLED = false`) so the engine boots directly into
 * the pure `rm_white_test` sandbox. Set `ENABLED = true` (or run
 * `initExampleMod(window.ModAPI)` in the browser console) to try it out!
 */

import { c_black } from '../engine/Renderer.js';
import { global, initDarkWorldTestParty } from '../gml/globals.js';
import { instance_create, instance_find, i_ex } from '../gml/scripts/gml_helpers.js';
import { scr_makecaterpillar, scr_caterpillar_interpolate, scr_caterpillar_facing } from '../gml/scripts/scr_caterpillar.js';

export const ENABLED = false;

export const exampleMod = {
  id: 'example-mod',
  name: 'Example Overworld Mod',
  version: '1.0.0',
  author: 'Deltarune Web Port',
  init(ModAPI) {
    initExampleMod(ModAPI);
  },
};

/**
 * Registers example items, NPCs with portrait dialogue, a SAVE point,
 * and a custom Dark World room using `ModAPI`.
 */
export function initExampleMod(ModAPI) {
  if (!ModAPI) return;

  // 1. Register and grant a custom consumable item (usable from the C-key ITEM menu)
  ModAPI.registerItem(101, {
    name: 'Star Candy',
    desc: 'A sparkling piece of candy.#Heals 60 HP to one ally.',
    heal: 60,
    value: 120,
    comment: 'Ooh, sparkly!',
  });
  ModAPI.giveItem(101);
  ModAPI.addGold(50);

  // 2. Register a custom Dark World room with boundary walls, party followers, and an exit NPC
  ModAPI.registerRoom('rm_mod_meadow', {
    width: 640,
    height: 480,
    backgroundColor: c_black,
    darkzone: true,
    camera: { x: 0, y: 0, width: 640, height: 480, clampToRoom: true },
    onEnter() {
      initDarkWorldTestParty(global);
      global.room_name = 'rm_mod_meadow';

      // Invisible boundary walls
      ModAPI.spawnSolid(0, 0, 640, 20);
      ModAPI.spawnSolid(0, 480, 640, 20);
      ModAPI.spawnSolid(-20, 0, 20, 480);
      ModAPI.spawnSolid(640, 0, 20, 480);

      // Party spawn
      const kris = instance_create(300, 230, 'obj_mainchara');
      const susie = scr_makecaterpillar(240, 214, 2, 0);
      if (susie) scr_caterpillar_interpolate(susie);
      const ralsei = scr_makecaterpillar(185, 218, 3, 1);
      if (ralsei) scr_caterpillar_interpolate(ralsei);
      scr_caterpillar_facing(0);

      if (!i_ex(instance_find('obj_darkcontroller', 0))) {
        instance_create(0, 0, 'obj_darkcontroller');
      }

      // Return portal back to rm_white_test
      ModAPI.spawnNPC(520, 220, {
        sprite: 'spr_savepoint',
        imageSpeed: 0.25,
        solid: true,
        dialogue: [
          '* Returning to \\cYrm_white_test\\c0.../%',
        ],
        dialogueOptions: {
          onComplete: () => ModAPI.gotoRoom('rm_white_test', 340, 210),
        },
      });

      if (kris && ModAPI.engine.roomManager) {
        ModAPI.engine.roomManager.camera_set_follow(kris, {
          width: 640,
          height: 480,
          clampToRoom: true,
        });
      }
    },
  });

  // 3. Spawn an interactable Starwalker NPC in the current room with portrait dialogue
  ModAPI.spawnNPC(120, 200, {
    name: 'example_starwalker',
    sprite: 'spr_npc_originalstarwalker',
    solid: true,
    dialogue: (npc) => {
      npc._talkCount = (npc._talkCount || 0) + 1;
      if (npc._talkCount === 1) {
        return [
          '* This blank white room is \\cYPissing\\c0 me off.../',
          '* I\'m the original   \\cYStarwalker\\c0./%',
        ];
      }
      return [
        '* Here, take a \\cGDark Candy\\c0 and check the \\cCC\\c0 menu./%',
      ];
    },
    onInteract: (npc) => {
      if ((npc._talkCount || 0) === 1) {
        ModAPI.giveItem('Dark Candy');
      }
    },
  });

  // 4. Spawn an animated SAVE point that heals the full party on interaction
  ModAPI.spawnNPC(480, 200, {
    name: 'example_savepoint',
    sprite: 'spr_savepoint',
    imageSpeed: 0.25,
    solid: true,
    onInteract: () => {
      ModAPI.playSound('snd_save');
      ModAPI.healParty();
    },
    dialogue: [
      '* (The power of \\cYexample_mod.js\\c0 shines within you.^1)&* (Your party HP was restored.)/',
      '* (Want to visit the custom room?^1 Look for \\cBModAPI.gotoRoom("rm_mod_meadow")\\c0.)/%',
    ],
  });
}

// To auto-register when imported standalone with ENABLED = true:
// if (ENABLED && typeof window !== 'undefined' && window.ModAPI) {
//   window.ModAPI.registerMod(exampleMod);
// }
