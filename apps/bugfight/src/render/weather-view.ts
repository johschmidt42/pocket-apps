import { AdditiveBlending, Group, Mesh, MeshBasicMaterial, PlaneGeometry } from "three";
import { keys } from "../models/pose.ts";
import { FIELD } from "../sim/field.ts";
import type { SimEvent } from "../sim/events.ts";
import { LAYER } from "./stage.ts";

/**
 * The weather of a shower of rain (`cloudsOf()` in `sim/rain.ts`): the clouds darken the garden, and a lightning
 * lights up the whole picture for a moment. The figures stay brighter than the background: the player sees them well.
 */
export type WeatherView = {
  object: Group;
  /** `clouds` from 0 (sun) to 1 (dark); `events` of the ticks since the last update; `seconds` since then. */
  update: (clouds: number, events: readonly SimEvent[], seconds: number) => void;
  /** The light of the figures now, as a part of the light of the scene: less under the clouds, more in a flash. */
  figureLight: () => number;
  reset: () => void;
  dispose: () => void;
};

/** The color of the shade of the clouds: a cool dark blue. */
const SHADE_COLOR = "#141c2b";

/** The shade of full clouds over the background, from 0 to 1. */
const SHADE = 0.55;

/** Under full clouds, the figures get this part less light. */
const FIGURE_SHADE = 0.3;

/** The light of a lightning over the time, in seconds: a bright flash, a short dark moment, a second flash, then it fades. */
const FLASH: [number, number][] = [
  [0, 0],
  [0.02, 1],
  [0.07, 0.2],
  [0.11, 0.75],
  [0.45, 0],
];

/** In the flash, the figures get this part more light at most. */
const FIGURE_FLASH = 0.5;

/** The cool white of a lightning. */
const FLASH_COLOR = "#dfe8ff";

/** The flash is this bright at most over the whole picture. */
const FLASH_LIGHT = 0.3;

/** The planes are larger than the field: the camera shakes. */
const COVER = 1.5;

export function createWeatherView(): WeatherView {
  const object = new Group();
  object.name = "weather";
  const square = new PlaneGeometry(FIELD.width * COVER, FIELD.height * COVER);
  const shadeMaterial = new MeshBasicMaterial({
    color: SHADE_COLOR,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const flashMaterial = new MeshBasicMaterial({
    color: FLASH_COLOR,
    transparent: true,
    opacity: 0,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  // The shade lies over the background and under the gas, the enemies and Seven. The flash lies over all.
  const shade = new Mesh(square, shadeMaterial);
  shade.position.z = LAYER.weather - LAYER.flash;
  const flash = new Mesh(square, flashMaterial);
  object.position.z = LAYER.flash;
  object.add(shade, flash);
  let clouds = 0;
  /** The time since the last lightning, or null before the first one. */
  let sinceFlash: number | null = null;

  const flashLight = () => (sinceFlash === null ? 0 : keys(FLASH, sinceFlash));

  return {
    object,
    update(now, events, seconds) {
      clouds = now;
      if (sinceFlash !== null) sinceFlash += seconds;
      if (events.some((event) => event.type === "lightning")) sinceFlash = 0;
      const light = flashLight();
      shadeMaterial.opacity = SHADE * clouds * (1 - light);
      flashMaterial.opacity = FLASH_LIGHT * light;
      shade.visible = shadeMaterial.opacity > 0;
      flash.visible = flashMaterial.opacity > 0;
    },
    figureLight: () => 1 - FIGURE_SHADE * clouds + FIGURE_FLASH * flashLight(),
    reset() {
      clouds = 0;
      sinceFlash = null;
      shade.visible = false;
      flash.visible = false;
    },
    dispose() {
      square.dispose();
      shadeMaterial.dispose();
      flashMaterial.dispose();
    },
  };
}
