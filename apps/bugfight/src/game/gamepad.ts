/**
 * A gamepad (for example an Xbox controller) through the Gamepad API of the browser. Chrome gives a known controller
 * the "standard" mapping: the buttons below have these numbers. The browser shows a gamepad to the page only after the
 * player pressed one of its buttons.
 */

/** The numbers of the buttons in the standard mapping, with the names on an Xbox controller. */
export const PAD = {
  a: 0,
  b: 1,
  x: 2,
  y: 3,
  lb: 4,
  rb: 5,
  lt: 6,
  rt: 7,
  view: 8,
  start: 9,
  up: 12,
  down: 13,
  left: 14,
  right: 15,
} as const;

/** The name of a button of the standard mapping. */
export type PadButton = keyof typeof PAD;

/** What the gamepad gives in one moment: the left stick (x to the right, y up, each -1 to 1) and the held buttons. */
export type PadState = { stickX: number; stickY: number; held: ReadonlySet<PadButton> };

/** A gamepad with no stick and no button. */
export const IDLE_PAD: PadState = { stickX: 0, stickY: 0, held: new Set() };

/** The stick gives nothing in this part of its way: a stick at rest is never fully at 0. */
const DEAD_ZONE = 0.22;
/** A trigger (LT, RT) counts as held from this part of its way. */
const TRIGGER_PRESS = 0.35;

const NAMES = Object.keys(PAD).filter((name): name is PadButton => name in PAD);

/** The first gamepad that the browser shows to the page, or null. */
export function firstPad(): Gamepad | null {
  const pads = typeof navigator.getGamepads === "function" ? navigator.getGamepads() : [];
  for (const pad of pads) {
    if (pad?.connected === true) return pad;
  }
  return null;
}

/** The state of a gamepad now. A missing gamepad is idle. */
export function readPad(pad: Gamepad | null): PadState {
  if (pad === null) return IDLE_PAD;
  const held = new Set<PadButton>();
  for (const name of NAMES) {
    const button = pad.buttons[PAD[name]];
    if (button === undefined) continue;
    const trigger = name === "lt" || name === "rt";
    if (trigger ? button.value >= TRIGGER_PRESS || button.pressed : button.pressed) held.add(name);
  }
  const [x = 0, y = 0] = pad.axes;
  const stick = stickOf(x, -y);
  return { stickX: stick.x, stickY: stick.y, held };
}

/**
 * The left stick without its dead zone: 0 near the middle, then from 0 to 1 at the edge, in the same direction. A
 * round dead zone, so that a diagonal is as easy as a straight line.
 */
export function stickOf(x: number, y: number): { x: number; y: number } {
  const length = Math.hypot(x, y);
  if (length <= DEAD_ZONE) return { x: 0, y: 0 };
  const strength = Math.min((length - DEAD_ZONE) / (1 - DEAD_ZONE), 1);
  return { x: (x / length) * strength, y: (y / length) * strength };
}

/** Lets the gamepad shake for a moment, if it can: `strength` from 0 to 1. */
export function shake(pad: Gamepad | null, strength: number, milliseconds: number): void {
  if (pad === null) return;
  try {
    // A gamepad with no motor says no, or (in Chrome) has no actuator at all: that is no error of the game.
    pad.vibrationActuator
      .playEffect("dual-rumble", {
        duration: milliseconds,
        strongMagnitude: strength,
        weakMagnitude: strength * 0.6,
      })
      .catch(() => undefined);
  } catch {
    return;
  }
}

/** The buttons that are held now and were not held before: one press each. */
export function pressedSince(now: PadState, before: PadState): Set<PadButton> {
  return new Set([...now.held].filter((name) => !before.held.has(name)));
}

/** True if the player uses the gamepad now: the stick is out of its dead zone, or a button is held. */
export function inUse(state: PadState): boolean {
  return state.stickX !== 0 || state.stickY !== 0 || state.held.size > 0;
}

/** A direction in a menu. */
export type Direction = "up" | "down" | "left" | "right";

/** The direction of the stick in a menu (it must be far out), else of the cross. Null for none. */
export function menuDirection(state: PadState): Direction | null {
  for (const name of ["up", "down", "left", "right"] as const) {
    if (state.held.has(name)) return name;
  }
  const { stickX, stickY } = state;
  if (Math.hypot(stickX, stickY) < 0.5) return null;
  if (Math.abs(stickX) > Math.abs(stickY)) return stickX > 0 ? "right" : "left";
  return stickY > 0 ? "up" : "down";
}

/** A box on the screen, in pixels (y down). */
export type Box = { left: number; top: number; width: number; height: number };

/**
 * The box that is next from `from` in the direction: the near ones first, and a box straight in the direction before a
 * box at the side. -1 if there is none in that direction.
 */
export function nextBox(from: Box, boxes: Box[], direction: Direction): number {
  const middle = (box: Box) => ({ x: box.left + box.width / 2, y: box.top + box.height / 2 });
  const start = middle(from);
  const along = {
    up: { x: 0, y: -1 },
    down: { x: 0, y: 1 },
    left: { x: -1, y: 0 },
    right: { x: 1, y: 0 },
  }[direction];
  let best = -1;
  let bestScore = Infinity;
  boxes.forEach((box, index) => {
    const at = middle(box);
    const dx = at.x - start.x;
    const dy = at.y - start.y;
    const forward = dx * along.x + dy * along.y;
    // Only boxes in the direction, not the box itself.
    if (forward <= 1) return;
    const side = Math.abs(dx * along.y - dy * along.x);
    const score = forward + side * 2;
    if (score < bestScore) {
      bestScore = score;
      best = index;
    }
  });
  return best;
}
