import { AdditiveBlending, Color, Group, Mesh, MeshBasicMaterial, PlaneGeometry } from "three";
import { COMPANION, type CompanionKind } from "../content/gifts.ts";
import { COMPANION_FIGURES } from "../models/companions.ts";
import { TICKS_PER_SECOND } from "../sim/field.ts";
import type { SimEvent } from "../sim/events.ts";
import type { GameState } from "../sim/state.ts";
import { between } from "./between.ts";
import { createFigureView, type FigureView } from "./figure-view.ts";
import { createGlowTexture } from "./glow-texture.ts";
import { LAYER } from "./stage.ts";

/**
 * The companion beside Seven (`sim/companion.ts`): the little firefly or the little butterfly. Its lantern (or its pollen) gets brighter until its next shot, and is dark for a
 * moment after it. It leans into its flight, turns around itself for joy after each wave, and its light goes out when
 * Seven dies.
 */
export type CompanionView = {
  object: Group;
  update: (state: GameState, events: SimEvent[], alpha: number, seconds: number) => void;
  /** Forgets its flight: a new game starts. */
  reset: () => void;
  dispose: () => void;
};

/** The size of the figure in the field. */
const SIZE = 1.15;
/** The warm light around the lantern: its size in field units, and its opacity when it is dark and when it is full. */
const LIGHT = { size: 170, dark: 0.22, full: 0.7, behind: 14 } as const;
/** With this speed to the side, it leans as far as it can. The lean follows its speed at this rate per second. */
const LEAN = { speed: 420, rate: 9 } as const;
/** Its light goes out in this time. */
const FADE_SECONDS = 0.8;

/** How full its light is, from 0 (just after a shot) to 1. */
export function lightOf(waitTicks: number): number {
  return Math.min(Math.max(1 - waitTicks / TICKS_PER_SECOND / COMPANION.seconds, 0), 1);
}

export function createCompanionView(): CompanionView {
  const object = new Group();
  object.name = "companion";
  object.visible = false;
  object.position.z = LAYER.player - 20;
  const plane = new PlaneGeometry(1, 1);
  const glow = createGlowTexture();
  const lightMaterial = new MeshBasicMaterial({
    map: glow,
    color: new Color("#ffd76a"),
    blending: AdditiveBlending,
    transparent: true,
    depthWrite: false,
  });
  const light = new Mesh(plane, lightMaterial);
  light.position.set(0, -LIGHT.behind, -20);
  object.add(light);
  /** The figure: the view makes it for the first game with this companion. */
  let figure: { kind: CompanionKind; view: FigureView } | null = null;
  const figureNow = (kind: CompanionKind): FigureView => {
    if (figure?.kind === kind) return figure.view;
    figure?.view.object.removeFromParent();
    figure?.view.dispose();
    const view = createFigureView(COMPANION_FIGURES[kind], 0);
    view.object.scale.setScalar(SIZE);
    object.add(view.object);
    figure = { kind, view };
    return view;
  };
  let speed = 0;
  let lastX: number | null = null;
  /** The part of its light that is left: it goes out when Seven dies. */
  let alive = 1;

  return {
    object,
    update(state, events, alpha, seconds) {
      const { companion } = state.player;
      object.visible = companion !== null;
      if (companion === null) return;
      const { x, y } = between(companion, alpha);
      if (lastX !== null && seconds > 0) {
        speed += ((x - lastX) / seconds - speed) * (1 - Math.exp(-seconds * LEAN.rate));
      }
      lastX = x;
      object.position.x = x;
      object.position.y = y;
      const view = figureNow(companion.kind);
      for (const { type } of events) {
        if (type === "companion-shot" && view.motion() !== "joy") view.play("shoot");
        if (type === "wave-cleared" || type === "wave-done") view.play("joy");
      }
      const step = seconds / FADE_SECONDS;
      alive = state.over === "lost" ? Math.max(alive - step, 0) : 1;
      const full = lightOf(companion.waitTicks) * alive;
      const lean = Math.min(Math.max(speed / LEAN.speed, -1), 1);
      view.update(seconds, { lean: [lean, 0], look: [0, 0], spots: 0, light: full });
      light.scale.setScalar(LIGHT.size * (0.85 + 0.15 * full));
      // Only the firefly shines.
      light.visible = companion.kind === "firefly";
      lightMaterial.opacity = (LIGHT.dark + (LIGHT.full - LIGHT.dark) * full) * alive;
    },
    reset() {
      speed = 0;
      lastX = null;
      alive = 1;
      figure?.view.play("hover");
    },
    dispose() {
      plane.dispose();
      glow.dispose();
      lightMaterial.dispose();
      figure?.view.dispose();
    },
  };
}
