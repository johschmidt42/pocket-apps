import { Group } from "three";
import type { EnemyKindName } from "../content/enemies.ts";
import { ENEMY_FIGURES } from "../models/figures.ts";
import { ease } from "../models/pose.ts";
import { FIELD } from "../sim/field.ts";
import { createFigureView, type FigureView } from "./figure-view.ts";

/**
 * The enemies of the next game on the title screen: one big figure at each side of the title.
 * With two kinds, the left figure is the first kind and the right figure the second.
 * With three kinds, the first is at the left, and the two others are at the right, one over the other.
 * When the player chooses other enemies, the new figures pop into the picture.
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
/** With three figures, they are a little smaller, so that two of them fit at the right. */
const THREE_PLACES: Place[] = [
  { x: -FIELD.width * 0.37, y: 40, size: 2.3 },
  { x: FIELD.width * 0.35, y: 150, size: 2 },
  { x: FIELD.width * 0.4, y: -150, size: 2 },
];
/** With four figures, two are at each side: the first and the third at the left, the others at the right. */
const FOUR_PLACES: Place[] = [
  { x: -FIELD.width * 0.36, y: 150, size: 2 },
  { x: FIELD.width * 0.36, y: 150, size: 2 },
  { x: -FIELD.width * 0.4, y: -150, size: 2 },
  { x: FIELD.width * 0.4, y: -150, size: 2 },
];
/** The places for each number of kinds. */
const PLACES_FOR: Place[][] = [[], TWO_PLACES, TWO_PLACES, THREE_PLACES, FOUR_PLACES];
/** The view has a slot for each place of the largest set. */
const SLOTS = FOUR_PLACES.length;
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
      const places = PLACES_FOR[kinds.length] ?? FOUR_PLACES;
      for (let index = 0; index < SLOTS; index++) {
        const place = places[index];
        const kind = kinds[index % Math.max(kinds.length, 1)];
        if (kind === undefined || place === undefined) {
          clear(index);
          continue;
        }
        let entry = shown[index] ?? null;
        if (entry?.kind !== kind) {
          clear(index);
          entry = { kind, figure: createFigureView(ENEMY_FIGURES[kind], index * 0.5), seconds: 0 };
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
        // A mosquito and an earwig turn their front to Seven. The ant and the caterpillar hang upright, as in the game.
        const fromAbove = kind === "mosquito" || kind === "earwig";
        figure.object.rotation.z = fromAbove ? Math.atan2(toSeven.y, toSeven.x) - Math.PI / 2 : 0;
      }
    },
    dispose() {
      for (let index = 0; index < SLOTS; index++) clear(index);
    },
  };
}
