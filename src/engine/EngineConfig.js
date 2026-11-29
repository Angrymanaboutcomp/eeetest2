/**
 * Engine-wide configuration for the Deltarune Chapter 2 Web Port.
 * Controls startup flow (Save File Select vs. direct room entry),
 * chapter defaults, and localStorage key prefixing.
 */

export const ENGINE_CONFIG_STORAGE_KEY = 'deltarune_ch2_engine_settings';

export const DEFAULT_ENGINE_SETTINGS = Object.freeze({
  enableSaveSelect: true,
  defaultChapter: 2,
  storagePrefix: 'deltarune_ch2_',
});

/**
 * Live engine settings object.
 * Mutated in place by getEngineSettings / setEngineSetting / resetEngineSettings
 * so direct imports of `ENGINE_SETTINGS` stay in sync with runtime changes.
 */
export const ENGINE_SETTINGS = {
  ...DEFAULT_ENGINE_SETTINGS,
};

function getSafeLocalStorage() {
  try {
    if (typeof globalThis !== 'undefined' && globalThis.localStorage) {
      return globalThis.localStorage;
    }
  } catch {
    // Ignore storage access errors in restricted/headless contexts
  }
  return null;
}

function parseBooleanParam(raw) {
  if (raw === null || raw === undefined) return null;
  const s = String(raw).trim().toLowerCase();
  if (s === '1' || s === 'true' || s === 'yes' || s === 'on') return true;
  if (s === '0' || s === 'false' || s === 'no' || s === 'off') return false;
  return null;
}

function readPersistedSettings() {
  const ls = getSafeLocalStorage();
  if (!ls) return {};
  try {
    const raw = ls.getItem(ENGINE_CONFIG_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writePersistedSettings(settingsObj) {
  const ls = getSafeLocalStorage();
  if (!ls) return false;
  try {
    ls.setItem(ENGINE_CONFIG_STORAGE_KEY, JSON.stringify({
      enableSaveSelect: Boolean(settingsObj.enableSaveSelect),
      defaultChapter: Number(settingsObj.defaultChapter) || DEFAULT_ENGINE_SETTINGS.defaultChapter,
      storagePrefix: String(settingsObj.storagePrefix || DEFAULT_ENGINE_SETTINGS.storagePrefix),
    }));
    return true;
  } catch {
    return false;
  }
}

function applyQueryOverrides(target) {
  try {
    const search = typeof globalThis !== 'undefined' ? globalThis.location?.search : '';
    if (!search) return target;
    const params = new URLSearchParams(search);

    const skipVal = parseBooleanParam(params.get('skipSaveSelect'));
    if (skipVal !== null) {
      target.enableSaveSelect = !skipVal;
    }

    const saveSelectVal = parseBooleanParam(params.get('saveSelect'));
    if (saveSelectVal !== null) {
      target.enableSaveSelect = saveSelectVal;
    }

    if (params.has('chapter')) {
      const ch = Number(params.get('chapter'));
      if (Number.isFinite(ch) && ch >= 1) {
        target.defaultChapter = Math.floor(ch);
      }
    }
  } catch {
    // Ignore invalid URLSearchParams in non-browser contexts
  }
  return target;
}

function syncEngineSettings() {
  const persisted = readPersistedSettings();
  const merged = {
    enableSaveSelect: persisted.enableSaveSelect !== undefined
      ? Boolean(persisted.enableSaveSelect)
      : DEFAULT_ENGINE_SETTINGS.enableSaveSelect,
    defaultChapter: Number.isFinite(Number(persisted.defaultChapter)) && Number(persisted.defaultChapter) >= 1
      ? Math.floor(Number(persisted.defaultChapter))
      : DEFAULT_ENGINE_SETTINGS.defaultChapter,
    storagePrefix: typeof persisted.storagePrefix === 'string' && persisted.storagePrefix.length > 0
      ? persisted.storagePrefix
      : DEFAULT_ENGINE_SETTINGS.storagePrefix,
  };
  applyQueryOverrides(merged);
  Object.assign(ENGINE_SETTINGS, merged);
  return ENGINE_SETTINGS;
}

// Initialize immediately on module load
syncEngineSettings();

/**
 * Returns a snapshot of the active engine settings (defaults + localStorage + URL query overrides).
 */
export function getEngineSettings() {
  syncEngineSettings();
  return { ...ENGINE_SETTINGS };
}

/**
 * Updates a single engine setting and persists it to localStorage.
 */
export function setEngineSetting(key, value) {
  if (!(key in DEFAULT_ENGINE_SETTINGS)) {
    return { ...ENGINE_SETTINGS };
  }
  if (key === 'enableSaveSelect') {
    ENGINE_SETTINGS.enableSaveSelect = Boolean(value);
  } else if (key === 'defaultChapter') {
    const n = Math.floor(Number(value));
    if (Number.isFinite(n) && n >= 1) {
      ENGINE_SETTINGS.defaultChapter = n;
    }
  } else if (key === 'storagePrefix') {
    const s = String(value || '').trim();
    if (s.length > 0) {
      ENGINE_SETTINGS.storagePrefix = s;
    }
  }
  writePersistedSettings(ENGINE_SETTINGS);
  return { ...ENGINE_SETTINGS };
}

/**
 * Clears persisted engine settings and restores defaults (plus any active URL query overrides).
 */
export function resetEngineSettings() {
  const ls = getSafeLocalStorage();
  if (ls) {
    try {
      ls.removeItem(ENGINE_CONFIG_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }
  Object.assign(ENGINE_SETTINGS, DEFAULT_ENGINE_SETTINGS);
  applyQueryOverrides(ENGINE_SETTINGS);
  return { ...ENGINE_SETTINGS };
}
