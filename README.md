# DELTARUNE Overworld — 1:1 Web Port

A pure JavaScript (ES Modules + HTML5 Canvas + Web Audio API) 1:1 web port of the **Deltarune Chapter 2** overworld, party caterpillar, dialogue box/typewriter/portrait system, and Dark World menu, powered by assets and GML logic extracted directly from Chapter 2 `data.win` via UndertaleModTool.

The starting sandbox room is `rm_white_test` — a clean 640×480 `#FFFFFF` Dark World test room with solid screen-edge boundaries, Kris, Susie, Ralsei, full Ch2 test inventory/equipment, Z-interactable party dialogues, and the C-key Dark World menu.

---

## Running Locally

From `deltarune-web-port/`:

```bash
npm run dev
```

This starts a zero-dependency Node static HTTP server on `http://localhost:3000` (set `PORT=8080 npm run dev` to change the port). Open the URL in any modern browser and click or press a key to unlock Web Audio.

---

## Controls

| Action | Keys |
| :--- | :--- |
| **Move** | `Arrow Keys` |
| **Confirm / Interact** | `Z` / `Enter` |
| **Cancel / Run / Skip Text** | `X` / `Shift` |
| **Dark World Menu** | `C` / `Ctrl` |

---

## Re-Extracting Assets & Rebuilding the Manifest

Assets under `assets/` and decompiled dumps under `raw_dump/` are already extracted and indexed in `assets/manifest.json`. To re-extract from your local Deltarune Chapter 2 `data.win`:

1. Run the UndertaleModTool CLI script `tools/extract.csx` against `data.win`:
   ```powershell
   UndertaleModCli.exe load "path\to\chapter2_windows\data.win" -s tools\extract.csx < nul
   ```
   Optional environment variables supported by `tools/extract.csx`:
   - `DELTARUNE_OUT_DIR`: target root directory (defaults to parent of `tools/`)
   - `EXTRACT_MODE`: `all` (default), `meta`, `gml`, `fonts`, `sounds`, `sprites`, `lang`, or `assets`
2. Rebuild and verify `assets/manifest.json`:
   ```bash
   npm run manifest
   # or: node tools/build_manifest.mjs
   ```

---

## Folder Structure

```text
deltarune-web-port/
├── index.html                  # Centered 640x480 canvas shell & error overlay
├── styles.css                  # Pixel-art canvas styling & controls footer
├── package.json                # Zero-dependency dev server & manifest scripts
├── README.md
├── assets/
│   ├── manifest.json           # Verified index of sprites, fonts, sounds, objects, lang
│   ├── sprites/                # Extracted PNG sprite frames
│   ├── fonts/                  # Extracted bitmap font sheets (fnt_main, fnt_mainbig, etc.)
│   ├── audio/                  # Extracted WAV/OGG sound effects
│   └── lang/                   # lang_en.json & lang_ja.json localization tables
├── raw_dump/
│   ├── gml/                    # Decompiled Ch2 GML scripts & object events
│   └── *_meta.json             # Extracted sprite, font, sound, object, and room metadata
├── tools/
│   ├── extract.csx             # UndertaleModCli extraction script for Ch2 data.win
│   └── build_manifest.mjs      # Zero-dep manifest builder & asset verifier
└── src/
    ├── main.js                 # Browser entrypoint, runtime bootstrap, ModAPI setup
    ├── engine/
    │   ├── Audio.js            # Web Audio API snd_* manager & autoplay unlock
    │   ├── GameLoop.js         # Fixed 30 FPS GM2 step/alarm/draw/GUI loop
    │   ├── Input.js            # Keyboard & remappable input state latcher
    │   ├── Instance.js         # GMObject base class, AABB collisions & InstanceManager
    │   ├── Renderer.js         # Pixel-accurate Canvas 2D renderer & bitmap fonts
    │   └── RoomManager.js      # Room transitions, persistence & camera tracking
    ├── gml/
    │   ├── globals.js          # Ch2 global.* state, scr_gamestart & runtime hooks
    │   ├── objects/
    │   │   ├── obj_mainchara.js        # Player movement, running, sliding & Z-interact
    │   │   ├── obj_caterpillarchara.js # Party follower trail & blush easter egg
    │   │   ├── obj_solidblock.js       # Solids & interactable triggers
    │   │   ├── obj_dialoguer.js        # Dialogue box controller & d_make
    │   │   ├── obj_writer.js           # Typewriter text codes, pauses & choicers
    │   │   ├── obj_face.js             # Character portrait & mouth animation
    │   │   └── obj_darkcontroller.js   # Dark World C-key menu (ITEM/EQUIP/POWER/CONFIG)
    │   └── scripts/
    │       ├── gml_helpers.js          # Camera, instance, math, string & draw wrappers
    │       ├── scr_controls.js         # Button/direction polling & ASCII key names
    │       ├── scr_caterpillar.js      # Party follower creation & interpolation
    │       ├── scr_lang.js             # Localization loader, msgset* & stringset*
    │       ├── scr_texttype.js         # Dialogue typers, voices, darkbox & face helpers
    │       ├── scr_darkmenu_ui.js      # Charbox, darkbox, item icons & DB init hooks
    │       ├── scr_iteminfo.js         # Ch2 consumable items, healing & item use
    │       ├── scr_keyiteminfo.js      # Ch2 key items
    │       ├── scr_weaponinfo.js       # Ch2 weapons
    │       ├── scr_armorinfo.js        # Ch2 armors
    │       └── scr_spellinfo.js        # Ch2 spells & overworld Heal Prayer
    ├── rooms/
    │   └── rm_white_test.js    # Default blank white Dark World test room
    └── mods/
        ├── ModAPI.js           # Public runtime & modding API (`window.ModAPI`)
        └── example_mod.js      # Disabled-by-default example mod
```

---

## Modding with `window.ModAPI`

`src/main.js` attaches `ModAPI` to `window.ModAPI` (and engine internals to `window.__DELTARUNE__`). You can run `ModAPI` commands directly in the browser DevTools console or build standalone mod modules (see `src/mods/example_mod.js`).

### Dialogue

Supports single strings or arrays of pages, speaker presets, portrait expressions (`expr`/`fe`), box placement (`side`: `0`/`'top'` or `1`/`'bottom'`), custom voice sounds (`sound`), and Deltarune writer codes (`&`, `^1`–`^9`, `\E0`–`\EA`, `\cY`/`\cR`/`\cG`/`\cB`/`\c0`, `/`, `%`, `/%`):

```js
ModAPI.dialogue(
  [
    '* Hey!^1 Check out this \\cYhighlighted\\c0 text!/',
    '\\E2* Wait...^1 did you press \\cRC\\c0 to check your items?/%',
  ],
  { speaker: 'susie', expr: 0, side: 'bottom' }
);
```

### Items, Equipment, Gold & Party

```js
// Grant items by ID or name
ModAPI.giveItem('Dark Candy');
ModAPI.giveItem(16); // CD Bagel
ModAPI.giveKeyItem('ShadowCrystal');
ModAPI.giveWeapon('MechaSaber');
ModAPI.giveArmor('Dealmaker');
ModAPI.removeItem('Manual');

// Gold, healing & party roster (1=Kris, 2=Susie, 3=Ralsei, 4=Noelle)
ModAPI.addGold(250);
ModAPI.healParty(50);     // or ModAPI.healParty() for full heal
ModAPI.setParty([1, 2, 4]);
ModAPI.playSound('snd_power', 1.0, 1.0);
```

### Spawning NPCs, Solids & Custom Rooms

```js
// Invisible solid wall (x, y, width, height)
ModAPI.spawnSolid(200, 100, 80, 20);

// Solid interactable NPC with sprite and portrait dialogue
ModAPI.spawnNPC(160, 220, {
  sprite: 'spr_npc_originalstarwalker',
  solid: true,
  dialogue: ['* I am the original   \\cYStarwalker\\c0./%'],
});

// Custom item usable in the Dark World C-menu
ModAPI.registerItem(101, {
  name: 'Star Candy',
  desc: 'A sparkling piece of candy.#Heals 60 HP.',
  heal: 60,
  value: 120,
});
ModAPI.giveItem(101);

// Custom room + transition
ModAPI.registerRoom('rm_custom', {
  width: 640,
  height: 480,
  backgroundColor: 0x000000,
  camera: { x: 0, y: 0, width: 640, height: 480, clampToRoom: true },
  onEnter() {
    // Spawn Kris, walls, NPCs, and obj_darkcontroller
  },
});
ModAPI.gotoRoom('rm_custom', 320, 240);
```

### Enabling the Example Mod

Open `src/mods/example_mod.js` and change `export const ENABLED = false;` to `true`, or run `initExampleMod(window.ModAPI)` in DevTools.
