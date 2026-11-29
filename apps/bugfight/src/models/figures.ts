import type { EnemyKindName } from "../content/enemies.ts";
import { ant } from "./ant.ts";
import { beetle } from "./beetle.ts";
import { bombardier } from "./bombardier.ts";
import { caterpillar } from "./caterpillar.ts";
import { earwig } from "./earwig.ts";
import type { Figure } from "./model.ts";
import { mosquito } from "./mosquito.ts";
import { seven } from "./seven.ts";

/** The figure of each kind of enemy. */
export const ENEMY_FIGURES: Record<EnemyKindName, Figure> = {
  ant,
  mosquito,
  caterpillar,
  earwig,
  beetle,
  bombardier,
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
];

/**
 * The turn from the +y side of a figure (the side that the view turns to the target) to its head, in radians.
 * For most figures, +y is the head. A bombardier turns its back to its target: its head is at -y.
 */
export function headTurnOf(kind: EnemyKindName): number {
  return kind === "bombardier" ? Math.PI : 0;
}

/**
 * All figures of the game. A test checks each of them.
 * The model viewer of the prototype branch shows them in this order.
 */
export const FIGURES: Figure[] = [seven, ant, mosquito, caterpillar, earwig, beetle, bombardier];
