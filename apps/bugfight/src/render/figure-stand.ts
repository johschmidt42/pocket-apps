import { Box3, Group, Vector3 } from "three";
import type { Figure } from "../models/model.ts";
import { ease } from "../models/pose.ts";
import { createFigureView, type FigureView, type LiveInput } from "./figure-view.ts";

/**
 * A stand that shows one figure big at a place of the field, as in a shop: the weapons of the setup screen
 * (`armory-view.ts`) and the things on the workbench of the workshop (`workbench-view.ts`). The figure fills `fill`
 * field units in its longer direction, and it turns slowly around its upright axis (`speed` in radians per second, 0:
 * it does not turn), tilted to the camera by `tilt`. A new figure in its place pops in.
 */
export type Stand = { x: number; y: number; fill: number };

/**
 * How a figure turns on its stand: all around at `speed` radians per second, or, with `sway`, to and fro by `sway`
 * radians around `turnShift` (`speed` is then the speed of the sway).
 */
export type StandTurn = { turnShift: number; speed: number; tilt: number; sway?: number };

/** A new figure grows from nothing to its size in this time. */
const POP_SECONDS = 0.35;

/**
 * One figure on its stand. The holder has the place, the size and the turn. The figure in it moves so that the middle
 * of its box is in the middle of the holder: thus it turns in its place.
 */
type Shown = { figure: Figure; view: FigureView; holder: Group; age: number; size: number };

/** The input of a figure on a stand: it looks ahead and has no spots, unless the caller gives them. */
const STILL: LiveInput = { lean: [0, 0], look: [0, 0], spots: 0 };

export function createStand(object: Group, stand: Stand, turn: StandTurn) {
  let shown: Shown | null = null;

  const clear = () => {
    if (shown === null) return;
    object.remove(shown.holder);
    shown.view.dispose();
    shown = null;
  };

  return {
    clear,
    /** The figure view of the figure on the stand, for a motion (`play`). Null while it shows none. */
    view: () => shown?.view ?? null,
    /** The holder of the figure: its place and its size. Null while it shows none. */
    holder: () => shown?.holder ?? null,
    update(figure: Figure, seconds: number, time: number, live: LiveInput = STILL) {
      if (shown?.figure !== figure) {
        clear();
        const view = createFigureView(figure, 0);
        view.update(0, live);
        const box = new Box3().setFromObject(view.object);
        const size = box.getSize(new Vector3());
        const middle = new Group();
        middle.position.copy(box.getCenter(new Vector3()).negate());
        middle.add(view.object);
        const holder = new Group();
        holder.position.set(stand.x, stand.y, 0);
        holder.add(middle);
        shown = { figure, view, holder, age: 0, size: stand.fill / Math.max(size.x, size.y, 1) };
        object.add(holder);
      }
      shown.age += seconds;
      shown.view.update(seconds, live);
      // The pop: from a third of the size, over the full size a little, and back.
      const pop = ease(shown.age / POP_SECONDS);
      shown.holder.scale.setScalar(
        shown.size * (0.3 + 0.7 * pop) * (1 + 0.15 * Math.sin(pop * Math.PI)),
      );
      const around =
        turn.sway === undefined
          ? time * turn.speed + turn.turnShift
          : turn.turnShift + Math.sin(time * turn.speed) * turn.sway;
      shown.holder.rotation.set(turn.tilt, around, 0);
    },
  };
}
