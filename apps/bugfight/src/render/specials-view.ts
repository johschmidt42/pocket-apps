import {
  AdditiveBlending,
  CircleGeometry,
  Color,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
} from "three";
import type { SpecialWeapon } from "../content/weapons.ts";
import { SPECIAL_FIGURES } from "../models/specials.ts";
import { TICK_SECONDS } from "../sim/field.ts";
import { SILK_TICKS } from "../sim/specials.ts";
import type { SpecialShot } from "../sim/state.ts";
import { createFigureView, type FigureView } from "./figure-view.ts";
import { createGlowTexture } from "./glow-texture.ts";
import { GLOW, LAYER } from "./stage.ts";

/**
 * The special shots in their flight. The chestnut rocket spins and has a flame of fire at its back. The silk bomb
 * tumbles in its arc: it grows to the top of the arc and gets small again, and its shadow stays on the ground.
 */
export type SpecialsView = {
  object: Group;
  update: (shots: SpecialShot[], alpha: number) => void;
  dispose: () => void;
};

/** The rocket is a little larger than its model, so that the player sees it well. */
const ROCKET_SIZE = 1.6;
/** The rocket spins this many radians per second. */
const ROCKET_SPIN = 11;
/** The flame flickers this many times per second. */
const FLICKER = 23;
/** The silk ball is this much larger at the top of its arc. */
const ARC_GROWTH = 0.75;
/** The shadow of the silk ball is this far under it at the top of the arc. */
const SHADOW_DROP = 34;
/** The silk ball turns over this many radians per second. */
const SILK_TUMBLE = 7;

/**
 * The picture of one shot. `spin` turns the figure. The rocket has its flame (a glow and a core), the silk bomb its
 * shadow. The other parts are `null`.
 */
type Picture = {
  kind: SpecialWeapon;
  holder: Group;
  figure: FigureView;
  spin: Group;
  fire: Mesh | null;
  heart: Mesh | null;
  ground: Mesh | null;
};

export function createSpecialsView(): SpecialsView {
  const object = new Group();
  object.name = "specials";
  object.position.z = LAYER.shots + 20;

  const glowTexture = createGlowTexture();
  const square = new PlaneGeometry(2, 2);
  const disc = new CircleGeometry(1, 24);
  const flame = new MeshBasicMaterial({
    map: glowTexture,
    color: new Color("#ff8a2a").multiplyScalar(GLOW),
    transparent: true,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  const core = new MeshBasicMaterial({
    map: glowTexture,
    color: new Color("#fff3c4").multiplyScalar(GLOW),
    transparent: true,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  const shadow = new MeshBasicMaterial({
    color: "#000000",
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
  });
  /** One picture per shot, in the order of the list of the sim. A picture of the wrong kind is made new. */
  let pictures: Picture[] = [];

  const create = (kind: SpecialWeapon): Picture => {
    const holder = new Group();
    const spin = new Group();
    const figure = createFigureView(SPECIAL_FIGURES[kind], 0);
    figure.update(0, { lean: [0, 0], look: [0, 0], spots: 0 });
    spin.add(figure.object);
    holder.add(spin);
    object.add(holder);
    const picture: Picture = { kind, holder, figure, spin, fire: null, heart: null, ground: null };
    if (kind === "rocket") {
      spin.scale.setScalar(ROCKET_SIZE);
      // The flame is behind the shell, at its back: a wide orange glow and a small white-hot core.
      picture.fire = new Mesh(square, flame);
      picture.fire.name = "flame";
      picture.fire.position.set(0, -26, -14);
      picture.heart = new Mesh(square, core);
      picture.heart.position.set(0, -20, -13);
      holder.add(picture.fire, picture.heart);
    } else {
      picture.ground = new Mesh(disc, shadow);
      picture.ground.name = "shadow";
      holder.add(picture.ground);
    }
    return picture;
  };
  const remove = (picture: Picture) => {
    object.remove(picture.holder);
    picture.figure.dispose();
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
        const x = shot.prevX + (shot.x - shot.prevX) * alpha;
        const y = shot.prevY + (shot.y - shot.prevY) * alpha;
        const time = (shot.age + alpha) * TICK_SECONDS;
        picture.holder.position.set(x, y, 0);
        if (picture.kind === "rocket") {
          picture.spin.rotation.z = time * ROCKET_SPIN;
          // The flame grows with the speed and flickers.
          const flicker = 1 + 0.25 * Math.sin(time * FLICKER * 2 * Math.PI);
          picture.fire?.scale.set(15 * flicker, (20 + shot.speedY / 45) * flicker, 1);
          picture.heart?.scale.setScalar(10 * flicker);
          return;
        }
        // The arc: up and down again. At the top, the ball is larger, and its shadow is far under it.
        const part = Math.min((shot.age + alpha) / SILK_TICKS, 1);
        const height = Math.sin(part * Math.PI);
        picture.spin.scale.setScalar(1.15 * (1 + ARC_GROWTH * height));
        picture.spin.rotation.set(time * SILK_TUMBLE, time * SILK_TUMBLE * 0.6, 0);
        picture.ground?.position.set(height * 10, -height * SHADOW_DROP, -30);
        picture.ground?.scale.setScalar(12 * (1 - 0.3 * height));
      });
    },
    dispose() {
      for (const picture of pictures) remove(picture);
      pictures = [];
      glowTexture.dispose();
      square.dispose();
      disc.dispose();
      flame.dispose();
      core.dispose();
      shadow.dispose();
    },
  };
}
