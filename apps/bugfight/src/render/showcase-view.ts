import { Group } from "three";
import type { EnemyKindName } from "../content/enemies.ts";
import { BOSS_KINDS } from "../content/waves.ts";
import { ease } from "../models/pose.ts";
import { FIELD } from "../sim/field.ts";
import { lookOf } from "./enemy-looks.ts";
import { createFigureView, type FigureView } from "./figure-view.ts";

/**
 * The enemies of the next game on the title screen. One kind: one big figure at each side of the title. A boss is
 * only one: one big figure at the right (the user, 2026-12-21: "don't show the boss twice"). More kinds: smaller figures in rows at both sides. The first, the third and the fifth kind are at the left,
 * the others at the right. When the player chooses other enemies, the new figures pop into the picture.
 */
export type ShowcaseView = {
  object: Group;
  /** Shows these kinds of enemies. An empty list shows nothing. */
  update: (kinds: EnemyKindName[], seconds: number) => void;
  dispose: () => void;
};

type Place = { x: number; y: number; size: number };
/** The places at the left and at the right of the title, in field units, and the size of the figures there. */
const TWO_PLACES: Place[] = [
  { x: -FIELD.width * 0.37, y: 40, size: 2.5 },
  { x: FIELD.width * 0.37, y: 40, size: 2.5 },
];
/** The place of a boss: the right one of `TWO_PLACES`. */
const BOSS_PLACE: Place[] = TWO_PLACES.slice(1);
/** The figures of the bosses. */
const BOSS_FIGURES: ReadonlySet<EnemyKindName> = new Set(Object.values(BOSS_KINDS).flat());
/** With more kinds, the figures are smaller, in up to three rows at each side: left, right, left, and so on. */
const ROW_PLACES: Place[] = [
  { x: -FIELD.width * 0.36, y: 200, size: 1.8 },
  { x: FIELD.width * 0.36, y: 200, size: 1.8 },
  { x: -FIELD.width * 0.4, y: 10, size: 1.8 },
  { x: FIELD.width * 0.4, y: 10, size: 1.8 },
  { x: -FIELD.width * 0.37, y: -180, size: 1.8 },
  { x: FIELD.width * 0.37, y: -180, size: 1.8 },
];
/** The view has a slot for each place of the largest set. */
const SLOTS = ROW_PLACES.length;
/** A new figure grows from nothing to its size in this time. */
const POP_SECONDS = 0.35;
/** The figures look at Seven, who waits at the bottom center. */
const SEVEN = { x: 0, y: -FIELD.height / 2 + 150 };

export function createShowcaseView(): ShowcaseView {
  const object = new Group();
  /** The figure at each place, with its kind and its age. */
  const shown: ({ kind: EnemyKindName; figure: FigureView; seconds: number } | null)[] = Array.from(
    { length: SLOTS },
    () => null,
  );

  const clear = (index: number) => {
    const entry = shown[index];
    if (entry === null || entry === undefined) return;
    object.remove(entry.figure.object);
    entry.figure.dispose();
    shown[index] = null;
  };

  return {
    object,
    update(kinds, seconds) {
      const [only] = kinds;
      const places =
        kinds.length > 1
          ? ROW_PLACES
          : only !== undefined && BOSS_FIGURES.has(only)
            ? BOSS_PLACE
            : TWO_PLACES;
      for (let index = 0; index < SLOTS; index++) {
        const place = places[index];
        // One kind stands at both sides (a boss only at the right). More kinds take one place each.
        const kind = kinds.length === 1 ? only : kinds[index];
        if (kind === undefined || place === undefined) {
          clear(index);
          continue;
        }
        let entry = shown[index] ?? null;
        if (entry?.kind !== kind) {
          clear(index);
          entry = { kind, figure: createFigureView(lookOf(kind).figure, index * 0.5), seconds: 0 };
          shown[index] = entry;
          object.add(entry.figure.object);
        }
        entry.seconds += seconds;
        const toSeven = { x: SEVEN.x - place.x, y: SEVEN.y - place.y };
        entry.figure.update(seconds, {
          lean: [0, 0],
          // The ant looks to the side, at Seven.
          look: [Math.sign(toSeven.x) * 0.8, -0.6],
          spots: 0,
        });
        const { figure } = entry;
        // The pose can move the figure a little (the ant bobs). The place comes on top of it.
        figure.object.position.x += place.x;
        figure.object.position.y += place.y;
        // The update sets the size of the figure back. Thus the size comes after it.
        const pop = ease(entry.seconds / POP_SECONDS);
        figure.object.scale.setScalar(
          place.size * (0.3 + 0.7 * pop) * (1 + 0.15 * Math.sin(pop * Math.PI)),
        );
        // The enemies seen from above look at Seven with their heads. The ant and the caterpillar hang upright,
        // as in the game.
        const look = lookOf(kind);
        figure.object.rotation.z =
          look.seenFromAbove === null
            ? 0
            : Math.atan2(toSeven.y, toSeven.x) - Math.PI / 2 + (look.figure.headTurn ?? 0);
      }
    },
    dispose() {
      for (let index = 0; index < SLOTS; index++) clear(index);
    },
  };
}
