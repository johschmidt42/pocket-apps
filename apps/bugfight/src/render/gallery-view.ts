import { Box3, Group, Vector3 } from "three";
import type { WeaponName } from "../content/weapons.ts";
import { headTurnOf } from "../models/figures.ts";
import type { Figure } from "../models/model.ts";
import { FIELD } from "../sim/field.ts";
import { createFigureView, type FigureView } from "./figure-view.ts";
import { LAYER } from "./stage.ts";

/** What the gallery of the figures shows: one figure, its motion, the speed and the turn from the mouse. */
export type GalleryShot = {
  figure: Figure;
  motion: string;
  speed: number;
  /** The turn in radians: up and down (around the x axis) and to the sides (around the y axis). */
  turnX: number;
  turnY: number;
};

/**
 * The picture of the gallery: one figure of the game, big, at the left of the field (the panel of the gallery is
 * at the right). It repeats its motion. A short motion (a hit, a shot, a death) plays again after a short rest.
 */
export type GalleryView = {
  object: Group;
  /** Shows the figure of the shot. `null` shows nothing. */
  update: (shot: GalleryShot | null, seconds: number) => void;
  dispose: () => void;
};

/** The middle of the figure on the field: at the left of the panel. */
const PLACE = { x: -FIELD.width * 0.14, y: 10 };
/** The figure fills this many field units in its longer direction. */
const FILL = 560;
/** After a short motion, the figure rests in its base motion for this time. Then the motion plays again. */
const REST_SECONDS = 0.7;

/**
 * Seven shows the weapon of his motion: the tank for the gas, the drum for a shot and the reload, else his first
 * weapon, the burning glass.
 */
function galleryWeapon(motion: string): WeaponName {
  if (motion === "spray" || motion === "empty") return "spray";
  if (motion === "shoot" || motion === "reload") return "seeds";
  return "lens";
}

/**
 * The figure on show. The holder has the place, the size and the turn of the gallery. The figure in it keeps its own
 * pose: a motion can turn, move and scale the root part (the barrel roll of Seven, the spin of a death).
 */
type Shown = { figure: Figure; view: FigureView; holder: Group; rest: number; played: string };

export function createGalleryView(): GalleryView {
  const object = new Group();
  object.name = "gallery";
  object.position.z = LAYER.player;
  let shown: Shown | null = null;

  const clear = () => {
    if (shown === null) return;
    object.remove(shown.holder);
    shown.view.dispose();
    shown = null;
  };

  /** The size of a figure in its rest pose: the larger of its width and its height. */
  const sizeOf = (view: FigureView): number => {
    const size = new Box3().setFromObject(view.object).getSize(new Vector3());
    return Math.max(size.x, size.y, 1);
  };

  return {
    object,
    update(shot, seconds) {
      if (shot === null) {
        clear();
        return;
      }
      if (shown?.figure !== shot.figure) {
        clear();
        const view = createFigureView(shot.figure, 0);
        view.update(0, { lean: [0, 0], look: [0, 0], spots: 7 });
        const holder = new Group();
        holder.position.set(PLACE.x, PLACE.y, 0);
        holder.scale.setScalar(FILL / sizeOf(view));
        holder.add(view.object);
        shown = { figure: shot.figure, view, holder, rest: 0, played: "" };
        object.add(holder);
      }
      const { view } = shown;
      // A new motion plays at once. A short motion plays again after a rest in the base motion.
      if (shown.played !== shot.motion) {
        view.play(shot.motion);
        shown.played = shot.motion;
        shown.rest = 0;
      } else if (view.motion() !== shot.motion) {
        shown.rest += seconds;
        if (shown.rest >= REST_SECONDS) {
          view.play(shot.motion);
          shown.rest = 0;
        }
      }
      view.update(seconds * shot.speed, {
        lean: [0, 0],
        look: [0, 0],
        spots: 7,
        weapon: galleryWeapon(shot.motion),
      });
      shown.holder.rotation.set(shot.turnX, shot.turnY, headTurnOf(shot.figure.name));
    },
    dispose: clear,
  };
}
