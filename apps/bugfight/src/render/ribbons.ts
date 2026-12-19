import type { Color } from "three";
import { BufferAttribute, BufferGeometry, DynamicDrawUsage, Mesh, MeshBasicMaterial } from "three";
import type { Point } from "../sim/enemy-helpers.ts";
import { sendFirst } from "./send-first.ts";

/**
 * Bands along curves that change in each picture, for example the long antennas of the Cockroach King. All bands of a group are
 * one shape with one draw call: the later ones lie over the earlier ones. Each frame, the caller puts all bands in again:
 * `clear()`, `add()` for each one, `done()`.
 */

/** The look of a band at one place of its curve: its half width, its color and its strength. */
export type BandLook = { half: number; color: Color; alpha: number };

export type Ribbons = {
  mesh: Mesh<BufferGeometry, MeshBasicMaterial>;
  clear: () => void;
  /** `look` gets the part of the curve from 0 to 1. `soft`: the edges fade out. */
  add: (points: readonly Point[], look: (part: number) => BandLook, soft?: boolean) => void;
  done: () => void;
  dispose: () => void;
};

/** A band has three points across at each place: its two edges and its middle. */
const ACROSS = [-1, 0, 1] as const;

/** `most` is the number of places of all bands together. */
export function createRibbons(most: number): Ribbons {
  const geometry = new BufferGeometry();
  const changing = (size: number) => {
    const attribute = new BufferAttribute(new Float32Array(most * ACROSS.length * size), size);
    attribute.setUsage(DynamicDrawUsage);
    return attribute;
  };
  const places = changing(3);
  const colors = changing(4);
  const index = new BufferAttribute(new Uint16Array(most * 12), 1);
  index.setUsage(DynamicDrawUsage);
  geometry.setAttribute("position", places);
  geometry.setAttribute("color", colors);
  geometry.setIndex(index);
  geometry.setDrawRange(0, 0);
  const material = new MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    depthWrite: false,
  });
  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false;
  let used = 0;
  let corners = 0;
  return {
    mesh,
    clear() {
      used = 0;
      corners = 0;
    },
    add(points, look, soft = false) {
      if (points.length < 2 || used + points.length > most) return;
      points.forEach((point, number) => {
        const before = points[number - 1] ?? point;
        const next = points[number + 1] ?? point;
        const dx = next.x - before.x;
        const dy = next.y - before.y;
        const long = Math.max(Math.hypot(dx, dy), 1e-4);
        const { half, color, alpha } = look(number / (points.length - 1));
        for (const side of ACROSS) {
          const at = (used + number) * 3 + side + 1;
          places.setXYZ(
            at,
            point.x - (dy / long) * half * side,
            point.y + (dx / long) * half * side,
            0,
          );
          colors.setXYZW(at, color.r, color.g, color.b, soft && side !== 0 ? 0 : alpha);
        }
        if (number === 0) return;
        const to = (used + number) * 3;
        const from = to - 3;
        for (const side of [0, 1]) {
          const [a, b, c, d] = [from + side, from + side + 1, to + side, to + side + 1];
          for (const corner of [a, c, b, b, c, d]) {
            index.setX(corners, corner);
            corners += 1;
          }
        }
      });
      used += points.length;
    },
    done() {
      geometry.setDrawRange(0, corners);
      for (const attribute of [places, colors]) sendFirst(attribute, used * ACROSS.length);
      sendFirst(index, corners);
    },
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}

/** The place on the soft curve through `points` at the part `part` of it. */
function softPlace(points: readonly Point[], part: number): Point {
  const last = points.length - 1;
  const time = part * last;
  const from = Math.min(Math.floor(time), last - 1);
  const t = time - from;
  const pick = (index: number): Point =>
    points[Math.min(Math.max(index, 0), last)] ?? { x: 0, y: 0 };
  const [a, b, c, d] = [pick(from - 1), pick(from), pick(from + 1), pick(from + 2)];
  const mix = (p: number, q: number, r: number, s: number) =>
    0.5 *
    (2 * q + (r - p) * t + (2 * p - 5 * q + 4 * r - s) * t * t + (3 * q - p - 3 * r + s) * t ** 3);
  return { x: mix(a.x, b.x, c.x, d.x), y: mix(a.y, b.y, c.y, d.y) };
}

/** The soft curve through some points, with `count` points. */
export function softCurve(points: readonly Point[], count: number): Point[] {
  return Array.from({ length: count }, (_, index) => softPlace(points, index / (count - 1)));
}
