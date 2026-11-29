/**
 * GameMaker Studio 2 compatible GMObject base class and InstanceManager registry.
 * Handles instance lifecycle, sprite bounding boxes, AABB collision queries, and `with` iteration.
 */

import { c_white } from './Renderer.js';

export const noone = null;

let _nextInstanceId = 100001;
let _pendingCreationContext = null;

function resolveSpriteBBox(spriteMeta) {
  if (!spriteMeta) return null;
  const w = Number(spriteMeta.width) || 0;
  const h = Number(spriteMeta.height) || 0;
  const xorigin = Number(spriteMeta.xorigin) || 0;
  const yorigin = Number(spriteMeta.yorigin) || 0;

  const bbox = spriteMeta.bbox || {};
  const left = Number(bbox.left ?? spriteMeta.bbox_left ?? 0);
  const right = Number(bbox.right ?? spriteMeta.bbox_right ?? (w > 0 ? w - 1 : 0));
  const top = Number(bbox.top ?? spriteMeta.bbox_top ?? 0);
  const bottom = Number(bbox.bottom ?? spriteMeta.bbox_bottom ?? (h > 0 ? h - 1 : 0));

  return { w, h, xorigin, yorigin, left, right, top, bottom };
}

function boxesOverlap(a, b) {
  if (!a || !b) return false;
  return a.minX < b.maxX && a.maxX > b.minX && a.minY < b.maxY && a.maxY > b.minY;
}

export class GMObject {
  static objectName = 'GMObject';

  constructor(options = {}) {
    const ctx = _pendingCreationContext;
    const manager = options._manager || ctx?.manager || null;
    const engine = options._engine || ctx?.engine || manager?.engine || null;

    this.id = _nextInstanceId++;
    this.objectName = options.objectName || this.constructor.objectName || this.constructor.name;
    this._manager = manager;
    this._engine = engine;

    const initX = Number(options.x ?? ctx?.x ?? 0);
    const initY = Number(options.y ?? ctx?.y ?? 0);
    this.x = initX;
    this.y = initY;
    this.xprevious = initX;
    this.yprevious = initY;
    this.xstart = initX;
    this.ystart = initY;

    // Default object properties (manifest defaults first, then explicit options)
    const objMeta = manager?.manifest?.objects?.[this.objectName] || null;
    this.sprite_index = objMeta?.sprite ?? objMeta?.sprite_index ?? null;
    this.mask_index = objMeta?.mask ?? null;
    this.image_index = 0;
    this.image_speed = 1;
    this.image_xscale = 1;
    this.image_yscale = 1;
    this.image_angle = 0;
    this.image_alpha = 1;
    this.image_blend = c_white;

    this.depth = Number(objMeta?.depth ?? 0);
    this.visible = objMeta?.visible !== undefined ? Boolean(objMeta.visible) : true;
    this.solid = objMeta?.solid !== undefined ? Boolean(objMeta.solid) : false;
    this.persistent = objMeta?.persistent !== undefined ? Boolean(objMeta.persistent) : false;

    this.alarm = new Array(12).fill(-1);
    this._hspeed = 0;
    this._vspeed = 0;
    this._speed = 0;
    this._direction = 0;
    this.destroyed = false;

    if (options.depth !== undefined) this.depth = Number(options.depth);
    if (options.sprite_index !== undefined) this.sprite_index = options.sprite_index;
    if (options.visible !== undefined) this.visible = Boolean(options.visible);
    if (options.solid !== undefined) this.solid = Boolean(options.solid);
    if (options.persistent !== undefined) this.persistent = Boolean(options.persistent);
  }

  get hspeed() { return this._hspeed; }
  set hspeed(val) {
    this._hspeed = Number(val) || 0;
    this._syncPolarFromCartesian();
  }

  get vspeed() { return this._vspeed; }
  set vspeed(val) {
    this._vspeed = Number(val) || 0;
    this._syncPolarFromCartesian();
  }

  get speed() { return this._speed; }
  set speed(val) {
    this._speed = Number(val) || 0;
    this._syncCartesianFromPolar();
  }

  get direction() { return this._direction; }
  set direction(val) {
    const deg = Number(val) || 0;
    this._direction = ((deg % 360) + 360) % 360;
    this._syncCartesianFromPolar();
  }

  _syncPolarFromCartesian() {
    this._speed = Math.hypot(this._hspeed, this._vspeed);
    if (this._speed > 0) {
      const deg = (Math.atan2(-this._vspeed, this._hspeed) * 180) / Math.PI;
      this._direction = ((deg % 360) + 360) % 360;
    }
  }

  _syncCartesianFromPolar() {
    const rad = (this._direction * Math.PI) / 180;
    this._hspeed = this._speed * Math.cos(rad);
    this._vspeed = -this._speed * Math.sin(rad);
    if (Math.abs(this._hspeed) < 1e-12) this._hspeed = 0;
    if (Math.abs(this._vspeed) < 1e-12) this._vspeed = 0;
  }

  _getMaskSpriteMeta() {
    const maskName = this.mask_index || this.sprite_index;
    if (!maskName || !this._manager?.manifest?.sprites) return null;
    return this._manager.manifest.sprites[maskName] || null;
  }

  _getDisplaySpriteMeta() {
    if (!this.sprite_index || !this._manager?.manifest?.sprites) return null;
    return this._manager.manifest.sprites[this.sprite_index] || null;
  }

  /**
   * Computes continuous half-open AABB [minX, maxX) x [minY, maxY) in world coordinates at (posX, posY).
   * Handles negative xscale/yscale mirroring around origin and non-zero image_angle.
   */
  getBoundingBoxAt(posX = this.x, posY = this.y) {
    const meta = resolveSpriteBBox(this._getMaskSpriteMeta());
    if (!meta) return null;

    const sx = Number(this.image_xscale) || 0;
    const sy = Number(this.image_yscale) || 0;
    if (sx === 0 || sy === 0) return null;

    const cLeft = (meta.left - meta.xorigin) * sx;
    const cRight = (meta.right + 1 - meta.xorigin) * sx;
    const cTop = (meta.top - meta.yorigin) * sy;
    const cBottom = (meta.bottom + 1 - meta.yorigin) * sy;

    const localMinX = Math.min(cLeft, cRight);
    const localMaxX = Math.max(cLeft, cRight);
    const localMinY = Math.min(cTop, cBottom);
    const localMaxY = Math.max(cTop, cBottom);

    if (!this.image_angle) {
      return {
        minX: posX + localMinX,
        maxX: posX + localMaxX,
        minY: posY + localMinY,
        maxY: posY + localMaxY,
      };
    }

    const rad = (-Number(this.image_angle) * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    const corners = [
      [localMinX, localMinY],
      [localMaxX, localMinY],
      [localMaxX, localMaxY],
      [localMinX, localMaxY],
    ];
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (let i = 0; i < 4; i++) {
      const rx = corners[i][0] * cos - corners[i][1] * sin;
      const ry = corners[i][0] * sin + corners[i][1] * cos;
      if (rx < minX) minX = rx;
      if (rx > maxX) maxX = rx;
      if (ry < minY) minY = ry;
      if (ry > maxY) maxY = ry;
    }

    return {
      minX: posX + minX,
      maxX: posX + maxX,
      minY: posY + minY,
      maxY: posY + maxY,
    };
  }

  getBoundingBox() {
    return this.getBoundingBoxAt(this.x, this.y);
  }

  get bbox_left() {
    const box = this.getBoundingBox();
    return box ? Math.floor(box.minX) : Math.floor(this.x);
  }

  get bbox_right() {
    const box = this.getBoundingBox();
    return box ? Math.floor(box.maxX - 1) : Math.floor(this.x);
  }

  get bbox_top() {
    const box = this.getBoundingBox();
    return box ? Math.floor(box.minY) : Math.floor(this.y);
  }

  get bbox_bottom() {
    const box = this.getBoundingBox();
    return box ? Math.floor(box.maxY - 1) : Math.floor(this.y);
  }

  get sprite_width() {
    const meta = this._getDisplaySpriteMeta();
    return meta ? (Number(meta.width) || 0) * this.image_xscale : 0;
  }

  get sprite_height() {
    const meta = this._getDisplaySpriteMeta();
    return meta ? (Number(meta.height) || 0) * this.image_yscale : 0;
  }

  get sprite_xoffset() {
    const meta = this._getDisplaySpriteMeta();
    return meta ? (Number(meta.xorigin) || 0) * this.image_xscale : 0;
  }

  get sprite_yoffset() {
    const meta = this._getDisplaySpriteMeta();
    return meta ? (Number(meta.yorigin) || 0) * this.image_yscale : 0;
  }

  get image_number() {
    const meta = this._getDisplaySpriteMeta();
    return Array.isArray(meta?.frames) ? meta.frames.length : 0;
  }

  // Lifecycle hooks
  create() {}
  destroy() {}
  cleanUp() {}
  beginStep() {}
  step() {}
  endStep() {}
  onAlarm(_index) {}
  roomStart() {}
  roomEnd() {}
  gameStart() {}

  draw_self(renderer) {
    if (this.sprite_index && renderer) {
      renderer.draw_sprite_ext(
        this.sprite_index,
        this.image_index,
        this.x,
        this.y,
        this.image_xscale,
        this.image_yscale,
        this.image_angle,
        this.image_blend,
        this.image_alpha,
      );
    }
  }

  draw(renderer) {
    this.draw_self(renderer);
  }

  drawGUI(_renderer) {}

  // Convenience GM instance & collision helpers delegated to InstanceManager
  place_meeting(x, y, target) {
    return this._manager ? this._manager.place_meeting(this, x, y, target) : false;
  }

  instance_place(x, y, target) {
    return this._manager ? this._manager.instance_place(this, x, y, target) : noone;
  }

  collision_rectangle(x1, y1, x2, y2, target, prec = false, notme = true) {
    return this._manager
      ? this._manager.collision_rectangle(x1, y1, x2, y2, target, prec, notme, this)
      : noone;
  }

  instance_create(x, y, target, props = null) {
    return this._manager ? this._manager.instance_create(x, y, target, props) : null;
  }

  instance_create_depth(x, y, depth, target, props = null) {
    return this._manager ? this._manager.instance_create_depth(x, y, depth, target, props) : null;
  }

  instance_exists(target) {
    return this._manager ? this._manager.instance_exists(target) : false;
  }

  instance_destroy(target = undefined) {
    if (!this._manager) {
      if (target === undefined || target === this) {
        if (!this.destroyed) {
          this.destroyed = true;
          this.destroy();
        }
      }
      return;
    }
    this._manager.instance_destroy(target === undefined ? this : target);
  }

  instance_find(target, n = 0) {
    return this._manager ? this._manager.instance_find(target, n) : noone;
  }

  instance_number(target) {
    return this._manager ? this._manager.instance_number(target) : 0;
  }

  withInstances(target, callback) {
    if (this._manager) {
      this._manager.withInstances(target, callback);
    }
  }
}

export class InstanceManager {
  constructor({ manifest = null, engine = null } = {}) {
    this.manifest = manifest;
    this.engine = engine;
    this.instances = [];
    this.classRegistry = new Map();
  }

  setManifest(manifest) {
    this.manifest = manifest;
  }

  setEngine(engine) {
    this.engine = engine;
    for (const inst of this.instances) {
      inst._engine = engine;
    }
  }

  registerObjectClass(nameOrClass, cls = null) {
    if (typeof nameOrClass === 'function') {
      const key = nameOrClass.objectName || nameOrClass.name;
      this.classRegistry.set(key, nameOrClass);
      return;
    }
    if (typeof nameOrClass === 'string' && typeof cls === 'function') {
      if (!cls.objectName || cls.objectName === 'GMObject') {
        cls.objectName = nameOrClass;
      }
      this.classRegistry.set(nameOrClass, cls);
    }
  }

  registerObjects(classMap) {
    if (!classMap) return;
    if (classMap instanceof Map) {
      for (const [name, cls] of classMap.entries()) {
        this.registerObjectClass(name, cls);
      }
      return;
    }
    for (const [name, cls] of Object.entries(classMap)) {
      this.registerObjectClass(name, cls);
    }
  }

  resolveClass(target) {
    if (typeof target === 'function') return target;
    if (typeof target === 'string') return this.classRegistry.get(target) || null;
    return null;
  }

  matchesTarget(inst, target) {
    if (!inst || inst.destroyed) return false;
    if (target === 'all') return true;
    if (target === 'solid') return Boolean(inst.solid);
    if (Array.isArray(target)) {
      for (let i = 0; i < target.length; i++) {
        if (this.matchesTarget(inst, target[i])) return true;
      }
      return false;
    }
    if (target instanceof GMObject) return inst === target;
    if (typeof target === 'function') return inst instanceof target;
    if (typeof target === 'string') {
      const cls = this.classRegistry.get(target);
      if (cls && inst instanceof cls) return true;
      if (inst.objectName === target) return true;
      // Check manifest object parent chain if present
      const objs = this.manifest?.objects;
      if (objs) {
        let cur = inst.objectName;
        const visited = new Set();
        while (cur && !visited.has(cur)) {
          if (cur === target) return true;
          visited.add(cur);
          cur = objs[cur]?.parent || null;
        }
      }
      return false;
    }
    return false;
  }

  findMatching(target) {
    const out = [];
    for (let i = 0; i < this.instances.length; i++) {
      const inst = this.instances[i];
      if (!inst.destroyed && this.matchesTarget(inst, target)) {
        out.push(inst);
      }
    }
    return out;
  }

  getAll() {
    return this.instances;
  }

  getActive() {
    return this.instances.filter((inst) => !inst.destroyed);
  }

  getDrawSorted() {
    const active = this.getActive();
    active.sort((a, b) => {
      if (b.depth !== a.depth) return b.depth - a.depth;
      return a.id - b.id;
    });
    return active;
  }

  addInstance(inst) {
    if (!inst) return null;
    inst._manager = this;
    inst._engine = this.engine;
    if (!this.instances.includes(inst)) {
      this.instances.push(inst);
    }
    return inst;
  }

  createInstance(x, y, target, props = null) {
    const Cls = this.resolveClass(target);
    const objectName = typeof target === 'string'
      ? target
      : (Cls?.objectName || Cls?.name || 'GMObject');

    const prevCtx = _pendingCreationContext;
    _pendingCreationContext = {
      manager: this,
      engine: this.engine,
      x: Number(x) || 0,
      y: Number(y) || 0,
    };

    let inst;
    try {
      if (Cls) {
        inst = new Cls({
          ...(props || {}),
          x: Number(x) || 0,
          y: Number(y) || 0,
          objectName,
          _manager: this,
          _engine: this.engine,
        });
      } else {
        inst = new GMObject({
          ...(props || {}),
          x: Number(x) || 0,
          y: Number(y) || 0,
          objectName,
          _manager: this,
          _engine: this.engine,
        });
      }
    } finally {
      _pendingCreationContext = prevCtx;
    }

    if (props && typeof props === 'object') {
      for (const [key, val] of Object.entries(props)) {
        if (key !== '_manager' && key !== '_engine') {
          inst[key] = val;
        }
      }
    }

    inst._manager = this;
    inst._engine = this.engine;
    this.instances.push(inst);
    inst.create();
    return inst;
  }

  instance_create(x, y, target, props = null) {
    return this.createInstance(x, y, target, props);
  }

  instance_create_depth(x, y, depth, target, props = null) {
    return this.createInstance(x, y, target, {
      ...(props || {}),
      depth: Number(depth) || 0,
    });
  }

  instance_exists(target) {
    if (!target) return false;
    if (target instanceof GMObject) {
      return !target.destroyed && this.instances.includes(target);
    }
    for (let i = 0; i < this.instances.length; i++) {
      const inst = this.instances[i];
      if (!inst.destroyed && this.matchesTarget(inst, target)) {
        return true;
      }
    }
    return false;
  }

  instance_destroy(target) {
    if (!target) return;
    if (target instanceof GMObject) {
      if (!target.destroyed) {
        target.destroyed = true;
        target.destroy();
      }
      return;
    }
    const targets = this.findMatching(target);
    for (let i = 0; i < targets.length; i++) {
      const inst = targets[i];
      if (!inst.destroyed) {
        inst.destroyed = true;
        inst.destroy();
      }
    }
  }

  instance_find(target, n = 0) {
    const idx = Math.floor(Number(n) || 0);
    if (idx < 0) return noone;
    let count = 0;
    for (let i = 0; i < this.instances.length; i++) {
      const inst = this.instances[i];
      if (!inst.destroyed && this.matchesTarget(inst, target)) {
        if (count === idx) return inst;
        count += 1;
      }
    }
    return noone;
  }

  instance_number(target) {
    let count = 0;
    for (let i = 0; i < this.instances.length; i++) {
      const inst = this.instances[i];
      if (!inst.destroyed && this.matchesTarget(inst, target)) {
        count += 1;
      }
    }
    return count;
  }

  withInstances(target, callback) {
    if (typeof callback !== 'function') return;
    const snapshot = this.findMatching(target);
    for (let i = 0; i < snapshot.length; i++) {
      const inst = snapshot[i];
      if (!inst.destroyed) {
        callback(inst, i);
      }
    }
  }

  place_meeting(selfInst, x, y, target) {
    return this.instance_place(selfInst, x, y, target) !== noone;
  }

  instance_place(selfInst, x, y, target) {
    if (!selfInst || selfInst.destroyed) return noone;
    const selfBox = selfInst.getBoundingBoxAt(Number(x), Number(y));
    if (!selfBox) return noone;

    for (let i = 0; i < this.instances.length; i++) {
      const other = this.instances[i];
      if (other === selfInst || other.destroyed) continue;
      if (!this.matchesTarget(other, target)) continue;
      const otherBox = other.getBoundingBox();
      if (boxesOverlap(selfBox, otherBox)) {
        return other;
      }
    }
    return noone;
  }

  collision_rectangle(x1, y1, x2, y2, target, _prec = false, notme = true, selfInst = null) {
    const minX = Math.min(Number(x1) || 0, Number(x2) || 0);
    const rawMaxX = Math.max(Number(x1) || 0, Number(x2) || 0);
    const minY = Math.min(Number(y1) || 0, Number(y2) || 0);
    const rawMaxY = Math.max(Number(y1) || 0, Number(y2) || 0);

    const queryBox = {
      minX,
      maxX: rawMaxX > minX ? rawMaxX : minX + 1e-6,
      minY,
      maxY: rawMaxY > minY ? rawMaxY : minY + 1e-6,
    };

    for (let i = 0; i < this.instances.length; i++) {
      const other = this.instances[i];
      if (other.destroyed) continue;
      if (notme && selfInst && other === selfInst) continue;
      if (!this.matchesTarget(other, target)) continue;
      const otherBox = other.getBoundingBox();
      if (boxesOverlap(queryBox, otherBox)) {
        return other;
      }
    }
    return noone;
  }

  prune() {
    if (this.instances.length === 0) return;
    const kept = [];
    for (let i = 0; i < this.instances.length; i++) {
      const inst = this.instances[i];
      if (inst.destroyed) {
        inst.cleanUp();
      } else {
        kept.push(inst);
      }
    }
    this.instances = kept;
  }

  clearNonPersistent() {
    const kept = [];
    for (let i = 0; i < this.instances.length; i++) {
      const inst = this.instances[i];
      if (!inst.destroyed && inst.persistent) {
        kept.push(inst);
      } else {
        inst.destroyed = true;
        inst.cleanUp();
      }
    }
    this.instances = kept;
  }
}
