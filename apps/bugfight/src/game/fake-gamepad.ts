import { PAD, type PadButtonName } from "./gamepad.ts";

/** A gamepad for unit tests: jsdom has no Gamepad API. */
export type FakePad = {
  /** Holds the buttons (a trigger fully). */
  press: (...names: PadButtonName[]) => void;
  /** Lets the buttons go. */
  release: (...names: PadButtonName[]) => void;
  /** Pulls a trigger (or holds a button) part of its way, from 0 to 1. */
  pull: (name: PadButtonName, value: number) => void;
  /** Moves the left stick: x to the right, y down (as the browser gives it), each from -1 to 1. */
  stick: (x: number, y: number) => void;
  /** The shakes that the game asked for. */
  shakes: GamepadEffectParameters[];
  /** Takes the gamepad away from the page. */
  disconnect: () => void;
};

/**
 * Connects a standard gamepad (an Xbox controller) to the page, as the browser does after the first press of a button.
 * Call `disconnect()` after the test.
 */
export function connectFakePad(): FakePad {
  const values = Array.from({ length: 17 }, () => 0);
  let axes = [0, 0, 0, 0];
  const shakes: GamepadEffectParameters[] = [];
  const pad: Gamepad = {
    id: "Xbox Wireless Controller (STANDARD GAMEPAD)",
    index: 0,
    mapping: "standard",
    timestamp: 0,
    connected: true,
    hapticActuators: [],
    get axes() {
      return axes;
    },
    get buttons() {
      return values.map((value) => ({ pressed: value >= 0.5, touched: value > 0, value }));
    },
    vibrationActuator: {
      playEffect: (_type, params) => {
        shakes.push(params ?? {});
        return Promise.resolve("complete");
      },
      reset: () => Promise.resolve("complete"),
      pulse: () => Promise.resolve(true),
    },
  };
  Object.defineProperty(navigator, "getGamepads", { configurable: true, value: () => [pad] });
  return {
    press: (...names) => {
      for (const name of names) values[PAD[name]] = 1;
    },
    release: (...names) => {
      for (const name of names) values[PAD[name]] = 0;
    },
    pull: (name, value) => {
      values[PAD[name]] = value;
    },
    stick: (x, y) => {
      axes = [x, y, 0, 0];
    },
    shakes,
    disconnect: () => {
      Reflect.deleteProperty(navigator, "getGamepads");
    },
  };
}
