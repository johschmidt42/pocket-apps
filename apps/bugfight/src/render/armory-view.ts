import { Box3, Group, Vector3 } from "three";
import type { PrimaryWeapon } from "../content/weapons.ts";
import { ARMORY } from "../models/armory.ts";
import { ease } from "../models/pose.ts";
import { FIELD } from "../sim/field.ts";
import { createFigureView, type FigureView } from "./figure-view.ts";
import { LAYER } from "./stage.ts";

/**
 * The primary weapon on the setup screen: big, under the panel, in the place of Seven. It turns slowly, as on a
 * stand in a shop. When the player chooses the other weapon, the new one pops into the picture.
 */
export type ArmoryView = {
  object: Group;
  /** Shows this weapon. `null` shows nothing. */
  update: (weapon: PrimaryWeapon | null, seconds: number) => void;
  dispose: () => void;
};

/** The middle of the weapon on the field: under the panel of the setup screen, at the bottom center. */
const PLACE = { x: 0, y: -FIELD.height / 2 + 100 };
/** The weapon fills this many field units in its longer direction. */
const FILL = 160;
/** The turn around the upright axis, in radians per second, and the tilt to the camera. */
const TURN_SPEED = 0.9;
const TILT = -0.35;
/** A new weapon grows from nothing to its size in this time. */
const POP_SECONDS = 0.35;

/**
 * The weapon on show. The holder has the place, the size and the turn. The weapon in it moves so that the middle of
 * its box is in the middle of the holder: thus it turns in its place.
 */
type Shown = { weapon: PrimaryWeapon; view: FigureView; holder: Group; age: number; size: number };

export function createArmoryView(): ArmoryView {
  const object = new Group();
  object.name = "armory";
  object.position.z = LAYER.player;
  let shown: Shown | null = null;
  let time = 0;

  const clear = () => {
    if (shown === null) return;
    object.remove(shown.holder);
    shown.view.dispose();
    shown = null;
  };

  return {
    object,
    update(weapon, seconds) {
      time += seconds;
      if (weapon === null) {
        clear();
        return;
      }
      if (shown?.weapon !== weapon) {
        clear();
        const view = createFigureView(ARMORY[weapon], 0);
        view.update(0, { lean: [0, 0], look: [0, 0], spots: 0 });
        const box = new Box3().setFromObject(view.object);
        const size = box.getSize(new Vector3());
        const middle = new Group();
        middle.position.copy(box.getCenter(new Vector3()).negate());
        middle.add(view.object);
        const holder = new Group();
        holder.position.set(PLACE.x, PLACE.y, 0);
        holder.add(middle);
        shown = { weapon, view, holder, age: 0, size: FILL / Math.max(size.x, size.y, 1) };
        object.add(holder);
      }
      shown.age += seconds;
      shown.view.update(seconds, { lean: [0, 0], look: [0, 0], spots: 0 });
      // The pop: from a third of the size, over the full size a little, and back.
      const pop = ease(shown.age / POP_SECONDS);
      shown.holder.scale.setScalar(
        shown.size * (0.3 + 0.7 * pop) * (1 + 0.15 * Math.sin(pop * Math.PI)),
      );
      shown.holder.rotation.set(TILT, time * TURN_SPEED, 0);
    },
    dispose: clear,
  };
}
