/**
 * GameMaker Studio 2 compatible keyboard & mapped control input manager.
 * Latches pressed/released edges once per fixed 30 FPS game tick via update().
 */

export const vk_nokey = 0;
export const vk_anykey = 1;
export const vk_backspace = 8;
export const vk_tab = 9;
export const vk_enter = 13;
export const vk_return = 13;
export const vk_shift = 16;
export const vk_control = 17;
export const vk_alt = 18;
export const vk_pause = 19;
export const vk_escape = 27;
export const vk_space = 32;
export const vk_pageup = 33;
export const vk_pagedown = 34;
export const vk_end = 35;
export const vk_home = 36;
export const vk_left = 37;
export const vk_up = 38;
export const vk_right = 39;
export const vk_down = 40;
export const vk_insert = 45;
export const vk_delete = 46;
export const vk_f1 = 112;
export const vk_f2 = 113;
export const vk_f3 = 114;
export const vk_f4 = 115;
export const vk_f5 = 116;
export const vk_f6 = 117;
export const vk_f7 = 118;
export const vk_f8 = 119;
export const vk_f9 = 120;
export const vk_f10 = 121;
export const vk_f11 = 122;
export const vk_f12 = 123;
export const vk_lshift = 160;
export const vk_rshift = 161;
export const vk_lcontrol = 162;
export const vk_rcontrol = 163;
export const vk_lalt = 164;
export const vk_ralt = 165;

/**
 * GML ord(str): returns character code of the first character (uppercased for single letters like 'a' -> 65 if needed,
 * matching standard ASCII charCodeAt while also supporting lowercase checks seamlessly in Input).
 */
export function ord(ch) {
  if (typeof ch !== 'string' || ch.length === 0) return 0;
  return ch.charCodeAt(0);
}

const DEFAULT_CONTROL_MAP = {
  left: ['ArrowLeft'],
  right: ['ArrowRight'],
  up: ['ArrowUp'],
  down: ['ArrowDown'],
  button1: ['KeyZ', 'Enter'],
  button2: ['KeyX', 'ShiftLeft', 'ShiftRight'],
  button3: ['KeyC', 'ControlLeft', 'ControlRight'],
};

const CODE_TO_VK = new Map([
  ['Backspace', [vk_backspace]],
  ['Tab', [vk_tab]],
  ['Enter', [vk_enter]],
  ['NumpadEnter', [vk_enter]],
  ['ShiftLeft', [vk_shift, vk_lshift]],
  ['ShiftRight', [vk_shift, vk_rshift]],
  ['ControlLeft', [vk_control, vk_lcontrol]],
  ['ControlRight', [vk_control, vk_rcontrol]],
  ['AltLeft', [vk_alt, vk_lalt]],
  ['AltRight', [vk_alt, vk_ralt]],
  ['Pause', [vk_pause]],
  ['Escape', [vk_escape]],
  ['Space', [vk_space]],
  ['PageUp', [vk_pageup]],
  ['PageDown', [vk_pagedown]],
  ['End', [vk_end]],
  ['Home', [vk_home]],
  ['ArrowLeft', [vk_left]],
  ['ArrowUp', [vk_up]],
  ['ArrowRight', [vk_right]],
  ['ArrowDown', [vk_down]],
  ['Insert', [vk_insert]],
  ['Delete', [vk_delete]],
]);

for (let i = 1; i <= 12; i++) {
  CODE_TO_VK.set(`F${i}`, [111 + i]);
}
for (let c = 65; c <= 90; c++) {
  const ch = String.fromCharCode(c);
  CODE_TO_VK.set(`Key${ch}`, [c]);
}
for (let d = 0; d <= 9; d++) {
  CODE_TO_VK.set(`Digit${d}`, [48 + d]);
  CODE_TO_VK.set(`Numpad${d}`, [96 + d, 48 + d]);
}

const PREVENT_DEFAULT_CODES = new Set([
  'ArrowLeft',
  'ArrowRight',
  'ArrowUp',
  'ArrowDown',
  'Space',
]);

export class Input {
  constructor(target = typeof window !== 'undefined' ? window : null) {
    this._target = null;

    // Logical codes (KeyboardEvent.code strings and virtual key names)
    this._physicalDown = new Set();
    this._virtualDown = new Set();

    // Pending transitions captured between 30fps ticks
    this._pendingPress = new Set();
    this._pendingRelease = new Set();

    // Latched states for current 30fps tick
    this._held = new Set();
    this._prevHeld = new Set();
    this._pressed = new Set();
    this._released = new Set();

    // Normalized VK code sets for fast keyboard_check(vk_*) / ord('A')
    this._heldVK = new Set();
    this._pressedVK = new Set();
    this._releasedVK = new Set();

    this.controlMap = {
      left: [...DEFAULT_CONTROL_MAP.left],
      right: [...DEFAULT_CONTROL_MAP.right],
      up: [...DEFAULT_CONTROL_MAP.up],
      down: [...DEFAULT_CONTROL_MAP.down],
      button1: [...DEFAULT_CONTROL_MAP.button1],
      button2: [...DEFAULT_CONTROL_MAP.button2],
      button3: [...DEFAULT_CONTROL_MAP.button3],
    };

    this._onKeyDown = this._handleKeyDown.bind(this);
    this._onKeyUp = this._handleKeyUp.bind(this);
    this._onBlur = this._handleBlur.bind(this);

    if (target) {
      this.attach(target);
    }
  }

  attach(target) {
    if (this._target === target) return;
    this.detach();
    if (!target || typeof target.addEventListener !== 'function') return;
    this._target = target;
    target.addEventListener('keydown', this._onKeyDown);
    target.addEventListener('keyup', this._onKeyUp);
    target.addEventListener('blur', this._onBlur);
  }

  detach() {
    if (!this._target || typeof this._target.removeEventListener !== 'function') {
      this._target = null;
      return;
    }
    this._target.removeEventListener('keydown', this._onKeyDown);
    this._target.removeEventListener('keyup', this._onKeyUp);
    this._target.removeEventListener('blur', this._onBlur);
    this._target = null;
  }

  _isCodeRawDown(code) {
    return this._physicalDown.has(code) || this._virtualDown.has(code);
  }

  _handleKeyDown(e) {
    if (PREVENT_DEFAULT_CODES.has(e.code)) {
      e.preventDefault();
    }
    if (e.repeat) return;
    const code = e.code || e.key;
    if (!code) return;
    const wasDown = this._isCodeRawDown(code);
    this._physicalDown.add(code);
    if (!wasDown) {
      this._pendingPress.add(code);
    }
  }

  _handleKeyUp(e) {
    const code = e.code || e.key;
    if (!code) return;
    const wasDown = this._isCodeRawDown(code);
    this._physicalDown.delete(code);
    if (wasDown && !this._isCodeRawDown(code)) {
      this._pendingRelease.add(code);
    }
  }

  _handleBlur() {
    for (const code of this._physicalDown) {
      if (!this._virtualDown.has(code)) {
        this._pendingRelease.add(code);
      }
    }
    this._physicalDown.clear();
  }

  /**
   * Programmatically set a virtual key or control state for automated tests / touch controls.
   * Accepts logical control names ('left', 'right', 'up', 'down', 'button1', 'button2', 'button3'),
   * KeyboardEvent.code strings ('KeyZ', 'ArrowLeft', 'Enter'), or single characters ('Z', 'z').
   */
  setVirtualKey(name, down) {
    const code = this._resolveVirtualTarget(name);
    if (!code) return;
    const isDown = Boolean(down);
    const wasDown = this._isCodeRawDown(code);
    if (isDown) {
      this._virtualDown.add(code);
      if (!wasDown) {
        this._pendingPress.add(code);
      }
    } else {
      this._virtualDown.delete(code);
      if (wasDown && !this._isCodeRawDown(code)) {
        this._pendingRelease.add(code);
      }
    }
  }

  clearVirtualKeys() {
    for (const code of this._virtualDown) {
      if (!this._physicalDown.has(code)) {
        this._pendingRelease.add(code);
      }
    }
    this._virtualDown.clear();
  }

  _resolveVirtualTarget(name) {
    if (typeof name === 'number') {
      for (const [code, vks] of CODE_TO_VK.entries()) {
        if (vks.includes(name)) return code;
      }
      return null;
    }
    if (typeof name !== 'string' || name.length === 0) return null;
    if (Object.prototype.hasOwnProperty.call(this.controlMap, name)) {
      return this.controlMap[name][0];
    }
    if (name.length === 1) {
      const upper = name.toUpperCase();
      if (upper >= 'A' && upper <= 'Z') return `Key${upper}`;
      if (upper >= '0' && upper <= '9') return `Digit${upper}`;
      if (upper === ' ') return 'Space';
    }
    return name;
  }

  /**
   * Latches all key states once per 30 FPS game tick.
   */
  update() {
    this._prevHeld = new Set(this._held);
    this._held.clear();
    this._pressed.clear();
    this._released.clear();

    const allCodes = new Set([
      ...this._physicalDown,
      ...this._virtualDown,
      ...this._pendingPress,
      ...this._pendingRelease,
      ...this._prevHeld,
    ]);

    for (const code of allCodes) {
      const rawDown = this._physicalDown.has(code) || this._virtualDown.has(code);
      const pendingP = this._pendingPress.has(code);
      const pendingR = this._pendingRelease.has(code);
      const wasHeld = this._prevHeld.has(code);

      // A quick press+release within a single tick still produces a 1-tick press + held pulse.
      const heldNow = rawDown || (pendingP && !wasHeld);
      const pressedNow = pendingP || (rawDown && !wasHeld);
      const releasedNow = !heldNow && (wasHeld || pendingR);

      if (heldNow) this._held.add(code);
      if (pressedNow) this._pressed.add(code);
      if (releasedNow) this._released.add(code);
    }

    this._pendingPress.clear();
    this._pendingRelease.clear();
    this._rebuildVKSets();
  }

  _rebuildVKSets() {
    this._heldVK.clear();
    this._pressedVK.clear();
    this._releasedVK.clear();

    for (const code of this._held) {
      const vks = CODE_TO_VK.get(code);
      if (vks) for (const vk of vks) this._heldVK.add(vk);
    }
    for (const code of this._pressed) {
      const vks = CODE_TO_VK.get(code);
      if (vks) for (const vk of vks) this._pressedVK.add(vk);
    }
    for (const code of this._released) {
      const vks = CODE_TO_VK.get(code);
      if (vks) for (const vk of vks) this._releasedVK.add(vk);
    }
  }

  _anyIn(set, codes) {
    for (let i = 0; i < codes.length; i++) {
      if (set.has(codes[i])) return true;
    }
    return false;
  }

  // Mapped control helpers matching Deltarune scr_controls
  left_h() { return this._anyIn(this._held, this.controlMap.left); }
  left_p() { return this._anyIn(this._pressed, this.controlMap.left); }
  left_r() { return this._anyIn(this._released, this.controlMap.left); }

  right_h() { return this._anyIn(this._held, this.controlMap.right); }
  right_p() { return this._anyIn(this._pressed, this.controlMap.right); }
  right_r() { return this._anyIn(this._released, this.controlMap.right); }

  up_h() { return this._anyIn(this._held, this.controlMap.up); }
  up_p() { return this._anyIn(this._pressed, this.controlMap.up); }
  up_r() { return this._anyIn(this._released, this.controlMap.up); }

  down_h() { return this._anyIn(this._held, this.controlMap.down); }
  down_p() { return this._anyIn(this._pressed, this.controlMap.down); }
  down_r() { return this._anyIn(this._released, this.controlMap.down); }

  button1_h() { return this._anyIn(this._held, this.controlMap.button1); }
  button1_p() { return this._anyIn(this._pressed, this.controlMap.button1); }
  button1_r() { return this._anyIn(this._released, this.controlMap.button1); }

  button2_h() { return this._anyIn(this._held, this.controlMap.button2); }
  button2_p() { return this._anyIn(this._pressed, this.controlMap.button2); }
  button2_r() { return this._anyIn(this._released, this.controlMap.button2); }

  button3_h() { return this._anyIn(this._held, this.controlMap.button3); }
  button3_p() { return this._anyIn(this._pressed, this.controlMap.button3); }
  button3_r() { return this._anyIn(this._released, this.controlMap.button3); }

  _matchesKey(codeSet, vkSet, key) {
    if (key === vk_anykey) return codeSet.size > 0;
    if (key === vk_nokey) return codeSet.size === 0;

    if (typeof key === 'number') {
      // Normalize lowercase ASCII a-z (97-122) to A-Z (65-90) like GML ord()
      const normalized = key >= 97 && key <= 122 ? key - 32 : key;
      return vkSet.has(normalized);
    }

    if (typeof key === 'string') {
      if (Object.prototype.hasOwnProperty.call(this.controlMap, key)) {
        return this._anyIn(codeSet, this.controlMap[key]);
      }
      if (codeSet.has(key)) return true;
      if (key.length === 1) {
        const upper = key.toUpperCase().charCodeAt(0);
        return vkSet.has(upper);
      }
    }

    return false;
  }

  keyboard_check(key) {
    return this._matchesKey(this._held, this._heldVK, key);
  }

  keyboard_check_pressed(key) {
    return this._matchesKey(this._pressed, this._pressedVK, key);
  }

  keyboard_check_released(key) {
    return this._matchesKey(this._released, this._releasedVK, key);
  }

  keyboard_clear(key) {
    if (key === undefined || key === null || key === vk_anykey) {
      this._physicalDown.clear();
      this._virtualDown.clear();
      this._pendingPress.clear();
      this._pendingRelease.clear();
      this._held.clear();
      this._prevHeld.clear();
      this._pressed.clear();
      this._released.clear();
      this._heldVK.clear();
      this._pressedVK.clear();
      this._releasedVK.clear();
      return;
    }

    const targetCodes = [];
    if (typeof key === 'number') {
      const normalized = key >= 97 && key <= 122 ? key - 32 : key;
      for (const [code, vks] of CODE_TO_VK.entries()) {
        if (vks.includes(normalized)) targetCodes.push(code);
      }
    } else if (typeof key === 'string') {
      if (Object.prototype.hasOwnProperty.call(this.controlMap, key)) {
        targetCodes.push(...this.controlMap[key]);
      } else if (key.length === 1) {
        const resolved = this._resolveVirtualTarget(key);
        if (resolved) targetCodes.push(resolved);
      } else {
        targetCodes.push(key);
      }
    }

    for (const code of targetCodes) {
      this._physicalDown.delete(code);
      this._virtualDown.delete(code);
      this._pendingPress.delete(code);
      this._pendingRelease.delete(code);
      this._held.delete(code);
      this._prevHeld.delete(code);
      this._pressed.delete(code);
      this._released.delete(code);
    }
    this._rebuildVKSets();
  }
}
