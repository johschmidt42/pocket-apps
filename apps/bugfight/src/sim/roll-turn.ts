/** The turn of a ball in space, as a quaternion: a ball that rolls in all directions needs it. */
export type Turn = { x: number; y: number; z: number; w: number };

/** No turn. */
export const NO_TURN: Turn = { x: 0, y: 0, z: 0, w: 1 };

/** The turn `second` after the turn `first`, both in the frame of the field. The result has the length 1. */
function after(second: Turn, first: Turn): Turn {
  const x = second.w * first.x + second.x * first.w + second.y * first.z - second.z * first.y;
  const y = second.w * first.y - second.x * first.z + second.y * first.w + second.z * first.x;
  const z = second.w * first.z + second.x * first.y - second.y * first.x + second.z * first.w;
  const w = second.w * first.w - second.x * first.x - second.y * first.y - second.z * first.z;
  const length = Math.hypot(x, y, z, w);
  return { x: x / length, y: y / length, z: z / length, w: w / length };
}

/** The turn of a ball with this radius after it rolled over the ground by this way. It does not slip. */
export function rolled(turn: Turn, wayX: number, wayY: number, radius: number): Turn {
  const way = Math.hypot(wayX, wayY);
  if (way < 1e-6) return turn;
  const half = way / radius / 2;
  const part = Math.sin(half) / way;
  // The axis lies flat on the ground, across the way: the side of the ball to the player moves with the ball.
  return after({ x: -wayY * part, y: wayX * part, z: 0, w: Math.cos(half) }, turn);
}

/** The three angles of a turn (around x, then y, then z in the frame of the part), as the poses of the figures have them. */
export function anglesOf({ x, y, z, w }: Turn): [number, number, number] {
  const sine = Math.min(Math.max(2 * (x * z + w * y), -1), 1);
  return [
    Math.atan2(2 * (w * x - y * z), 1 - 2 * (x * x + y * y)),
    Math.asin(sine),
    Math.atan2(2 * (w * z - x * y), 1 - 2 * (y * y + z * z)),
  ];
}
