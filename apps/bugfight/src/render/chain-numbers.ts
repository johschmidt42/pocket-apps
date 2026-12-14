import {
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  type CanvasTexture,
  type Texture,
} from "three";
import { FIELD } from "../sim/field.ts";
import { canvasOf, textureOf } from "./canvas-of.ts";
import { LAYER } from "./stage.ts";

/**
 * The numbers "x2", "x3" and so on that jump up in the field and show the length of a chain: the kernels of the popcorn and
 * the flies under one stroke of the swatter. A number is larger and more golden in a long chain: gold means points.
 */
export type ChainNumbers = {
  object: Group;
  /** Shows a number at a place. The numbers with the same `key` are one number that moves and counts up. */
  show: (key: number, count: number, x: number, y: number) => void;
  update: (seconds: number) => void;
  reset: () => void;
  dispose: () => void;
};

/** A number shows for this time. In the last part it fades. */
const SECONDS = 1.1;
const FADE = 0.35;
/** So many pictures of numbers stay at most: then the oldest one goes. The chain of the mousetraps gets over 100. */
const MOST = 48;
const SIZE = { width: 180, height: 110 };
/** From this length on, a number is golden. */
const LONG = 5;

function paintNumber(count: number): HTMLCanvasElement {
  return canvasOf(SIZE.width, SIZE.height, 1.5, (context) => {
    context.rotate(-0.07);
    context.font = `italic ${count > 99 ? "66" : "84"}px Impact, Haettenschweiler, sans-serif`;
    context.textAlign = "center";
    context.textBaseline = "middle";
    const text = `×${String(count)}`;
    context.strokeStyle = "#2a1418";
    context.lineWidth = 17;
    context.strokeText(text, 0, 4);
    context.fillStyle = count >= LONG ? "#ffd23a" : "#ffffff";
    context.fillText(text, 0, 4);
  });
}

type Shown = {
  key: number;
  mesh: Mesh;
  material: MeshBasicMaterial;
  size: number;
  age: number;
  y: number;
};

export function createChainNumbers(): ChainNumbers {
  const object = new Group();
  object.name = "chainNumbers";
  object.position.z = LAYER.shots + 70;
  const plane = new PlaneGeometry(1, 1);
  const textures = new Map<number, CanvasTexture>();
  const free: Shown[] = [];
  let shown: Shown[] = [];

  const textureFor = (count: number): Texture => {
    const known = textures.get(count);
    if (known !== undefined) return known;
    const texture = textureOf(paintNumber(count));
    textures.set(count, texture);
    for (const [number, old] of textures) {
      if (textures.size <= MOST) break;
      if (number === count || shown.some(({ material }) => material.map === old)) continue;
      old.dispose();
      textures.delete(number);
    }
    return texture;
  };
  const make = (): Shown => {
    const material = new MeshBasicMaterial({ transparent: true, depthWrite: false });
    const mesh = new Mesh(plane, material);
    object.add(mesh);
    return { key: 0, mesh, material, size: 1, age: 0, y: 0 };
  };

  return {
    object,
    show(key, count, x, y) {
      let one = shown.find((other) => other.key === key);
      if (one === undefined) {
        one = free.pop() ?? make();
        shown.push(one);
      }
      one.key = key;
      one.age = 0;
      // It stays in the field, also over the pan at the top.
      one.y = Math.min(y + 46, FIELD.height / 2 - 110);
      one.size = Math.min(0.62 + count * 0.07, 1.5);
      one.material.map = textureFor(count);
      one.material.needsUpdate = true;
      const edge = FIELD.width / 2 - 90;
      one.mesh.position.set(Math.min(Math.max(x, -edge), edge), one.y, 0);
      one.mesh.visible = true;
    },
    update(seconds) {
      for (const one of shown) {
        one.age += seconds;
        // It jumps up too large, comes back to its size, and rises slowly.
        const pop = 1 + 0.55 * Math.exp(-one.age * 11) * Math.cos(one.age * 26);
        one.mesh.scale.set(SIZE.width * one.size * pop, SIZE.height * one.size * pop, 1);
        one.mesh.position.y = one.y + one.age * 34;
        one.material.opacity = Math.min((SECONDS - one.age) / FADE, 1);
      }
      for (const one of shown) {
        if (one.age < SECONDS) continue;
        one.mesh.visible = false;
        free.push(one);
      }
      shown = shown.filter(({ age }) => age < SECONDS);
    },
    reset() {
      for (const one of shown) {
        one.mesh.visible = false;
        free.push(one);
      }
      shown = [];
    },
    dispose() {
      plane.dispose();
      for (const texture of textures.values()) texture.dispose();
      for (const { material } of [...free, ...shown]) material.dispose();
    },
  };
}
