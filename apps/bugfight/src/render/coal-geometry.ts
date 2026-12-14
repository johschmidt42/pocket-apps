import { BufferGeometry, Float32BufferAttribute, Vector3 } from "three";
import { ConvexHull } from "three/addons/math/ConvexHull.js";
import { cosmeticRandom } from "./cosmetic-random.ts";

/**
 * The shapes of the lumps of the coal chute: hard stones with flat faces. Each shape is made one time, with a radius of
 * about 1. Besides its place and its normal, each point has the way out of the middle (`out3`, for the outline), the number
 * of its face (`face`, from 0 to 1), and its distance to the three edges of its face (`edge`), for the light line on them.
 */

/** Two faces that look nearly the same way have no line between them. */
const FLAT = Math.cos(0.34);
/** An edge without a line is this far away. */
const FAR = 9;

/** A point on a ball, evenly spread: the number `index` of `count`, pushed a little aside by the dice. */
function onBall(index: number, count: number, random: () => number): Vector3 {
  const height = 1 - (2 * (index + 0.5)) / count;
  const turn = index * Math.PI * (3 - Math.sqrt(5)) + (random() - 0.5) * 0.9;
  const wide = Math.sqrt(1 - height * height);
  return new Vector3(Math.cos(turn) * wide, Math.sin(turn) * wide, height);
}

/** The shape around these points. */
function shapeAround(points: Vector3[], random: () => number): BufferGeometry {
  const hull = new ConvexHull().setFromPoints(points);
  const places: number[] = [];
  const normals: number[] = [];
  const outs: number[] = [];
  const faces: number[] = [];
  const edges: number[] = [];
  for (const face of hull.faces) {
    const corners = [0, 1, 2].map((index) => face.getEdge(index));
    const number = random();
    // The height of the corner over the edge across from it, or far away: then this edge has no line.
    const points3 = corners.map((edge) => edge.head().point);
    const heights = corners.map((_, index) => {
      // The edge `index` ends at the corner `index`: across from it is the corner after it.
      const edge = corners[index];
      const twin = edge?.twin.face.normal;
      const [from, to, tip] = [points3[(index + 2) % 3], points3[index], points3[(index + 1) % 3]];
      if (from === undefined || to === undefined || tip === undefined) return FAR;
      if (twin !== undefined && twin.dot(face.normal) > FLAT) return FAR;
      const along = new Vector3().subVectors(to, from).normalize();
      return new Vector3().subVectors(tip, from).cross(along).length();
    });
    points3.forEach((point, corner) => {
      places.push(point.x, point.y, point.z);
      normals.push(face.normal.x, face.normal.y, face.normal.z);
      const out = point.clone().normalize();
      outs.push(out.x, out.y, out.z);
      faces.push(number);
      heights.forEach((height, index) => {
        const across = (index + 1) % 3 === corner;
        edges.push(height === FAR ? FAR : across ? height : 0);
      });
    });
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(places, 3));
  geometry.setAttribute("normal", new Float32BufferAttribute(normals, 3));
  geometry.setAttribute("out3", new Float32BufferAttribute(outs, 3));
  geometry.setAttribute("face", new Float32BufferAttribute(faces, 1));
  geometry.setAttribute("edge", new Float32BufferAttribute(edges, 3));
  return geometry;
}

/**
 * A lump of coal with about `count` corners. Each `form` is another one. `rough`: how uneven it is, from 0 to 1. Some of its
 * sides are cut off flat, as coal breaks: thus a lump has a few large faces and many small ones.
 */
export function lumpShape(form: number, count: number, rough: number): BufferGeometry {
  const random = cosmeticRandom(700 + form * 37);
  const long = 1 + (0.04 + 0.1 * random()) * rough;
  const sides = Math.round(2 + 4 * rough);
  const cuts = Array.from({ length: sides }, (_, index) => ({
    way: onBall(index, sides, random),
    at: 1 - (0.16 + 0.2 * random()) * rough,
  }));
  const points = Array.from({ length: count }, (_, index) => {
    const point = onBall(index, count, random).multiplyScalar(1.1 - random() * 0.2 * rough);
    for (const { way, at } of cuts) {
      const over = point.dot(way) - at;
      if (over > 0) point.addScaledVector(way, -over);
    }
    return new Vector3(point.x * long, point.y / long, point.z);
  });
  // Its corners are at 1.05 on average: the drawn lump is as large as the one that Seven hits.
  const size = points.reduce((sum, point) => sum + point.length(), 0) / points.length;
  for (const point of points) point.multiplyScalar(1.05 / size);
  return shapeAround(points, random);
}

/** A briquette: a pressed brick with cut corners. */
export function brickShape(): BufferGeometry {
  const random = cosmeticRandom(91);
  const points: Vector3[] = [];
  for (const x of [-1, 1]) {
    for (const y of [-1, 1]) {
      for (const z of [-1, 1]) {
        points.push(
          new Vector3(x * 1.12, y * 0.6, z * 0.4),
          new Vector3(x * 0.92, y * 0.82, z * 0.4),
          new Vector3(x * 0.88, y * 0.56, z * 0.62),
        );
      }
    }
  }
  return shapeAround(points, random);
}
