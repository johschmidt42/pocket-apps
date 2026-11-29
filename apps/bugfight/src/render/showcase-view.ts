import { Group } from "three";
import type { EnemyKindName } from "../content/enemies.ts";
import { ant } from "../models/ant.ts";
import type { Figure } from "../models/model.ts";
import { mosquito } from "../models/mosquito.ts";
import { ease } from "../models/pose.ts";
import { FIELD } from "../sim/field.ts";
import { createFigureView, type FigureView } from "./figure-view.ts";

/**
 * The enemies of the next game on the title screen: one big figure at each side of the title.
 * With two kinds, the left figure is the first kind and the right figure the second.
 * When the player chooses other enemies, the new figures pop into the picture.
 */
export type ShowcaseView = {
  object: Group;
  /** Shows these kinds of enemies. An empty list shows nothing. */
  update: (kinds: EnemyKindName[], seconds: number) => void;
  dispose: () => void;
};

const FIGURES: Record<EnemyKindName, Figure> = { ant, mosquito };
/** The places at the left and at the right of the title, in field units. */
const PLACES = [
  { x: -FIELD.width * 0.37, y: 40 },
  { x: FIELD.width * 0.37, y: 40 },
];
/** The figures are larger than in the game. */
const SIZE = 2.5;
/** A new figure grows from nothing to its size in this time. */
const POP_SECONDS = 0.35;
/** The figures look at Seven, who waits at the bottom center. */
const SEVEN = { x: 0, y: -FIELD.height / 2 + 150 };

export function createShowcaseView(): ShowcaseView {
  const object = new Group();
  /** The figure at each place, with its kind and its age. */
  const shown: ({ kind: EnemyKindName; figure: FigureView; seconds: number } | null)[] = PLACES.map(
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
      PLACES.forEach((place, index) => {
        const kind = kinds[index % Math.max(kinds.length, 1)];
        if (kind === undefined) {
          clear(index);
          return;
        }
        let entry = shown[index] ?? null;
        if (entry?.kind !== kind) {
          clear(index);
          entry = { kind, figure: createFigureView(FIGURES[kind], index * 0.5), seconds: 0 };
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
          SIZE * (0.3 + 0.7 * pop) * (1 + 0.15 * Math.sin(pop * Math.PI)),
        );
        // A mosquito turns its sting to Seven. The ant hangs upright, as in the game.
        figure.object.rotation.z =
          kind === "mosquito" ? Math.atan2(toSeven.y, toSeven.x) - Math.PI / 2 : 0;
      });
    },
    dispose() {
      PLACES.forEach((_, index) => {
        clear(index);
      });
    },
  };
}
