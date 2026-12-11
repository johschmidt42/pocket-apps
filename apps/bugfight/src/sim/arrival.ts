import { ARRIVAL } from "../content/tuning.ts";
import { smoother } from "./curves.ts";

/**
 * The arrival at a place (`ARRIVAL` in `content/tuning.ts`): at a workshop and at the start of a boss fight, the
 * ground flies on and brakes until the place is under Seven. The things of the place lie on the ground: they come with
 * it from out of the field.
 */

/** The way of the ground into the place that is still to come at this time of the scene, in field units. */
export function arrivalLeft(seconds: number): number {
  const { distance, seconds: length } = ARRIVAL;
  return distance * (1 - smoother(seconds / length));
}
