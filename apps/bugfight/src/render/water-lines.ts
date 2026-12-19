import {
  BufferGeometry,
  DynamicDrawUsage,
  Float32BufferAttribute,
  Mesh,
  MeshBasicMaterial,
} from "three";
import { sendFirst } from "./send-first.ts";

/**
 * Painted lines on the water that change in each frame, all in one mesh: the wakes of the whirligig beetles and the rings
 * of the water striders. Each frame of the game: `begin()`, the lines, `end()`.
 */
export type WaterLines = {
  object: Mesh;
  begin: () => void;
  /** A line through these points. Each point has its own width and its own color. */
  line: (points: LinePoint[]) => void;
  end: () => void;
  dispose: () => void;
};

/** A point of a line: its place, its half width, and its color (red, green, blue, clearness; each from 0 to 1). */
export type LinePoint = { x: number; y: number; half: number; color: Tint };
export type Tint = readonly [number, number, number, number];

/** A part of a line has 6 points of 2 triangles. */
const CORNERS = 6;

export function createWaterLines(name: string, mostParts: number): WaterLines {
  const geometry = new BufferGeometry();
  const places = new Float32BufferAttribute(new Float32Array(mostParts * CORNERS * 3), 3);
  const colors = new Float32BufferAttribute(new Float32Array(mostParts * CORNERS * 4), 4);
  places.setUsage(DynamicDrawUsage);
  colors.setUsage(DynamicDrawUsage);
  geometry.setAttribute("position", places);
  geometry.setAttribute("color", colors);
  const material = new MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    depthWrite: false,
  });
  const object = new Mesh(geometry, material);
  object.name = name;
  object.frustumCulled = false;
  let count = 0;

  const corner = (x: number, y: number, [red, green, blue, clear]: Tint) => {
    places.setXYZ(count, x, y, 0);
    colors.setXYZW(count, red, green, blue, clear);
    count += 1;
  };

  return {
    object,
    begin() {
      count = 0;
    },
    line(points) {
      const edges = points.map((point, index) => {
        const before = points[index - 1] ?? point;
        const after = points[index + 1] ?? point;
        const dx = after.x - before.x;
        const dy = after.y - before.y;
        const length = Math.max(Math.hypot(dx, dy), 0.001);
        const sideX = (-dy / length) * point.half;
        const sideY = (dx / length) * point.half;
        return {
          left: { x: point.x + sideX, y: point.y + sideY },
          right: { x: point.x - sideX, y: point.y - sideY },
          color: point.color,
        };
      });
      edges.forEach((one, index) => {
        const two = edges[index + 1];
        if (two === undefined || count + CORNERS > mostParts * CORNERS) return;
        corner(one.left.x, one.left.y, one.color);
        corner(one.right.x, one.right.y, one.color);
        corner(two.right.x, two.right.y, two.color);
        corner(one.left.x, one.left.y, one.color);
        corner(two.right.x, two.right.y, two.color);
        corner(two.left.x, two.left.y, two.color);
      });
    },
    end() {
      geometry.setDrawRange(0, count);
      sendFirst(places, count);
      sendFirst(colors, count);
    },
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}
