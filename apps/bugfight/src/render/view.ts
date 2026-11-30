import type { SevenColor } from "../content/seven-colors.ts";
import { supportsWebGL2 } from "@pocket-apps/core/webgl";
import { Group } from "three";
import type { EnemyKindName } from "../content/enemies.ts";
import type { SceneName } from "../content/scenes.ts";
import type { SimEvent } from "../sim/events.ts";
import type { GameState } from "../sim/state.ts";
import { createBackground, type Background } from "./background.ts";
import { createBlastView } from "./blast-view.ts";
import { createDebugOverlay } from "./debug-overlay.ts";
import { createDropsView } from "./drops-view.ts";
import { createArmoryView, type Armory } from "./armory-view.ts";
import { createBeamView } from "./beam-view.ts";
import { createFluffView } from "./fluff-view.ts";
import { createCocoonsView } from "./cocoons-view.ts";
import { createEffects } from "./effects.ts";
import { createEnemiesView } from "./enemies-view.ts";
import { createGalleryView, type GalleryShot } from "./gallery-view.ts";
import { createGasView } from "./gas-view.ts";
import { createLights } from "./lights.ts";
import { createPlayerView } from "./player-view.ts";
import { createLootView } from "./loot-view.ts";
import { createSeedsView } from "./seeds-view.ts";
import { createShowcaseView } from "./showcase-view.ts";
import { createSpecialBurstsView } from "./special-bursts-view.ts";
import { createSpecialsView } from "./specials-view.ts";
import { createStage } from "./stage.ts";
import { createStinkView } from "./stink-view.ts";
import { createWebView } from "./web-view.ts";

/** What the picture needs for one update, in addition to the state of the sim. */
export type Moment = {
  /** The game time since the last update, in seconds. It moves the cosmetic things. */
  seconds: number;
  /** How far the time is between the last tick (0) and the next one (1). */
  alpha: number;
  /** What happened in the ticks since the last update. */
  events: SimEvent[];
  /** Show the hit areas and the limits of the field. */
  hitAreas: boolean;
  /** The title screen shows the enemies of the next game: these kinds. Without it, the picture shows none. */
  showcase?: EnemyKindName[];
  /** The setup screen shows these weapons, big and turning, in place of Seven. */
  armory?: Armory;
  /** The gallery of the figures shows this figure, big, in place of Seven. Without it, the picture shows the game. */
  gallery?: GalleryShot;
};

/** The picture of the game. It reads the state of the sim and never changes it. */
export type View = {
  /** The element that shows the field. The controls measure the mouse on it. */
  canvas: HTMLCanvasElement;
  /** Takes the state of the sim and moves the cosmetic things. */
  update: (state: GameState, moment: Moment) => void;
  /** Draws one picture of what the last `update` gave. */
  draw: () => void;
  /** Forgets the last game. Call it when a new game starts. */
  reset: () => void;
  /**
   * Paints the background of this scene in place of the one before, and changes the lights of the figures
   * to the lights of this scene. It frees the old background.
   */
  setScene: (scene: SceneName) => void;
  /** Gives Seven another color of his back. */
  setSevenColor: (color: SevenColor) => void;
  dispose: () => void;
};

/** The seed of the cosmetic random numbers. A fixed seed gives the same picture of a scene each time. */
const COSMETIC_SEED = 7;

/** Paints the background of a scene. */
function backgroundOf(scene: SceneName): Background {
  const background = createBackground(scene, COSMETIC_SEED);
  // The scene is a little larger than the field. Thus the screen shake does not show its edge.
  background.object.scale.setScalar(1.05);
  return background;
}

function createView(container: HTMLElement, scene: SceneName): View {
  const stage = createStage(container);

  let shown = scene;
  let background = backgroundOf(scene);
  const lights = createLights(background.lights);
  const effects = createEffects(COSMETIC_SEED + 1);
  const gas = createGasView();
  const beam = createBeamView();
  const fluffs = createFluffView();
  const stink = createStinkView();
  const webs = createWebView();
  const enemies = createEnemiesView();
  const drops = createDropsView();
  const seeds = createSeedsView();
  const loot = createLootView();
  const player = createPlayerView();
  const debug = createDebugOverlay();
  const showcase = createShowcaseView();
  const blasts = createBlastView();
  const specials = createSpecialsView();
  const specialBursts = createSpecialBurstsView();
  const cocoons = createCocoonsView();
  const gallery = createGalleryView();
  const armory = createArmoryView();
  const playerHolder = new Group();
  playerHolder.add(player.object);
  stage.scene.add(
    lights.object,
    gallery.object,
    armory.object,
    background.object,
    gas.object,
    stink.object,
    webs.object,
    enemies.object,
    cocoons.object,
    showcase.object,
    blasts.object,
    specialBursts.object,
    drops.object,
    seeds.object,
    specials.object,
    loot.object,
    beam.object,
    fluffs.object,
    effects.particles.object,
    playerHolder,
    debug.object,
  );

  return {
    canvas: stage.canvas,
    update(state, moment) {
      background.update(moment.seconds);
      gas.update(state.puffs, moment.alpha, moment.seconds);
      stink.update(state, moment.alpha, moment.seconds);
      webs.update(state, moment.alpha, moment.seconds, moment.events);
      enemies.update(state, moment.alpha, moment.seconds, moment.events);
      showcase.update(moment.showcase ?? [], moment.seconds);
      cocoons.update(state, moment.alpha, moment.seconds);
      blasts.update(moment.events, moment.seconds);
      specialBursts.update(moment.events, moment.seconds);
      specials.update(state.specials, moment.alpha);
      drops.update(state.drops, moment.alpha);
      seeds.update(state.seeds, moment.alpha);
      beam.update(state.beam, state.player, moment.seconds);
      fluffs.update(state.fluffs, moment.alpha, moment.seconds);
      loot.update(state.loot, moment.alpha, moment.seconds);
      player.update(state.player, moment.seconds, moment.events);
      // In the gallery, the big figure takes the place of Seven. The holder hides Seven: the picture of Seven
      // keeps its own visibility for his blink and his death.
      gallery.update(moment.gallery ?? null, moment.seconds);
      armory.update(moment.armory ?? null, moment.seconds);
      playerHolder.visible = moment.gallery === undefined && moment.armory === undefined;
      effects.update(state, moment.events, moment.seconds);
      const shake = effects.shake();
      stage.setCameraOffset(shake.x, shake.y);
      debug.update(state, moment.hitAreas);
    },
    draw: stage.render,
    reset() {
      webs.reset();
      enemies.reset();
      blasts.reset();
      specialBursts.reset();
      player.reset();
      effects.reset();
    },
    setSevenColor: player.setColor,
    setScene(next) {
      if (next === shown) return;
      shown = next;
      stage.scene.remove(background.object);
      background.dispose();
      background = backgroundOf(next);
      stage.scene.add(background.object);
      lights.set(background.lights);
    },
    dispose() {
      background.dispose();
      gas.dispose();
      stink.dispose();
      webs.dispose();
      enemies.dispose();
      showcase.dispose();
      gallery.dispose();
      armory.dispose();
      blasts.dispose();
      specialBursts.dispose();
      specials.dispose();
      cocoons.dispose();
      drops.dispose();
      seeds.dispose();
      beam.dispose();
      fluffs.dispose();
      loot.dispose();
      effects.dispose();
      player.dispose();
      debug.dispose();
      stage.dispose();
    },
  };
}

/** Makes the picture. Tests give a fake, because jsdom has no WebGL. */
export type ViewFactory = {
  /** False if the browser has no WebGL 2. Then the app shows a message. */
  supported: () => boolean;
  /** Makes the picture in `container`, with the background of `scene`. */
  create: (container: HTMLElement, scene: SceneName) => View;
};

export const webglViewFactory: ViewFactory = { supported: supportsWebGL2, create: createView };
