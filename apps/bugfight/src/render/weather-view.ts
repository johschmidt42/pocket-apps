import {
  AdditiveBlending,
  BufferAttribute,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
} from "three";
import { keys } from "../models/pose.ts";
import { FIELD } from "../sim/field.ts";
import type { SimEvent } from "../sim/events.ts";
import type { Weather } from "../sim/weather.ts";
import { LAYER } from "./stage.ts";

/**
 * The weather of a game (`weatherOf()` in `sim/weather.ts`): the clouds darken the background, a lightning lights up
 * the whole picture for a moment, and in the storm of a boss a fine drizzle falls in the background. In the hall of
 * the queen of the ants, the red light of the alarm pulses at the edges. The figures stay brighter than the
 * background: the player sees them well.
 */
export type WeatherView = {
  object: Group;
  /**
   * The weather now; `events` of the ticks since the last update; `seconds` since then. `openSky` is the part of the
   * light of a lightning that reaches the whole picture: 1 under the open sky, less under the crown of a tree (the tree
   * lets the light fall through its gaps, see `tree-view.ts`).
   */
  update: (weather: Weather, events: readonly SimEvent[], seconds: number, openSky: number) => void;
  /** The light of a lightning now, from 0 to 1. */
  flash: () => number;
  /** The light of the figures now, as a part of the light of the scene: less under the clouds, more in a flash. */
  figureLight: () => number;
  reset: () => void;
  dispose: () => void;
};

/** The color of the shade of the clouds: a cool dark blue. */
const SHADE_COLOR = "#141c2b";

/** The shade of full clouds over the background, from 0 to 1. The storm of a boss is darker (clouds over 1). */
const SHADE = 0.55;

/** Under full clouds, the figures get this part less light. Darker clouds do not take more: the figures stay clear. */
const FIGURE_SHADE = 0.3;

/**
 * The clouds and the drizzle change by this much in a second at most. Thus the sun comes out softly after the death of
 * a boss, and a darker phase comes softly. The shower of rain changes more slowly.
 */
const CHANGE_PER_SECOND = 0.6;

/**
 * The streaks of the drizzle in three depths: far ones are short, faint and slow, near ones long, clearer and fast.
 * They fall a little to the left, in the wind. The lengths and the speeds are in field units.
 */
const DRIZZLE_DEPTHS = [
  { count: 40, length: 34, width: 1.6, speed: 900, opacity: 0.16 },
  { count: 28, length: 60, width: 2.2, speed: 1250, opacity: 0.22 },
  { count: 14, length: 100, width: 3, speed: 1700, opacity: 0.28 },
];

/** The angle of the drizzle against the vertical, in radians: the wind blows it to the left. */
const DRIZZLE_SLANT = 0.2;

/** The pale blue gray of the drizzle. */
const DRIZZLE_COLOR = "#b8c9de";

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

/** The deep red of the alarm of the nest. */
const ALARM_COLOR = "#ff2a12";

/** The red light of the alarm at its strongest: the opacity of the edges of the picture. */
const ALARM_LIGHT = 0.5;

/**
 * The plane of the light of the alarm: clear in the middle, red at the edges of the field and beyond them. Each corner
 * of its grid has its own opacity (a fourth part of its color): no picture is needed.
 */
function alarmPlane(): PlaneGeometry {
  const plane = new PlaneGeometry(FIELD.width * COVER, FIELD.height * COVER, 32, 18);
  const corners = plane.getAttribute("position");
  const colors = new Float32Array(corners.count * 4);
  for (let index = 0; index < corners.count; index++) {
    // 1 at the middle of each edge of the field, about 1.4 at its corners.
    const reach = Math.hypot(
      corners.getX(index) / (FIELD.width / 2),
      corners.getY(index) / (FIELD.height / 2),
    );
    const light = Math.min(Math.max((reach - 0.45) / 0.6, 0), 1) ** 1.3;
    colors.set([1, 1, 1, light], index * 4);
  }
  plane.setAttribute("color", new BufferAttribute(colors, 4));
  return plane;
}

/** The planes are larger than the field: the camera shakes. */
const COVER = 1.5;

/**
 * The drizzle covers this area: wider and higher than the field, because it falls at a slant and the camera shakes.
 */
const WIDE = FIELD.width * 1.4;
const HIGH = FIELD.height * 1.4;

/** A value that moves from `from` to `to`, by `step` at most. */
function toward(from: number, to: number, step: number): number {
  return from < to ? Math.min(from + step, to) : Math.max(from - step, to);
}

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
  const alarmShape = alarmPlane();
  const alarmMaterial = new MeshBasicMaterial({
    color: ALARM_COLOR,
    vertexColors: true,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  // The shade lies over the background and under the gas, the enemies and Seven. The flash lies over all. The light of
  // the alarm lies over the shade: the figures stay clear.
  const shade = new Mesh(square, shadeMaterial);
  shade.name = "shade";
  shade.position.z = LAYER.weather - LAYER.flash;
  const alarm = new Mesh(alarmShape, alarmMaterial);
  alarm.name = "alarm";
  alarm.position.z = shade.position.z + 2;
  const flash = new Mesh(square, flashMaterial);
  flash.name = "flash";
  object.position.z = LAYER.flash;
  object.add(shade, alarm, flash);
  // The drizzle falls over the shade: the clouds do not hide it. It is under the enemies.
  const streak = new PlaneGeometry(1, 1);
  const drizzle = new Group();
  drizzle.name = "drizzle";
  drizzle.position.z = shade.position.z + 1;
  drizzle.rotation.z = -DRIZZLE_SLANT;
  drizzle.visible = false;
  object.add(drizzle);
  const depths = DRIZZLE_DEPTHS.map((depth) => {
    const material = new MeshBasicMaterial({
      color: DRIZZLE_COLOR,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const streaks = Array.from({ length: depth.count }, () => {
      const mesh = new Mesh(streak, material);
      mesh.scale.set(depth.width, depth.length, 1);
      mesh.position.set((Math.random() - 0.5) * WIDE, (Math.random() - 0.5) * HIGH, 0);
      drizzle.add(mesh);
      return mesh;
    });
    return { ...depth, material, streaks };
  });
  let clouds = 0;
  let rain = 0;
  /** The time since the last lightning, or null before the first one. */
  let sinceFlash: number | null = null;

  const flashLight = () => (sinceFlash === null ? 0 : keys(FLASH, sinceFlash));

  /** The drizzle falls for `seconds`. A streak under the field comes back at the top. */
  const fall = (seconds: number) => {
    drizzle.visible = rain > 0;
    for (const depth of depths) {
      depth.material.opacity = depth.opacity * rain;
      for (const mesh of depth.streaks) {
        mesh.position.y -= depth.speed * seconds;
        if (mesh.position.y < -HIGH / 2) {
          mesh.position.y = HIGH / 2 - ((HIGH / 2 - mesh.position.y) % HIGH);
          mesh.position.x = (Math.random() - 0.5) * WIDE;
        }
      }
    }
  };

  return {
    object,
    update(weather, events, seconds, openSky) {
      const step = CHANGE_PER_SECOND * seconds;
      clouds = toward(clouds, weather.clouds, step);
      rain = toward(rain, weather.drizzle, step);
      if (rain > 0) fall(seconds);
      else drizzle.visible = false;
      if (sinceFlash !== null) sinceFlash += seconds;
      if (events.some((event) => event.type === "lightning")) sinceFlash = 0;
      const light = flashLight();
      shadeMaterial.opacity = Math.min(SHADE * clouds, 1) * (1 - light * openSky);
      flashMaterial.opacity = FLASH_LIGHT * light * openSky;
      shade.visible = shadeMaterial.opacity > 0;
      flash.visible = flashMaterial.opacity > 0;
      // The alarm follows its beat at once: a soft change would smear the beat.
      alarmMaterial.opacity = ALARM_LIGHT * weather.alarm;
      alarm.visible = alarmMaterial.opacity > 0;
    },
    flash: flashLight,
    figureLight: () => 1 - FIGURE_SHADE * Math.min(clouds, 1) + FIGURE_FLASH * flashLight(),
    reset() {
      clouds = 0;
      rain = 0;
      sinceFlash = null;
      shade.visible = false;
      flash.visible = false;
      alarm.visible = false;
      drizzle.visible = false;
    },
    dispose() {
      square.dispose();
      streak.dispose();
      shadeMaterial.dispose();
      flashMaterial.dispose();
      alarmMaterial.dispose();
      alarmShape.dispose();
      for (const depth of depths) depth.material.dispose();
    },
  };
}
