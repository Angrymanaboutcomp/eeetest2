/**
 * Main Browser Bootstrap for the Deltarune Chapter 2 Overworld 1:1 Web Port.
 * - Immediately loads assets/boot_dog.json and renders the animated Annoying Dog
 *   loading screen with a smooth 0% -> 100% progress bar on #gameCanvas.
 * - Preloads sprites, fonts, localization, and initial room music.
 * - Displays "CLICK TO START" once 100% ready, unlocking Web Audio cleanly on click,
 *   entering rm_white_test (with rm_black_test & door/music objects registered),
 *   and starting the 30 FPS GameLoop.
 */

import {
  loadManifest,
  loadImage,
  resolveAssetUrl,
  drawBootScreen,
  Renderer,
} from './engine/Renderer.js';
import { Input } from './engine/Input.js';
import { AudioManager } from './engine/Audio.js';
import { InstanceManager } from './engine/Instance.js';
import { RoomManager } from './engine/RoomManager.js';
import { GameLoop } from './engine/GameLoop.js';
import {
  ENGINE_SETTINGS,
  getEngineSettings,
  setEngineSetting,
  resetEngineSettings,
} from './engine/EngineConfig.js';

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
import { registerMusicObjects } from './gml/scripts/scr_music.js';
import { scr_text } from './gml/scripts/scr_text.js';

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
import { registerDoorObjects } from './gml/objects/obj_door.js';
import { registerMusicerObjects } from './gml/objects/obj_musicer.js';
import { registerBlocktreeObjects } from './gml/objects/obj_blocktree_bg.js';
import { registerCityManObjects } from './gml/objects/obj_ch2_room_city_man.js';
import { registerHazardObjects } from './gml/objects/obj_overworldbullet.js';
import { registerSaveObjects } from './gml/objects/obj_savepoint.js';
import { registerTimeObjects, obj_time, scr_tempsave } from './gml/scripts/scr_save.js';
import { DEVICE_OBACK_4 } from './gml/objects/DEVICE_OBACK_4.js';
import { DEVICE_CHOICE } from './gml/objects/DEVICE_CHOICE.js';
import { DEVICE_NAMER } from './gml/objects/DEVICE_NAMER.js';
import { DEVICE_MENU, obj_fadein } from './gml/objects/DEVICE_MENU.js';
import { registerGameOverObjects } from './gml/objects/obj_gameover_init.js';
import { registerFailureObjects } from './gml/objects/DEVICE_FAILURE.js';
import { registerCutsceneObjects } from './gml/scripts/scr_cutscene.js';
import { registerCutsceneTesterObjects } from './gml/objects/obj_cutscene_tester_objs.js';

import { registerPlaceMenuRoom } from './rooms/PLACE_MENU.js';
import { registerWhiteTestRoom } from './rooms/rm_white_test.js';
import { registerBlackTestRoom } from './rooms/rm_black_test.js';
import { registerManTreeRoom } from './rooms/rm_man_tree.js';
import { registerCliffsRoom } from './rooms/rm_cliffs.js';
import { registerCutsceneTesterRoom } from './rooms/rm_cutscene_tester.js';
import { registerGameOverRoom } from './rooms/room_gameover.js';
import { registerPlaceFailureRoom } from './rooms/PLACE_FAILURE.js';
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

function installScrollKeyGuards() {
  if (typeof window === 'undefined') return;
  window.addEventListener('keydown', (e) => {
    if (isEditableTarget(e.target)) return;
    if (PREVENT_SCROLL_KEYS.has(e.code)) {
      e.preventDefault();
    }
  });
}

function installPageInputAndAudioGuards(canvas, audio) {
  if (typeof window === 'undefined') return;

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

  for (const ev of ['pointerdown', 'mousedown', 'click', 'touchstart', 'keydown']) {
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
}

async function loadBootDogAssets(bootDogUrl = './assets/boot_dog.json') {
  const imageMap = new Map();
  try {
    const res = await fetch(bootDogUrl);
    if (!res.ok) return { meta: null, images: [], imageMap };
    const meta = await res.json();
    const frameList = Array.isArray(meta?.frames) ? meta.frames : [];
    const loaded = await Promise.all(
      frameList.map(async (frame) => {
        const rawPath = typeof frame === 'string'
          ? frame
          : (frame?.url || frame?.file || frame?.path || frame?.src || '');
        const resolved = resolveAssetUrl(rawPath, bootDogUrl);
        if (!resolved) return null;
        const img = await loadImage(resolved);
        if (img) {
          imageMap.set(resolved, img);
        }
        return img;
      }),
    );
    return {
      meta,
      images: loaded.filter(Boolean),
      imageMap,
    };
  } catch {
    return { meta: null, images: [], imageMap };
  }
}

export async function bootstrap(options = {}) {
  const canvas = typeof document !== 'undefined' ? document.getElementById('gameCanvas') : null;
  if (!canvas) {
    throw new Error('Could not find #gameCanvas element in document.');
  }

  installScrollKeyGuards();

  const renderer = new Renderer(canvas);
  const bootState = {
    dogMeta: null,
    dogImages: [],
    dogScale: 4,
    frameIndex: 0,
    targetProgress: 0,
    displayProgress: 0,
    statusText: 'LOADING...',
    ready: false,
    started: false,
    timeMs: 0,
  };

  let bootRafId = null;
  let bootStartTime = typeof performance !== 'undefined' ? performance.now() : Date.now();
  let lastFrameTime = bootStartTime;

  const stopBootRenderLoop = () => {
    if (bootRafId !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(bootRafId);
      bootRafId = null;
    }
  };

  const renderBootFrame = (now) => {
    if (bootState.started) return;
    const dt = Math.max(0, Math.min(100, now - lastFrameTime));
    lastFrameTime = now;
    bootState.timeMs = now - bootStartTime;

    // Advance Annoying Dog animation at its exact 30 FPS / playbackSpeed rate
    const pbSpeed = Number(bootState.dogMeta?.playbackSpeed) || 10;
    const pbType = bootState.dogMeta?.playbackSpeedType;
    const fps = (pbType === 1 || pbType === 'FramesPerGameFrame') ? pbSpeed * 30 : pbSpeed;
    const frameCount = bootState.dogImages.length > 0 ? bootState.dogImages.length : 2;
    bootState.frameIndex = (bootState.frameIndex + (dt / 1000) * fps) % frameCount;

    // Smoothly fill progress bar toward targetProgress
    if (bootState.ready) {
      bootState.displayProgress = 1;
    } else {
      bootState.displayProgress += (bootState.targetProgress - bootState.displayProgress) * Math.min(1, dt * 0.018);
      if (bootState.targetProgress - bootState.displayProgress < 0.002) {
        bootState.displayProgress = bootState.targetProgress;
      }
    }

    renderer.drawBootScreen({
      progress: bootState.displayProgress,
      ready: bootState.ready,
      timeMs: bootState.timeMs,
      frameIndex: bootState.frameIndex,
      dogImages: bootState.dogImages,
      dogMeta: bootState.dogMeta,
      dogScale: bootState.dogScale,
      statusText: bootState.statusText,
    });

    if (!bootState.started && typeof requestAnimationFrame === 'function') {
      bootRafId = requestAnimationFrame(renderBootFrame);
    }
  };

  // Paint frame 0 immediately and begin boot animation loop
  renderBootFrame(bootStartTime);

  // Immediately fetch boot_dog.json + Annoying Dog frames before full manifest preload
  const dogResult = await loadBootDogAssets('./assets/boot_dog.json');
  bootState.dogMeta = dogResult.meta;
  bootState.dogImages = dogResult.images;
  if (dogResult.meta?.width) {
    bootState.dogScale = dogResult.meta.width <= 32 ? 4 : 3;
  }

  // Load manifest + preload all sprite & font images with progress updates (0% -> 88%)
  const manifestData = await loadManifest(
    './assets/manifest.json',
    ({ ratio, phase }) => {
      if (phase === 'manifest') {
        bootState.statusText = 'LOADING MANIFEST...';
        bootState.targetProgress = Math.max(bootState.targetProgress, 0.02);
      } else {
        bootState.statusText = 'LOADING...';
        bootState.targetProgress = Math.max(bootState.targetProgress, 0.04 + ratio * 0.84);
      }
    },
    { initialImages: dogResult.imageMap, concurrency: 24 },
  );

  const manifest = manifestData.manifest;
  renderer.setManifest(manifest, manifestData.images, manifestData.manifestUrl);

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
  global.scr_text = scr_text;

  // Register all GML object classes on InstanceManager
  instances.registerObjects({
    obj_mainchara,
    obj_caterpillarchara,
    obj_solidblock,
    obj_solidall,
    obj_interactable,
    obj_interactablesolid,
    obj_darkcontroller,
    DEVICE_OBACK_4,
    DEVICE_CHOICE,
    DEVICE_NAMER,
    DEVICE_MENU,
    obj_fadein,
  });
  registerDialogueObjects(instances);
  registerDarkMenuObjects(instances);
  registerMusicObjects(instances);
  registerDoorObjects(instances);
  registerMusicerObjects(instances);
  registerBlocktreeObjects(instances);
  registerCityManObjects(instances);
  registerHazardObjects(instances);
  registerSaveObjects(instances);
  registerTimeObjects(instances);
  registerGameOverObjects(instances);
  registerFailureObjects(instances);
  registerCutsceneObjects(instances);
  registerCutsceneTesterObjects(instances);

  // Load English localization (88% -> 93%)
  bootState.statusText = 'LOADING TEXT...';
  bootState.targetProgress = 0.90;
  await loadLang('en', { global, manifest });
  bootState.targetProgress = 0.93;

  // Initialize Ch2 globals, item/equip/spell databases, and room definitions
  scr_gamestart();
  initItemDatabases();
  audio.syncVolumeFlags(global);

  registerPlaceMenuRoom(roomManager);
  registerWhiteTestRoom(roomManager);
  registerBlackTestRoom(roomManager);
  registerManTreeRoom(roomManager);
  registerCliffsRoom(roomManager);
  registerCutsceneTesterRoom(roomManager);
  registerGameOverRoom(roomManager);
  registerPlaceFailureRoom(roomManager);

  // Prefetch initial room music bytes (no AudioContext created before user click)
  bootState.statusText = 'LOADING MUSIC...';
  bootState.targetProgress = 0.96;
  const bootSettings = getEngineSettings();
  const musicKeys = Object.keys(manifest?.music || {});
  const preferredInitial = bootSettings.enableSaveSelect
    ? (musicKeys.includes('menu.ogg') ? 'menu.ogg' : (musicKeys.includes('AUDIO_STORY.ogg') ? 'AUDIO_STORY.ogg' : null))
    : (musicKeys.includes('castletown.ogg') ? 'castletown.ogg' : null);
  const initialTrack = preferredInitial || (musicKeys.includes('castletown.ogg') ? 'castletown.ogg' : (musicKeys[0] || null));
  if (initialTrack) {
    await audio.prefetch(initialTrack);
  }
  for (const extraTrack of musicKeys) {
    if (extraTrack !== initialTrack) {
      audio.prefetch(extraTrack).catch(() => {});
    }
  }

  bootState.targetProgress = 1;
  bootState.displayProgress = 1;
  bootState.statusText = 'READY';
  bootState.ready = true;

  // Initialize ModAPI & expose global inspection handles
  const modAPI = createModAPI(engine);
  modAPI.ENGINE_SETTINGS = ENGINE_SETTINGS;
  modAPI.EngineConfig = {
    ENGINE_SETTINGS,
    getEngineSettings,
    setEngineSetting,
    resetEngineSettings,
  };
  modAPI.getEngineSettings = getEngineSettings;
  modAPI.setEngineSetting = setEngineSetting;
  modAPI.resetEngineSettings = resetEngineSettings;
  if (typeof window !== 'undefined') {
    window.ModAPI = modAPI;
  }

  let startTriggered = false;
  const startGame = () => {
    if (startTriggered) return;
    startTriggered = true;
    bootState.started = true;
    stopBootRenderLoop();

    if (typeof document !== 'undefined') {
      document.removeEventListener('pointerdown', onStartGesture, true);
      document.removeEventListener('click', onStartGesture, true);
    }

    canvas.classList.add('is-running');
    if (typeof canvas.focus === 'function') {
      canvas.focus({ preventScroll: true });
    }

    // Unlock Web Audio inside user gesture, sync volume flags, and preload SFX
    audio.unlock().then((unlocked) => {
      audio.syncVolumeFlags(global);
      if (unlocked) {
        audio.preloadAll(6).catch(() => {});
      }
    }).catch(() => {});

    installPageInputAndAudioGuards(canvas, audio);

    // Ensure persistent play timer exists before entering rooms
    if (!instances.instance_exists('obj_time')) {
      instances.instance_create(0, 0, obj_time);
    }

    // Enter PLACE_MENU (Save Select) when enableSaveSelect is true, else skip straight to rm_white_test
    const currentSettings = getEngineSettings();
    const startRoom = currentSettings.enableSaveSelect ? 'PLACE_MENU' : 'rm_white_test';
    roomManager.room_goto(startRoom);
    if (!currentSettings.enableSaveSelect) {
      scr_tempsave();
    }
    if (EXAMPLE_MOD_ENABLED) {
      initExampleMod(modAPI);
    }
    gameLoop.start();

    if (typeof window !== 'undefined' && window.__DELTARUNE__) {
      window.__DELTARUNE__.started = true;
    }
  };

  function onStartGesture() {
    startGame();
  }

  const runtimeHandle = {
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
    ENGINE_SETTINGS,
    EngineConfig: {
      ENGINE_SETTINGS,
      getEngineSettings,
      setEngineSetting,
      resetEngineSettings,
    },
    bootState,
    ready: true,
    started: false,
    startGame,
  };

  if (typeof window !== 'undefined') {
    window.__DELTARUNE__ = runtimeHandle;
  }

  if (options.autoStart) {
    startGame();
  } else if (typeof document !== 'undefined') {
    document.addEventListener('pointerdown', onStartGesture, { capture: true });
    document.addEventListener('click', onStartGesture, { capture: true });
  }

  return runtimeHandle;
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
