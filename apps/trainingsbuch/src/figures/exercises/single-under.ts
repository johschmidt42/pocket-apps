// Single-unders: a small, quick hop, and the rope passes under the feet once. The same plan as the
// double-under (`jumpRope()` in `double-under.ts`), with one turn: about 140 jumps a minute, and a flight of 0.2 s
// that lifts the hip 4.7 units (942 * 0.2² / 8). The rope passes at the top of the flight.
import type { Exercise } from "../exercise.ts";
import { jumpRope } from "./double-under.ts";

export const SINGLE_UNDER: Exercise = jumpRope({
  key: "single-under",
  title: "Single-Unders",
  turns: 1,
  loop: 0.42,
  air: 0.2,
});
