import {
  AdditiveBlending,
  CircleGeometry,
  Color,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  RingGeometry,
} from "three";
import { ANT_LION, WATERING_CAN } from "../content/weapons.ts";
import { FUNNEL_TICKS } from "../sim/ant-lion.ts";
import { FIELD, TICK_SECONDS, TICKS_PER_SECOND } from "../sim/field.ts";
import type { GameState } from "../sim/state.ts";
import { LAYER } from "./stage.ts";

/**
 * PROTOTYPE (2026-12-21): the wave of the watering can and the funnels of the ant lion in the field.
 * - The wave: a band of light blue water over the whole width, with a white line of foam at its front. It runs up.
 * - A funnel: a round pit of sand, seen from above. Its rings get darker to the middle, and they turn slowly: the sand
 *   runs down. In its last half second, the pit gets flat again.
 */
export type GardenToolsView = {
  object: Group;
  update: (state: GameState, alpha: number) => void;
  dispose: () => void;
};

/** The rings of a funnel, from out to in: their part of the radius and their color. */
const RINGS = [
  { outer: 1, inner: 0.72, color: "#d9bf86" },
  { outer: 0.74, inner: 0.46, color: "#c4a56c" },
  { outer: 0.48, inner: 0.2, color: "#a88a52" },
] as const;
/** The arcs of the running sand: their part of the radius, their start angle and their turns per second. */
const STREAKS = [
  { radius: 0.86, start: 0, speed: 0.25 },
  { radius: 0.86, start: Math.PI, speed: 0.25 },
  { radius: 0.6, start: 1, speed: 0.45 },
  { radius: 0.6, start: 1 + Math.PI, speed: 0.45 },
  { radius: 0.34, start: 2, speed: 0.8 },
] as const;
/** At most this many funnels show at the same time. */
const MOST_FUNNELS = 6;

export function createGardenToolsView(): GardenToolsView {
  const object = new Group();
  object.name = "garden-tools";
  object.position.z = LAYER.shots - 12;
  const plane = new PlaneGeometry(1, 1);
  const waterMaterial = new MeshBasicMaterial({
    color: new Color("#6ec3f0"),
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
  });
  const foamMaterial = new MeshBasicMaterial({
    color: new Color("#ffffff"),
    transparent: true,
    opacity: 0.8,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  const water = new Mesh(plane, waterMaterial);
  const foam = new Mesh(plane, foamMaterial);
  foam.position.z = 1;
  const wave = new Group();
  wave.add(water, foam);
  wave.visible = false;
  object.add(wave);

  const hole = new CircleGeometry(1, 32);
  const holeMaterial = new MeshBasicMaterial({
    color: new Color("#5b4426"),
    transparent: true,
    depthWrite: false,
  });
  const ringMaterials = RINGS.map(
    ({ color }) =>
      new MeshBasicMaterial({ color: new Color(color), transparent: true, depthWrite: false }),
  );
  /** The thin dark arcs on the rings: the sand that runs down. They turn faster near the middle. */
  const streakMaterial = new MeshBasicMaterial({
    color: new Color("#7a6034"),
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  });
  const streakGeometries = STREAKS.map(
    ({ radius }) => new RingGeometry(radius - 0.025, radius, 32, 1, 0, 1.3),
  );
  const ringGeometries = RINGS.map(({ outer, inner }) => new RingGeometry(inner, outer, 48, 1));
  const pits = Array.from({ length: MOST_FUNNELS }, () => {
    const pit = new Group();
    RINGS.forEach((_, index) => {
      const shape = new Mesh(ringGeometries[index], ringMaterials[index]);
      shape.position.z = index * 0.5;
      pit.add(shape);
    });
    const streaks = STREAKS.map((_, index) => {
      const streak = new Mesh(streakGeometries[index], streakMaterial);
      streak.position.z = 1.8;
      pit.add(streak);
      return streak;
    });
    const middle = new Mesh(hole, holeMaterial);
    middle.position.z = 2;
    middle.scale.setScalar(0.2);
    pit.add(middle);
    pit.visible = false;
    object.add(pit);
    return { pit, streaks };
  });

  return {
    object,
    update(state, alpha) {
      const flow = state.waterWave;
      wave.visible = flow !== null;
      if (flow !== null) {
        const band = WATERING_CAN.band * flow.size;
        const front = flow.y + WATERING_CAN.waveSpeed * TICK_SECONDS * alpha;
        water.scale.set(FIELD.width, band, 1);
        water.position.set(0, front - band / 2, 0);
        foam.scale.set(FIELD.width, 8, 1);
        foam.position.set(0, front, 1);
      }
      pits.forEach(({ pit, streaks }, index) => {
        const funnel = state.funnels[index];
        pit.visible = funnel !== undefined;
        if (funnel === undefined) return;
        const age = funnel.age + alpha;
        const left = (FUNNEL_TICKS - age) / TICKS_PER_SECOND;
        const open = Math.min(age / TICKS_PER_SECOND / ANT_LION.closeSeconds, 1);
        const close = Math.min(Math.max(left / ANT_LION.closeSeconds, 0), 1);
        const radius = ANT_LION.pullRadius * funnel.size * 0.8 * open * close;
        pit.position.set(funnel.x, funnel.y, 0);
        pit.scale.setScalar(Math.max(radius, 0.01));
        streaks.forEach((streak, streakIndex) => {
          const { start, speed } = STREAKS[streakIndex] ?? STREAKS[0];
          streak.rotation.z = start - age * TICK_SECONDS * speed * 2 * Math.PI;
        });
      });
    },
    dispose() {
      plane.dispose();
      waterMaterial.dispose();
      foamMaterial.dispose();
      hole.dispose();
      holeMaterial.dispose();
      for (const material of ringMaterials) material.dispose();
      streakMaterial.dispose();
      for (const geometry of [...streakGeometries, ...ringGeometries]) geometry.dispose();
    },
  };
}
