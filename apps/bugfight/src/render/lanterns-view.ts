import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
} from "three";
import { TICK_SECONDS } from "../sim/field.ts";
import type { Enemy, GameState } from "../sim/state.ts";
import { between } from "./between.ts";
import { createGlowTexture } from "./glow-texture.ts";
import { lookOf, type Lantern as LanternLight } from "./enemy-looks.ts";
import { GLOW } from "./stage.ts";

/**
 * The light of the fireflies: a soft glow around the lantern of each firefly and of each female, and a short trail of
 * light behind a firefly while it flashes (`lantern` in `enemy-looks.ts`). The glow is faint in the dark and bright in
 * the flash. The trail fades in a moment. Neither does harm: only the pink drops do. The light never fills the screen
 * (the user's rule: no blinding).
 */
export type LanternsView = {
  object: Group;
  update: (state: GameState, alpha: number, seconds: number) => void;
  /** Forgets the trails of the last game. */
  reset: () => void;
  dispose: () => void;
};

/** The yellow-green of the light. */
const LIGHT = "#d9ff5c";

/** The glow is this large: in the dark, and more in the flash. */
const GLOW_SIZE = 26;
const GLOW_GROWTH = 22;

/** The light of the glow in the dark, as a part of the light of the flash. */
const DARK_GLOW = 0.18;

/** A point of a trail lives this long. */
const TRAIL_SECONDS = 0.5;

/** A trail has at most this many points. A new point needs this distance to the last one. */
const MOST_POINTS = 40;
const POINT_STEP = 4;

/** The trail is this wide at its newest point. It gets thin to its end. */
const TRAIL_WIDTH = 5;

/** The light is in front of the figures (at 0), so that it lies over the lantern. */
const DEPTH = 20;

type TrailPoint = { x: number; y: number; light: number; age: number };

type Lantern = { glow: Mesh<PlaneGeometry, MeshBasicMaterial>; trail: Mesh };

export function createLanternsView(): LanternsView {
  const object = new Group();
  object.name = "lanterns";
  object.position.z = DEPTH;
  const square = new PlaneGeometry(2, 2);
  const texture = createGlowTexture();
  const lightColor = new Color(LIGHT);
  const trailMaterial = new MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  /** One lantern per firefly in the list. The list grows when the sim has more fireflies. */
  const lanterns: Lantern[] = [];
  /** The points of the trail of each firefly, by its id: from the oldest to the newest. */
  const trails = new Map<number, TrailPoint[]>();

  const create = (): Lantern => {
    const glow = new Mesh(
      square,
      new MeshBasicMaterial({
        map: texture,
        color: lightColor,
        transparent: true,
        blending: AdditiveBlending,
        depthWrite: false,
      }),
    );
    const geometry = new BufferGeometry();
    geometry.setAttribute(
      "position",
      new BufferAttribute(new Float32Array(MOST_POINTS * 2 * 3), 3),
    );
    geometry.setAttribute("color", new BufferAttribute(new Float32Array(MOST_POINTS * 2 * 3), 3));
    const index: number[] = [];
    for (let point = 0; point < MOST_POINTS - 1; point++) {
      const a = point * 2;
      index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    geometry.setIndex(index);
    geometry.setDrawRange(0, 0);
    glow.name = "lantern-glow";
    const trail = new Mesh(geometry, trailMaterial);
    trail.name = "lantern-trail";
    trail.frustumCulled = false;
    object.add(trail, glow);
    return { glow, trail };
  };

  /** Adds the place of the lantern to the trail while it is lit, and lets the old points fade. */
  const record = (id: number, at: { x: number; y: number }, amount: number, seconds: number) => {
    const points = trails.get(id) ?? [];
    for (const point of points) point.age += seconds;
    while (points.length > 0 && (points[0]?.age ?? 0) > TRAIL_SECONDS) points.shift();
    const last = points.at(-1);
    const far = last === undefined || Math.hypot(at.x - last.x, at.y - last.y) >= POINT_STEP;
    if (amount > 0.05 && far) {
      points.push({ x: at.x, y: at.y, light: amount, age: 0 });
      if (points.length > MOST_POINTS) points.shift();
    }
    trails.set(id, points);
    return points;
  };

  /** A ribbon through the points: thin and dark at its old end, wide and bright at its new end. */
  const drawTrail = (trail: Mesh, points: TrailPoint[]) => {
    const positions = trail.geometry.getAttribute("position");
    const colors = trail.geometry.getAttribute("color");
    points.forEach((point, place) => {
      const next = points[Math.min(place + 1, points.length - 1)] ?? point;
      const previous = points[Math.max(place - 1, 0)] ?? point;
      const dx = next.x - previous.x;
      const dy = next.y - previous.y;
      const length = Math.max(Math.hypot(dx, dy), 0.001);
      const fade = 1 - point.age / TRAIL_SECONDS;
      const half = (TRAIL_WIDTH / 2) * fade;
      const nx = (-dy / length) * half;
      const ny = (dx / length) * half;
      positions.setXYZ(place * 2, point.x + nx, point.y + ny, 0);
      positions.setXYZ(place * 2 + 1, point.x - nx, point.y - ny, 0);
      const strength = point.light * fade * fade;
      for (const side of [0, 1]) {
        colors.setXYZ(
          place * 2 + side,
          lightColor.r * strength,
          lightColor.g * strength,
          lightColor.b * strength,
        );
      }
    });
    positions.needsUpdate = true;
    colors.needsUpdate = true;
    trail.geometry.setDrawRange(0, points.length >= 2 ? (points.length - 1) * 6 : 0);
  };

  return {
    object,
    update(state, alpha, seconds) {
      const time = state.tick * TICK_SECONDS;
      const lit: { enemy: Enemy; lantern: LanternLight }[] = [];
      for (const enemy of state.enemies) {
        const lantern =
          enemy.state === "waiting" ? null : lookOf(enemy.kind).lantern?.(enemy, time);
        if (lantern !== null && lantern !== undefined) lit.push({ enemy, lantern });
      }
      while (lanterns.length < lit.length) lanterns.push(create());
      const living = new Set(lit.map(({ enemy }) => enemy.id));
      for (const id of trails.keys()) if (!living.has(id)) trails.delete(id);
      lanterns.forEach((lantern, index) => {
        const entry = lit[index];
        lantern.glow.visible = entry !== undefined;
        lantern.trail.visible = entry !== undefined;
        if (entry === undefined) return;
        const middle = between(entry.enemy, alpha);
        const at = { x: middle.x + entry.lantern.dx, y: middle.y + entry.lantern.dy };
        const amount = entry.lantern.light;
        lantern.glow.position.set(at.x, at.y, 1);
        lantern.glow.scale.setScalar(GLOW_SIZE + GLOW_GROWTH * amount);
        // The flash is brighter than white: the glow effect of the stage makes it shine.
        const strength = DARK_GLOW + (1 - DARK_GLOW) * amount;
        lantern.glow.material.color
          .copy(lightColor)
          .multiplyScalar(strength * (1 + (GLOW - 1) * amount * 0.5));
        drawTrail(lantern.trail, record(entry.enemy.id, at, amount, seconds));
      });
    },
    reset() {
      trails.clear();
    },
    dispose() {
      for (const lantern of lanterns) {
        lantern.glow.material.dispose();
        lantern.trail.geometry.dispose();
      }
      square.dispose();
      texture.dispose();
      trailMaterial.dispose();
    },
  };
}
