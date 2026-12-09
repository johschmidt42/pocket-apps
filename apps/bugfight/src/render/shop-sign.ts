import {
  type CanvasTexture,
  CircleGeometry,
  CylinderGeometry,
  Matrix4,
  type BufferGeometry,
  type Vector3,
} from "three";
import { traceRounded } from "./picnic-things.ts";
import { canvasTexture } from "./tree-perspective.ts";

/**
 * The round shop sign of the mechanic and her sisters (the user liked it, 2026-12-09): a board of wood with a gear and
 * a wrench, and no words. The tree of the first workshop hangs it over its entrance (`shop-front.ts`), the mound of the
 * ant nest has it stuck in a heap of earth (`mound-view.ts`).
 */

/** The radius and the thickness of the board, in field units. */
export const SIGN_BOARD_SIZE = { radius: 34, thickness: 7 };

/**
 * The board and its painted face, at `middle`: the face looks to `face`, and the picture stands upright to `up`
 * (`across` is to its right). The caller adds them with its own materials: wood for the board, the picture of
 * `signTexture()` for the face.
 */
export function signGeometries(
  across: Vector3,
  up: Vector3,
  face: Vector3,
  middle: Vector3,
): { board: BufferGeometry; picture: BufferGeometry } {
  const { radius, thickness } = SIGN_BOARD_SIZE;
  // A cylinder stands on its y axis: its axis goes to the face.
  const board = new CylinderGeometry(radius, radius, thickness, 40).applyMatrix4(
    new Matrix4().makeBasis(across, face, up.clone().negate()).setPosition(middle),
  );
  const picture = new CircleGeometry(radius * 0.98, 40).applyMatrix4(
    new Matrix4()
      .makeBasis(across, up, face)
      .setPosition(middle.clone().addScaledVector(face, thickness / 2 + 0.6)),
  );
  return { board, picture };
}

/** Traces a box with round corners (the canvas of the tests has no `roundRect`). */
export function roundBox(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
): void {
  const corners = [
    { x, y },
    { x: x + width, y },
    { x: x + width, y: y + height },
    { x, y: y + height },
  ];
  context.beginPath();
  traceRounded(context, corners, radius);
}

/** The sign: a dark board with a light frame and four nails, a light gear and wrench on it. */
export function signTexture(): CanvasTexture {
  return canvasTexture(256, 256, (context) => {
    // A round board: a rim of light wood, a dark middle, and four nails.
    context.fillStyle = "#c79a5c";
    context.beginPath();
    context.arc(128, 128, 126, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = SIGN_BOARD;
    context.beginPath();
    context.arc(128, 128, 110, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = "#c79a5c";
    for (let nail = 0; nail < 4; nail++) {
      const angle = Math.PI / 4 + (nail * Math.PI) / 2;
      context.beginPath();
      context.arc(128 + Math.cos(angle) * 96, 128 + Math.sin(angle) * 96, 6, 0, Math.PI * 2);
      context.fill();
    }
    paintGearAndWrench(context, 128, 132, 0.85);
  });
}

/** The dark board of the sign, and the light gear and wrench on it. */
const SIGN_BOARD = "#4a2e19";
const SIGN_LIGHT = "#f1dcae";

/** A gear with a wrench across it, with its middle at (`x`, `y`), `size` times its first size. */
function paintGearAndWrench(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
): void {
  context.save();
  context.translate(x, y);
  context.scale(size, size);
  context.fillStyle = SIGN_LIGHT;
  for (let tooth = 0; tooth < 8; tooth++) {
    context.rotate(Math.PI / 4);
    context.fillRect(-10, -56, 20, 22);
  }
  context.beginPath();
  context.arc(0, 0, 42, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = SIGN_BOARD;
  context.beginPath();
  context.arc(0, 0, 16, 0, Math.PI * 2);
  context.fill();
  // The wrench across it, from the bottom left to the top right, with a dark edge: it lies on the gear.
  context.rotate(Math.PI / 4);
  const wrench = (grow: number) => {
    roundBox(context, -9 - grow, -54, 18 + grow * 2, 124 + grow, 9 + grow);
    context.fill();
    context.beginPath();
    context.arc(0, -62, 24 + grow, 0, Math.PI * 2);
    context.fill();
  };
  context.fillStyle = SIGN_BOARD;
  wrench(7);
  context.fillStyle = SIGN_LIGHT;
  wrench(0);
  // The open jaw at its head.
  context.fillStyle = SIGN_BOARD;
  context.fillRect(-9, -92, 18, 32);
  context.restore();
}
