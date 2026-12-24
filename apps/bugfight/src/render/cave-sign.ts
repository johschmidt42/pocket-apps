import { Mesh, MeshBasicMaterial, PlaneGeometry, type CanvasTexture, type Group } from "three";
import { smooth } from "../sim/curves.ts";
import { canvasOf, textureOf } from "./canvas-of.ts";
import { fill } from "./paint-canvas.ts";
import { LAYER } from "./stage.ts";

/** The size of the sign with a count, in field units, and its place: at the top right, as in the other hazard levels. */
const SIGN = { wide: 200, high: 92, x: 662, y: 392 };

/** The painted sign: a small stone board with a picture of the goal and the count. `picture` draws around (0, 0). */
function paintSign(
  count: number,
  goal: number,
  picture: (context: CanvasRenderingContext2D) => void,
): HTMLCanvasElement {
  return canvasOf(SIGN.wide, SIGN.high, 1.6, (context) => {
    const done = count >= goal;
    const board = () => {
      context.roundRect(-94, -40, 188, 80, 14);
    };
    context.save();
    context.translate(3, 5);
    fill(context, "rgba(4, 8, 8, 0.45)", board);
    context.restore();
    const card = context.createLinearGradient(-60, -40, 60, 40);
    card.addColorStop(0, done ? "#e6f3cf" : "#c9cdb9");
    card.addColorStop(1, done ? "#a9cf8d" : "#8f9682");
    fill(context, card, board);
    context.save();
    context.translate(-56, 0);
    picture(context);
    context.restore();
    context.font = "italic 32px Impact, Haettenschweiler, sans-serif";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillStyle = done ? "#28500f" : "#28302a";
    context.fillText(`${String(count)}/${String(goal)}`, 26, 3);
  });
}

export type CaveSign = {
  /** Shows the count. The sign pops when it grows. */
  show: (count: number, goal: number, seconds: number) => void;
  hide: () => void;
};

/** The sign with the count of a level of the cave, in the group `over`. */
export function createCaveSign(
  name: string,
  over: Group,
  picture: (context: CanvasRenderingContext2D) => void,
): CaveSign {
  let sign: { mesh: Mesh; material: MeshBasicMaterial; texture: CanvasTexture } | null = null;
  let last = -1;
  let pop = 0;
  return {
    show(count, goal, seconds) {
      const shown = Math.min(count, goal);
      pop = Math.max(pop - seconds * 4, 0);
      if (sign === null || last !== shown) {
        const texture = textureOf(paintSign(shown, goal, picture));
        if (sign === null) {
          const material = new MeshBasicMaterial({
            ...{ map: texture, transparent: true, depthWrite: false },
          });
          const mesh = new Mesh(new PlaneGeometry(SIGN.wide, SIGN.high), material);
          mesh.name = name;
          mesh.position.set(SIGN.x, SIGN.y, LAYER.shots - 30);
          over.add(mesh);
          sign = { mesh, material, texture };
        } else {
          sign.texture.dispose();
          sign.texture = texture;
          sign.material.map = texture;
          pop = 1;
        }
        last = shown;
      }
      sign.mesh.scale.setScalar(1 + 0.12 * smooth(pop));
    },
    hide() {
      if (sign === null) return;
      over.remove(sign.mesh);
      sign.mesh.geometry.dispose();
      sign.material.dispose();
      sign.texture.dispose();
      sign = null;
      last = -1;
    },
  };
}
