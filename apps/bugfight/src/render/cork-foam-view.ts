import {
  CanvasTexture,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  SRGBColorSpace,
} from "three";
import { CHAMPAGNE_CORK } from "../content/weapons.ts";
import { ease } from "../models/pose.ts";
import { FOAM_TICKS } from "../sim/cork-foam.ts";
import { TICKS_PER_SECOND } from "../sim/field.ts";
import type { GameState } from "../sim/state.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { LAYER } from "./stage.ts";

/**
 * The clouds of foam that the champagne cork leaves at its bounces (its last step, `sim/cork-foam.ts`): a painted heap of
 * cream bubbles, denser at its rim. The enemies and the shots show through its middle. A cloud swells up, breathes and turns
 * slowly, and shrinks at its end.
 */
export type CorkFoamView = {
  object: Group;
  update: (state: GameState, alpha: number) => void;
  dispose: () => void;
};

const GROW_SECONDS = 0.18;
const FADE_SECONDS = 0.6;
const SIDE = 192;
/** The bubbles of the cloud: the large ones at the rim, the small ones all over it. */
const RIM = 15;
const SMALL = 34;

/** The painted cloud: a thin veil, and bubbles with a golden edge and a white shine. */
function paintFoam(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = SIDE;
  canvas.height = SIDE;
  const context = canvas.getContext("2d");
  if (context === null) throw new Error("The browser has no 2D canvas.");
  const random = cosmeticRandom(29);
  const middle = SIDE / 2;
  const disc = (x: number, y: number, radius: number, color: string) => {
    context.fillStyle = color;
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.fill();
  };
  const bubble = (x: number, y: number, radius: number, strength: number) => {
    disc(x, y, radius, `rgba(201, 154, 74, ${String(0.55 * strength)})`);
    disc(x, y, radius * 0.88, `rgba(255, 246, 220, ${String(strength)})`);
    disc(x - radius * 0.3, y - radius * 0.32, radius * 0.24, "rgba(255, 255, 255, 0.95)");
  };
  disc(middle, middle, middle * 0.78, "rgba(255, 244, 214, 0.3)");
  for (let index = 0; index < RIM; index++) {
    const angle = (index / RIM) * Math.PI * 2;
    const radius = middle * (0.15 + 0.09 * random());
    const out = middle * 0.98 - radius;
    bubble(middle + Math.cos(angle) * out, middle + Math.sin(angle) * out, radius, 0.82);
  }
  for (let index = 0; index < SMALL; index++) {
    const angle = random() * Math.PI * 2;
    const out = middle * 0.74 * Math.sqrt(random());
    const radius = middle * (0.04 + 0.06 * random());
    bubble(middle + Math.cos(angle) * out, middle + Math.sin(angle) * out, radius, 0.6);
  }
  return canvas;
}

type Picture = { mesh: Mesh; material: MeshBasicMaterial };

export function createCorkFoamView(): CorkFoamView {
  const object = new Group();
  object.name = "cork-foam";
  // Under the shots, over the enemies.
  object.position.z = LAYER.shots - 45;
  const plane = new PlaneGeometry(2, 2);
  const texture = new CanvasTexture(paintFoam());
  texture.colorSpace = SRGBColorSpace;
  const pictures: Picture[] = [];
  const create = (): Picture => {
    const material = new MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false });
    const mesh = new Mesh(plane, material);
    object.add(mesh);
    return { mesh, material };
  };
  return {
    object,
    update({ corkFoams }, alpha) {
      while (pictures.length < corkFoams.length) pictures.push(create());
      pictures.forEach(({ mesh, material }, index) => {
        const one = corkFoams[index];
        mesh.visible = one !== undefined;
        if (one === undefined) return;
        const age = (one.age + alpha) / TICKS_PER_SECOND;
        const left = (FOAM_TICKS - one.age - alpha) / TICKS_PER_SECOND;
        const grown = ease(Math.min(age / GROW_SECONDS, 1));
        const fade = Math.min(Math.max(left / FADE_SECONDS, 0), 1);
        const breath = 1 + 0.04 * Math.sin(age * 7 + one.x);
        mesh.position.set(one.x, one.y, index * 0.02);
        mesh.rotation.z = one.x + age * 0.25;
        const radius = CHAMPAGNE_CORK.trail.radius * one.size;
        mesh.scale.setScalar(radius * (0.3 + 0.7 * grown) * (0.7 + 0.3 * fade) * breath);
        material.opacity = 0.85 * fade;
      });
    },
    dispose() {
      plane.dispose();
      texture.dispose();
      for (const { material } of pictures) material.dispose();
    },
  };
}
