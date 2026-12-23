import type { FieldView } from "../content/field-view.ts";

/** The size of the field in field units. The center is (0, 0). X goes to the right, y goes up. */
export const FIELD = { width: 1600, height: 900 };

/**
 * The field of a game in field units, with its edges. The enemies always come over the edge `top`, and Seven is always
 * near the edge `bottom`. The top is at the same height in both views: thus the places of all enemies, which count
 * from the top, are right in both.
 */
export type Field = {
  view: FieldView;
  width: number;
  height: number;
  left: number;
  right: number;
  top: number;
  bottom: number;
};

/** The field of all normal levels: `FIELD`. */
export const FRONT_FIELD: Field = {
  view: "front",
  ...FIELD,
  left: -FIELD.width / 2,
  right: FIELD.width / 2,
  top: FIELD.height / 2,
  bottom: -FIELD.height / 2,
};

/**
 * The field of a level from the side: 900 wide and 1600 high. The camera turns by 90 degrees: up is right on the
 * screen, and right is down on the screen. (See "The level from the side" in `DESIGN.md`.)
 */
export const SIDE_FIELD: Field = {
  view: "side",
  width: FIELD.height,
  height: FIELD.width,
  left: -FIELD.height / 2,
  right: FIELD.height / 2,
  top: FIELD.height / 2,
  bottom: FIELD.height / 2 - FIELD.width,
};

/**
 * Seven flies into a level from the side at its start: from `out` behind the left edge of the screen to `into` in the
 * field, in `seconds`.
 */
export const SIDE_ENTRY = { out: 90, into: 170, seconds: 1.3 };

/** The field of a view. */
export function fieldOf(view: FieldView): Field {
  return view === "side" ? SIDE_FIELD : FRONT_FIELD;
}

/** A distance to the sides (for example the width of a row), in the measure of this field. */
export function acrossOf(field: Field, x: number): number {
  return x * (field.width / FIELD.width);
}

/** A distance from the top down (for example the height of an area), in the measure of this field. */
export function depthOf(field: Field, y: number): number {
  return y * (field.height / FIELD.height);
}

/** True if a point is out of the field by more than `room`. */
export function isOutside(field: Field, point: { x: number; y: number }, room: number): boolean {
  return (
    point.x > field.right + room ||
    point.x < field.left - room ||
    point.y > field.top + room ||
    point.y < field.bottom - room
  );
}

/** The middle of the field from the side, in its height. The camera is there. */
export const SIDE_MIDDLE = (SIDE_FIELD.top + SIDE_FIELD.bottom) / 2;

/** The place on the screen (the center is (0, 0), x to the right, y up) of a place of the field. */
export function toScreen(field: Field, point: { x: number; y: number }): { x: number; y: number } {
  return field.view === "side"
    ? { x: point.y - SIDE_MIDDLE, y: -point.x }
    : { x: point.x, y: point.y };
}

/** The place of the field at a place on the screen: the other way round of `toScreen()`. */
export function fromScreen(
  field: Field,
  point: { x: number; y: number },
): { x: number; y: number } {
  return field.view === "side"
    ? { x: -point.y, y: point.x + SIDE_MIDDLE }
    : { x: point.x, y: point.y };
}

/** The sim makes this number of ticks in one second of game time. */
export const TICKS_PER_SECOND = 120;

/** The length of one tick in seconds. */
export const TICK_SECONDS = 1 / TICKS_PER_SECOND;

/** The speed of Seven with the keys and with the gamepad at full tilt, in field units per second. */
export const KEY_SPEED = 900;
