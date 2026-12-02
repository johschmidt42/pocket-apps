import { BufferGeometry, Float32BufferAttribute } from "three";
import type { LeafShape } from "../models/model.ts";

/**
 * The shape of a leaf for a figure (the shape kind "leaf"): a thin blade with a real outline, not an oval. It goes along
 * +x from its base (x = 0) to its pointed tip (x = `length`). It is cupped: its edges rise to the camera (+z), and its
 * tip curls up. Bites take round notches out of its edge. The colors of its points paint the leaf: a light midrib and
 * side veins, a darker blade, darker edges, and a yellow tip. They multiply the color of the part.
 */

/** The points of the blade: along the leaf, and across it from the edge at one side to the edge at the other. */
const ALONG = 56;
const ACROSS = 24;
/** The blade is this thick, in units of the leaf. Its underside is darker. */
const THICK = 1.6;
const UNDERSIDE = 0.55;

/** The half width of the leaf at `u` (0 at the base, 1 at the tip), without its bites: widest a little before its middle. */
function halfWidth(u: number, shape: LeafShape): number {
  const body = Math.sin(Math.PI * u ** 0.8) ** 0.85;
  // A fine wave of the edge, as many leaves have.
  const wave = 1 + 0.025 * Math.sin(u * 46);
  return shape.width * body * wave;
}

/** The half width at `u` on one side (1 up, -1 down), with the notches of the bites on that side. */
export function edgeAt(u: number, side: 1 | -1, shape: LeafShape): number {
  let wide = halfWidth(u, shape);
  for (const bite of shape.bites) {
    if (bite.side !== side) continue;
    const gap = ((u - bite.at) * shape.length) / bite.radius;
    if (Math.abs(gap) < 1) wide -= bite.radius * Math.sqrt(1 - gap * gap) * bite.depth;
  }
  return Math.max(wide, 0);
}

/** The place of a point of the top of the blade: `u` along, `v` across (-1 to 1). */
function placeOf(u: number, v: number, shape: LeafShape): [number, number, number] {
  const side = v < 0 ? -1 : 1;
  const y = v * edgeAt(u, side, shape);
  const cup = shape.fold * Math.abs(y);
  const curl = shape.curl * shape.length * Math.max(u - 0.72, 0) ** 2;
  // The edges wave up and down a little.
  const ripple = 1.4 * Math.sin(u * 17 + side) * v * v;
  return [u * shape.length, y, cup + curl + ripple];
}

/** The light of a point of the top: 1 on the midrib and the veins, less on the blade, least at the edges. */
export function lightOf(u: number, v: number): [number, number, number] {
  const across = Math.abs(v);
  const midrib = Math.max(1 - across / 0.045, 0);
  // The side veins go from the midrib to the edge, slanted to the tip: 9 of them on each side.
  const slant = u * 9 - across * 1.4;
  const vein = Math.max(1 - Math.abs(slant - Math.round(slant)) / 0.06, 0) * (1 - across * 0.6);
  const blade = 0.8 - 0.14 * across ** 3;
  const light = Math.min(blade + 0.2 * Math.max(midrib, vein * 0.8), 1);
  // The tip and the edges get yellow (less blue).
  const dry = Math.max(u - 0.85, 0) * 2.5 + Math.max(across - 0.9, 0) * 2;
  return [light, light, light * (1 - Math.min(dry, 0.5))];
}

/** Builds the geometry of a leaf: the top, the darker underside, and the strip of its edge. */
export function leafGeometry(shape: LeafShape): BufferGeometry {
  const positions: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const row = ACROSS + 1;
  const sheet = (under: boolean) => {
    const start = positions.length / 3;
    for (let i = 0; i <= ALONG; i++) {
      const u = i / ALONG;
      for (let j = 0; j <= ACROSS; j++) {
        const v = (j / ACROSS) * 2 - 1;
        const [x, y, z] = placeOf(u, v, shape);
        positions.push(x, y, under ? z - THICK : z);
        const [r, g, b] = lightOf(u, v);
        const dark = under ? UNDERSIDE : 1;
        colors.push(r * dark, g * dark, b * dark);
      }
    }
    for (let i = 0; i < ALONG; i++) {
      for (let j = 0; j < ACROSS; j++) {
        const a = start + i * row + j;
        const b = a + row;
        // The top looks to +z, the underside to -z: their corners go round the other way.
        if (under) indices.push(a, a + 1, b, b, a + 1, b + 1);
        else indices.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
    return start;
  };
  const top = sheet(false);
  const under = sheet(true);
  // The edge: the first and the last point of each row of the top, joined to the same points of the underside.
  for (let i = 0; i < ALONG; i++) {
    for (const j of [0, ACROSS]) {
      const a = top + i * row + j;
      const b = top + (i + 1) * row + j;
      const c = under + i * row + j;
      const d = under + (i + 1) * row + j;
      if (j === 0) indices.push(a, c, b, b, c, d);
      else indices.push(a, b, c, b, d, c);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}
