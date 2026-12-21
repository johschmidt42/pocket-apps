import {
  CanvasTexture,
  CircleGeometry,
  Color,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  SRGBColorSpace,
} from "three";
import { ease } from "../models/pose.ts";
import { ANT_LION } from "../content/weapons.ts";
import { FUNNEL_TICKS } from "../sim/ant-lion.ts";
import { TICK_SECONDS, TICKS_PER_SECOND } from "../sim/field.ts";
import type { GameState } from "../sim/state.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { LAYER } from "./stage.ts";

/**
 * PROTOTYPE (2026-12-21): the funnels of the ant lion in the field, seen from above.
 * - The pit: a painted crater of sand (`paintPit()`). Its rim is a low wall that fades into the ground. The light comes
 *   from the upper left: the inner slope on that side lies in shadow, the slope on the lower right is in the light.
 * - The sand runs: grains slide on spirals from the rim to the middle and get small there.
 * - In the middle, the two jaws of the ant lion snap.
 * - It opens in `ANT_LION.closeSeconds` (it sinks in) and fills again in the same time at its end.
 */
export type FunnelsView = {
  object: Group;
  update: (state: GameState, alpha: number) => void;
  dispose: () => void;
};

/** At most this many funnels show at the same time. */
const MOST_FUNNELS = 6;
/** The grains of running sand in each funnel, and the time of one way from the rim to the middle. */
const GRAINS = { count: 22, seconds: 1.4, turns: 0.6, size: 0.022 };
/** The jaws snap this many times per second; open, they stand this far apart (radians). */
const JAWS = { perSecond: 1.3, open: 0.55 };
/** The picture is a little larger than the pull of the funnel: its rim is outside. */
const PICTURE_SIZE = 1.1;
const SIZE = 256;

/** The painted crater: a canvas with a soft edge. 1 in the texture is the radius of the picture. */
function paintPit(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = SIZE;
  canvas.height = SIZE;
  const context = canvas.getContext("2d");
  if (context === null) throw new Error("The browser has no 2D canvas.");
  const middle = SIZE / 2;
  const radius = SIZE / 2;
  // The sand: light at the rim, darker to the bottom. The outer part fades into the ground.
  const sand = context.createRadialGradient(middle, middle, 0, middle, middle, radius);
  sand.addColorStop(0, "rgba(70, 50, 26, 1)");
  sand.addColorStop(0.2, "rgba(122, 94, 54, 1)");
  sand.addColorStop(0.6, "rgba(168, 138, 88, 1)");
  sand.addColorStop(0.79, "rgba(192, 166, 116, 1)");
  sand.addColorStop(0.86, "rgba(150, 124, 80, 0.7)");
  sand.addColorStop(0.94, "rgba(110, 90, 56, 0)");
  context.fillStyle = sand;
  context.fillRect(0, 0, SIZE, SIZE);
  // The light from the upper left: shadow on the inner slope there, light on the inner slope at the lower right.
  context.save();
  context.beginPath();
  context.arc(middle, middle, radius * 0.78, 0, Math.PI * 2);
  context.clip();
  const light = context.createLinearGradient(
    middle - radius * 0.6,
    middle - radius * 0.6,
    middle + radius * 0.6,
    middle + radius * 0.6,
  );
  light.addColorStop(0, "rgba(40, 26, 10, 0.5)");
  light.addColorStop(0.5, "rgba(40, 26, 10, 0)");
  light.addColorStop(1, "rgba(255, 244, 210, 0.35)");
  context.fillStyle = light;
  context.fillRect(0, 0, SIZE, SIZE);
  context.restore();
  // The rim catches the light on the upper left and has its shadow on the lower right.
  context.lineWidth = radius * 0.06;
  const rim = context.createLinearGradient(0, 0, SIZE, SIZE);
  rim.addColorStop(0, "rgba(240, 222, 178, 0.6)");
  rim.addColorStop(0.55, "rgba(255, 246, 214, 0)");
  rim.addColorStop(1, "rgba(90, 64, 30, 0.35)");
  context.strokeStyle = rim;
  context.beginPath();
  context.arc(middle, middle, radius * 0.8, 0, Math.PI * 2);
  context.stroke();
  // Grains: small light and dark dots, more on the slopes than at the bottom.
  const random = cosmeticRandom(41);
  for (let index = 0; index < 900; index++) {
    const distance = Math.sqrt(random()) * radius * 0.84;
    const angle = random() * Math.PI * 2;
    const dark = random() < 0.5;
    context.fillStyle = dark ? "rgba(110, 82, 44, 0.35)" : "rgba(255, 240, 200, 0.3)";
    context.beginPath();
    context.arc(
      middle + Math.cos(angle) * distance,
      middle + Math.sin(angle) * distance,
      0.6 + random() * 1.4,
      0,
      Math.PI * 2,
    );
    context.fill();
  }
  // The bottom: a small dark hole.
  const hole = context.createRadialGradient(middle, middle, 0, middle, middle, radius * 0.14);
  hole.addColorStop(0, "rgba(38, 24, 10, 1)");
  hole.addColorStop(1, "rgba(38, 24, 10, 0)");
  context.fillStyle = hole;
  context.fillRect(0, 0, SIZE, SIZE);
  return canvas;
}

export function createFunnelsView(): FunnelsView {
  const object = new Group();
  object.name = "funnels";
  // On the ground, under the gas and the enemies: an enemy in the funnel slides over its sand.
  object.position.z = LAYER.gas - 20;
  const plane = new PlaneGeometry(2, 2);
  const texture = new CanvasTexture(paintPit());
  texture.colorSpace = SRGBColorSpace;
  const grainGeometry = new CircleGeometry(1, 6);
  const jawGeometry = new PlaneGeometry(1, 1);
  const random = cosmeticRandom(7);
  const starts = Array.from({ length: GRAINS.count }, () => ({
    angle: random() * Math.PI * 2,
    phase: random(),
    light: random() < 0.5,
  }));

  const pits = Array.from({ length: MOST_FUNNELS }, () => {
    const material = new MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false });
    const lightGrain = new MeshBasicMaterial({
      color: new Color("#f4e2b4"),
      transparent: true,
      depthWrite: false,
    });
    const darkGrain = new MeshBasicMaterial({
      color: new Color("#8a6a3a"),
      transparent: true,
      depthWrite: false,
    });
    const jawMaterial = new MeshBasicMaterial({
      color: new Color("#3a2412"),
      transparent: true,
      depthWrite: false,
    });
    const pit = new Group();
    pit.add(new Mesh(plane, material));
    const grains = starts.map(({ light }) => {
      const grain = new Mesh(grainGeometry, light ? lightGrain : darkGrain);
      grain.position.z = 1;
      pit.add(grain);
      return grain;
    });
    const jaws = [-1, 1].map((side) => {
      const holder = new Group();
      holder.position.set(side * 0.025, 0, 2);
      const jaw = new Mesh(jawGeometry, jawMaterial);
      // Each jaw is a thin hook: it starts at the hole and points up, a little to its own side.
      jaw.scale.set(0.022, 0.13, 1);
      jaw.position.set(0, 0.065, 0);
      holder.add(jaw);
      pit.add(holder);
      return { holder, side };
    });
    pit.visible = false;
    object.add(pit);
    return { pit, grains, jaws, materials: [material, lightGrain, darkGrain, jawMaterial] };
  });

  return {
    object,
    update(state, alpha) {
      pits.forEach(({ pit, grains, jaws, materials }, index) => {
        const funnel = state.funnels[index];
        pit.visible = funnel !== undefined;
        if (funnel === undefined) return;
        const age = funnel.age + alpha;
        const seconds = age * TICK_SECONDS;
        const left = (FUNNEL_TICKS - age) / TICKS_PER_SECOND;
        const open = ease(Math.min(seconds / ANT_LION.closeSeconds, 1));
        const fill = Math.min(Math.max(left / ANT_LION.closeSeconds, 0), 1);
        const radius = ANT_LION.pullRadius * funnel.size * PICTURE_SIZE;
        pit.position.set(funnel.x, funnel.y, 0);
        // It sinks in: it grows a little and gets clear. At the end, the sand fills it: it fades.
        pit.scale.setScalar(radius * (0.75 + 0.25 * open));
        for (const material of materials) material.opacity = open * fill;
        grains.forEach((grain, grainIndex) => {
          const start = starts[grainIndex] ?? { angle: 0, phase: 0 };
          const part = (seconds / GRAINS.seconds + start.phase) % 1;
          // The grain slides faster near the bottom, and it turns on its way down.
          const distance = 0.78 * (1 - part) ** 1.4;
          const angle = start.angle + part * GRAINS.turns * 2 * Math.PI;
          grain.position.set(Math.cos(angle) * distance, Math.sin(angle) * distance, 1);
          grain.scale.setScalar(GRAINS.size * (0.4 + 0.6 * (1 - part)));
        });
        const snap = Math.max(Math.sin(seconds * JAWS.perSecond * 2 * Math.PI), 0) ** 3;
        for (const { holder, side } of jaws) holder.rotation.z = -side * JAWS.open * (1 - snap);
      });
    },
    dispose() {
      plane.dispose();
      texture.dispose();
      grainGeometry.dispose();
      jawGeometry.dispose();
      for (const { materials } of pits) for (const material of materials) material.dispose();
    },
  };
}
