import { Color } from "three";
import type { SceneLights } from "./lights.ts";

/** The sum of all light of a scene, for each color: more than 1 burns out. */
export function mostLight(lights: SceneLights): number[] {
  const sum = new Color(0, 0, 0);
  for (const light of [...lights.beams, lights.around]) {
    sum.add(new Color(light.color).multiplyScalar(light.strength));
  }
  return sum.toArray();
}
