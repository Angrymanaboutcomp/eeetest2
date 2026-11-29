/**
 * Main Browser Bootstrap for the Deltarune Chapter 2 Overworld 1:1 Web Port.
 * Loads assets/manifest.json, initializes engine & GML subsystems, registers all
 * overworld/dialogue/Dark World menu objects, exposes `window.ModAPI` &
 * `window.__DELTARUNE__`, enters `rm_white_test`, and starts the 30 FPS GameLoop.
 */

import { loadManifest, Renderer } from './engine/Renderer.js';
import { Input } from './engine/Input.js';
import { AudioManager } from './engine/Audio.js';
import { InstanceManager } from './engine/Instance.js';
import { RoomManager } from './engine/RoomManager.js';
import { GameLoop } from './engine/GameLoop.js';

import {
  global,
  setRuntimeRefs,
  registerLangHooks,
  scr_gamestart,
} from './gml/globals.js';
import {
  loadLang,
  stringsetloc,
  scr_84_init_localization,
  setLangGlobals,
  setLangRenderer,
} from './gml/scripts/scr_lang.js';
import {
  registerDarkMenuDatabaseHooks,
  registerDarkMenuObjects,
  initItemDatabases,
} from './gml/scripts/scr_darkmenu_ui.js';

import { obj_mainchara } from './gml/objects/obj_mainchara.js';
import { obj_caterpillarchara } from './gml/objects/obj_caterpillarchara.js';
import {
  obj_solidblock,
  obj_solidall,
  obj_interactable,
  obj_interactablesolid,
} from './gml/objects/obj_solidblock.js';
import { obj_darkcontroller } from './gml/objects/obj_darkcontroller.js';
import { registerDialogueObjects } from './gml/objects/obj_dialoguer.js';

import { registerWhiteTestRoom } from './rooms/rm_white_test.js';
import { createModAPI } from './mods/ModAPI.js';
import { ENABLED as EXAMPLE_MOD_ENABLED, initExampleMod } from './mods/example_mod.js';

const PREVENT_SCROLL_KEYS = new Set([
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'Space',
  'Enter',
  'NumpadEnter',
]);

function isEditableTarget(target) {
  if (!target || typeof target !== 'object') return false;
  const tag = String(target.tagName || '').toUpperCase();
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || Boolean(target.isContentEditable);
}

export function showErrorOverlay(error, phase = 'boot') {
  const message = error instanceof Error ? `${error.name}: ${error.message}\n${error.stack || ''}` : String(error);
  console.error(`[DeltaruneWebPort:${phase}]`, error);
  if (typeof document === 'undefined') return;
  const overlay = document.getElementById('errorOverlay');
  if (overlay) {
    overlay.hidden = false;
    overlay.textContent = `[Engine Error - ${phase}]\n\n${message}`;
  }
}

function installPageInputAndAudioGuards(canvas, audio) {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  let preloadedAfterUnlock = false;
  const unlockAudio = () => {
    if (!audio) return;
    audio.unlock().then((unlocked) => {
      if (unlocked && !preloadedAfterUnlock) {
        preloadedAfterUnlock = true;
        audio.preloadAll(6).catch(() => {});
      }
    }).catch(() => {});
  };

  for (const ev of ['pointerdown', 'mousedown', 'click', 'touchstart']) {
    window.addEventListener(ev, unlockAudio, { passive: true });
  }

  if (canvas) {
    canvas.addEventListener('pointerdown', () => {
      unlockAudio();
      if (typeof canvas.focus === 'function') {
        canvas.focus({ preventScroll: true });
      }
    }, { passive: true });
  }

  window.addEventListener('keydown', (e) => {
    unlockAudio();
    if (isEditableTarget(e.target)) return;
    if (PREVENT_SCROLL_KEYS.has(e.code)) {
      e.preventDefault();
    }
  });

  if (canvas && typeof canvas.focus === 'function') {
    canvas.focus({ preventScroll: true });
  }
}

export async function bootstrap() {
  const canvas = typeof document !== 'undefined' ? document.getElementById('gameCanvas') : null;
  if (!canvas) {
    throw new Error('Could not find #gameCanvas element in document.');
  }

  const manifestData = await loadManifest('./assets/manifest.json');
  const manifest = manifestData.manifest;

  const renderer = new Renderer(canvas, manifestData);
  const input = new Input(window);
  const audio = new AudioManager(manifest, { manifestUrl: './assets/manifest.json' });

  const engine = {
    manifest,
    renderer,
    input,
    audio,
    instances: null,
    roomManager: null,
    gameLoop: null,
    globals: global,
  };

  const instances = new InstanceManager({ manifest, engine });
  engine.instances = instances;

  const roomManager = new RoomManager({
    instances,
    renderer,
    audio,
    input,
    engine,
  });
  engine.roomManager = roomManager;

  const gameLoop = new GameLoop({
    renderer,
    input,
    instances,
    roomManager,
    audio,
    manifest,
    onError: (err, phase) => showErrorOverlay(err, phase),
    pauseOnError: true,
  });
  engine.gameLoop = gameLoop;
  roomManager.gameLoop = gameLoop;

  // Bind runtime references and localization/database hooks
  setRuntimeRefs(engine);
  registerLangHooks({ stringsetloc, scr_84_init_localization });
  setLangGlobals(global);
  setLangRenderer(renderer);
  registerDarkMenuDatabaseHooks(global);

  // Register all GML object classes on InstanceManager
  instances.registerObjects({
    obj_mainchara,
    obj_caterpillarchara,
    obj_solidblock,
    obj_solidall,
    obj_interactable,
    obj_interactablesolid,
    obj_darkcontroller,
  });
  registerDialogueObjects(instances);
  registerDarkMenuObjects(instances);

  // Load English localization, initialize Ch2 globals & item/equip/spell tables
  await loadLang('en', { global, manifest });
  scr_gamestart();
  initItemDatabases();

  // Register rooms
  registerWhiteTestRoom(roomManager);

  // Initialize ModAPI & expose global inspection handles
  const modAPI = createModAPI(engine);
  window.ModAPI = modAPI;
  window.__DELTARUNE__ = {
    engine,
    globals: global,
    rooms: roomManager,
    instances,
    renderer,
    input,
    audio,
    gameLoop,
    manifest,
    ModAPI: modAPI,
  };

  // Unlock audio on any page interaction and prevent Enter/Arrows/Space scrolling
  installPageInputAndAudioGuards(canvas, audio);

  // Enter the starting sandbox room and start the 30 FPS GameLoop
  roomManager.room_goto('rm_white_test');
  if (EXAMPLE_MOD_ENABLED) {
    initExampleMod(modAPI);
  }
  gameLoop.start();

  return window.__DELTARUNE__;
}

if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  const startBoot = () => {
    bootstrap().catch((err) => showErrorOverlay(err, 'bootstrap'));
  };

  if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', startBoot, { once: true });
  } else {
    startBoot();
  }
}
