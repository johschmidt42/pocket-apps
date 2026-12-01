import {
  CanvasTexture,
  DynamicDrawUsage,
  Group,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  PlaneGeometry,
  Quaternion,
  SRGBColorSpace,
  Vector3,
} from "three";
import { LEAF } from "../content/enemies.ts";
import { TICK_SECONDS } from "../sim/field.ts";
import type { FallingLeaf } from "../sim/state.ts";
import { between } from "./between.ts";

/**
 * The falling leaves of the leafcutter ants: green pieces of leaves with a dark rim and a light vein, all in one mesh.
 * Each leaf turns and tips over while it falls. A leaf that took hits is smaller. The leaves are in front of the
 * figures: they hide the ants behind them, as the stones of Seven see it. The enemy shots are in front of them.
 */
export type LeavesView = {
  object: Group;
  update: (leaves: FallingLeaf[], alpha: number) => void;
  dispose: () => void;
};

/** The picture shows at most this many leaves at the same time. */
const MOST = 120;

/** The leaves are in front of the figures (at 0) and behind the enemy shots. */
const DEPTH = 30;

/**
 * The outline of the leaf: an oval with one straight cut side, in a box of 64 by 64. `scale` makes it smaller around
 * the middle of the box: for the light inside of the leaf within its dark rim.
 */
function traceLeaf(context: CanvasRenderingContext2D, scale: number): void {
  const x = (value: number) => 32 + (value - 32) * scale;
  const y = (value: number) => 33 + (value - 33) * scale;
  context.beginPath();
  context.moveTo(x(32), y(4));
  context.bezierCurveTo(x(50), y(10), x(58), y(30), x(50), y(48));
  context.bezierCurveTo(x(44), y(58), x(36), y(61), x(32), y(61));
  context.lineTo(x(14), y(46));
  context.bezierCurveTo(x(6), y(30), x(14), y(10), x(32), y(4));
  context.closePath();
}

/** Paints the leaf on a canvas: a cut piece of a leaf, as an oval with one straight cut side. */
function leafTexture(): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const context = canvas.getContext("2d");
  if (context === null) throw new Error("The browser has no 2D canvas.");
  context.fillStyle = "#2c4a1c";
  traceLeaf(context, 1);
  context.fill();
  context.fillStyle = "#5f9e3a";
  traceLeaf(context, 0.86);
  context.fill();
  context.strokeStyle = "#a6d870";
  context.lineWidth = 2.4;
  context.beginPath();
  context.moveTo(32, 9);
  context.lineTo(32, 56);
  context.moveTo(32, 24);
  context.lineTo(44, 17);
  context.moveTo(32, 34);
  context.lineTo(20, 26);
  context.moveTo(32, 44);
  context.lineTo(45, 37);
  context.stroke();
  const texture = new CanvasTexture(canvas);
  // The colors of the canvas are sRGB: without this, the leaves look pale.
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

export function createLeavesView(): LeavesView {
  const object = new Group();
  object.name = "falling-leaves";
  object.position.z = DEPTH;
  const geometry = new PlaneGeometry(2, 2);
  const texture = leafTexture();
  const material = new MeshBasicMaterial({
    map: texture,
    transparent: true,
    alphaTest: 0.4,
    depthWrite: false,
  });
  const mesh = new InstancedMesh(geometry, material, MOST);
  mesh.instanceMatrix.setUsage(DynamicDrawUsage);
  mesh.frustumCulled = false;
  mesh.count = 0;
  object.add(mesh);

  const matrix = new Matrix4();
  const turn = new Quaternion();
  const zAxis = new Vector3(0, 0, 1);
  const place = new Vector3();
  const size = new Vector3();

  return {
    object,
    update(leaves, alpha) {
      const count = Math.min(leaves.length, MOST);
      leaves.slice(0, count).forEach((leaf, index) => {
        const at = between(leaf, alpha);
        const time = leaf.age * TICK_SECONDS;
        // It turns as it sails to the sides, and it tips over: its width changes.
        turn.setFromAxisAngle(
          zAxis,
          leaf.look * Math.PI * 2 + Math.sin(time * 2.4 + leaf.look * 9) * 0.7,
        );
        const tip = 0.35 + 0.65 * Math.abs(Math.cos(time * 1.7 + leaf.look * 5));
        const whole = 0.6 + 0.4 * Math.max(leaf.hitPoints / LEAF.hitPoints, 0);
        place.set(at.x, at.y, 0);
        size.set(LEAF.radius * 1.15 * tip * whole, LEAF.radius * 1.25 * whole, 1);
        matrix.compose(place, turn, size);
        mesh.setMatrixAt(index, matrix);
      });
      mesh.count = count;
      mesh.instanceMatrix.needsUpdate = true;
    },
    dispose() {
      geometry.dispose();
      texture.dispose();
      material.dispose();
    },
  };
}
