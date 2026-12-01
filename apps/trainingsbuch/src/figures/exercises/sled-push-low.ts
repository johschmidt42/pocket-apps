// Sled push, the low form (HYROX): see `sled-push.ts`.
import type { Exercise } from "../exercise.ts";
import { sledPush } from "./sled-push.ts";

// HYROX: the torso is nearly level, the shoulders are over the uprights, the straight arms go down to their middle.
export const SLED_PUSH_LOW: Exercise = sledPush({
  key: "sled-push-low",
  title: "Sled Push (tief)",
  hipY: 140,
  lean: 74,
  head: -40,
  hand: { x: -3, y: 59 },
  elbowsOut: 0.05,
  box: [0, 60, 262, 152],
});
