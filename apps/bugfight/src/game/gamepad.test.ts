import { afterEach, describe, expect, it } from "vitest";
import { connectFakePad, type FakePad } from "./fake-gamepad.ts";
import {
  firstPad,
  IDLE_PAD,
  inUse,
  menuDirection,
  nextBox,
  pressedSince,
  readPad,
  shake,
  stickOf,
  type Box,
  type PadState,
} from "./gamepad.ts";

let fake: FakePad | undefined;

afterEach(() => {
  fake?.disconnect();
  fake = undefined;
});

function padWith(held: PadState["held"], stickX = 0, stickY = 0): PadState {
  return { stickX, stickY, held };
}

describe("the gamepad", () => {
  it("is missing when the browser shows none, and a missing gamepad is idle", () => {
    expect(firstPad()).toBeNull();
    expect(readPad(null)).toBe(IDLE_PAD);
    expect(inUse(IDLE_PAD)).toBe(false);
  });

  it("reads the held buttons and the left stick, with y up", () => {
    fake = connectFakePad();
    fake.press("a", "start");
    fake.stick(0, -1);
    const state = readPad(firstPad());
    expect([...state.held].sort()).toEqual(["a", "start"]);
    expect(state.stickX).toBeCloseTo(0);
    expect(state.stickY).toBeCloseTo(1);
    expect(inUse(state)).toBe(true);
  });

  it("counts a trigger as held from a part of its way, before the browser says pressed", () => {
    fake = connectFakePad();
    fake.pull("rt", 0.2);
    expect(readPad(firstPad()).held.has("rt")).toBe(false);
    fake.pull("rt", 0.4);
    expect(readPad(firstPad()).held.has("rt")).toBe(true);
    // Another button needs the press of the browser.
    fake.pull("a", 0.4);
    expect(readPad(firstPad()).held.has("a")).toBe(false);
  });

  it("counts a button only once per press", () => {
    const before = padWith(new Set(["a"]));
    const now = padWith(new Set(["a", "b"]));
    expect([...pressedSince(now, before)]).toEqual(["b"]);
  });

  it("shakes a gamepad that can, and asks nothing of a missing one", async () => {
    fake = connectFakePad();
    shake(null, 1, 100);
    shake(firstPad(), 0.5, 140);
    expect(fake.shakes).toEqual([{ duration: 140, strongMagnitude: 0.5, weakMagnitude: 0.3 }]);
    // A gamepad with no motor: the browser says no.
    const quiet = { connected: true, vibrationActuator: undefined };
    expect(() => {
      shake(quiet as unknown as Gamepad, 1, 100);
    }).not.toThrow();
    const refusing = {
      connected: true,
      vibrationActuator: { playEffect: () => Promise.reject(new Error("No motor.")) },
    };
    shake(refusing as unknown as Gamepad, 1, 100);
    await Promise.resolve();
  });
});

describe("the left stick", () => {
  it("gives nothing near its middle", () => {
    expect(stickOf(0.15, 0.15)).toEqual({ x: 0, y: 0 });
  });

  it("goes from 0 at the dead zone to 1 at the edge, in the same direction", () => {
    expect(stickOf(1, 0).x).toBeCloseTo(1);
    expect(stickOf(0, -0.61).y).toBeCloseTo(-0.5);
    const diagonal = stickOf(0.8, 0.8);
    expect(Math.hypot(diagonal.x, diagonal.y)).toBeCloseTo(1);
    expect(diagonal.x).toBeCloseTo(diagonal.y);
  });
});

describe("a direction in a menu", () => {
  it("comes from the cross first", () => {
    expect(menuDirection(padWith(new Set(["left"]), 1, 0))).toBe("left");
  });

  it("comes from the stick only when the stick is far out", () => {
    expect(menuDirection(padWith(new Set(), 0.3, 0))).toBeNull();
    expect(menuDirection(padWith(new Set(), 0.9, 0.2))).toBe("right");
    expect(menuDirection(padWith(new Set(), -0.9, 0.2))).toBe("left");
    expect(menuDirection(padWith(new Set(), 0.2, 0.9))).toBe("up");
    expect(menuDirection(padWith(new Set(), 0.2, -0.9))).toBe("down");
  });
});

describe("the next box in a direction", () => {
  const box = (left: number, top: number): Box => ({ left, top, width: 100, height: 40 });
  // Three buttons in a row, and one under the middle button.
  const from = box(200, 0);
  const boxes = [box(0, 0), box(400, 0), box(200, 100), box(600, 0)];

  it("is the near one straight in the direction", () => {
    expect(nextBox(from, boxes, "right")).toBe(1);
    expect(nextBox(from, boxes, "left")).toBe(0);
    expect(nextBox(from, boxes, "down")).toBe(2);
  });

  it("is -1 when there is none in the direction", () => {
    expect(nextBox(from, boxes, "up")).toBe(-1);
  });

  it("is a box straight in the direction before a nearer box at the side", () => {
    const straight = box(200, 300);
    const aside = box(450, 150);
    expect(nextBox(from, [aside, straight], "down")).toBe(1);
  });
});
