import { Box3, Group, Vector3 } from "three";
import type { PrimaryWeapon, SpecialWeapon } from "../content/weapons.ts";
import { ARMORY } from "../models/armory.ts";
import type { Figure } from "../models/model.ts";
import { ease } from "../models/pose.ts";
import { SPECIAL_FIGURES } from "../models/specials.ts";
import { FIELD } from "../sim/field.ts";
import { createFigureView, type FigureView } from "./figure-view.ts";
import { LAYER } from "./stage.ts";

/** The weapons that the setup screen shows: the primary weapon and the special weapon. */
export type Armory = { primary: PrimaryWeapon; special: SpecialWeapon };

/**
 * The weapons of the next game on the setup screen: under the panel, in the place of Seven. The primary weapon is big,
 * and the special weapon is smaller beside it. They turn slowly, as on a stand in a shop. When the player chooses
 * another weapon, the new one pops into the picture.
 */
export type ArmoryView = {
  object: Group;
  /** Shows these weapons. `null` shows nothing. */
  update: (armory: Armory | null, seconds: number) => void;
  dispose: () => void;
};

/** The bottom of the field: under the panel of the setup screen. */
const BOTTOM = -FIELD.height / 2 + 100;
/**
 * The place of each weapon and the field units that it fills in its longer direction. The primary weapon is left of
 * the middle, the special weapon right of it.
 */
const PRIMARY_STAND = { x: -50, y: BOTTOM, fill: 160 };
const SPECIAL_STAND = { x: 105, y: BOTTOM - 6, fill: 72 };
/** The turn around the upright axis, in radians per second, and the tilt to the camera. */
const TURN_SPEED = 0.9;
const TILT = -0.35;
/** A new weapon grows from nothing to its size in this time. */
const POP_SECONDS = 0.35;

type Stand = { x: number; y: number; fill: number };

/**
 * One weapon on its stand. The holder has the place, the size and the turn. The weapon in it moves so that the middle
 * of its box is in the middle of the holder: thus it turns in its place.
 */
type Shown = { figure: Figure; view: FigureView; holder: Group; age: number; size: number };

/** One place of the stand: it shows one figure, and a new figure in its place pops in. */
function createPlace(object: Group, stand: Stand, turnShift: number) {
  let shown: Shown | null = null;

  const clear = () => {
    if (shown === null) return;
    object.remove(shown.holder);
    shown.view.dispose();
    shown = null;
  };

  return {
    clear,
    update(figure: Figure, seconds: number, time: number) {
      if (shown?.figure !== figure) {
        clear();
        const view = createFigureView(figure, 0);
        view.update(0, { lean: [0, 0], look: [0, 0], spots: 0 });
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
      shown.view.update(seconds, { lean: [0, 0], look: [0, 0], spots: 0 });
      // The pop: from a third of the size, over the full size a little, and back.
      const pop = ease(shown.age / POP_SECONDS);
      shown.holder.scale.setScalar(
        shown.size * (0.3 + 0.7 * pop) * (1 + 0.15 * Math.sin(pop * Math.PI)),
      );
      shown.holder.rotation.set(TILT, time * TURN_SPEED + turnShift, 0);
    },
  };
}

export function createArmoryView(): ArmoryView {
  const object = new Group();
  object.name = "armory";
  object.position.z = LAYER.player;
  // The special weapon turns a little ahead of the primary weapon: the two do not show the same side.
  const primary = createPlace(object, PRIMARY_STAND, 0);
  const special = createPlace(object, SPECIAL_STAND, 1.4);
  let time = 0;

  const clear = () => {
    primary.clear();
    special.clear();
  };

  return {
    object,
    update(armory, seconds) {
      time += seconds;
      if (armory === null) {
        clear();
        return;
      }
      primary.update(ARMORY[armory.primary], seconds, time);
      special.update(SPECIAL_FIGURES[armory.special], seconds, time);
    },
    dispose: clear,
  };
}
