/** The size of the field in field units. The center is (0, 0). X goes to the right, y goes up. */
export const FIELD = { width: 1600, height: 900 };

/** The sim makes this number of ticks in one second of game time. */
export const TICKS_PER_SECOND = 120;

/** The length of one tick in seconds. */
export const TICK_SECONDS = 1 / TICKS_PER_SECOND;

/** The speed of Seven with the keys and with the gamepad at full tilt, in field units per second. */
export const KEY_SPEED = 900;
