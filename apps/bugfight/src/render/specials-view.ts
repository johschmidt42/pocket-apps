import { Group } from "three";
import type { SpecialWeapon } from "../content/weapons.ts";
import { SPECIAL_FIGURES } from "../models/specials.ts";
import { TICK_SECONDS } from "../sim/field.ts";
import type { SpecialShot } from "../sim/state.ts";
import { createFigureView, type FigureView } from "./figure-view.ts";
import { SPECIAL_LOOKS, type FlightLook } from "./special-looks.ts";
import { LAYER } from "./stage.ts";
import { between } from "./between.ts";

/**
 * The special shots in their flight: the figure of each shot at its place. The look of each special weapon
 * (`special-looks.ts`) adds its own parts and moves them, for example the flame of the rocket.
 */
export type SpecialsView = {
  object: Group;
  update: (shots: SpecialShot[], alpha: number) => void;
  dispose: () => void;
};

/** The picture of one shot. `move` moves its parts for each frame. */
type Picture = {
  kind: SpecialWeapon;
  holder: Group;
  figure: FigureView;
  move: (shot: SpecialShot, alpha: number, time: number) => void;
};

export function createSpecialsView(): SpecialsView {
  const object = new Group();
  object.name = "specials";
  object.position.z = LAYER.shots + 20;

  /** The look of the flight of each special weapon. The view makes it for the first shot of the weapon. */
  const looks = new Map<SpecialWeapon, FlightLook>();
  const lookOf = (kind: SpecialWeapon): FlightLook => {
    let look = looks.get(kind);
    if (look === undefined) {
      look = SPECIAL_LOOKS[kind].flight();
      looks.set(kind, look);
    }
    return look;
  };
  /** One picture per shot, in the order of the list of the sim. A picture of the wrong kind is made new. */
  let pictures: Picture[] = [];
  /** The pictures of shots that are gone: a handful of snowberries needs many pictures at once, again and again. */
  const spares: Picture[] = [];

  /** A new picture. `spin` turns the figure. */
  const create = (kind: SpecialWeapon): Picture => {
    const spare = spares.findIndex((picture) => picture.kind === kind);
    const [again] = spare < 0 ? [] : spares.splice(spare, 1);
    if (again !== undefined) {
      object.add(again.holder);
      return again;
    }
    const holder = new Group();
    const spin = new Group();
    const figure = createFigureView(SPECIAL_FIGURES[kind], 0);
    figure.update(0, { lean: [0, 0], look: [0, 0], spots: 0 });
    spin.add(figure.object);
    holder.add(spin);
    object.add(holder);
    const move = lookOf(kind).dress(holder, spin);
    return { kind, holder, figure, move };
  };
  const remove = (picture: Picture) => {
    object.remove(picture.holder);
    spares.push(picture);
  };

  return {
    object,
    update(shots, alpha) {
      // A picture shows the shot at its place in the list. The pictures have no state of their own: all comes from
      // the shot. Only a shot of the other kind needs a new picture.
      for (const picture of pictures.slice(shots.length)) remove(picture);
      pictures.length = Math.min(pictures.length, shots.length);
      shots.forEach((shot, index) => {
        let picture = pictures[index];
        if (picture?.kind !== shot.kind) {
          if (picture !== undefined) remove(picture);
          picture = create(shot.kind);
          pictures[index] = picture;
        }
        const { x, y } = between(shot, alpha);
        picture.holder.position.set(x, y, 0);
        picture.move(shot, alpha, (shot.age + alpha) * TICK_SECONDS);
      });
    },
    dispose() {
      for (const picture of pictures) remove(picture);
      pictures = [];
      for (const { figure } of spares) figure.dispose();
      spares.length = 0;
      for (const look of looks.values()) look.dispose();
      looks.clear();
    },
  };
}
