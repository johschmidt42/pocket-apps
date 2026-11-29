import type { EnemyKindName } from "../content/enemies.ts";
import { ant } from "./ant.ts";
import { caterpillar } from "./caterpillar.ts";
import { earwig } from "./earwig.ts";
import type { Figure } from "./model.ts";
import { mosquito } from "./mosquito.ts";
import { seven } from "./seven.ts";

/** The figure of each kind of enemy. */
export const ENEMY_FIGURES: Record<EnemyKindName, Figure> = { ant, mosquito, caterpillar, earwig };

/**
 * All figures of the game. A test checks each of them.
 * The model viewer of the prototype branch shows them in this order.
 */
export const FIGURES: Figure[] = [seven, ant, mosquito, caterpillar, earwig];
