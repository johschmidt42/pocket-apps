import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TICK_SECONDS } from "../sim/field.ts";
import { createControls, type Controls } from "./controls.ts";
import { connectFakePad, type FakePad } from "./fake-gamepad.ts";

let controls: Controls | undefined;
let fake: FakePad | undefined;

afterEach(() => {
  controls?.dispose();
  controls = undefined;
  fake?.disconnect();
  fake = undefined;
  document.body.replaceChildren();
});

/** The picture of the field is 800 x 450 pixels at the top left of the window: 2 field units per pixel. */
function setup() {
  const element = document.createElement("div");
  document.body.append(element);
  vi.spyOn(element, "getBoundingClientRect").mockReturnValue({
    x: 0,
    y: 0,
    left: 0,
    top: 0,
    right: 800,
    bottom: 450,
    width: 800,
    height: 450,
    toJSON: () => ({}),
  });
  const onPause = vi.fn();
  const onGear = vi.fn();
  controls = createControls(element, onPause, onGear);
  return { element, onPause, onGear, controls, user: userEvent.setup() };
}

/**
 * jsdom has no Pointer Lock API. This copy acts like Chrome: a lock sets the locked element
 * and sends "pointerlockchange". `refuse` makes the browser say no.
 */
function fakePointerLock(element: HTMLElement, { refuse = false } = {}) {
  let locked: Element | null = null;
  const change = (next: Element | null) => {
    locked = next;
    document.dispatchEvent(new Event("pointerlockchange"));
  };
  Object.defineProperty(document, "pointerLockElement", { configurable: true, get: () => locked });
  const request = vi.fn(() => {
    if (refuse) return Promise.reject(new Error("The user left the lock a moment ago."));
    change(element);
    return Promise.resolve();
  });
  element.requestPointerLock = request;
  document.exitPointerLock = vi.fn(() => {
    change(null);
  });
  return {
    request,
    loseLock: () => {
      change(null);
    },
    lockedElement: () => locked,
  };
}

/** A move of the locked mouse. jsdom does not know `movementX` and `movementY`. */
function lockedMove(x: number, y: number): void {
  const event = new MouseEvent("mousemove");
  Object.defineProperty(event, "movementX", { value: x });
  Object.defineProperty(event, "movementY", { value: y });
  document.dispatchEvent(event);
}

describe("with a free mouse pointer", () => {
  it("does nothing when the player does nothing", () => {
    const { controls } = setup();
    expect(controls.read(10, 20)).toEqual({
      moveX: 0,
      moveY: 0,
      fire: false,
      weapon: null,
      special: false,
    });
    expect(controls.pointer()).toBe("free");
  });

  it("moves Seven to the place of the pointer on the field", async () => {
    const { controls, element, user } = setup();
    // The pixel 600 / 112.5 is the field place 400 / 225.
    await user.pointer({ target: element, coords: { clientX: 600, clientY: 112.5 } });
    expect(controls.read(100, 50)).toMatchObject({ moveX: 300, moveY: 175 });
    // Seven is there now. He stays.
    expect(controls.read(400, 225)).toMatchObject({ moveX: 0, moveY: 0 });
  });

  it("moves Seven with the keys, with the same speed in all directions", async () => {
    const { controls, user } = setup();
    const step = 900 * TICK_SECONDS;
    await user.keyboard("{d>}");
    expect(controls.read(0, 0)).toMatchObject({ moveX: step, moveY: 0 });
    await user.keyboard("{w>}");
    const diagonal = controls.read(0, 0);
    expect(diagonal.moveX).toBeCloseTo(step / Math.SQRT2);
    expect(diagonal.moveY).toBeCloseTo(step / Math.SQRT2);
    await user.keyboard("{/d}{/w}{ArrowLeft>}{ArrowDown>}");
    const back = controls.read(0, 0);
    expect(back.moveX).toBeLessThan(0);
    expect(back.moveY).toBeLessThan(0);
    await user.keyboard("{/ArrowLeft}{/ArrowDown}");
    expect(controls.read(0, 0)).toMatchObject({ moveX: 0, moveY: 0 });
  });

  it("stops the flight to the pointer when the player uses the keys", async () => {
    const { controls, element, user } = setup();
    await user.pointer({ target: element, coords: { clientX: 600, clientY: 112.5 } });
    await user.keyboard("{a}");
    expect(controls.read(0, 0)).toMatchObject({ moveX: 0, moveY: 0 });
  });

  it("uses the weapon with the left mouse button or the space key", async () => {
    const { controls, element, user } = setup();
    await user.pointer({ keys: "[MouseLeft>]", target: element });
    expect(controls.read(0, 0).fire).toBe(true);
    await user.pointer({ keys: "[/MouseLeft]", target: element });
    expect(controls.read(0, 0).fire).toBe(false);
    await user.keyboard("{ >}");
    expect(controls.read(0, 0).fire).toBe(true);
    await user.keyboard("{/ }");
    expect(controls.read(0, 0).fire).toBe(false);
  });

  it("fires one special charge per press of the right mouse button or the key F", async () => {
    const { controls, element, user } = setup();
    await user.pointer({ keys: "[MouseRight]", target: element });
    expect(controls.read(0, 0).special).toBe(true);
    // One press is one charge: the next tick does not fire again.
    expect(controls.read(0, 0).special).toBe(false);
    // The right mouse button does not fire the weapon.
    expect(controls.read(0, 0).fire).toBe(false);
    // A key that the player holds sends more presses. Only the first one fires.
    await user.keyboard("{f>3}");
    expect(controls.read(0, 0).special).toBe(true);
    expect(controls.read(0, 0).special).toBe(false);
    await user.keyboard("{/f}");
  });

  it("forgets a press of the special weapon in the menus when the game starts", async () => {
    const { controls, element, user } = setup();
    fakePointerLock(element);
    await user.keyboard("f");
    controls.lock();
    expect(controls.read(0, 0).special).toBe(false);
  });

  it("does not open the menu of the browser with the right mouse button", () => {
    const { element } = setup();
    const menu = new MouseEvent("contextmenu", { cancelable: true });
    element.dispatchEvent(menu);
    expect(menu.defaultPrevented).toBe(true);
  });

  it("changes the weapon with the keys 1 (the primary weapon) and 2 (the gas), one time per key", async () => {
    const { controls, user } = setup();
    await user.keyboard("2");
    expect(controls.read(0, 0).weapon).toBe("spray");
    expect(controls.read(0, 0).weapon).toBeNull();
    await user.keyboard("1");
    expect(controls.read(0, 0).weapon).toBe("primary");
  });

  it("changes to the next weapon with the key E, for a hand that does not use the wheel", async () => {
    const { controls, user } = setup();
    await user.keyboard("e");
    expect(controls.read(0, 0).weapon).toBe("next");
    expect(controls.read(0, 0).weapon).toBeNull();
  });

  it("forgets a key that the player pressed in a menu, before the game", async () => {
    const { controls, user } = setup();
    await user.keyboard("e");
    controls.lock();
    expect(controls.read(0, 0).weapon).toBeNull();
  });

  it("changes to the next weapon with the mouse wheel, one time per notch, and does not scroll the page", async () => {
    const { element, controls, user } = setup();
    const turn = (deltaY: number, deltaMode: number = WheelEvent.DOM_DELTA_PIXEL) => {
      const event = new WheelEvent("wheel", { deltaY, deltaMode, cancelable: true });
      element.dispatchEvent(event);
      return event;
    };
    expect(turn(100).defaultPrevented).toBe(true);
    expect(controls.read(0, 0).weapon).toBe("next");
    expect(controls.read(0, 0).weapon).toBeNull();

    // A touchpad sends many small turns for one swipe: they change the weapon only one time.
    await new Promise((resolve) => setTimeout(resolve, 300));
    for (let index = 0; index < 20; index++) turn(-8);
    expect(controls.read(0, 0).weapon).toBe("next");
    expect(controls.read(0, 0).weapon).toBeNull();

    // A mouse that counts in lines: 3 lines are one notch. A key in the same tick wins.
    await new Promise((resolve) => setTimeout(resolve, 300));
    await user.keyboard("2");
    turn(3, WheelEvent.DOM_DELTA_LINE);
    expect(controls.read(0, 0).weapon).toBe("spray");
  });

  it("pauses with the Esc key and when the window loses the focus", async () => {
    const { controls, onPause, user } = setup();
    await user.keyboard("{Escape}");
    expect(onPause).toHaveBeenCalledTimes(1);

    await user.keyboard("{d>}{ >}");
    window.dispatchEvent(new Event("blur"));
    expect(onPause).toHaveBeenCalledTimes(2);
    // The keys are not down in the other window.
    expect(controls.read(0, 0)).toMatchObject({ moveX: 0, fire: false });
  });

  it("stays free and tries again when the browser refuses the lock", async () => {
    const { controls, element } = setup();
    const { request } = fakePointerLock(element, { refuse: true });
    controls.lock();
    await vi.waitFor(() => {
      expect(request).toHaveBeenCalledTimes(1);
    });
    expect(controls.pointer()).toBe("free");
    // Chrome allows a new lock about one second after the user left the last one.
    await vi.waitFor(
      () => {
        expect(request).toHaveBeenCalledTimes(2);
      },
      { timeout: 3000 },
    );
  });

  it("does not try again after the game gave the pointer back", async () => {
    const { controls, element } = setup();
    const { request } = fakePointerLock(element, { refuse: true });
    controls.lock();
    await vi.waitFor(() => {
      expect(request).toHaveBeenCalledTimes(1);
    });
    controls.release();
    await new Promise((resolve) => setTimeout(resolve, 1500));
    expect(request).toHaveBeenCalledTimes(1);
  });

  it("ignores the player after its end", async () => {
    const { controls, element, user } = setup();
    controls.dispose();
    await user.keyboard("{d>}2f");
    await user.pointer({ keys: "[MouseLeft>][MouseRight]", target: element });
    expect(controls.read(0, 0)).toEqual({
      moveX: 0,
      moveY: 0,
      fire: false,
      weapon: null,
      special: false,
    });
  });
});

describe("with a locked mouse pointer", () => {
  it("moves Seven by the moves of the mouse since the last tick", async () => {
    const { controls, element } = setup();
    fakePointerLock(element);
    controls.lock();
    await vi.waitFor(() => {
      expect(controls.pointer()).toBe("locked");
    });
    lockedMove(10, 5);
    lockedMove(20, -15);
    // 2 field units per pixel. A move down on the screen is a move down on the field.
    expect(controls.read(0, 0)).toMatchObject({ moveX: 60, moveY: 20 });
    expect(controls.read(0, 0)).toMatchObject({ moveX: 0, moveY: 0 });
  });

  it("forgets the place of the free pointer", async () => {
    const { controls, element, user } = setup();
    fakePointerLock(element);
    await user.pointer({ target: element, coords: { clientX: 600, clientY: 112.5 } });
    controls.lock();
    await vi.waitFor(() => {
      expect(controls.pointer()).toBe("locked");
    });
    expect(controls.read(0, 0)).toMatchObject({ moveX: 0, moveY: 0 });
  });

  it("pauses when the browser ends the lock", async () => {
    const { controls, element, onPause } = setup();
    const { loseLock } = fakePointerLock(element);
    controls.lock();
    await vi.waitFor(() => {
      expect(controls.pointer()).toBe("locked");
    });
    // A real browser takes the Esc key and ends the lock. The page gets only the change of the lock.
    loseLock();
    expect(onPause).toHaveBeenCalledTimes(1);
    expect(controls.pointer()).toBe("free");
  });

  it("pauses with the Esc key when the key reaches the page", async () => {
    const { controls, element, onPause, user } = setup();
    fakePointerLock(element);
    controls.lock();
    await vi.waitFor(() => {
      expect(controls.pointer()).toBe("locked");
    });
    // A browser test sends the key to the page. The browser does not end the lock then.
    await user.keyboard("{Escape}");
    expect(onPause).toHaveBeenCalledTimes(1);
  });

  it("gives the pointer back and does not pause for that", async () => {
    const { controls, element, onPause } = setup();
    fakePointerLock(element);
    controls.lock();
    await vi.waitFor(() => {
      expect(controls.pointer()).toBe("locked");
    });
    lockedMove(50, 0);
    controls.release();
    expect(controls.pointer()).toBe("free");
    expect(onPause).not.toHaveBeenCalled();
    expect(controls.read(0, 0)).toMatchObject({ moveX: 0, moveY: 0 });
  });

  it("gives the pointer back at its end", async () => {
    const { controls, element } = setup();
    const { lockedElement } = fakePointerLock(element);
    controls.lock();
    await vi.waitFor(() => {
      expect(controls.pointer()).toBe("locked");
    });
    controls.dispose();
    expect(lockedElement()).toBeNull();
  });
});

describe("with a gamepad", () => {
  function setupPad() {
    fake = connectFakePad();
    return { ...setup(), pad: fake };
  }

  it("flies with the left stick, as fast as the keys at its edge, and with the cross", () => {
    const { controls, pad } = setupPad();
    const step = 900 * TICK_SECONDS;
    pad.stick(1, 0);
    expect(controls.read(0, 0)).toMatchObject({ moveX: step, moveY: 0 });
    // The browser gives y down: up on the stick is up in the field.
    pad.stick(0, -1);
    expect(controls.read(0, 0).moveY).toBeCloseTo(step);
    pad.stick(0, 0);
    pad.press("down", "left");
    const diagonal = controls.read(0, 0);
    expect(diagonal.moveX).toBeCloseTo(-step / Math.SQRT2);
    expect(diagonal.moveY).toBeCloseTo(-step / Math.SQRT2);
  });

  it("fires while RT or A is held", () => {
    const { controls, pad } = setupPad();
    pad.press("rt");
    expect(controls.read(0, 0).fire).toBe(true);
    pad.release("rt");
    expect(controls.read(0, 0).fire).toBe(false);
    pad.press("a");
    expect(controls.read(0, 0).fire).toBe(true);
  });

  it("fires one special charge per press of LT or X, and changes the weapon once per press of RB, LB or Y", () => {
    const { controls, pad } = setupPad();
    pad.press("lt");
    expect(controls.read(0, 0).special).toBe(true);
    expect(controls.read(0, 0).special).toBe(false);
    pad.release("lt");
    pad.press("x");
    expect(controls.read(0, 0).special).toBe(true);
    for (const name of ["rb", "lb", "y"] as const) {
      pad.press(name);
      expect(controls.read(0, 0).weapon).toBe("next");
      expect(controls.read(0, 0).weapon).toBeNull();
      pad.release(name);
    }
  });

  it("does not fire for an A that is still held from the menu, only after a new press", () => {
    const { controls, pad } = setupPad();
    pad.press("a");
    controls.lock();
    expect(controls.read(0, 0).fire).toBe(false);
    pad.release("a");
    expect(controls.read(0, 0).fire).toBe(false);
    pad.press("a");
    expect(controls.read(0, 0).fire).toBe(true);
  });

  it("makes the gamepad the device when the player used it in a menu", () => {
    const { controls } = setupPad();
    controls.padUsed();
    expect(controls.device()).toBe("gamepad");
  });

  it("pauses with Start, but not for a Start that is still held from the menu", () => {
    const { controls, onPause, pad } = setupPad();
    pad.press("start");
    controls.read(0, 0);
    expect(onPause).toHaveBeenCalledOnce();
    // The player goes on with Start in the pause menu. The game starts again while Start is still down.
    controls.lock();
    controls.read(0, 0);
    expect(onPause).toHaveBeenCalledOnce();
  });

  it("opens the gear with View, one time for each press", () => {
    const { controls, onGear, pad } = setupPad();
    pad.press("view");
    controls.read(0, 0);
    controls.read(0, 0);
    expect(onGear).toHaveBeenCalledOnce();
  });

  it("knows the device that the player used last, and shakes only a gamepad in use", async () => {
    const { controls, element, pad, user } = setupPad();
    expect(controls.device()).toBe("mouse");
    controls.rumble({ strength: 1, milliseconds: 100 });
    expect(pad.shakes).toEqual([]);
    pad.stick(0.9, 0);
    controls.read(0, 0);
    expect(controls.device()).toBe("gamepad");
    controls.rumble({ strength: 0.5, milliseconds: 140 });
    expect(pad.shakes).toHaveLength(1);
    pad.stick(0, 0);
    controls.read(0, 0);
    await user.pointer({ target: element, coords: { clientX: 600, clientY: 112.5 } });
    expect(controls.device()).toBe("mouse");
  });

  it("stops the flight to the pointer when the player uses the gamepad", async () => {
    const { controls, element, pad, user } = setupPad();
    await user.pointer({ target: element, coords: { clientX: 600, clientY: 112.5 } });
    pad.press("a");
    expect(controls.read(0, 0)).toMatchObject({ moveX: 0, moveY: 0 });
  });
});
