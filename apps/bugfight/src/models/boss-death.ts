import { BOSS_DEATH } from "../content/boss-death.ts";
import type { FigureInput, FigurePose } from "./model.ts";
import { addPoses, wave, type Pose } from "./pose.ts";

/** The length of the motion "death" of a boss: it shakes until its blast, and then it is gone. */
export const BOSS_DEATH_MOTION_SECONDS = BOSS_DEATH.blastSeconds + 0.1;

/**
 * The death of a boss (see `BOSS_DEATH`): its figure shakes harder and harder, swells and flashes white, faster and
 * faster. At its blast it is gone: the blast of the effects covers it. `alive` is the pose of the boss at rest.
 */
export function bossDeath(input: FigureInput, alive: Pose): FigurePose {
  const time = input.motionTime;
  const part = Math.min(time / BOSS_DEATH.blastSeconds, 1);
  if (part >= 1) return { parts: addPoses(alive, { figure: { grow: 0 } }), flash: 1 };
  const shake = 2 + 6 * part;
  const flashes = wave(time, 3 + 12 * part) > 0.3;
  return {
    parts: addPoses(alive, {
      figure: {
        move: [shake * wave(time, 23), shake * wave(time, 19, 0.3), 0],
        turn: [0, 0, 0.06 * part * wave(time, 13)],
        grow: 1 + 0.15 * part * part,
      },
    }),
    flash: flashes ? 0.3 + 0.7 * part : 0.1 * part,
  };
}
