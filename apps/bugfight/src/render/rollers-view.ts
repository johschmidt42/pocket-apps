import { CanvasTexture, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace } from "three";
import { ROLLER } from "../content/rollers.ts";
import { FIELD } from "../sim/field.ts";
import { rollBodyOf } from "../sim/rollers.ts";
import type { GameState, RollBall, Roller } from "../sim/state.ts";
import { between } from "./between.ts";
import { context2d, FULL } from "./paint-canvas.ts";
import { LAYER } from "./stage.ts";

/**
 * What the ball rollers leave on the floor (`sim/rollers.ts`): the soft shade under each ball, the track that a ball
 * presses into the leaves and that slowly fades, and a little pale light around each beetle: they are dark, and the
 * floor is too. All of it is soft, so one small canvas over the whole field is enough. It is painted new in each picture.
 */
export type RollersView = {
  object: Mesh;
  update: (state: GameState, alpha: number, seconds: number) => void;
  /** Forgets the tracks. For a new game. */
  reset: () => void;
  dispose: () => void;
};

/** So many field units are one pixel of the canvas. */
const COARSE = 4;
const WIDE = FIELD.width / COARSE;
const HIGH = FIELD.height / COARSE;
/** A track fades in this time. */
const TRACK_SECONDS = 5;
/** A ball leaves a new part of its track after this part of its radius. */
const TRACK_STEP = 0.35;

const DARK = "9 6 14";

type Print = { x: number; y: number; radius: number; age: number };

/** How strong a spot is from its middle (0) to its edge (1): a shade is dark under the whole ball, a light and a
 * print only in their middle. */
const SHADE: [number, number][] = [
  [0, 1],
  [0.45, 0.82],
  [0.75, 0.3],
  [1, 0],
];
const LIGHT: [number, number][] = [
  [0, 1],
  [0.3, 0.6],
  [0.6, 0.2],
  [1, 0],
];

/** A soft round spot. */
function paintSpot(
  context: CanvasRenderingContext2D,
  color: string,
  stops: [number, number][],
): void {
  const spot = context.createRadialGradient(32, 32, 0, 32, 32, 32);
  for (const [at, strong] of stops) {
    spot.addColorStop(at, `rgb(${color} / ${String(strong)})`);
  }
  context.fillStyle = spot;
  context.beginPath();
  context.arc(32, 32, 32, 0, FULL);
  context.fill();
}

function spotCanvas(color: string, stops: [number, number][]): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  paintSpot(context2d(canvas), color, stops);
  return canvas;
}

export function createRollersView(): RollersView {
  const plane = new PlaneGeometry(FIELD.width, FIELD.height);
  const material = new MeshBasicMaterial({ transparent: true, depthWrite: false });
  const object = new Mesh(plane, material);
  object.name = "rollers";
  object.position.z = LAYER.mark - 8;
  object.visible = false;
  /** Made when the first level with balls shows: most games have none. */
  let tools: {
    texture: CanvasTexture;
    context: CanvasRenderingContext2D;
    shade: HTMLCanvasElement;
    print: HTMLCanvasElement;
    light: HTMLCanvasElement;
  } | null = null;
  let prints: Print[] = [];
  /** Where each ball left the last part of its track. */
  let last = new Map<number, { x: number; y: number }>();

  const make = () => {
    const canvas = document.createElement("canvas");
    canvas.width = WIDE;
    canvas.height = HIGH;
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    material.map = texture;
    material.needsUpdate = true;
    const context = context2d(canvas);
    return {
      texture,
      context,
      shade: spotCanvas(DARK, SHADE),
      print: spotCanvas(DARK, LIGHT),
      light: spotCanvas("176 196 232", LIGHT),
    };
  };

  /** Puts a spot of the size `wide` x `high` (field units) at a place of the field. */
  const put = (
    context: CanvasRenderingContext2D,
    spot: HTMLCanvasElement,
    at: { x: number; y: number },
    [wide, high]: [number, number],
    strong: number,
  ) => {
    context.globalAlpha = strong;
    context.drawImage(
      spot,
      (at.x - wide / 2 + FIELD.width / 2) / COARSE,
      (FIELD.height / 2 - at.y - high / 2) / COARSE,
      wide / COARSE,
      high / COARSE,
    );
  };

  const addPrints = (balls: RollBall[]) => {
    const now = new Map<number, { x: number; y: number }>();
    for (const { id, size, x, y } of balls) {
      const { radius } = rollBodyOf(size);
      const before = last.get(id);
      if (before === undefined) now.set(id, { x, y });
      else if (Math.hypot(x - before.x, y - before.y) < radius * TRACK_STEP) now.set(id, before);
      else {
        prints.push({ x, y, radius, age: 0 });
        now.set(id, { x, y });
      }
    }
    last = now;
  };

  return {
    object,
    update(state, alpha, seconds) {
      const show = state.wave.rollers !== undefined;
      object.visible = show;
      if (!show) {
        prints = [];
        return;
      }
      tools ??= make();
      const { context, shade, print: pressed, light, texture } = tools;
      const balls = state.enemies.filter((enemy): enemy is RollBall => enemy.kind === "rollball");
      const beetles = state.enemies.filter((enemy): enemy is Roller => enemy.kind === "roller");
      for (const print of prints) print.age += seconds;
      prints = prints.filter(({ age }) => age < TRACK_SECONDS);
      addPrints(balls);
      context.globalAlpha = 1;
      context.clearRect(0, 0, WIDE, HIGH);
      for (const { x, y, radius, age } of prints) {
        const strong = 0.2 * (1 - age / TRACK_SECONDS);
        put(context, pressed, { x, y }, [radius * 2, radius * 2], strong);
      }
      for (const beetle of beetles) {
        put(context, light, between(beetle, alpha), [ROLLER.radius * 7, ROLLER.radius * 7], 0.22);
      }
      for (const ball of balls) {
        const { radius } = rollBodyOf(ball.size);
        const at = between(ball, alpha);
        // The moon is at the top left: the shade falls to the bottom right.
        put(
          context,
          shade,
          { x: at.x + radius * 0.22, y: at.y - radius * 0.3 },
          [radius * 2.9, radius * 2.9],
          0.85,
        );
      }
      texture.needsUpdate = true;
    },
    reset() {
      prints = [];
      last = new Map();
    },
    dispose() {
      plane.dispose();
      material.map?.dispose();
      material.dispose();
    },
  };
}
