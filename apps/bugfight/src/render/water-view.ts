import {
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshBasicMaterial,
} from "three";
import { BOSS_DEATH } from "../content/boss-death.ts";
import type { SimEvent } from "../sim/events.ts";
import type { Burst } from "./particles.ts";
import { LAYER } from "./stage.ts";

/**
 * The rings on the surface of the pond (chapter 4): where an enemy dives, comes up or only steps on the water. The rings of
 * the first painted pond were perfect circles, and the user found them foreign (2026-11-30). Thus a ring here has a wobbly
 * line of three arcs, thick in their middle and thin at their ends, as a brush paints it.
 */
export type WaterView = {
  object: Group;
  update: (seconds: number, events: SimEvent[]) => void;
  reset: () => void;
  dispose: () => void;
};

/** At most so many rings at a time: a new one takes the place of the oldest one. */
const MOST_RINGS = 48;
/** The color of the light on a small wave. */
const FOAM = "#cfe9e4";
/** How long a ring grows, and its size in field units at its end, for the size 1. */
const RING = { seconds: 0.95, from: 14, to: 92 };
/** A splash makes this many rings, one after the other. */
const SPLASH_RINGS = 3;
const SPLASH_GAP = 0.13;
/** The rings where a dead boss sinks. */
const DEATH_RINGS = 5;

/** The arcs of a ring: their start and their length, in parts of a full turn, and their radius. */
const ARCS = [
  { start: 0.02, turn: 0.36, radius: 1 },
  { start: 0.43, turn: 0.24, radius: 0.95 },
  { start: 0.72, turn: 0.24, radius: 1.04 },
];
const STEPS = 18;

/** The flat shape of one ring with the radius 1. `seed` changes its wobble. */
export function waterRing(seed: number): number[] {
  const points: number[] = [];
  const at = (angle: number, radius: number) => [
    Math.cos(angle) * radius,
    Math.sin(angle) * radius,
    0,
  ];
  for (const { start, turn, radius } of ARCS) {
    const edge = (step: number) => {
      const part = step / STEPS;
      const angle = (start + turn * part) * Math.PI * 2;
      const middle =
        radius + 0.03 * Math.sin(angle * 3 + seed) + 0.02 * Math.sin(angle * 5 + seed * 2);
      const half = 0.045 * Math.sin(part * Math.PI);
      return { inner: at(angle, middle - half), outer: at(angle, middle + half) };
    };
    for (let step = 0; step < STEPS; step++) {
      const one = edge(step);
      const two = edge(step + 1);
      points.push(...one.inner, ...one.outer, ...two.outer);
      points.push(...one.inner, ...two.outer, ...two.inner);
    }
  }
  return points;
}

/** The drops that jump up when something breaks the surface. */
export const WATER_DROPS: Burst = {
  look: "spark",
  count: 16,
  colors: [new Color("#e8f7f4"), new Color("#a9d6d2"), new Color("#6fb0b0")],
  slowest: 120,
  fastest: 430,
  size: 6,
  seconds: 0.55,
  fall: 620,
};

type Ring = { mesh: Mesh<BufferGeometry, MeshBasicMaterial>; age: number; size: number };

export function createWaterView(): WaterView {
  const object = new Group();
  object.name = "water";
  object.position.z = LAYER.mark;
  const shapes = [0, 2.1, 4.4].map((seed) => {
    const shape = new BufferGeometry();
    shape.setAttribute("position", new Float32BufferAttribute(waterRing(seed), 3));
    return shape;
  });
  const rings: Ring[] = Array.from({ length: MOST_RINGS }, (_, index) => {
    const mesh = new Mesh(
      shapes[index % shapes.length],
      new MeshBasicMaterial({ color: FOAM, transparent: true, depthWrite: false }),
    );
    mesh.visible = false;
    object.add(mesh);
    return { mesh, age: 0, size: 0 };
  });
  let next = 0;

  /** A ring starts `late` seconds from now. */
  const start = (x: number, y: number, size: number, late: number) => {
    const ring = rings[next % rings.length];
    next += 1;
    if (ring === undefined) return;
    ring.mesh.position.set(x, y, 0);
    ring.mesh.rotation.z = next * 1.7;
    ring.age = -late;
    ring.size = size;
  };

  return {
    object,
    update(seconds, events) {
      for (const event of events) {
        if (event.type === "water-ring") start(event.x, event.y, event.size, 0);
        // The dead Emperor Dragonfly falls into the water at the moment of the blast of the other bosses.
        if (event.type === "enemy-died" && event.kind === "dragonfly") {
          for (let index = 0; index < DEATH_RINGS; index++)
            start(event.x, event.y, 4.4 - 0.5 * index, BOSS_DEATH.blastSeconds + index * 0.22);
        }
        if (event.type !== "water-splash") continue;
        for (let index = 0; index < SPLASH_RINGS; index++) {
          start(event.x, event.y, event.size * (1.25 - 0.25 * index), index * SPLASH_GAP);
        }
      }
      for (const ring of rings) {
        if (ring.size === 0) continue;
        ring.age += seconds;
        const part = ring.age / RING.seconds;
        ring.mesh.visible = part > 0 && part < 1;
        if (part >= 1) ring.size = 0;
        if (!ring.mesh.visible) continue;
        const grown = 1 - (1 - part) ** 2;
        ring.mesh.scale.setScalar((RING.from + (RING.to - RING.from) * grown) * ring.size);
        ring.mesh.material.opacity = 0.7 * (1 - part);
      }
    },
    reset() {
      for (const ring of rings) {
        ring.size = 0;
        ring.mesh.visible = false;
      }
    },
    dispose() {
      for (const shape of shapes) shape.dispose();
      for (const { mesh } of rings) mesh.material.dispose();
    },
  };
}
