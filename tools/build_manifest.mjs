/**
 * Pure Node.js ES module (zero dependencies) that reads raw_dump/*_meta.json,
 * verifies all extracted asset files on disk, and emits assets/manifest.json.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, '..');
const RAW_DUMP_DIR = path.join(PROJECT_ROOT, 'raw_dump');
const ASSETS_DIR = path.join(PROJECT_ROOT, 'assets');
const SPRITES_DIR = path.join(ASSETS_DIR, 'sprites');
const FONTS_DIR = path.join(ASSETS_DIR, 'fonts');
const AUDIO_DIR = path.join(ASSETS_DIR, 'audio');
const MUS_DIR = path.join(ASSETS_DIR, 'mus');
const LANG_DIR = path.join(ASSETS_DIR, 'lang');
const MANIFEST_PATH = path.join(ASSETS_DIR, 'manifest.json');
const BOOT_DOG_PATH = path.join(ASSETS_DIR, 'boot_dog.json');

function readJson(filePath) {
  if (!fs.existsSync(filePath)) {
    throw new Error(`Missing required metadata file: ${filePath}`);
  }
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function readPngDimensions(filePath) {
  const fd = fs.openSync(filePath, 'r');
  try {
    const header = Buffer.alloc(24);
    const bytesRead = fs.readSync(fd, header, 0, 24, 0);
    if (bytesRead < 24) return null;
    // PNG signature: 89 50 4E 47 0D 0A 1A 0A
    if (header[0] !== 0x89 || header[1] !== 0x50 || header[2] !== 0x4E || header[3] !== 0x47) {
      return null;
    }
    return {
      width: header.readUInt32BE(16),
      height: header.readUInt32BE(20),
    };
  } finally {
    fs.closeSync(fd);
  }
}

function isNonEmptyFile(filePath) {
  try {
    const st = fs.statSync(filePath);
    return st.isFile() && st.size > 0;
  } catch {
    return false;
  }
}

function buildSprites(spritesMeta) {
  const sprites = {};
  let exportedCount = 0;
  let totalFramesVerified = 0;
  let partialSprites = 0;

  for (const spr of spritesMeta) {
    if (!spr || !spr.name) continue;
    const frameCount = Number(spr.frameCount) || 0;
    if (frameCount <= 0) continue;

    const frames = [];
    let allPresent = true;
    for (let i = 0; i < frameCount; i++) {
      const fileName = `${spr.name}_${i}.png`;
      const absPath = path.join(SPRITES_DIR, fileName);
      if (isNonEmptyFile(absPath)) {
        frames.push(`assets/sprites/${fileName}`);
      } else {
        allPresent = false;
      }
    }

    if (frames.length === 0) continue;
    if (!allPresent) {
      partialSprites++;
      console.warn(`[build_manifest] Warning: sprite "${spr.name}" has ${frames.length}/${frameCount} frames on disk.`);
    }

    sprites[spr.name] = {
      name: spr.name,
      width: spr.width,
      height: spr.height,
      xorigin: spr.xorigin,
      yorigin: spr.yorigin,
      bbox: {
        left: spr.bbox_left,
        right: spr.bbox_right,
        top: spr.bbox_top,
        bottom: spr.bbox_bottom,
      },
      bboxmode: spr.bboxmode,
      sepmasks: spr.sepmasks,
      playbackSpeed: spr.playbackSpeed,
      playbackSpeedType: spr.playbackSpeedType,
      frameCount: frames.length,
      frames,
    };

    exportedCount++;
    totalFramesVerified += frames.length;
  }

  return { sprites, exportedCount, totalFramesVerified, partialSprites };
}

function buildFonts(fontsMeta) {
  const fonts = {};
  let verifiedCount = 0;
  let totalGlyphs = 0;

  for (const f of fontsMeta) {
    if (!f || !f.name) continue;
    const fileName = `${f.name}.png`;
    const absPath = path.join(FONTS_DIR, fileName);
    if (!isNonEmptyFile(absPath)) {
      console.warn(`[build_manifest] Warning: missing font texture ${absPath}`);
      continue;
    }

    const dims = readPngDimensions(absPath);
    if (!dims) {
      console.warn(`[build_manifest] Warning: invalid PNG header for font ${absPath}`);
      continue;
    }

    const glyphs = Array.isArray(f.glyphs)
      ? f.glyphs.map((g) => ({
          charCode: g.charCode,
          x: g.x,
          y: g.y,
          w: g.w,
          h: g.h,
          shift: g.shift,
          offset: g.offset,
          kerning: Array.isArray(g.kerning) ? g.kerning : [],
        }))
      : [];

    fonts[f.name] = {
      name: f.name,
      fontName: f.fontName ?? f.name,
      displayName: f.displayName ?? '',
      emSize: f.emSize,
      bold: Boolean(f.bold),
      italic: Boolean(f.italic),
      scaleX: f.scaleX ?? 1,
      scaleY: f.scaleY ?? 1,
      lineHeight: f.lineHeight,
      ascender: f.ascender,
      ascenderOffset: f.ascenderOffset,
      texture: `assets/fonts/${fileName}`,
      textureWidth: dims.width,
      textureHeight: dims.height,
      glyphs,
    };

    verifiedCount++;
    totalGlyphs += glyphs.length;
  }

  return { fonts, verifiedCount, totalGlyphs };
}

function buildSounds(soundsMeta) {
  const sounds = {};
  const audioFiles = new Map();

  if (fs.existsSync(AUDIO_DIR)) {
    for (const fileName of fs.readdirSync(AUDIO_DIR)) {
      const absPath = path.join(AUDIO_DIR, fileName);
      if (!isNonEmptyFile(absPath)) continue;
      const ext = path.extname(fileName).toLowerCase();
      if (ext !== '.wav' && ext !== '.ogg' && ext !== '.mp3') continue;
      const base = path.basename(fileName, ext);
      if (!audioFiles.has(base)) {
        audioFiles.set(base, fileName);
      }
    }
  }

  let verifiedCount = 0;
  for (const s of soundsMeta) {
    if (!s || !s.name) continue;
    const diskFile = audioFiles.get(s.name);
    if (!diskFile) continue;

    sounds[s.name] = {
      name: s.name,
      url: `assets/audio/${diskFile}`,
      file: s.file ?? diskFile,
      format: path.extname(diskFile).slice(1).toLowerCase(),
      audioGroup: s.audioGroup ?? 'audiogroup_default',
      volume: typeof s.volume === 'number' ? s.volume : 1,
      pitch: typeof s.pitch === 'number' ? s.pitch : 0,
      effects: s.effects ?? 0,
      audioLength: s.audioLength ?? 0,
    };
    verifiedCount++;
  }

  return { sounds, verifiedCount };
}

function isValidOggHeader(filePath) {
  const fd = fs.openSync(filePath, 'r');
  try {
    const header = Buffer.alloc(4);
    const bytesRead = fs.readSync(fd, header, 0, 4, 0);
    return bytesRead === 4 && header.toString('ascii') === 'OggS';
  } finally {
    fs.closeSync(fd);
  }
}

function buildMusic() {
  const music = {};
  let musicCount = 0;

  if (fs.existsSync(MUS_DIR)) {
    const files = fs.readdirSync(MUS_DIR).sort();
    for (const fileName of files) {
      const absPath = path.join(MUS_DIR, fileName);
      if (!isNonEmptyFile(absPath)) continue;
      const ext = path.extname(fileName).toLowerCase();
      if (ext !== '.ogg' && ext !== '.mp3' && ext !== '.wav') continue;
      if (ext === '.ogg' && !isValidOggHeader(absPath)) {
        console.warn(`[build_manifest] Warning: invalid OGG header for music ${absPath}`);
        continue;
      }
      const st = fs.statSync(absPath);
      music[fileName] = {
        name: fileName,
        url: `assets/mus/${fileName}`,
        format: ext.slice(1),
        sizeBytes: st.size,
      };
      musicCount++;
    }
  }

  return { music, musicCount };
}

function writeBootDog(sprites) {
  const dog = sprites.spr_dog_walk;
  if (!dog || !Array.isArray(dog.frames) || dog.frames.length === 0) {
    throw new Error('Missing required boot dog sprite "spr_dog_walk" in extracted sprites.');
  }
  for (const rel of dog.frames) {
    const absPath = path.join(PROJECT_ROOT, rel);
    const dims = readPngDimensions(absPath);
    if (!dims) {
      throw new Error(`Invalid PNG header for boot dog frame: ${absPath}`);
    }
  }
  const bootDog = {
    name: dog.name,
    width: dog.width,
    height: dog.height,
    xorigin: dog.xorigin,
    yorigin: dog.yorigin,
    playbackSpeed: dog.playbackSpeed,
    playbackSpeedType: dog.playbackSpeedType,
    frameCount: dog.frameCount,
    frames: dog.frames,
  };
  fs.writeFileSync(BOOT_DOG_PATH, JSON.stringify(bootDog, null, 2), 'utf8');
  return bootDog;
}

function buildObjects(objectsMeta) {
  const objects = {};
  let count = 0;

  for (const obj of objectsMeta) {
    if (!obj || !obj.name) continue;
    objects[obj.name] = {
      name: obj.name,
      sprite: obj.sprite ?? null,
      depth: obj.depth ?? 0,
      solid: Boolean(obj.solid),
      persistent: Boolean(obj.persistent),
      visible: obj.visible !== undefined ? Boolean(obj.visible) : true,
      parent: obj.parent ?? null,
      mask: obj.mask ?? null,
      events: Array.isArray(obj.events) ? obj.events : [],
    };
    count++;
  }

  return { objects, count };
}

function buildLang() {
  const locales = {};
  let totalStrings = 0;

  if (fs.existsSync(LANG_DIR)) {
    const files = fs.readdirSync(LANG_DIR).filter((f) => f.endsWith('.json')).sort();
    for (const fileName of files) {
      const absPath = path.join(LANG_DIR, fileName);
      if (!isNonEmptyFile(absPath)) continue;
      const parsed = JSON.parse(fs.readFileSync(absPath, 'utf8'));
      const keys = Object.keys(parsed).filter((k) => k !== 'date');
      const match = /^lang_([A-Za-z0-9_-]+)\.json$/i.exec(fileName);
      const localeCode = match ? match[1].toLowerCase() : path.basename(fileName, '.json');

      locales[localeCode] = {
        url: `assets/lang/${fileName}`,
        stringCount: keys.length,
      };
      totalStrings += keys.length;
    }
  }

  const defaultLocale = locales.en ? 'en' : (Object.keys(locales)[0] || 'en');
  return {
    lang: {
      default: defaultLocale,
      locales,
    },
    localeCount: Object.keys(locales).length,
    totalStrings,
  };
}

function main() {
  const spritesMeta = readJson(path.join(RAW_DUMP_DIR, 'sprites_meta.json'));
  const ch1SpritesMetaPath = path.join(RAW_DUMP_DIR, 'ch1', 'raw_dump', 'sprites_meta.json');
  let mergedSpritesMeta = spritesMeta;
  if (fs.existsSync(ch1SpritesMetaPath)) {
    const ch1SpritesMeta = readJson(ch1SpritesMetaPath);
    const seenSpriteNames = new Set(spritesMeta.map((s) => s?.name).filter(Boolean));
    const ch1Extras = ch1SpritesMeta.filter((s) => s?.name && !seenSpriteNames.has(s.name));
    mergedSpritesMeta = [...spritesMeta, ...ch1Extras];
  }
  const fontsMeta = readJson(path.join(RAW_DUMP_DIR, 'fonts_meta.json'));
  const soundsMeta = readJson(path.join(RAW_DUMP_DIR, 'sounds_meta.json'));
  const objectsMeta = readJson(path.join(RAW_DUMP_DIR, 'objects_meta.json'));

  const gmlFilesCount = fs.existsSync(path.join(RAW_DUMP_DIR, 'gml'))
    ? fs.readdirSync(path.join(RAW_DUMP_DIR, 'gml')).filter((f) => f.endsWith('.gml')).length
    : 0;

  const { sprites, exportedCount: spriteCount, totalFramesVerified, partialSprites } = buildSprites(mergedSpritesMeta);
  const { fonts, verifiedCount: fontCount, totalGlyphs } = buildFonts(fontsMeta);
  const { sounds, verifiedCount: soundCount } = buildSounds(soundsMeta);
  const { music, musicCount } = buildMusic();
  const { objects, count: objectCount } = buildObjects(objectsMeta);
  const { lang, localeCount, totalStrings } = buildLang();
  const bootDog = writeBootDog(sprites);

  const manifest = {
    meta: {
      game: 'DELTARUNE Chapter 2',
      gmlFilesCount,
      spriteTotalInData: spritesMeta.length,
      spriteExportedCount: spriteCount,
      spriteFrameCount: totalFramesVerified,
      fontCount,
      soundTotalInData: soundsMeta.length,
      soundExportedCount: soundCount,
      musicCount,
      objectCount,
    },
    sprites,
    fonts,
    sounds,
    music,
    objects,
    lang,
  };

  fs.writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2), 'utf8');

  console.log(`[build_manifest] Wrote ${MANIFEST_PATH}`);
  console.log(`[build_manifest] Wrote ${BOOT_DOG_PATH} (${bootDog.name}, ${bootDog.width}x${bootDog.height}, ${bootDog.frameCount} frames)`);
  console.log(`[build_manifest] GML files: ${gmlFilesCount}`);
  console.log(`[build_manifest] Sprites: ${spriteCount} verified (${totalFramesVerified} frames, ${partialSprites} partial)`);
  console.log(`[build_manifest] Fonts: ${fontCount} verified (${totalGlyphs} glyphs)`);
  console.log(`[build_manifest] Sounds: ${soundCount} verified`);
  console.log(`[build_manifest] Music: ${musicCount} verified (${Object.keys(music).join(', ')})`);
  console.log(`[build_manifest] Objects: ${objectCount}`);
  console.log(`[build_manifest] Lang: ${localeCount} locales (${totalStrings} total entries: ${Object.entries(lang.locales).map(([k, v]) => `${k}=${v.stringCount}`).join(', ')})`);
}

main();
