import type { EnemyKindName } from "../content/enemies.ts";
import { ant } from "./ant.ts";
import { beetle } from "./beetle.ts";
import { bombardier } from "./bombardier.ts";
import { caterpillar } from "./caterpillar.ts";
import { earwig } from "./earwig.ts";
import type { Figure } from "./model.ts";
import { mosquito } from "./mosquito.ts";
import { nest } from "./nest.ts";
import { seven } from "./seven.ts";
import { spider } from "./spider.ts";
import { stinkbug } from "./stinkbug.ts";
import { wasp } from "./wasp.ts";
import { weaver } from "./weaver.ts";

/** The figure of each kind of enemy. */
export const ENEMY_FIGURES: Record<EnemyKindName, Figure> = {
  ant,
  mosquito,
  caterpillar,
  earwig,
  beetle,
  bombardier,
  stinkbug,
  nest,
  wasp,
  weaver,
};

/**
 * The kinds that the player sees from above. The view turns their figures in the plane of the screen.
 * The others hang upright and show their faces.
 */
export const SEEN_FROM_ABOVE: readonly EnemyKindName[] = [
  "mosquito",
  "earwig",
  "beetle",
  "bombardier",
  "stinkbug",
  "wasp",
  "weaver",
];

/**
 * The turn from the +y side of a figure (the side that the view turns to the target) to its head, in radians.
 * For most figures, +y is the head. A bombardier turns its back to its target: its head is at -y.
 */
export function headTurnOf(name: string): number {
  return name === "bombardier" ? Math.PI : 0;
}

/**
 * All figures of the game. A test checks each of them. The gallery shows them in this order.
 * The spider, the mechanic of Seven, has no role in the game yet: only the gallery shows her.
 */
export const FIGURES: Figure[] = [
  seven,
  spider,
  ant,
  mosquito,
  caterpillar,
  earwig,
  beetle,
  bombardier,
  stinkbug,
  wasp,
  nest,
  weaver,
];
