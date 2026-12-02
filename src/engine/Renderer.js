/**
 * GameMaker Studio 2 compatible 2D pixel-perfect Canvas Renderer.
 * World coordinates: 320x240 scaled 2x onto a 640x480 canvas.
 * GUI coordinates: native 640x480.
 */

// GameMaker 24-bit BGR (0xBBGGRR) Color Constants
export const c_aqua = 0xFFFF00;
export const c_black = 0x000000;
export const c_blue = 0xFF0000;
export const c_dkgray = 0x404040;
export const c_dkgrey = 0x404040;
export const c_fuchsia = 0xFF00FF;
export const c_gray = 0x808080;
export const c_grey = 0x808080;
export const c_green = 0x008000;
export const c_lime = 0x00FF00;
export const c_ltgray = 0xC0C0C0;
export const c_ltgrey = 0xC0C0C0;
export const c_maroon = 0x000080;
export const c_navy = 0x800000;
export const c_olive = 0x008080;
export const c_orange = 0x40A0FF;
export const c_purple = 0x800080;
export const c_red = 0x0000FF;
export const c_silver = 0xC0C0C0;
export const c_teal = 0x808000;
export const c_white = 0xFFFFFF;
export const c_yellow = 0x00FFFF;

// GameMaker alignment constants
export const fa_left = 0;
export const fa_center = 1;
export const fa_right = 2;
export const fa_top = 0;
export const fa_middle = 1;
export const fa_bottom = 2;

export function make_color_rgb(r, g, b) {
  const cr = Math.max(0, Math.min(255, Math.round(r))) & 0xFF;
  const cg = Math.max(0, Math.min(255, Math.round(g))) & 0xFF;
  const cb = Math.max(0, Math.min(255, Math.round(b))) & 0xFF;
  return (cb << 16) | (cg << 8) | cr;
}

export function color_get_red(gmColor) {
  return (gmColor >>> 0) & 0xFF;
}

export function color_get_green(gmColor) {
  return ((gmColor >>> 0) >> 8) & 0xFF;
}

export function color_get_blue(gmColor) {
  return ((gmColor >>> 0) >> 16) & 0xFF;
}

export function merge_color(c1, c2, amt) {
  const t = Math.max(0, Math.min(1, Number(amt) || 0));
  const r1 = color_get_red(c1);
  const g1 = color_get_green(c1);
  const b1 = color_get_blue(c1);
  const r2 = color_get_red(c2);
  const g2 = color_get_green(c2);
  const b2 = color_get_blue(c2);
  return make_color_rgb(
    r1 + (r2 - r1) * t,
    g1 + (g2 - g1) * t,
    b1 + (b2 - b1) * t,
  );
}

export function gmColorToCss(gmColor) {
  if (typeof gmColor === 'string') return gmColor;
  const c = (Number(gmColor) || 0) & 0xFFFFFF;
  const r = c & 0xFF;
  const g = (c >> 8) & 0xFF;
  const b = (c >> 16) & 0xFF;
  return `rgb(${r},${g},${b})`;
}

export function resolveAssetUrl(assetPath, manifestUrl = './assets/manifest.json') {
  if (!assetPath || typeof assetPath !== 'string') return '';
  if (/^(https?:|data:|blob:|\/)/i.test(assetPath)) return assetPath;
  const cleanAsset = assetPath.replace(/^\.\//, '');
  const cleanManifest = String(manifestUrl || './assets/manifest.json').replace(/^\.\//, '');
  const lastSlash = cleanManifest.lastIndexOf('/');
  const baseDir = lastSlash >= 0 ? cleanManifest.slice(0, lastSlash + 1) : '';
  if (baseDir && cleanAsset.startsWith(baseDir)) {
    return `./${cleanAsset}`;
  }
  return `./${baseDir}${cleanAsset}`;
}

export function loadImage(src) {
  return new Promise((resolve) => {
    if (!src || typeof Image === 'undefined') {
      resolve(null);
      return;
    }
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function normalizeKerning(kerningInput) {
  if (!kerningInput) return null;
  if (Array.isArray(kerningInput)) {
    if (kerningInput.length === 0) return null;
    const map = {};
    for (const k of kerningInput) {
      if (!k) continue;
      const other = k.character ?? k.other ?? k.charCode;
      const amt = k.shiftModifier ?? k.amount ?? k.kerning ?? 0;
      if (other !== undefined && amt) {
        map[other] = Number(amt) || 0;
      }
    }
    return Object.keys(map).length > 0 ? map : null;
  }
  return typeof kerningInput === 'object' ? kerningInput : null;
}

function normalizeGlyphMap(glyphsInput) {
  const map = new Map();
  let maxH = 0;

  if (Array.isArray(glyphsInput)) {
    for (const g of glyphsInput) {
      if (!g) continue;
      const code = Number(g.charCode ?? g.character ?? g.code);
      if (!Number.isFinite(code)) continue;
      const entry = {
        charCode: code,
        x: Number(g.x) || 0,
        y: Number(g.y) || 0,
        w: Number(g.w ?? g.width) || 0,
        h: Number(g.h ?? g.height) || 0,
        shift: Number(g.shift) || 0,
        offset: Number(g.offset) || 0,
        kerning: normalizeKerning(g.kerning),
      };
      if (entry.h > maxH) maxH = entry.h;
      map.set(code, entry);
    }
  } else if (glyphsInput && typeof glyphsInput === 'object') {
    for (const [k, g] of Object.entries(glyphsInput)) {
      if (!g) continue;
      const code = Number(g.charCode ?? k);
      if (!Number.isFinite(code)) continue;
      const entry = {
        charCode: code,
        x: Number(g.x) || 0,
        y: Number(g.y) || 0,
        w: Number(g.w ?? g.width) || 0,
        h: Number(g.h ?? g.height) || 0,
        shift: Number(g.shift) || 0,
        offset: Number(g.offset) || 0,
        kerning: normalizeKerning(g.kerning),
      };
      if (entry.h > maxH) maxH = entry.h;
      map.set(code, entry);
    }
  }

  return { map, maxH };
}

function splitLinesGM(text) {
  const str = String(text ?? '').replace(/\r\n/g, '\n');
  const lines = [];
  let current = '';
  for (let i = 0; i < str.length; i++) {
    const ch = str[i];
    if (ch === '\\' && str[i + 1] === '#') {
      current += '#';
      i += 1;
    } else if (ch === '\n' || ch === '#') {
      lines.push(current);
      current = '';
    } else {
      current += ch;
    }
  }
  lines.push(current);
  return lines;
}

/**
 * Loads manifest.json and preloads all sprite frames and font textures into cached HTMLImageElements.
 * @param {string} url
 * @param {(progress: { loaded: number, total: number, phase: string, ratio: number, url?: string }) => void} [onProgress]
 * @param {{ initialImages?: Map<string, HTMLImageElement>, concurrency?: number }} [options]
 * @returns {Promise<{ manifest: object, images: Map<string, HTMLImageElement>, sprites: object, fonts: object, manifestUrl: string }>}
 */
export async function loadManifest(url = './assets/manifest.json', onProgress = null, options = {}) {
  const report = typeof onProgress === 'function' ? onProgress : null;
  if (report) {
    report({ loaded: 0, total: 1, phase: 'manifest', ratio: 0 });
  }

  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Failed to load manifest at ${url}: HTTP ${res.status}`);
  }
  const manifest = await res.json();
  const urlSet = new Set();

  const sprites = manifest.sprites || {};
  for (const spr of Object.values(sprites)) {
    if (!spr) continue;
    if (spr.texture) {
      urlSet.add(resolveAssetUrl(spr.texture, url));
    }
    if (Array.isArray(spr.frames)) {
      for (const frame of spr.frames) {
        if (typeof frame === 'string') {
          urlSet.add(resolveAssetUrl(frame, url));
        } else if (frame && (frame.url || frame.file || frame.path || frame.src)) {
          urlSet.add(resolveAssetUrl(frame.url || frame.file || frame.path || frame.src, url));
        }
      }
    }
  }

  const fonts = manifest.fonts || {};
  for (const font of Object.values(fonts)) {
    if (!font) continue;
    const rawTex = font.texture || font.image || font.png || font.file;
    const tex = typeof rawTex === 'string' ? rawTex : (rawTex?.url || rawTex?.file || rawTex?.path || '');
    if (tex) {
      urlSet.add(resolveAssetUrl(tex, url));
    }
  }

  const images = new Map();
  if (options?.initialImages instanceof Map) {
    for (const [k, v] of options.initialImages.entries()) {
      if (v) images.set(k, v);
    }
  }

  const urls = Array.from(urlSet).filter(Boolean);
  const total = urls.length;
  const concurrency = Math.max(1, Number(options?.concurrency) || 24);
  let index = 0;
  let loaded = 0;

  if (total === 0) {
    if (report) {
      report({ loaded: 1, total: 1, phase: 'assets', ratio: 1 });
    }
    return { manifest, images, sprites, fonts, manifestUrl: url };
  }

  if (report) {
    report({ loaded: 0, total, phase: 'assets', ratio: 0 });
  }

  const workers = Array.from({ length: Math.min(concurrency, total) }, async () => {
    while (index < total) {
      const targetUrl = urls[index++];
      if (!images.has(targetUrl)) {
        const img = await loadImage(targetUrl);
        if (img) {
          images.set(targetUrl, img);
        }
      }
      loaded += 1;
      if (report) {
        report({
          loaded,
          total,
          phase: 'assets',
          ratio: loaded / total,
          url: targetUrl,
        });
      }
    }
  });
  await Promise.all(workers);

  return { manifest, images, sprites, fonts, manifestUrl: url };
}

/**
 * Draws the Deltarune Annoying Dog boot/loading screen onto a 640x480 canvas context or Renderer.
 */
export function drawBootScreen(ctxOrRenderer, state = {}) {
  const ctx = ctxOrRenderer?.ctx || ctxOrRenderer;
  if (!ctx) return;

  const width = ctxOrRenderer?.width || ctx.canvas?.width || 640;
  const height = ctxOrRenderer?.height || ctx.canvas?.height || 480;
  const progress = Math.max(0, Math.min(1, Number(state.progress) || 0));
  const ready = Boolean(state.ready);
  const timeMs = Number(state.timeMs) || 0;
  const frameIndex = Math.floor(Number(state.frameIndex) || 0);
  const dogImages = Array.isArray(state.dogImages) ? state.dogImages : [];
  const dogMeta = state.dogMeta || null;
  const statusText = typeof state.statusText === 'string' ? state.statusText : '';

  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.imageSmoothingEnabled = false;

  // Solid black Deltarune backdrop
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, width, height);

  // Center Annoying Dog sprite (or crisp pixel fallback while dog PNG decodes)
  const centerX = Math.round(width / 2);
  const dogCenterY = 192;
  const validFrames = dogImages.filter(Boolean);
  if (validFrames.length > 0) {
    const img = validFrames[((frameIndex % validFrames.length) + validFrames.length) % validFrames.length];
    const sw = Number(dogMeta?.width) || img.width || 24;
    const sh = Number(dogMeta?.height) || img.height || 20;
    const scale = Math.max(1, Number(state.dogScale) || (sw <= 32 ? 4 : 3));
    const dw = sw * scale;
    const dh = sh * scale;
    const dx = Math.round(centerX - dw / 2);
    const dy = Math.round(dogCenterY - dh / 2);
    ctx.drawImage(img, 0, 0, sw, sh, dx, dy, dw, dh);
  } else {
    // Minimal 1-bit pixel dog silhouette so frame 0 is never a blank screen
    const p = 4;
    const ox = centerX - 10 * p;
    const oy = dogCenterY - 8 * p + (frameIndex % 2 === 0 ? 0 : -p);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(ox + 3 * p, oy + 6 * p, 14 * p, 6 * p);
    ctx.fillRect(ox + 12 * p, oy + 2 * p, 6 * p, 6 * p);
    ctx.fillRect(ox + 12 * p, oy + 0 * p, 2 * p, 2 * p);
    ctx.fillRect(ox + 16 * p, oy + 0 * p, 2 * p, 2 * p);
    ctx.fillRect(ox + 1 * p, oy + 5 * p, 2 * p, 2 * p);
    ctx.fillRect(ox + 4 * p, oy + 12 * p, 2 * p, 3 * p);
    ctx.fillRect(ox + 8 * p, oy + 12 * p, 2 * p, 3 * p);
    ctx.fillRect(ox + 12 * p, oy + 12 * p, 2 * p, 3 * p);
    ctx.fillRect(ox + 15 * p, oy + 12 * p, 2 * p, 3 * p);
    ctx.fillStyle = '#000000';
    ctx.fillRect(ox + 14 * p, oy + 4 * p, p, p);
    ctx.fillRect(ox + 17 * p, oy + 4 * p, p, p);
  }

  // Progress bar directly underneath the Annoying Dog
  const barW = 300;
  const barH = 20;
  const barX = Math.round(centerX - barW / 2);
  const barY = 286;

  // Classic crisp white 2px border
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(barX, barY, barW, barH);
  ctx.fillStyle = '#000000';
  ctx.fillRect(barX + 2, barY + 2, barW - 4, barH - 4);

  const innerMaxW = barW - 8;
  const innerW = Math.round(innerMaxW * progress);
  if (innerW > 0) {
    ctx.fillStyle = ready ? '#FFFFFF' : '#7EE8FF';
    ctx.fillRect(barX + 4, barY + 4, innerW, barH - 8);
  }

  // Percentage & status / Click-to-Start prompt
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  const pct = Math.round(progress * 100);

  if (!ready) {
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 16px "Courier New", monospace';
    const label = statusText ? `${statusText} ${pct}%` : `LOADING... ${pct}%`;
    ctx.fillText(label, centerX, barY + barH + 18);
  } else {
    const pulse = 0.5 + 0.5 * Math.sin(timeMs * 0.0055);
    ctx.fillStyle = `rgba(255, 255, 110, ${(0.5 + 0.5 * pulse).toFixed(3)})`;
    ctx.font = 'bold 20px "Courier New", monospace';
    ctx.fillText('CLICK TO START', centerX, barY + barH + 18);

    ctx.fillStyle = '#888888';
    ctx.font = '13px "Courier New", monospace';
    ctx.fillText('100% READY', centerX, barY + barH + 46);
  }

  ctx.restore();
}

export class Renderer {
  constructor(canvasOrCtx = null, manifestData = null) {
    this.canvas = null;
    this.ctx = null;
    this.width = 640;
    this.height = 480;
    this.worldWidth = 320;
    this.worldHeight = 240;

    this.manifest = null;
    this.manifestUrl = './assets/manifest.json';
    this.images = new Map();
    this._normalizedFonts = new Map();

    // Offscreen tint cache: key -> HTMLCanvasElement (bounded LRU-style map)
    this._tintCache = new Map();
    this._maxTintCacheEntries = 512;

    // GML draw state
    this._color = c_white;
    this._alpha = 1.0;
    this._font = null;
    this._halign = fa_left;
    this._valign = fa_top;

    if (canvasOrCtx) {
      this.attachCanvas(canvasOrCtx);
    }
    if (manifestData) {
      this.setManifest(manifestData.manifest || manifestData, manifestData.images || null, manifestData.manifestUrl);
    }
  }

  attachCanvas(canvasOrCtx) {
    if (!canvasOrCtx) return;
    if (typeof canvasOrCtx.getContext === 'function') {
      this.canvas = canvasOrCtx;
      this.ctx = canvasOrCtx.getContext('2d', { alpha: false });
      this.width = canvasOrCtx.width || 640;
      this.height = canvasOrCtx.height || 480;
    } else {
      this.ctx = canvasOrCtx;
      this.canvas = canvasOrCtx.canvas || null;
      this.width = this.canvas?.width || 640;
      this.height = this.canvas?.height || 480;
    }
    if (this.ctx) {
      this.ctx.imageSmoothingEnabled = false;
    }
  }

  async loadManifest(url = './assets/manifest.json', onProgress = null, options = {}) {
    const loaded = await loadManifest(url, onProgress, options);
    this.setManifest(loaded.manifest, loaded.images, loaded.manifestUrl);
    return loaded;
  }

  drawBootScreen(state = {}) {
    drawBootScreen(this, state);
  }

  setManifest(manifest, images = null, manifestUrl = './assets/manifest.json') {
    this.manifest = manifest || {};
    this.manifestUrl = manifestUrl;
    if (images instanceof Map) {
      this.images = images;
    }
    this._tintCache.clear();
    this._normalizedFonts.clear();

    const fonts = this.manifest.fonts || {};
    for (const [name, fontData] of Object.entries(fonts)) {
      if (!fontData) continue;
      const { map, maxH } = normalizeGlyphMap(fontData.glyphs);
      const rawTex = fontData.texture || fontData.image || fontData.png || fontData.file || '';
      const texStr = typeof rawTex === 'string' ? rawTex : (rawTex?.url || rawTex?.file || rawTex?.path || '');
      const textureUrl = resolveAssetUrl(texStr, manifestUrl);
      const lineHeight = Number(fontData.lineHeight) || maxH || Number(fontData.emSize) || 16;
      const spaceGlyph = map.get(32);
      const defaultAdvance = spaceGlyph ? spaceGlyph.shift : Math.max(4, Math.round(lineHeight * 0.5));
      this._normalizedFonts.set(name, {
        ...fontData,
        name,
        textureUrl,
        glyphMap: map,
        lineHeight,
        defaultAdvance,
      });
    }

    if (!this._font) {
      const firstFont = this._normalizedFonts.keys().next();
      if (!firstFont.done) {
        this._font = firstFont.value;
      }
    }
  }

  getSpriteInfo(name) {
    if (!name || !this.manifest?.sprites) return null;
    return this.manifest.sprites[name] || null;
  }

  /**
   * Captures the current rendered canvas frame into a dynamic sprite entry
   * (`sprite_create_from_surface(application_surface, ...)` equivalent for `scr_gameover`).
   * @param {string} [name='__gameover_screenshot__']
   * @param {number|null} [width=null]
   * @param {number|null} [height=null]
   * @returns {string}
   */
  captureScreenshotSprite(name = '__gameover_screenshot__', width = null, height = null) {
    const spriteName = String(name || '__gameover_screenshot__');
    const w = Number(width) > 0 ? Math.round(Number(width)) : (this.canvas?.width || this.width || 640);
    const h = Number(height) > 0 ? Math.round(Number(height)) : (this.canvas?.height || this.height || 480);

    if (!this.manifest) this.manifest = {};
    if (!this.manifest.sprites) this.manifest.sprites = {};
    this.deleteSprite(spriteName);

    const frameKey = `data:sprite/${spriteName}`;
    if (this.canvas && typeof document !== 'undefined') {
      const offscreen = document.createElement('canvas');
      offscreen.width = w;
      offscreen.height = h;
      const octx = offscreen.getContext('2d');
      if (octx) {
        octx.imageSmoothingEnabled = false;
        octx.drawImage(this.canvas, 0, 0, this.canvas.width || w, this.canvas.height || h, 0, 0, w, h);
        this.images.set(frameKey, offscreen);
      }
    }

    this.manifest.sprites[spriteName] = {
      name: spriteName,
      width: w,
      height: h,
      xorigin: 0,
      yorigin: 0,
      playbackSpeed: 1,
      playbackSpeedType: 'FramesPerGameFrame',
      frames: [frameKey],
    };
    return spriteName;
  }

  /**
   * Removes a dynamic sprite and frees any cached offscreen/tinted textures (`sprite_delete` equivalent).
   * @param {string} name
   * @returns {boolean}
   */
  deleteSprite(name) {
    if (!name || !this.manifest?.sprites?.[name]) return false;
    const spr = this.manifest.sprites[name];
    if (Array.isArray(spr.frames)) {
      for (const frame of spr.frames) {
        if (typeof frame === 'string' && frame.startsWith('data:sprite/')) {
          this.images.delete(frame);
        }
      }
    }
    const tintPrefix = `spr:${name}:`;
    for (const key of this._tintCache.keys()) {
      if (key.startsWith(tintPrefix)) {
        this._tintCache.delete(key);
      }
    }
    delete this.manifest.sprites[name];
    return true;
  }

  getFontInfo(name) {
    const fontName = name || this._font;
    if (!fontName) return null;
    return this._normalizedFonts.get(fontName) || null;
  }

  _getImage(url) {
    if (!url) return null;
    return this.images.get(url) || null;
  }

  _getTintedCanvas(cacheKey, img, sx, sy, sw, sh, gmColor) {
    const c = (Number(gmColor) || 0) & 0xFFFFFF;
    if (c === c_white) return null;
    const key = `${cacheKey}|${c}`;
    const existing = this._tintCache.get(key);
    if (existing) {
      // Refresh LRU insertion order
      this._tintCache.delete(key);
      this._tintCache.set(key, existing);
      return existing;
    }

    if (typeof document === 'undefined') return null;
    const offscreen = document.createElement('canvas');
    offscreen.width = sw;
    offscreen.height = sh;
    const octx = offscreen.getContext('2d');
    if (!octx) return null;

    octx.imageSmoothingEnabled = false;
    octx.globalCompositeOperation = 'source-over';
    octx.clearRect(0, 0, sw, sh);
    octx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);

    octx.globalCompositeOperation = 'multiply';
    octx.fillStyle = gmColorToCss(c);
    octx.fillRect(0, 0, sw, sh);

    octx.globalCompositeOperation = 'destination-in';
    octx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);

    if (this._tintCache.size >= this._maxTintCacheEntries) {
      const oldestKey = this._tintCache.keys().next().value;
      this._tintCache.delete(oldestKey);
    }
    this._tintCache.set(key, offscreen);
    return offscreen;
  }

  // Transform modes
  beginWorld(camera = { x: 0, y: 0, width: 320, height: 240 }) {
    if (!this.ctx) return;
    const viewW = camera?.width || this.worldWidth;
    const viewH = camera?.height || this.worldHeight;
    const scaleX = this.width / viewW;
    const scaleY = this.height / viewH;
    const camX = Number(camera?.x) || 0;
    const camY = Number(camera?.y) || 0;
    this.ctx.setTransform(scaleX, 0, 0, scaleY, -Math.round(camX * scaleX), -Math.round(camY * scaleY));
    this.ctx.imageSmoothingEnabled = false;
  }

  beginGUI() {
    if (!this.ctx) return;
    this.ctx.setTransform(1, 0, 0, 1, 0, 0);
    this.ctx.imageSmoothingEnabled = false;
  }

  display_get_gui_width() {
    return this.width;
  }

  display_get_gui_height() {
    return this.height;
  }

  resetDrawState() {
    this._color = c_white;
    this._alpha = 1.0;
    this._halign = fa_left;
    this._valign = fa_top;
  }

  // GML draw state getters/setters
  draw_set_color(c) { this._color = (Number(c) || 0) & 0xFFFFFF; }
  draw_set_colour(c) { this.draw_set_color(c); }
  draw_get_color() { return this._color; }
  draw_get_colour() { return this._color; }

  draw_set_alpha(a) { this._alpha = Math.max(0, Math.min(1, Number(a) ?? 1)); }
  draw_get_alpha() { return this._alpha; }

  draw_set_font(name) { this._font = name; }
  draw_get_font() { return this._font; }

  draw_set_halign(align) { this._halign = Number(align) || 0; }
  draw_get_halign() { return this._halign; }

  draw_set_valign(align) { this._valign = Number(align) || 0; }
  draw_get_valign() { return this._valign; }

  draw_clear(color = c_black) {
    this.draw_clear_alpha(color, 1);
  }

  draw_clear_alpha(color = c_black, alpha = 1) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = Math.max(0, Math.min(1, Number(alpha) ?? 1));
    ctx.fillStyle = gmColorToCss(color);
    ctx.fillRect(0, 0, this.width, this.height);
    ctx.restore();
    ctx.imageSmoothingEnabled = false;
  }

  _resolveSpriteFrame(spriteName, subimg) {
    const spr = typeof spriteName === 'string' ? this.getSpriteInfo(spriteName) : spriteName;
    if (!spr || !Array.isArray(spr.frames) || spr.frames.length === 0) return null;
    const n = spr.frames.length;
    const rawIdx = Math.floor(Number(subimg) || 0);
    const frameIdx = ((rawIdx % n) + n) % n;
    const frame = spr.frames[frameIdx];

    if (typeof frame === 'string') {
      const url = resolveAssetUrl(frame, this.manifestUrl);
      const img = this._getImage(url);
      if (!img) return null;
      return {
        spr,
        img,
        sx: 0,
        sy: 0,
        sw: img.width || spr.width,
        sh: img.height || spr.height,
        cacheKey: `spr:${spr.name || spriteName}:${frameIdx}`,
      };
    }

    const frameUrl = frame.url || frame.file || frame.path || frame.src || spr.texture;
    const url = resolveAssetUrl(frameUrl, this.manifestUrl);
    const img = this._getImage(url);
    if (!img) return null;
    return {
      spr,
      img,
      sx: Number(frame.x) || 0,
      sy: Number(frame.y) || 0,
      sw: Number(frame.w ?? frame.width) || spr.width || img.width,
      sh: Number(frame.h ?? frame.height) || spr.height || img.height,
      cacheKey: `spr:${spr.name || spriteName}:${frameIdx}`,
    };
  }

  draw_sprite(sprite, subimg, x, y) {
    this.draw_sprite_ext(sprite, subimg, x, y, 1, 1, 0, c_white, 1);
  }

  draw_sprite_ext(sprite, subimg, x, y, xscale = 1, yscale = 1, rot = 0, color = c_white, alpha = 1) {
    if (!this.ctx) return;
    const a = Math.max(0, Math.min(1, Number(alpha) ?? 1));
    if (a <= 0 || xscale === 0 || yscale === 0) return;

    const resolved = this._resolveSpriteFrame(sprite, subimg);
    if (!resolved) return;

    const { spr, img, sx, sy, sw, sh, cacheKey } = resolved;
    const xorigin = Number(spr.xorigin) || 0;
    const yorigin = Number(spr.yorigin) || 0;

    const tinted = this._getTintedCanvas(cacheKey, img, sx, sy, sw, sh, color);
    const ctx = this.ctx;
    ctx.save();
    ctx.globalAlpha = a;
    ctx.translate(Number(x) || 0, Number(y) || 0);
    if (rot) {
      ctx.rotate((-Number(rot) * Math.PI) / 180);
    }
    if (xscale !== 1 || yscale !== 1) {
      ctx.scale(Number(xscale), Number(yscale));
    }
    ctx.imageSmoothingEnabled = false;
    if (tinted) {
      ctx.drawImage(tinted, -xorigin, -yorigin);
    } else {
      ctx.drawImage(img, sx, sy, sw, sh, -xorigin, -yorigin, sw, sh);
    }
    ctx.restore();
  }

  draw_sprite_part_ext(sprite, subimg, left, top, width, height, x, y, xscale = 1, yscale = 1, color = c_white, alpha = 1) {
    if (!this.ctx) return;
    const a = Math.max(0, Math.min(1, Number(alpha) ?? 1));
    if (a <= 0 || width <= 0 || height <= 0 || xscale === 0 || yscale === 0) return;

    const resolved = this._resolveSpriteFrame(sprite, subimg);
    if (!resolved) return;

    const { img, sx, sy, sw, sh, cacheKey } = resolved;
    const cl = Math.max(0, Math.min(sw, Number(left) || 0));
    const ct = Math.max(0, Math.min(sh, Number(top) || 0));
    const cw = Math.max(0, Math.min(sw - cl, Number(width) || 0));
    const ch = Math.max(0, Math.min(sh - ct, Number(height) || 0));
    if (cw <= 0 || ch <= 0) return;

    const tinted = this._getTintedCanvas(cacheKey, img, sx, sy, sw, sh, color);
    const ctx = this.ctx;
    const dx = Number(x) || 0;
    const dy = Number(y) || 0;
    if (xscale === 1 && yscale === 1) {
      const prevAlpha = ctx.globalAlpha;
      ctx.globalAlpha = a;
      ctx.imageSmoothingEnabled = false;
      if (tinted) {
        ctx.drawImage(tinted, cl, ct, cw, ch, dx, dy, cw, ch);
      } else {
        ctx.drawImage(img, sx + cl, sy + ct, cw, ch, dx, dy, cw, ch);
      }
      ctx.globalAlpha = prevAlpha;
      return;
    }

    ctx.save();
    ctx.globalAlpha = a;
    ctx.translate(dx, dy);
    ctx.scale(Number(xscale), Number(yscale));
    ctx.imageSmoothingEnabled = false;
    if (tinted) {
      ctx.drawImage(tinted, cl, ct, cw, ch, 0, 0, cw, ch);
    } else {
      ctx.drawImage(img, sx + cl, sy + ct, cw, ch, 0, 0, cw, ch);
    }
    ctx.restore();
  }

  draw_background_ext(bg, x, y, xscale = 1, yscale = 1, rot = 0, color = c_white, alpha = 1) {
    if (!this.ctx) return;
    const a = Math.max(0, Math.min(1, Number(alpha) ?? 1));
    if (a <= 0 || xscale === 0 || yscale === 0) return;

    const resolved = this._resolveSpriteFrame(bg, 0);
    if (!resolved) return;

    const { img, sx, sy, sw, sh, cacheKey } = resolved;
    const tinted = this._getTintedCanvas(cacheKey, img, sx, sy, sw, sh, color);
    const ctx = this.ctx;
    ctx.save();
    ctx.globalAlpha = a;
    ctx.translate(Number(x) || 0, Number(y) || 0);
    if (rot) {
      ctx.rotate((-Number(rot) * Math.PI) / 180);
    }
    if (xscale !== 1 || yscale !== 1) {
      ctx.scale(Number(xscale), Number(yscale));
    }
    ctx.imageSmoothingEnabled = false;
    if (tinted) {
      ctx.drawImage(tinted, 0, 0);
    } else {
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
    }
    ctx.restore();
  }

  draw_background_part_ext(bg, left, top, width, height, x, y, xscale = 1, yscale = 1, color = c_white, alpha = 1) {
    this.draw_sprite_part_ext(bg, 0, left, top, width, height, x, y, xscale, yscale, color, alpha);
  }

  draw_sprite_stretched(sprite, subimg, x, y, w, h) {
    this.draw_sprite_stretched_ext(sprite, subimg, x, y, w, h, c_white, 1);
  }

  draw_sprite_stretched_ext(sprite, subimg, x, y, w, h, color = c_white, alpha = 1) {
    if (!this.ctx) return;
    const a = Math.max(0, Math.min(1, Number(alpha) ?? 1));
    const dw = Number(w) || 0;
    const dh = Number(h) || 0;
    if (a <= 0 || dw === 0 || dh === 0) return;

    const resolved = this._resolveSpriteFrame(sprite, subimg);
    if (!resolved) return;

    const { img, sx, sy, sw, sh, cacheKey } = resolved;
    const tinted = this._getTintedCanvas(cacheKey, img, sx, sy, sw, sh, color);
    const ctx = this.ctx;
    ctx.save();
    ctx.globalAlpha = a;
    ctx.translate(Number(x) || 0, Number(y) || 0);
    if (dw < 0 || dh < 0) {
      ctx.scale(dw < 0 ? -1 : 1, dh < 0 ? -1 : 1);
    }
    ctx.imageSmoothingEnabled = false;
    const absW = Math.abs(dw);
    const absH = Math.abs(dh);
    if (tinted) {
      ctx.drawImage(tinted, 0, 0, absW, absH);
    } else {
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, absW, absH);
    }
    ctx.restore();
  }

  draw_rectangle(x1, y1, x2, y2, outline = false) {
    if (!this.ctx || this._alpha <= 0) return;
    const minX = Math.min(Number(x1) || 0, Number(x2) || 0);
    const maxX = Math.max(Number(x1) || 0, Number(x2) || 0);
    const minY = Math.min(Number(y1) || 0, Number(y2) || 0);
    const maxY = Math.max(Number(y1) || 0, Number(y2) || 0);

    const ctx = this.ctx;
    ctx.save();
    ctx.globalAlpha = this._alpha;
    ctx.fillStyle = gmColorToCss(this._color);

    if (outline) {
      const w = maxX - minX + 1;
      const h = maxY - minY + 1;
      ctx.fillRect(minX, minY, w, 1);
      ctx.fillRect(minX, maxY, w, 1);
      ctx.fillRect(minX, minY, 1, h);
      ctx.fillRect(maxX, minY, 1, h);
    } else {
      ctx.fillRect(minX, minY, maxX - minX + 1, maxY - minY + 1);
    }
    ctx.restore();
  }

  draw_line(x1, y1, x2, y2) {
    this.draw_line_width(x1, y1, x2, y2, 1);
  }

  draw_line_width(x1, y1, x2, y2, w = 1) {
    if (!this.ctx || this._alpha <= 0) return;
    const nx1 = Number(x1) || 0;
    const ny1 = Number(y1) || 0;
    const nx2 = Number(x2) || 0;
    const ny2 = Number(y2) || 0;
    const lw = Math.max(1, Number(w) || 1);

    const ctx = this.ctx;
    ctx.save();
    ctx.globalAlpha = this._alpha;
    if (lw === 1 && (nx1 === nx2 || ny1 === ny2)) {
      ctx.fillStyle = gmColorToCss(this._color);
      const minX = Math.min(nx1, nx2);
      const minY = Math.min(ny1, ny2);
      const width = nx1 === nx2 ? 1 : Math.abs(nx2 - nx1) + 1;
      const height = ny1 === ny2 ? 1 : Math.abs(ny2 - ny1) + 1;
      ctx.fillRect(minX, minY, width, height);
    } else {
      ctx.strokeStyle = gmColorToCss(this._color);
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.moveTo(nx1 + 0.5, ny1 + 0.5);
      ctx.lineTo(nx2 + 0.5, ny2 + 0.5);
      ctx.stroke();
    }
    ctx.restore();
  }

  draw_circle(x, y, r, outline = false) {
    if (!this.ctx || this._alpha <= 0) return;
    const ctx = this.ctx;
    ctx.save();
    ctx.globalAlpha = this._alpha;
    ctx.beginPath();
    ctx.arc(Number(x) || 0, Number(y) || 0, Math.max(0, Number(r) || 0), 0, Math.PI * 2);
    if (outline) {
      ctx.strokeStyle = gmColorToCss(this._color);
      ctx.lineWidth = 1;
      ctx.stroke();
    } else {
      ctx.fillStyle = gmColorToCss(this._color);
      ctx.fill();
    }
    ctx.restore();
  }

  _measureLineWidth(font, line) {
    if (!font) return line.length * 8;
    let width = 0;
    let prevGlyph = null;
    let prevCode = null;
    for (let i = 0; i < line.length; i++) {
      const code = line.charCodeAt(i);
      const glyph = font.glyphMap.get(code);
      if (prevCode !== null) {
        const kern = prevGlyph?.kerning?.[code] ?? glyph?.kerning?.[prevCode];
        if (kern) width += Number(kern) || 0;
      }
      width += glyph ? glyph.shift : font.defaultAdvance;
      prevGlyph = glyph;
      prevCode = code;
    }
    return width;
  }

  _wrapLines(font, text, maxW) {
    const rawLines = splitLinesGM(text);
    if (!(maxW > 0)) return rawLines;
    const out = [];
    for (const rawLine of rawLines) {
      if (this._measureLineWidth(font, rawLine) <= maxW) {
        out.push(rawLine);
        continue;
      }
      const words = rawLine.split(' ');
      let current = '';
      for (const word of words) {
        const candidate = current ? `${current} ${word}` : word;
        if (current && this._measureLineWidth(font, candidate) > maxW) {
          out.push(current);
          current = word;
        } else {
          current = candidate;
        }
      }
      out.push(current);
    }
    return out;
  }

  string_width(text) {
    const font = this.getFontInfo();
    const lines = splitLinesGM(text);
    let maxW = 0;
    for (const line of lines) {
      const w = this._measureLineWidth(font, line);
      if (w > maxW) maxW = w;
    }
    return maxW;
  }

  string_height(text) {
    const font = this.getFontInfo();
    const lineH = font ? font.lineHeight : 16;
    const lines = splitLinesGM(text);
    return lines.length * lineH;
  }

  draw_text(x, y, text) {
    this.draw_text_transformed(x, y, text, 1, 1, 0);
  }

  draw_text_color(x, y, text, c1, _c2, _c3, _c4, alpha) {
    const prevC = this._color;
    const prevA = this._alpha;
    if (c1 !== undefined && c1 !== null) this.draw_set_color(c1);
    if (alpha !== undefined && alpha !== null) this.draw_set_alpha(alpha);
    this.draw_text(x, y, text);
    this._color = prevC;
    this._alpha = prevA;
  }

  draw_text_ext(x, y, text, sep = -1, w = -1) {
    this.draw_text_ext_transformed(x, y, text, sep, w, 1, 1, 0);
  }

  draw_text_transformed(x, y, text, xscale = 1, yscale = 1, angle = 0) {
    this.draw_text_ext_transformed(x, y, text, -1, -1, xscale, yscale, angle);
  }

  draw_text_ext_transformed(x, y, text, sep = -1, w = -1, xscale = 1, yscale = 1, angle = 0) {
    if (!this.ctx || this._alpha <= 0) return;
    const font = this.getFontInfo();
    const lines = this._wrapLines(font, text, w);
    const lineHeight = font ? font.lineHeight : 16;
    const lineStep = sep >= 0 ? Number(sep) : lineHeight;
    const totalHeight = lines.length > 0 ? (lines.length - 1) * lineStep + lineHeight : lineHeight;

    let blockStartY = 0;
    if (this._valign === fa_middle) blockStartY = -totalHeight / 2;
    else if (this._valign === fa_bottom) blockStartY = -totalHeight;

    const ctx = this.ctx;
    ctx.save();
    ctx.globalAlpha = this._alpha;
    ctx.translate(Number(x) || 0, Number(y) || 0);
    if (angle) {
      ctx.rotate((-Number(angle) * Math.PI) / 180);
    }
    if (xscale !== 1 || yscale !== 1) {
      ctx.scale(Number(xscale), Number(yscale));
    }
    ctx.imageSmoothingEnabled = false;

    const fontImg = font ? this._getImage(font.textureUrl) : null;
    if (!font || !fontImg) {
      // Fallback system monospace text when font texture isn't loaded
      ctx.fillStyle = gmColorToCss(this._color);
      ctx.font = `${lineHeight}px monospace`;
      ctx.textBaseline = 'top';
      for (let li = 0; li < lines.length; li++) {
        const line = lines[li];
        const lineW = this._measureLineWidth(font, line);
        let startX = 0;
        if (this._halign === fa_center) startX = -lineW / 2;
        else if (this._halign === fa_right) startX = -lineW;
        ctx.fillText(line, startX, blockStartY + li * lineStep);
      }
      ctx.restore();
      return;
    }

    const tintedSheet = this._getTintedCanvas(
      `font:${font.name}`,
      fontImg,
      0,
      0,
      fontImg.width,
      fontImg.height,
      this._color,
    );
    const srcSheet = tintedSheet || fontImg;

    for (let li = 0; li < lines.length; li++) {
      const line = lines[li];
      const lineW = this._measureLineWidth(font, line);
      let cursorX = 0;
      if (this._halign === fa_center) cursorX = -lineW / 2;
      else if (this._halign === fa_right) cursorX = -lineW;

      const drawY = blockStartY + li * lineStep;
      let prevGlyph = null;
      let prevCode = null;

      for (let i = 0; i < line.length; i++) {
        const code = line.charCodeAt(i);
        const glyph = font.glyphMap.get(code);
        if (!glyph) {
          cursorX += font.defaultAdvance;
          prevGlyph = null;
          prevCode = code;
          continue;
        }
        if (prevCode !== null) {
          const kern = prevGlyph?.kerning?.[code] ?? glyph?.kerning?.[prevCode];
          if (kern) cursorX += Number(kern) || 0;
        }
        if (glyph.w > 0 && glyph.h > 0) {
          ctx.drawImage(
            srcSheet,
            glyph.x,
            glyph.y,
            glyph.w,
            glyph.h,
            cursorX + glyph.offset,
            drawY,
            glyph.w,
            glyph.h,
          );
        }
        cursorX += glyph.shift;
        prevGlyph = glyph;
        prevCode = code;
      }
    }

    ctx.restore();
  }
}
