/**
 * GameMaker Studio 2 compatible Room & Camera manager.
 * Handles room registration, room dimensions, persistent instances across transitions,
 * and 320x240 world camera positioning/following.
 */

import { c_black } from './Renderer.js';

export class RoomManager {
  constructor({
    instances = null,
    renderer = null,
    audio = null,
    input = null,
    gameLoop = null,
    engine = null,
  } = {}) {
    this.instances = instances;
    this.renderer = renderer;
    this.audio = audio;
    this.input = input;
    this.gameLoop = gameLoop;
    this.engine = engine;

    this.rooms = new Map();
    this.currentRoom = null;
    this.currentRoomName = null;
    this.room_width = 320;
    this.room_height = 240;
    this.backgroundColor = c_black;
    this.drawBackgroundColor = true;

    this.camera = {
      x: 0,
      y: 0,
      width: 320,
      height: 240,
      followTarget: null,
      clampToRoom: true,
    };

    this._pendingRoom = null;
  }

  get hasPendingRoom() {
    return this._pendingRoom !== null;
  }

  registerRoom(name, roomDef) {
    if (!name || !roomDef) return;
    this.rooms.set(name, {
      name,
      width: Number(roomDef.width) || 320,
      height: Number(roomDef.height) || 240,
      backgroundColor: roomDef.backgroundColor !== undefined ? roomDef.backgroundColor : c_black,
      drawBackgroundColor: roomDef.drawBackgroundColor !== undefined ? Boolean(roomDef.drawBackgroundColor) : true,
      camera: roomDef.camera || null,
      instances: Array.isArray(roomDef.instances) ? roomDef.instances : [],
      onEnter: typeof roomDef.onEnter === 'function' ? roomDef.onEnter : null,
      onExit: typeof roomDef.onExit === 'function' ? roomDef.onExit : null,
    });
  }

  registerRooms(roomMap) {
    if (!roomMap) return;
    if (roomMap instanceof Map) {
      for (const [name, def] of roomMap.entries()) {
        this.registerRoom(name, def);
      }
      return;
    }
    for (const [name, def] of Object.entries(roomMap)) {
      this.registerRoom(name, def);
    }
  }

  getRoomDef(name) {
    return this.rooms.get(name) || null;
  }

  camera_set_view_pos(x, y) {
    let nx = Number(x) || 0;
    let ny = Number(y) || 0;
    if (this.camera.clampToRoom) {
      const maxX = Math.max(0, this.room_width - this.camera.width);
      const maxY = Math.max(0, this.room_height - this.camera.height);
      nx = Math.max(0, Math.min(maxX, nx));
      ny = Math.max(0, Math.min(maxY, ny));
    }
    this.camera.x = nx;
    this.camera.y = ny;
  }

  camera_get_view_x() {
    return this.camera.x;
  }

  camera_get_view_y() {
    return this.camera.y;
  }

  camera_get_view_width() {
    return this.camera.width;
  }

  camera_get_view_height() {
    return this.camera.height;
  }

  camera_set_view_size(width, height) {
    this.camera.width = Number(width) || 320;
    this.camera.height = Number(height) || 240;
  }

  camera_set_follow(target, options = {}) {
    this.camera.followTarget = target || null;
    if (options.clampToRoom !== undefined) {
      this.camera.clampToRoom = Boolean(options.clampToRoom);
    }
    if (options.width !== undefined) {
      this.camera.width = Number(options.width) || 320;
    }
    if (options.height !== undefined) {
      this.camera.height = Number(options.height) || 240;
    }
  }

  updateCamera() {
    const target = this.camera.followTarget;
    if (!target || target.destroyed) return;

    const targetX = Number(target.x) || 0;
    const targetY = Number(target.y) || 0;
    this.camera_set_view_pos(
      targetX - this.camera.width / 2,
      targetY - this.camera.height / 2,
    );
  }

  room_goto(name, options = {}) {
    if (!this.rooms.has(name)) {
      throw new Error(`RoomManager.room_goto: Unknown room "${name}"`);
    }
    if (this.gameLoop?.isStepping && !options.immediate) {
      this._pendingRoom = { name, options };
      return;
    }
    this._transitionTo(name, options);
  }

  room_restart(options = {}) {
    if (!this.currentRoomName) return;
    this.room_goto(this.currentRoomName, options);
  }

  applyPendingRoom() {
    if (!this._pendingRoom) return false;
    const { name, options } = this._pendingRoom;
    this._pendingRoom = null;
    this._transitionTo(name, options);
    return true;
  }

  _transitionTo(name, options = {}) {
    const nextDef = this.rooms.get(name);
    if (!nextDef) return;

    const prevDef = this.currentRoom;
    const prevName = this.currentRoomName;

    // 1. Trigger Room End on all active instances & exit hook
    if (this.instances) {
      const snapshot = this.instances.getActive();
      for (let i = 0; i < snapshot.length; i++) {
        const inst = snapshot[i];
        if (!inst.destroyed) {
          inst.roomEnd();
        }
      }
    }
    if (prevDef?.onExit) {
      prevDef.onExit(this, { nextRoom: name, options });
    }

    // 2. Remove non-persistent instances
    if (this.instances) {
      this.instances.clearNonPersistent();
    }

    // 3. Apply new room properties and camera defaults
    this.currentRoom = nextDef;
    this.currentRoomName = nextDef.name;
    this.room_width = nextDef.width;
    this.room_height = nextDef.height;
    this.backgroundColor = nextDef.backgroundColor;
    this.drawBackgroundColor = nextDef.drawBackgroundColor;

    this.camera.width = Number(nextDef.camera?.width) || 320;
    this.camera.height = Number(nextDef.camera?.height) || 240;
    this.camera.clampToRoom = nextDef.camera?.clampToRoom !== undefined
      ? Boolean(nextDef.camera.clampToRoom)
      : true;
    this.camera.followTarget = nextDef.camera?.follow || null;
    this.camera_set_view_pos(
      Number(nextDef.camera?.x) || 0,
      Number(nextDef.camera?.y) || 0,
    );

    // 4. Spawn room instances
    const spawned = [];
    if (this.instances && Array.isArray(nextDef.instances)) {
      for (const spec of nextDef.instances) {
        if (!spec || !spec.object) continue;
        const inst = spec.depth !== undefined
          ? this.instances.instance_create_depth(spec.x || 0, spec.y || 0, spec.depth, spec.object, spec.props || null)
          : this.instances.instance_create(spec.x || 0, spec.y || 0, spec.object, spec.props || null);
        if (typeof spec.init === 'function') {
          spec.init(inst, this);
        }
        spawned.push(inst);
      }
    }

    // If camera.follow was specified as an objectName string, resolve the first matching instance
    if (typeof this.camera.followTarget === 'string' && this.instances) {
      this.camera.followTarget = this.instances.instance_find(this.camera.followTarget, 0);
    }

    // 5. Room onEnter callback
    if (nextDef.onEnter) {
      nextDef.onEnter(this, { prevRoom: prevName, spawned, options });
    }

    // 6. Trigger Room Start on all active instances (persistent + newly spawned)
    if (this.instances) {
      const snapshot = this.instances.getActive();
      for (let i = 0; i < snapshot.length; i++) {
        const inst = snapshot[i];
        if (!inst.destroyed) {
          inst.roomStart();
        }
      }
    }

    this.updateCamera();
  }
}
