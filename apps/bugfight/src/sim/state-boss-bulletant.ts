import type { BossParts, EnemyBase, FloorWay } from "./state-enemy-base.ts";

// The state of the game (`sim/state.ts`): the boss `bulletant` and its things.

/** The bullet ant: a prototype of a mini boss. See `BULLET_ANT` in `content/minibosses.ts` and `sim/bulletant.ts`. */
export type BulletAnt = EnemyBase &
  BossParts &
  FloorWay & {
    kind: "bulletant";
    /**
     * - "waiting": over the field, before her start.
     * - "entering": she lurks in her burrow, which comes with the ground: only her feelers and her eyes show. Nothing
     *   hurts her.
     * - "noticing": she sees Seven. Nothing hurts her.
     * - "rising": she bursts out of her burrow and flies to her place. Nothing hurts her.
     * - "roaring": she cries out. Nothing hurts her.
     * - "raging": her cry of rage at the start of phase 2 and 3. Nothing hurts her.
     * - "stalking": she flies to a place over Seven and waits for her next attack.
     * - "aiming": she crouches and aims her sprint: its line shows.
     * - "sprinting": she shoots along the lane, her sting first, out of the field.
     * - "turning": out of sight, she turns and comes back in at the same edge for her next sprint.
     * - "returning": after her last sprint, she comes in over the top edge to her place to pant.
     * - "panting": she pants after her run of sprints and its salvo, near the top: her weak spot.
     * - "rearing": she turns her back on Seven and aims her sting: a salvo comes.
     * - "spraying": her shots of venom fly.
     */
    state:
      | "waiting"
      | "entering"
      | "noticing"
      | "rising"
      | "roaring"
      | "raging"
      | "stalking"
      | "aiming"
      | "sprinting"
      | "turning"
      | "returning"
      | "panting"
      | "rearing"
      | "spraying";
    /** The ticks to her next attack, and the number of her attacks in this phase: her next attack follows it. */
    attackTicks: number;
    attacks: number;
    /** The sprints or the shots of this attack that came so far. */
    fired: number;
    /** The direction of her head (a unit vector): to Seven, or along her sprint. */
    aimX: number;
    aimY: number;
    /** True while her salvo ends a run of sprints: after it, she pants. */
    ending: boolean;
  };
