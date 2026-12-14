import { BufferAttribute, BufferGeometry, Color } from "three";
import type { Stuff, TurnedPart } from "./bottle-shapes.ts";

/** The number of sides of a thing that turns around its axis. */
const SIDES = 36;
const FULL = 2 * Math.PI;
/** The waves of a frill around the cloth of a jar. */
const FRILLS = 15;

const STUFF_NUMBERS: Record<Stuff, number> = { matte: 0, glass: 1, foil: 2, cloth: 3, label: 4 };

type Vertex = { radius: number; height: number; out: number; up: number };

/** The direction of the surface between two points of a profile: out and up. */
function facing([r0, h0]: [number, number], [r1, h1]: [number, number]): [number, number] {
  const length = Math.max(Math.hypot(r1 - r0, h1 - h0), 0.001);
  return [(h1 - h0) / length, -(r1 - r0) / length];
}

/** The rings of a part: with hard edges, each piece has its own two rings. Else the surface bends softly. */
function ringsOf(part: TurnedPart): Vertex[][] {
  const { points } = part;
  const pieces = points.slice(1).map((point, index) => {
    const before = points[index] ?? point;
    return { from: before, to: point, face: facing(before, point) };
  });
  if (part.flat === true) {
    return pieces.map(({ from, to, face: [out, up] }) => [
      { radius: from[0], height: from[1], out, up },
      { radius: to[0], height: to[1], out, up },
    ]);
  }
  return [
    points.map(([radius, height], index) => {
      const before = pieces[index - 1]?.face ?? pieces[index]?.face ?? [0, 1];
      const after = pieces[index]?.face ?? before;
      const out = before[0] + after[0];
      const up = before[1] + after[1];
      const length = Math.max(Math.hypot(out, up), 0.001);
      return { radius, height, out: out / length, up: up / length };
    }),
  ];
}

/**
 * The shape of some turned parts in one geometry: its axis is z, its foot is at 0. The attribute `color` is the color of the
 * part, `stuff` its stuff (`STUFF_NUMBERS`), and `turn` is [the angle around the axis, the height].
 */
export function turnedGeometry(parts: readonly TurnedPart[]): BufferGeometry {
  const places: number[] = [];
  const normals: number[] = [];
  const colors: number[] = [];
  const stuffs: number[] = [];
  const turns: number[] = [];
  const index: number[] = [];
  for (const part of parts) {
    const color = new Color(part.color);
    const reach = part.angle ?? FULL / 2;
    for (const rings of ringsOf(part)) {
      const first = places.length / 3;
      rings.forEach(({ radius, height, out, up }, number) => {
        for (let side = 0; side <= SIDES; side++) {
          const angle = -reach + (2 * reach * side) / SIDES;
          // The frill waves most at its free edge.
          const wave =
            part.frill === true
              ? 1 + 0.035 * Math.cos(angle * FRILLS) * (1 - number / rings.length)
              : 1;
          const r = radius * wave;
          places.push(Math.cos(angle) * r, Math.sin(angle) * r, height);
          normals.push(Math.cos(angle) * out, Math.sin(angle) * out, up);
          colors.push(color.r, color.g, color.b);
          stuffs.push(STUFF_NUMBERS[part.stuff]);
          turns.push(angle, height);
        }
      });
      for (let ring = 0; ring + 1 < rings.length; ring++) {
        for (let side = 0; side < SIDES; side++) {
          const a = first + ring * (SIDES + 1) + side;
          const b = a + SIDES + 1;
          index.push(a, a + 1, b, b, a + 1, b + 1);
        }
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(places), 3));
  geometry.setAttribute("normal", new BufferAttribute(new Float32Array(normals), 3));
  geometry.setAttribute("color", new BufferAttribute(new Float32Array(colors), 3));
  geometry.setAttribute("stuff", new BufferAttribute(new Float32Array(stuffs), 1));
  geometry.setAttribute("turn", new BufferAttribute(new Float32Array(turns), 2));
  geometry.setIndex(index);
  return geometry;
}
