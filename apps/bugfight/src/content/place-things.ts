import { withCocoons } from "./hanging-cocoons.ts";
import { withFlytraps } from "./flytraps.ts";
import { withHusks } from "./husks.ts";
import { withLamps } from "./lamps.ts";
import type { SceneForm, SceneName } from "./scenes.ts";
import { withSeedheads } from "./seedheads.ts";
import type { Wave } from "./waves.ts";

/**
 * A wave with the things of its place: the lamps of the cellar, the flytraps of the greenhouse, the ripe heads of the sunflower
 * field, the cocoons of the cave and the chestnut husks of the autumn garden. The campaign and the free play use it.
 * - `boss`: a fight with a boss.
 * - `plain`: a level with only waves (no boss and no hazard).
 */
export function withPlaceThings(
  wave: Wave,
  scene: SceneName,
  form: SceneForm | null | undefined,
  { boss, plain }: { boss: boolean; plain: boolean },
): Wave {
  const inHouse = withFlytraps(withLamps(wave, form, boss), form, boss);
  return withHusks(
    withCocoons(withSeedheads(inHouse, scene, form, plain), scene, form, plain),
    scene,
    form,
    plain,
  );
}
