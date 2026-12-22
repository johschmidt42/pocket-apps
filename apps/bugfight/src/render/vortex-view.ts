import {
  CanvasTexture,
  CircleGeometry,
  Color,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  RingGeometry,
  SRGBColorSpace,
} from "three";
import { ease } from "../models/pose.ts";
import { AIR_VORTEX } from "../content/weapons.ts";
import { implosionPart, VORTEX_TICKS } from "../sim/air-vortex.ts";
import type { SimEvent } from "../sim/events.ts";
import { TICK_SECONDS, TICKS_PER_SECOND } from "../sim/field.ts";
import type { GameState } from "../sim/state.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { LAYER } from "./stage.ts";

/**
 * PROTOTYPE (2026-12-21): the air vortices in the field, seen from above.
 * - The air: three layers of the same painted spiral (`paintSwirl()`), each smaller one turns faster. Thus the air near
 *   the eye turns fastest, as in a real vortex. All of them turn against the clock, as the sim does.
 * - The ground under it is a little darker: the pull has a place that the eye finds.
 * - Bits of leaves and dust fly on spirals into the eye.
 * - It grows in `AIR_VORTEX.closeSeconds` and fades in the same time at its end. With the last step of its power, it does
 *   not fade: it shrinks into its eye, turns faster, and bursts with a flash and a ring of air.
 */
export type VortexView = {
  object: Group;
  update: (state: GameState, events: SimEvent[], alpha: number, seconds: number) => void;
  /** Forgets the bursts: a new game starts. */
  reset: () => void;
  dispose: () => void;
};

/** At most this many vortices show at the same time. */
const MOST_VORTICES = 6;
/** The layers of the air: their size (a part of the radius), their turn in radians per second, their strength. */
const LAYERS = [
  { size: 1, turn: 1.6, opacity: 0.55 },
  { size: 0.66, turn: 3, opacity: 0.7 },
  { size: 0.36, turn: 5.5, opacity: 0.85 },
] as const;
/** The bits that fly into the eye, and the time of one way from the rim to the eye. */
const BITS = { count: 26, seconds: 0.9, turns: 1.1, size: 0.028 };
const SIZE = 256;
/** The burst of a vortex with the last step: its flash and its ring. */
const BURST_SECONDS = 0.38;

/** The painted air: five arms of a spiral, white and thin at their outer end, stronger to the middle. */
function paintSwirl(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = SIZE;
  canvas.height = SIZE;
  const context = canvas.getContext("2d");
  if (context === null) throw new Error("The browser has no 2D canvas.");
  const middle = SIZE / 2;
  const radius = SIZE / 2;
  context.lineCap = "round";
  for (let arm = 0; arm < 5; arm++) {
    const start = (arm / 5) * Math.PI * 2;
    let lastX = middle;
    let lastY = middle;
    for (let step = 0; step <= 60; step++) {
      const part = step / 60;
      const distance = radius * (0.08 + 0.86 * part);
      // The arm bends back: on the canvas, +y is down, thus the turn of the picture against the clock drags it.
      const angle = start + part * 2.4;
      const x = middle + Math.cos(angle) * distance;
      const y = middle - Math.sin(angle) * distance;
      if (step > 0) {
        context.strokeStyle = `rgba(240, 248, 255, ${(0.75 * (1 - part) ** 0.8).toFixed(3)})`;
        context.lineWidth = 2 + 9 * (1 - part);
        context.beginPath();
        context.moveTo(lastX, lastY);
        context.lineTo(x, y);
        context.stroke();
      }
      lastX = x;
      lastY = y;
    }
  }
  // A soft haze of air over the whole disc, strongest at the eye.
  const haze = context.createRadialGradient(middle, middle, 0, middle, middle, radius);
  haze.addColorStop(0, "rgba(235, 245, 255, 0.45)");
  haze.addColorStop(0.5, "rgba(235, 245, 255, 0.12)");
  haze.addColorStop(1, "rgba(235, 245, 255, 0)");
  context.fillStyle = haze;
  context.fillRect(0, 0, SIZE, SIZE);
  return canvas;
}

/** The shade on the ground: dark in the middle, gone at the rim. */
function paintShade(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const context = canvas.getContext("2d");
  if (context === null) throw new Error("The browser has no 2D canvas.");
  const shade = context.createRadialGradient(32, 32, 0, 32, 32, 32);
  shade.addColorStop(0, "rgba(10, 20, 24, 0.45)");
  shade.addColorStop(0.7, "rgba(10, 20, 24, 0.2)");
  shade.addColorStop(1, "rgba(10, 20, 24, 0)");
  context.fillStyle = shade;
  context.fillRect(0, 0, 64, 64);
  return canvas;
}

export function createVortexView(): VortexView {
  const object = new Group();
  object.name = "vortices";
  // Over the enemies and under the shots: the air turns over the enemies, and the shots fly into it.
  object.position.z = LAYER.shots - 12;
  const plane = new PlaneGeometry(2, 2);
  const swirl = new CanvasTexture(paintSwirl());
  swirl.colorSpace = SRGBColorSpace;
  const shade = new CanvasTexture(paintShade());
  shade.colorSpace = SRGBColorSpace;
  const bitGeometry = new CircleGeometry(1, 5);
  const random = cosmeticRandom(11);
  const starts = Array.from({ length: BITS.count }, () => ({
    angle: random() * Math.PI * 2,
    phase: random(),
    color: random(),
  }));
  const BIT_COLORS = ["#7fa64a", "#c9b27a", "#5d7f34", "#e8e2c8"] as const;

  const shown = Array.from({ length: MOST_VORTICES }, () => {
    const shadeMaterial = new MeshBasicMaterial({
      map: shade,
      transparent: true,
      depthWrite: false,
    });
    const airMaterials = LAYERS.map(
      () => new MeshBasicMaterial({ map: swirl, transparent: true, depthWrite: false }),
    );
    const bitMaterials = BIT_COLORS.map(
      (color) =>
        new MeshBasicMaterial({ color: new Color(color), transparent: true, depthWrite: false }),
    );
    const holder = new Group();
    const ground = new Mesh(plane, shadeMaterial);
    // The shade lies on the ground, under the enemies.
    ground.position.z = LAYER.gas - 20 - object.position.z;
    holder.add(ground);
    const layers = LAYERS.map(({ size }, index) => {
      const layer = new Mesh(plane, airMaterials[index]);
      layer.scale.setScalar(size);
      layer.position.z = index * 0.5;
      holder.add(layer);
      return layer;
    });
    const bits = starts.map(({ color }) => {
      const bit = new Mesh(
        bitGeometry,
        bitMaterials[Math.floor(color * BIT_COLORS.length)] ?? bitMaterials[0],
      );
      bit.position.z = 3;
      holder.add(bit);
      return bit;
    });
    holder.visible = false;
    object.add(holder);
    return { holder, layers, bits, materials: [shadeMaterial, ...airMaterials, ...bitMaterials] };
  });

  const ring = new RingGeometry(0.84, 1, 56);
  const disc = new CircleGeometry(1, 40);
  type Implosion = { group: Group; material: MeshBasicMaterial; radius: number; seconds: number };
  let implosions: Implosion[] = [];
  const remove = ({ group, material }: Implosion) => {
    object.remove(group);
    material.dispose();
  };
  const implode = (x: number, y: number, size: number) => {
    const material = new MeshBasicMaterial({
      color: new Color("#eef6ff").multiplyScalar(1.5),
      transparent: true,
      depthWrite: false,
    });
    const group = new Group();
    group.position.set(x, y, 4);
    const flash = new Mesh(disc, material);
    flash.scale.setScalar(0.45);
    group.add(new Mesh(ring, material), flash);
    object.add(group);
    implosions.push({ group, material, radius: AIR_VORTEX.implosion.radius * size, seconds: 0 });
  };

  return {
    object,
    update(state, events, alpha, passed) {
      for (const event of events) {
        if (event.type === "vortex-imploded") implode(event.x, event.y, event.size);
      }
      implosions = implosions.filter((one) => {
        one.seconds += passed;
        const part = Math.min(one.seconds / BURST_SECONDS, 1);
        one.group.scale.setScalar(one.radius * (0.15 + 0.9 * (1 - (1 - part) ** 2)));
        one.material.opacity = 0.9 * (1 - part);
        if (part >= 1) remove(one);
        return part < 1;
      });
      shown.forEach(({ holder, layers, bits, materials }, index) => {
        const vortex = state.vortices[index];
        holder.visible = vortex !== undefined;
        if (vortex === undefined) return;
        const age = vortex.age + alpha;
        const seconds = age * TICK_SECONDS;
        const left = (VORTEX_TICKS - age) / TICKS_PER_SECOND;
        const open = ease(Math.min(seconds / AIR_VORTEX.closeSeconds, 1));
        const pull = implosionPart(state, age);
        const fade = pull > 0 ? 1 : Math.min(Math.max(left / AIR_VORTEX.closeSeconds, 0), 1);
        const strength = open * fade;
        holder.position.set(vortex.x, vortex.y, 0);
        holder.scale.setScalar(
          AIR_VORTEX.pullRadius * vortex.size * (0.6 + 0.4 * open) * (1 - 0.75 * pull ** 2),
        );
        layers.forEach((layer, layerIndex) => {
          const { turn } = LAYERS[layerIndex] ?? LAYERS[0];
          layer.rotation.z = seconds * turn + layerIndex + pull ** 2 * 4;
        });
        materials.forEach((material, materialIndex) => {
          const layer = LAYERS[materialIndex - 1];
          material.opacity = strength * (layer === undefined ? 1 : layer.opacity);
        });
        bits.forEach((bit, bitIndex) => {
          const start = starts[bitIndex] ?? { angle: 0, phase: 0 };
          const part = (seconds / BITS.seconds + start.phase) % 1;
          // A bit falls faster near the eye, and turns more there.
          const distance = 0.92 * (1 - part) ** 1.6;
          const angle = start.angle + part ** 1.5 * BITS.turns * 2 * Math.PI;
          bit.position.set(Math.cos(angle) * distance, Math.sin(angle) * distance, 3);
          bit.scale.set(BITS.size * (0.5 + 0.5 * (1 - part)), BITS.size * 0.45, 1);
          bit.rotation.z = angle + Math.PI / 2;
        });
      });
    },
    reset() {
      implosions.forEach(remove);
      implosions = [];
    },
    dispose() {
      implosions.forEach(remove);
      ring.dispose();
      disc.dispose();
      plane.dispose();
      swirl.dispose();
      shade.dispose();
      bitGeometry.dispose();
      for (const { materials } of shown) for (const material of materials) material.dispose();
    },
  };
}
