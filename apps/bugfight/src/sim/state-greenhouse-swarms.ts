import type { EnemyBase, Side } from "./state-enemy-base.ts";

// The state of the game (`sim/state.ts`): two enemies of chapter 6 (the greenhouse) that the free play does not have
// in its other scenes: the mealybug with its ant, and the owl butterfly.

/** A mealybug: a member of the block of its wave. See `MEALYBUG` in `content/mealybugs.ts`. */
export type Mealybug = EnemyBase & {
  kind: "mealybug";
  /**
   * - "waiting", "entering", "formation": as each member of a block.
   * - "flicking": in its place, it lifts its back end and flicks a drop of honeydew at Seven.
   * - "falling": its ant died. It falls to the floor and is out of the fight: nothing hurts it, and it hurts nobody.
   * - "fallen": on the floor, for one tick: it drops its pollen there and goes.
   */
  state: "waiting" | "entering" | "formation" | "flicking" | "falling" | "fallen";
  column: number;
  row: number;
  side: Side;
  /** The wax coat that it has left. At 0, it is bare. */
  wax: number;
  /** The side of the curve of its next drop: it changes with each drop. */
  curve: Side;
  /** Where it was when its ant died: it falls from there. */
  fromX: number;
  fromY: number;
};

/** The black garden ant that carries a mealybug. See `HERDER` in `content/mealybugs.ts`. */
export type Herder = EnemyBase & {
  kind: "herder";
  /**
   * - "waiting": its bug waits out of the field.
   * - "carrying": it holds its bug and flies with it.
   * - "rage", "diving", "returning": its bug died. It aims at Seven, dives, and comes back from the top edge.
   * - "free", "spitting": without its bug, at the place of its bug in the block.
   */
  state: "waiting" | "carrying" | "rage" | "diving" | "returning" | "free" | "spitting";
  /** The id of its bug. */
  bugId: number;
  /** The place of its bug in the block: it takes it when the bug is dead. */
  column: number;
  row: number;
  side: Side;
  /** The direction of its dive. */
  aimX: number;
  aimY: number;
};

/** An owl butterfly. See `OWL_BUTTERFLY` in `content/owlbutterflies.ts`. */
export type OwlButterfly = EnemyBase & {
  kind: "owlbutterfly";
  /**
   * - "waiting", "entering": over the top edge, then down to its loop.
   * - "gliding": closed, on its loop.
   * - "fluttering": the warning: it flutters fast and gets slow.
   * - "open": it hangs in the air with open wings and shoots its fans.
   * - "closing": it closes its wings.
   */
  state: "waiting" | "entering" | "gliding" | "fluttering" | "open" | "closing";
  /** Its number in its group: its column of the field. */
  slot: number;
  /** The middle of its loop now, and the place to which the middle drifts. */
  middleX: number;
  middleY: number;
  goalX: number;
  goalY: number;
  /** Its angle on the loop (radians), and the way around: 1 to the left, -1 to the right. */
  angle: number;
  spin: Side;
  /** Where it was at the start of its way in. */
  fromX: number;
  fromY: number;
  /** The direction of its head. */
  aimX: number;
  aimY: number;
  /** The fans that it shot in this opening. */
  volleys: number;
};
