import { AdditiveBlending, Color, Group, Mesh, MeshBasicMaterial, PlaneGeometry } from "three";
import { BARK_DOLL } from "../content/weapons.ts";
import { SPECIAL_FIGURES } from "../models/specials.ts";
import { TICK_SECONDS, TICKS_PER_SECOND } from "../sim/field.ts";
import type { GameState } from "../sim/state.ts";
import { createFigureView, type FigureView } from "./figure-view.ts";
import { DOLL_LOOK_SIZE } from "./doll-look.ts";
import { createGlowTexture } from "./glow-texture.ts";
import { LAYER } from "./stage.ts";

/**
 * The bark doll that stands in the field (`sim/bark-doll.ts`). It rocks a little on its belly, and a warm light pulses
 * under it: the enemies look at it. In its last second it trembles, and the light flickers: it will burst. `end-blasts-view.ts` draws the
 * burst, and `DOLL_BLAST` in `doll-look.ts` has its bits.
 */
export type DollView = {
  object: Group;
  update: (state: GameState, alpha: number) => void;
  dispose: () => void;
};

/** The doll rocks this far (in radians), this many times per second. */
const ROCK = { turn: 0.12, perSecond: 1.6 };
/** The light pulses this many times per second. Its size is a factor of the catch radius. */
const PULSE = { perSecond: 1.4, size: 3.6 };
/** In this last time, the doll trembles. */
const WARN_SECONDS = 1;

export function createDollView(): DollView {
  const object = new Group();
  object.name = "doll";
  object.position.z = LAYER.shots - 10;
  const plane = new PlaneGeometry(1, 1);
  const glow = createGlowTexture();
  const lightMaterial = new MeshBasicMaterial({
    map: glow,
    color: new Color("#ffb54a"),
    blending: AdditiveBlending,
    transparent: true,
    depthWrite: false,
  });
  const light = new Mesh(plane, lightMaterial);
  light.position.z = -2;
  const holder = new Group();
  holder.add(light);
  object.add(holder);
  holder.visible = false;
  /** The figure of the doll: the view makes it for the first doll of the game. */
  let figure: FigureView | null = null;
  const figureOf = (): FigureView => {
    if (figure !== null) return figure;
    const made = createFigureView(SPECIAL_FIGURES.doll, 0);
    made.update(0, { lean: [0, 0], look: [0, 0], spots: 0 });
    holder.add(made.object);
    figure = made;
    return made;
  };

  return {
    object,
    update(state, alpha) {
      const { doll } = state;
      holder.visible = doll !== null;
      if (doll === null) return;
      const age = (doll.age + alpha) * TICK_SECONDS;
      const left = (doll.standTicks - doll.age - alpha) / TICKS_PER_SECOND;
      const warn = Math.min(Math.max(1 - left / WARN_SECONDS, 0), 1);
      const tremble = warn * 2.4 * Math.sin(age * 70);
      holder.position.set(doll.x + tremble, doll.y, 0);
      const { object: body } = figureOf();
      body.rotation.set(0, Math.sin(age * ROCK.perSecond * 2 * Math.PI) * ROCK.turn, 0);
      body.scale.setScalar(doll.size * DOLL_LOOK_SIZE);
      const pulse = 0.5 + 0.5 * Math.sin(age * PULSE.perSecond * 2 * Math.PI);
      light.scale.setScalar(BARK_DOLL.catchRadius * doll.size * PULSE.size * (0.9 + 0.2 * pulse));
      // Before its burst, the light flickers faster and gets strong.
      const flicker = warn * (0.45 + 0.35 * Math.sin(age * (18 + 30 * warn)));
      lightMaterial.opacity = Math.min(0.35 + 0.25 * pulse + flicker, 1);
    },
    dispose() {
      plane.dispose();
      glow.dispose();
      lightMaterial.dispose();
      figure?.dispose();
    },
  };
}
