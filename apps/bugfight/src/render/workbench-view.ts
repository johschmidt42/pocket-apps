import {
  AdditiveBlending,
  CircleGeometry,
  Color,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  type CanvasTexture,
} from "three";
import { FIELD } from "../sim/field.ts";
import type { Upgrades } from "../content/upgrades.ts";
import { forkOf, type Fork, type Forks, type ForkWay } from "../content/forks.ts";
import { ARMORY } from "../models/armory.ts";
import { antSpider } from "../models/antspider.ts";
import type { Figure } from "../models/model.ts";
import { ease } from "../models/pose.ts";
import { spider } from "../models/spider.ts";
import { WORKSHOP_ITEMS, type WorkbenchItem } from "../models/workshop-items.ts";
import { createStand, type Stand } from "./figure-stand.ts";
import { createGlowTexture } from "./glow-texture.ts";
import { createParticles, type Burst } from "./particles.ts";
import { LAYER } from "./stage.ts";
import { canvasTexture } from "./tree-perspective.ts";
import { paintWorkbench, WORKBENCH_PICTURE } from "./workbench-painter.ts";

/**
 * The workbench of the workshop (the user's wish, 2026-12-10: the workshop is a scene with effects, not a menu): the
 * painted bench seen from above fills the field. The "Kernspucker" lies big in its middle and turns slowly. The sister
 * of the mechanic stands at the top right, Seven with his spots at the bottom right. The offers lie on the bench as
 * things (`WORKSHOP_ITEMS`): the HTML of the workshop puts a button with a tag over each one
 * (`ui/workshop-screen.tsx`). The thing under the pointer grows and glows. A thing that the player buys flies to the
 * weapon (a spot: to Seven), and sparks (or black paint) burst there. At a fork, the two ways lie at the left, where
 * the upgrades lie in the other workshops.
 */

export type { WorkbenchItem };

/** What the workbench shows now. */
export type Workbench = {
  /** The things that the workshop sells, in their order. */
  items: readonly WorkbenchItem[];
  /** The fork of the workshop, or null: its two ways lie at the places of the upgrades. */
  fork: Fork | null;
  /** The ways that the player took: a way flies to the weapon when the player takes it. */
  forks: Forks;
  upgrades: Upgrades;
  spots: number;
  /** The thing under the pointer (or with the focus), or null. */
  hover: WorkbenchItem | null;
  /** Who runs the workshop: the mechanic in the garden, her sister (an ant-mimic spider) in the ant nest. */
  helper: "spider" | "antspider";
  /** Seven in his color. */
  seven: Figure;
};

/**
 * The places of the things on the bench, in field units: two at the left, one near Seven for a spot, one between the
 * weapon and the helper for the swap of the stones, and one left of the weapon for the swap of the barrel. The HTML puts the button of a thing there.
 */
export const WORKBENCH_PLACES = {
  top: { x: -560, y: 190, fill: 120 },
  bottom: { x: -580, y: -150, fill: 130 },
  spot: { x: 270, y: -260, fill: 105 },
  swap: { x: 250, y: 200, fill: 110 },
  barrelSwap: { x: -350, y: 60, fill: 110 },
} satisfies Record<string, Stand>;
export type WorkbenchPlace = keyof typeof WORKBENCH_PLACES;

/**
 * The place of a thing on the bench: the strength at the top left, the magazine under it, the spot near Seven. At a
 * fork (`fork`), its first way lies at the top left and its second under it. The way of a swap lies at the place of its
 * part: the stones right of the weapon, the barrel left of it.
 */
export function placeOnBench(item: WorkbenchItem, fork: Fork | null): WorkbenchPlace {
  switch (item) {
    case "strength":
      return "top";
    case "magazine":
      return "bottom";
    case "spot":
      return "spot";
    case "pierce":
    case "split":
    case "double":
    case "long":
      return placeOfWay(item, fork);
  }
}

/** The place of a way: at its own fork at the left, else the place of the swaps of its part. */
function placeOfWay(way: ForkWay, fork: Fork | null): WorkbenchPlace {
  const { part } = forkOf(way);
  if (part === fork?.part) return way === fork.ways[0] ? "top" : "bottom";
  return part === "core" ? "swap" : "barrelSwap";
}

/** The weapon in the middle, the helper at the top right, Seven at the bottom right. */
const WEAPON_STAND: Stand = { x: -80, y: 40, fill: 470 };
const HELPER_STAND: Stand = { x: 560, y: 190, fill: 300 };
const SEVEN_STAND: Stand = { x: 480, y: -190, fill: 250 };

/**
 * The depths of the parts, from the place of the workbench (`LAYER.workbench`): the bench far behind, the figures far
 * in front. The weapon is big and turns and tilts: its parts reach up to about 240 units to the front and to the back
 * of its middle. With the figures near the bench, its back reached through the bench (the user saw it, 2026-12-10).
 * The bench stays in front of the other layers of the picture (they end at `LAYER.player`), the sparks stay in front
 * of the figures, and all stays nearer than the far edge of the camera.
 */
const DEPTH = { bench: -70, glow: -60, figures: 300, particles: 520 };

/** The bench comes in this time when the workshop opens. */
const FADE_SECONDS = 0.35;
/** A bought thing flies to its target in this time; then it comes back to its place in `BACK_SECONDS`. */
const FLY_SECONDS = 0.45;
const BACK_SECONDS = 0.35;
/** The thing under the pointer is this much larger. */
const HOVER_GROW = 1.25;

/** Golden sparks at the weapon: a part is screwed on. */
const SPARKS: Burst = {
  count: 34,
  colors: [new Color("#fff1a8").multiplyScalar(2), new Color("#ffb347").multiplyScalar(1.6)],
  slowest: 120,
  fastest: 520,
  size: 7,
  seconds: 0.7,
  look: "spark",
};

/** Black paint splashes on Seven: a new spot. */
const PAINT: Burst = {
  count: 22,
  colors: [new Color("#140608"), new Color("#2a1014")],
  slowest: 80,
  fastest: 320,
  size: 9,
  seconds: 0.6,
  fall: 600,
  look: "chip",
};

/** A thing that flies from its place to its target after the player bought it. */
type Flight = { item: WorkbenchItem; place: WorkbenchPlace; age: number; burst: boolean };

/** True if the player got a thing since the last picture: a step of an upgrade, a spot, or a way. */
function boughtSince(
  item: WorkbenchItem,
  before: { upgrades: Upgrades; spots: number; forks: Forks },
  now: Workbench,
): boolean {
  switch (item) {
    case "spot":
      return now.spots > before.spots;
    case "strength":
    case "magazine":
      return now.upgrades[item] > before.upgrades[item];
    case "pierce":
    case "split":
    case "double":
    case "long":
      return now.forks[forkOf(item).part] === item && before.forks[forkOf(item).part] !== item;
  }
}

export type WorkbenchView = {
  object: Group;
  /** Shows this workbench. `null` hides it and forgets it. */
  update: (workbench: Workbench | null, seconds: number) => void;
  dispose: () => void;
};

export function createWorkbenchView(): WorkbenchView {
  const object = new Group();
  object.name = "workbench";
  object.position.z = LAYER.workbench;
  object.visible = false;
  const benchPlane = new PlaneGeometry(FIELD.width + 40, FIELD.height + 40);
  const bench = new MeshBasicMaterial({ transparent: true, depthWrite: false });
  const benchMesh = new Mesh(benchPlane, bench);
  benchMesh.position.z = DEPTH.bench;
  object.add(benchMesh);
  /** The painted bench: painted when the workshop opens the first time. */
  let benchTexture: CanvasTexture | null = null;

  const glowTexture = createGlowTexture();
  const glow = new MeshBasicMaterial({
    map: glowTexture,
    color: "#ffd27a",
    transparent: true,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  const disc = new CircleGeometry(1, 32);
  const glowMesh = new Mesh(disc, glow);
  glowMesh.position.z = DEPTH.glow;
  glowMesh.visible = false;
  object.add(glowMesh);

  const figures = new Group();
  figures.position.z = DEPTH.figures;
  object.add(figures);
  const particles = createParticles(23);
  particles.object.position.z = DEPTH.particles;
  object.add(particles.object);

  // The weapon sways a little around a view from the side and the front: turned all around, it showed only its edge
  // at times.
  const weapon = createStand(figures, WEAPON_STAND, {
    turnShift: 0.75,
    speed: 0.7,
    tilt: -0.45,
    sway: 0.45,
  });
  const helper = createStand(figures, HELPER_STAND, { turnShift: 0, speed: 0, tilt: -0.15 });
  const seven = createStand(figures, SEVEN_STAND, { turnShift: 0, speed: 0, tilt: -0.1 });
  const turnOf = (turnShift: number) => ({ turnShift, speed: 0.8, tilt: -0.4 });
  const stands = {
    top: createStand(figures, WORKBENCH_PLACES.top, turnOf(0)),
    bottom: createStand(figures, WORKBENCH_PLACES.bottom, turnOf(1)),
    spot: createStand(figures, WORKBENCH_PLACES.spot, turnOf(2)),
    swap: createStand(figures, WORKBENCH_PLACES.swap, turnOf(3)),
    barrelSwap: createStand(figures, WORKBENCH_PLACES.barrelSwap, turnOf(4)),
  } satisfies Record<WorkbenchPlace, ReturnType<typeof createStand>>;

  let time = 0;
  let age = 0;
  let before: { upgrades: Upgrades; spots: number; forks: Forks } | null = null;
  const flights: Flight[] = [];
  /** The weapon and Seven bounce when a thing reaches them: the time since then. */
  let weaponBounce = Infinity;
  let sevenBounce = Infinity;

  const clear = () => {
    weapon.clear();
    helper.clear();
    seven.clear();
    for (const stand of Object.values(stands)) stand.clear();
    particles.reset();
    flights.length = 0;
    before = null;
    age = 0;
  };

  /** The target of a bought thing: Seven for a spot, else the weapon. */
  const targetOf = (item: WorkbenchItem): Stand => (item === "spot" ? SEVEN_STAND : WEAPON_STAND);

  /** Starts the flight of each thing that the player bought since the last picture. */
  const watchBuys = (workbench: Workbench) => {
    if (before !== null) {
      for (const item of workbench.items) {
        if (boughtSince(item, before, workbench)) {
          flights.push({ item, place: placeOnBench(item, workbench.fork), age: 0, burst: false });
        }
      }
    }
    before = { upgrades: workbench.upgrades, spots: workbench.spots, forks: workbench.forks };
  };

  /** Moves each flight: to its target, a burst there, and back to its place. */
  const fly = (seconds: number) => {
    for (const flight of flights) {
      flight.age += seconds;
      const holder = stands[flight.place].holder();
      if (holder === null) continue;
      const place = WORKBENCH_PLACES[flight.place];
      const target = targetOf(flight.item);
      if (flight.age < FLY_SECONDS) {
        const part = ease(flight.age / FLY_SECONDS);
        holder.position.set(
          place.x + (target.x - place.x) * part,
          place.y + (target.y - place.y) * part + Math.sin(part * Math.PI) * 120,
          0,
        );
        holder.scale.multiplyScalar(1 - 0.7 * part);
        continue;
      }
      if (!flight.burst) {
        flight.burst = true;
        particles.burst(target.x, target.y, flight.item === "spot" ? PAINT : SPARKS);
        if (flight.item === "spot") {
          sevenBounce = 0;
          seven.view()?.play("win");
        } else {
          weaponBounce = 0;
        }
        helper.view()?.play("work");
      }
      holder.position.set(place.x, place.y, 0);
      holder.scale.multiplyScalar(ease(Math.min((flight.age - FLY_SECONDS) / BACK_SECONDS, 1)));
    }
    for (let index = flights.length - 1; index >= 0; index--) {
      const flight = flights[index];
      if (flight !== undefined && flight.age >= FLY_SECONDS + BACK_SECONDS)
        flights.splice(index, 1);
    }
  };

  /** A short bounce of a holder: it grows a little and comes back. */
  const bounce = (holder: Group | null, since: number) => {
    if (holder === null || since > 0.4) return;
    holder.scale.multiplyScalar(1 + 0.12 * Math.sin((since / 0.4) * Math.PI));
  };

  return {
    object,
    update(workbench, seconds) {
      if (workbench === null) {
        if (object.visible) clear();
        object.visible = false;
        return;
      }
      object.visible = true;
      if (benchTexture === null) {
        const { width, height } = WORKBENCH_PICTURE;
        benchTexture = canvasTexture(width, height, paintWorkbench);
        bench.map = benchTexture;
        bench.needsUpdate = true;
      }
      time += seconds;
      age += seconds;
      bench.opacity = ease(Math.min(age / FADE_SECONDS, 1));
      weapon.update(ARMORY.seeds, seconds, time);
      const helperFigure = workbench.helper === "spider" ? spider : antSpider;
      helper.update(helperFigure, seconds, time);
      // The first picture of the helper: she waves to Seven.
      if (age === seconds) helper.view()?.play("wave");
      seven.update(workbench.seven, seconds, time, {
        lean: [0, 0],
        look: [-0.4, 0.2],
        spots: workbench.spots,
      });
      const used = new Set<string>(
        workbench.items.map((item) => placeOnBench(item, workbench.fork)),
      );
      for (const [place, stand] of Object.entries(stands)) {
        if (!used.has(place)) stand.clear();
      }
      for (const item of workbench.items) {
        const stand = stands[placeOnBench(item, workbench.fork)];
        stand.update(WORKSHOP_ITEMS[item], seconds, time);
        if (workbench.hover === item) stand.holder()?.scale.multiplyScalar(HOVER_GROW);
      }
      watchBuys(workbench);
      fly(seconds);
      weaponBounce += seconds;
      sevenBounce += seconds;
      bounce(weapon.holder(), weaponBounce);
      bounce(seven.holder(), sevenBounce);
      // The glow under the thing under the pointer.
      const hovered =
        workbench.hover === null
          ? null
          : WORKBENCH_PLACES[placeOnBench(workbench.hover, workbench.fork)];
      glowMesh.visible = hovered !== null;
      if (hovered !== null) {
        glowMesh.position.set(hovered.x, hovered.y, DEPTH.glow);
        glowMesh.scale.setScalar(hovered.fill * (0.95 + 0.08 * Math.sin(time * 5)));
      }
      particles.update(seconds);
    },
    dispose() {
      clear();
      benchTexture?.dispose();
      benchPlane.dispose();
      bench.dispose();
      disc.dispose();
      glow.dispose();
      glowTexture.dispose();
      particles.dispose();
    },
  };
}
