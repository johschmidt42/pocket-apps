import { ofStep, SEED_SHOOTER, type MagazineSpec } from "../content/weapons.ts";
import type { SimEvent } from "./events.ts";
import { TICKS_PER_SECOND } from "./field.ts";
import type { Player } from "./state.ts";

// The trigger of the "Kernspucker" (`SeedTrigger`, the fork of chapter 8): the rapid fire or the drawn shot. `seeds.ts` calls
// it. The numbers are in `triggers` of `SEED_SHOOTER`.

/** How long a pull of the trigger needs from 0 to 1, in ticks. */
const WARM_TICKS = SEED_SHOOTER.triggers.rapid.warmSeconds * TICKS_PER_SECOND;
const COLD_TICKS = SEED_SHOOTER.triggers.rapid.coldSeconds * TICKS_PER_SECOND;
const REST_TICKS = SEED_SHOOTER.triggers.drawn.restSeconds * TICKS_PER_SECOND;

/** True while the drawn shot is ready: the next stone is a big one. */
export function isDrawn({
  trigger,
  triggerPull,
}: Pick<Player, "trigger" | "triggerPull">): boolean {
  return trigger === "drawn" && triggerPull >= 1;
}

/**
 * The trigger for one tick. `fires`: Seven holds the button and the drum has stones. `filled`: an empty drum is full again in
 * this tick.
 */
export function pullTrigger(
  player: Player,
  { fires, filled }: { fires: boolean; filled: boolean },
  events: SimEvent[],
): void {
  switch (player.trigger) {
    case "plain":
      player.triggerPull = 0;
      return;
    case "rapid":
      player.triggerPull = fires
        ? Math.min(player.triggerPull + 1 / WARM_TICKS, 1)
        : Math.max(player.triggerPull - 1 / COLD_TICKS, 0);
      return;
    case "drawn": {
      const before = isDrawn(player);
      if (filled) player.triggerPull = 1;
      // While Seven fires, the pull waits: the first shot takes all of it (`seeds.ts`).
      else if (!fires) player.triggerPull = Math.min(player.triggerPull + 1 / REST_TICKS, 1);
      // The sum of many small parts can end just under 1.
      if (player.triggerPull > 1 - 0.5 / REST_TICKS) player.triggerPull = 1;
      if (!before && isDrawn(player)) events.push({ type: "trigger-drawn" });
    }
  }
}

/**
 * The magazine with the fire rate of the rapid fire. `plain` is the magazine without the rush of sugar: the rush and the warm
 * gun do not multiply, the faster one counts.
 */
export function withRapidFire(
  { trigger, triggerStep, triggerPull }: Player,
  plain: MagazineSpec,
  spec: MagazineSpec,
): MagazineSpec {
  if (trigger !== "rapid") return spec;
  const { faster } = SEED_SHOOTER.triggers.rapid;
  const warm = plain.usesPerSecond * (1 + ofStep(faster, triggerStep) * triggerPull);
  return { ...spec, usesPerSecond: Math.max(spec.usesPerSecond, warm) };
}
