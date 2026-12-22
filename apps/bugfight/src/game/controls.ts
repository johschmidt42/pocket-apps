import { FIELD, KEY_SPEED, TICK_SECONDS } from "../sim/field.ts";
import type { Input } from "../sim/input.ts";
import {
  firstPad,
  IDLE_PAD,
  inUse,
  pressedSince,
  readPad,
  shake,
  type PadButtonName,
  type Rumble,
} from "./gamepad.ts";

/** "locked": the browser keeps the pointer. "free": the pointer is visible to the system, and Seven goes to it. */
export type PointerMode = "locked" | "free";

/** The device that the player used last: the mouse and the keys, or a gamepad. The hints show its buttons. */
export type Device = "mouse" | "gamepad";

/** Turns the mouse, the keys and a gamepad into the input of the sim. */
export type Controls = {
  /** The input for the next tick. Call it once per tick. `x` and `y` are the position of Seven. */
  read: (x: number, y: number) => Input;
  /** Asks the browser to hide the pointer and to keep it in the window. Call it in a click. */
  lock: () => void;
  /** Gives the pointer back. */
  release: () => void;
  pointer: () => PointerMode;
  device: () => Device;
  /** The player used the gamepad in a menu: the device is the gamepad now. */
  padUsed: () => void;
  /** Lets the gamepad shake for a moment, if it is in use and can. */
  rumble: (rumble: Rumble) => void;
  dispose: () => void;
};

/** A turn of the mouse wheel by this many pixels changes the weapon. One notch of a mouse wheel is about 100 pixels. */
const WHEEL_STEP_PIXELS = 50;
/** A wheel event in lines (some mice) counts as this many pixels per line. */
const PIXELS_PER_LINE = 33;
/** After a change, the wheel does nothing for this time. A touchpad sends many small turns for one swipe. */
const WHEEL_PAUSE_MILLISECONDS = 250;

/** After the user frees the pointer with Esc, Chrome refuses a new lock for about one second. */
const LOCK_RETRY_MILLISECONDS = 1300;

const KEYS_LEFT = ["ArrowLeft", "KeyA"];
const KEYS_RIGHT = ["ArrowRight", "KeyD"];
const KEYS_UP = ["ArrowUp", "KeyW"];
const KEYS_DOWN = ["ArrowDown", "KeyS"];
const KEYS_OF_THE_GAME = [...KEYS_LEFT, ...KEYS_RIGHT, ...KEYS_UP, ...KEYS_DOWN, "Space"];

/** The buttons of a gamepad for each action. A or RT fires as long as it is held; the others act once per press. */
const PAD_FIRE: PadButtonName[] = ["a", "rt"];
const PAD_SPECIAL: PadButtonName[] = ["x", "lt"];
const PAD_NEXT: PadButtonName[] = ["rb", "lb", "y"];

/**
 * Listens on `element` (the picture of the field) and on the window.
 * `onPause` runs when the player leaves the game: the Esc key, a lost pointer lock, or another window.
 * `onGear` runs when the player wants to see the gear in a game: the button View of a gamepad.
 */
export function createControls(
  element: HTMLElement,
  onPause: () => void,
  onGear: () => void,
): Controls {
  /** The gamepad in the last tick: a press is a button that is held now and was not then. */
  let pad = IDLE_PAD;
  /** True while A or RT is still held from the menu: it fires only after a new press. */
  let fireHeldOver = false;
  let device: Device = "mouse";
  /** The mouse moves since the last tick, in field units. Only with a locked pointer. */
  let pendingX = 0;
  let pendingY = 0;
  /** The place of the free pointer on the field. Seven goes there. */
  let target: { x: number; y: number } | null = null;
  let mouseFire = false;
  /** The weapon that the player chose with a key or with the mouse wheel since the last tick. */
  let chosen: Input["weapon"] = null;
  /** True after a press of the right mouse button or the key F since the last tick: fire one special charge. */
  let special = false;
  /** The turn of the wheel since the last change, in pixels, and the time until the wheel works again. */
  let wheelTurn = 0;
  let wheelQuietUntil = 0;
  let wantLock = false;
  let retry: ReturnType<typeof setTimeout> | undefined;
  const held = new Set<string>();

  const locked = () => document.pointerLockElement === element;
  const anyHeld = (codes: string[]) => codes.some((code) => held.has(code));

  const requestLock = async (): Promise<boolean> => {
    try {
      await element.requestPointerLock();
      return true;
    } catch {
      return false;
    }
  };

  const onMouseMove = (event: MouseEvent) => {
    device = "mouse";
    const box = element.getBoundingClientRect();
    if (box.width === 0) return;
    const unitsPerPixel = FIELD.width / box.width;
    if (locked()) {
      pendingX += event.movementX * unitsPerPixel;
      pendingY -= event.movementY * unitsPerPixel;
    } else {
      target = {
        x: (event.clientX - box.left) * unitsPerPixel - FIELD.width / 2,
        y: FIELD.height / 2 - (event.clientY - box.top) * unitsPerPixel,
      };
    }
  };
  const onMouseDown = (event: MouseEvent) => {
    device = "mouse";
    if (event.button === 0) mouseFire = true;
    // The right mouse button fires the special weapon: one charge per press.
    if (event.button === 2) special = true;
  };
  const onMouseUp = (event: MouseEvent) => {
    if (event.button === 0) mouseFire = false;
  };
  // The right mouse button fires the special weapon. It must not open the menu of the browser in a game.
  const onContextMenu = (event: MouseEvent) => {
    event.preventDefault();
  };
  // The wheel changes the weapon (in the campaign, the special weapon). Over the field, it does not scroll the page.
  const onWheel = (event: WheelEvent) => {
    event.preventDefault();
    if (event.timeStamp < wheelQuietUntil) return;
    wheelTurn +=
      event.deltaMode === WheelEvent.DOM_DELTA_LINE ? event.deltaY * PIXELS_PER_LINE : event.deltaY;
    if (Math.abs(wheelTurn) < WHEEL_STEP_PIXELS) return;
    wheelTurn = 0;
    wheelQuietUntil = event.timeStamp + WHEEL_PAUSE_MILLISECONDS;
    // A key in the same tick wins.
    chosen ??= "next";
  };
  const onKeyDown = (event: KeyboardEvent) => {
    // With a locked pointer, a real browser takes the Esc key and ends the lock: then the change
    // of the lock pauses the game. If the key reaches the page, it pauses the game too.
    if (event.code === "Escape") onPause();
    if (event.code === "Digit1") chosen = "primary";
    if (event.code === "Digit2") chosen = "spray";
    // The same as the mouse wheel: the next weapon, or in the campaign the next special weapon.
    if (event.code === "KeyE" && !event.repeat) chosen = "next";
    // A key that the player holds sends more presses. Only the first one fires.
    if (event.code === "KeyF" && !event.repeat) special = true;
    if (!KEYS_OF_THE_GAME.includes(event.code)) return;
    device = "mouse";
    held.add(event.code);
    // With the keys, Seven does not go to the pointer.
    target = null;
  };
  const onKeyUp = (event: KeyboardEvent) => held.delete(event.code);
  const onLockChange = () => {
    if (locked()) {
      target = null;
    } else if (wantLock) {
      wantLock = false;
      onPause();
    }
  };
  const onBlur = () => {
    held.clear();
    mouseFire = false;
    onPause();
  };

  document.addEventListener("mousemove", onMouseMove);
  window.addEventListener("mousedown", onMouseDown);
  window.addEventListener("mouseup", onMouseUp);
  element.addEventListener("contextmenu", onContextMenu);
  element.addEventListener("wheel", onWheel, { passive: false });
  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  document.addEventListener("pointerlockchange", onLockChange);
  window.addEventListener("blur", onBlur);

  return {
    read(x, y) {
      const before = pad;
      pad = readPad(firstPad());
      const pressed = pressedSince(pad, before);
      if (inUse(pad)) {
        device = "gamepad";
        // With the gamepad, Seven does not go to the pointer, as with the keys.
        target = null;
      }
      let moveX = pendingX;
      let moveY = pendingY;
      pendingX = 0;
      pendingY = 0;
      if (target !== null && !locked()) {
        moveX += target.x - x;
        moveY += target.y - y;
      }
      const keyX = Number(anyHeld(KEYS_RIGHT)) - Number(anyHeld(KEYS_LEFT));
      const keyY = Number(anyHeld(KEYS_UP)) - Number(anyHeld(KEYS_DOWN));
      if (keyX !== 0 || keyY !== 0) {
        // The same speed in all directions, also on a diagonal.
        const distance = (KEY_SPEED * TICK_SECONDS) / Math.hypot(keyX, keyY);
        moveX += keyX * distance;
        moveY += keyY * distance;
      }
      // The gamepad: the left stick flies as fast as the keys at its edge, and slower near its middle. The cross flies
      // as the keys do.
      const crossX = Number(pad.held.has("right")) - Number(pad.held.has("left"));
      const crossY = Number(pad.held.has("up")) - Number(pad.held.has("down"));
      const cross = Math.hypot(crossX, crossY);
      const padX = cross > 0 ? crossX / cross : pad.stickX;
      const padY = cross > 0 ? crossY / cross : pad.stickY;
      moveX += padX * KEY_SPEED * TICK_SECONDS;
      moveY += padY * KEY_SPEED * TICK_SECONDS;
      if (pressed.has("start")) onPause();
      if (pressed.has("view")) onGear();
      if (PAD_NEXT.some((name) => pressed.has(name))) chosen ??= "next";
      if (PAD_SPECIAL.some((name) => pressed.has(name))) special = true;
      const padFireHeld = PAD_FIRE.some((name) => pad.held.has(name));
      if (!padFireHeld) fireHeldOver = false;
      const padFire = padFireHeld && !fireHeldOver;
      const weapon = chosen;
      chosen = null;
      const fired = special;
      special = false;
      return {
        moveX,
        moveY,
        fire: mouseFire || held.has("Space") || padFire,
        weapon,
        special: fired,
      };
    },
    lock() {
      wantLock = true;
      // A press in the menus does not fire in the game, and it does not change the weapon.
      special = false;
      chosen = null;
      // A button that is still held from the menu (Start, A) is no new press in the game, and A does not fire.
      pad = readPad(firstPad());
      fireHeldOver = PAD_FIRE.some((name) => pad.held.has(name));
      void requestLock().then((success) => {
        if (success || !wantLock) return;
        // Until the lock works, the player has a free pointer, and Seven goes to it.
        clearTimeout(retry);
        retry = setTimeout(() => {
          if (wantLock && !locked()) void requestLock();
        }, LOCK_RETRY_MILLISECONDS);
      });
    },
    release() {
      wantLock = false;
      clearTimeout(retry);
      pendingX = 0;
      pendingY = 0;
      target = null;
      if (locked()) document.exitPointerLock();
    },
    pointer: () => (locked() ? "locked" : "free"),
    // A gamepad that is gone is no device: then the hints show the mouse and the keys again.
    device: () => (device === "gamepad" && firstPad() === null ? "mouse" : device),
    padUsed() {
      device = "gamepad";
    },
    rumble(rumble) {
      if (device === "gamepad") shake(firstPad(), rumble);
    },
    dispose() {
      wantLock = false;
      clearTimeout(retry);
      if (locked()) document.exitPointerLock();
      document.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mousedown", onMouseDown);
      window.removeEventListener("mouseup", onMouseUp);
      element.removeEventListener("contextmenu", onContextMenu);
      element.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      document.removeEventListener("pointerlockchange", onLockChange);
      window.removeEventListener("blur", onBlur);
    },
  };
}
