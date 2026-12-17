import {
  BufferGeometry,
  CircleGeometry,
  DoubleSide,
  DynamicDrawUsage,
  Float32BufferAttribute,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  type Material,
} from "three";
import { DIVING_BEETLE, WATER_SCORPION } from "../content/ambush.ts";
import type { Point } from "../sim/enemy-helpers.ts";
import type { SimEvent } from "../sim/events.ts";
import type { Divingbeetle, GameState, Waterscorpion } from "../sim/state.ts";
import {
  beetleBubbles,
  beetleShadow,
  breathRing,
  scorpionBubbles,
  strikeCone,
  warningRing,
  type Bubble,
} from "./ambush-marks.ts";
import { between } from "./between.ts";
import { canvasOf, textureOf } from "./canvas-of.ts";
import { fill, glow, stroke, traceOval } from "./paint-canvas.ts";
import { createWaterView, waterRing } from "./water-view.ts";
import { ONE_PASS } from "./stage.ts";

/**
 * The marks of the hunters from under the water (chapter 4): the bubbles and the closing ring where a diving beetle comes
 * up, the wake of its shade, its shadow while it is in the air, the light blue ring while it breathes (the weak moment),
 * the bubbles at the tube of a sleeping water scorpion, and the cone of its strike. Hot pink is danger, as for all enemies.
 */
export type AmbushView = {
  object: Group;
  update: (state: GameState, alpha: number, seconds: number) => void;
  reset: () => void;
  dispose: () => void;
};

/** The color of all enemy shots (see `drops-view.ts`), and the light blue of a weak moment. */
const HOT_PINK = "#ff2e88";
const LIGHT_BLUE = "#8fe6ff";
/** The front legs of a water scorpion cut the water. */
const SLASH = "#fff4e6";

const MOST_BUBBLES = 160;
/** Over the shades and the leaves, under the figures on the water. */
const UNDER = -8;
/** Over the figures. */
const OVER = 45;
/** A shade makes a small ring on the water with each stroke of its oars. */
const WAKE_SIZE = 0.5;
/** The number of steps of a curved edge. */
const STEPS = 20;

/** A flat shape: its corners, three for each triangle, and how clear it is at each corner (0 to 1). */
export type SoftShape = { corners: number[]; clear: number[] };

/** A strip between two lines. `clear` is how clear it is on its way from 0 to 1. */
function strip(
  inner: (part: number) => Point,
  outer: (part: number) => Point,
  clear: (part: number) => { inner: number; outer: number },
): SoftShape {
  const shape: SoftShape = { corners: [], clear: [] };
  const add = (point: Point, light: number) => {
    shape.corners.push(point.x, point.y, 0);
    shape.clear.push(light);
  };
  for (let step = 0; step < STEPS; step++) {
    const [one, two] = [step / STEPS, (step + 1) / STEPS];
    add(inner(one), clear(one).inner);
    add(outer(one), clear(one).outer);
    add(outer(two), clear(two).outer);
    add(inner(one), clear(one).inner);
    add(outer(two), clear(two).outer);
    add(inner(two), clear(two).inner);
  }
  return shape;
}

/** The point of a fan with its tip at (0, 0) along +x: `part` goes from its one side (0) to the other one (1). */
const onFan = (halfAngle: number, part: number, far: number): Point => {
  const angle = halfAngle * (part * 2 - 1);
  return { x: Math.cos(angle) * far, y: Math.sin(angle) * far };
};

/** The warning: a fan, clear at the scorpion and at its sides, full at its far edge. The length is 1. */
export function fanShape(halfAngle: number): SoftShape {
  return strip(
    (part) => onFan(halfAngle, part, 0.1),
    (part) => onFan(halfAngle, part, 1),
    (part) => ({ inner: 0, outer: 0.35 + 0.65 * Math.sin(part * Math.PI) }),
  );
}

/** Its far edge: a stroke of a brush, thick in its middle and thin at its ends. */
export function edgeShape(halfAngle: number): SoftShape {
  const half = (part: number) => 0.035 * Math.sin(part * Math.PI) ** 0.6;
  return strip(
    (part) => onFan(halfAngle, part, 1 - half(part) + 0.01 * Math.sin(part * 17)),
    (part) => onFan(halfAngle, part, 1 + half(part) + 0.01 * Math.sin(part * 23)),
    () => ({ inner: 1, outer: 1 }),
  );
}

/** The strike of one front leg: a sickle from the scorpion out to the side and to the tip of the fan. `side`: 1 or -1. */
export function sickleShape(halfAngle: number, side: 1 | -1): SoftShape {
  const line = (bulge: number) => (part: number) => ({
    x: 0.12 + 0.9 * part,
    y: side * Math.sin(part ** 1.25 * Math.PI) * Math.sin(halfAngle) * bulge,
  });
  return strip(line(0.55), line(1), (part) => ({ inner: 0, outer: part ** 0.7 }));
}

function flatShape(points: number[]): BufferGeometry {
  const shape = new BufferGeometry();
  shape.setAttribute("position", new Float32BufferAttribute(points, 3));
  return shape;
}

/** A shape with a soft side: the color of each corner has its own part of the light. */
function softGeometry({ corners, clear }: SoftShape): BufferGeometry {
  const shape = flatShape(corners);
  const colors = clear.flatMap((light) => [1, 1, 1, light]);
  shape.setAttribute("color", new Float32BufferAttribute(colors, 4));
  return shape;
}

/** A bubble of air at the surface: a thin light rim, a clear middle and a glint. */
function bubblePicture(): HTMLCanvasElement {
  return canvasOf(2.3, 2.3, 28, (context) => {
    const middle = { x: 0, y: 0 };
    fill(
      context,
      glow(context, middle, 0, 1, [
        "rgba(190, 235, 240, 0.12)",
        "rgba(190, 235, 240, 0.25)",
        "rgba(225, 250, 252, 0.75)",
      ]),
      () => {
        traceOval(context, middle, 0.95, 0.95, 0, 0);
      },
    );
    stroke(context, "rgba(18, 52, 60, 0.75)", 0.1, () => {
      traceOval(context, middle, 1.02, 1.02, 0, 0);
    });
    fill(context, "#ffffff", () => {
      traceOval(context, { x: -0.36, y: -0.4 }, 0.27, 0.17, -0.7, 0);
    });
  });
}

type FlatMesh = Mesh<BufferGeometry, MeshBasicMaterial>;

/** Copies of one thing for each enemy that needs it: the list grows when more are needed. */
function createPool(object: Group, create: () => FlatMesh) {
  const things: FlatMesh[] = [];
  let used = 0;
  return {
    start() {
      used = 0;
      for (const thing of things) thing.visible = false;
    },
    take(): FlatMesh {
      let thing = things[used];
      if (thing === undefined) {
        thing = create();
        things.push(thing);
        object.add(thing);
      }
      thing.visible = true;
      used += 1;
      return thing;
    },
    things,
  };
}

export function createAmbushView(): AmbushView {
  const object = new Group();
  object.name = "ambush";
  const bubbleMap = textureOf(bubblePicture());
  const shapes = {
    bubble: new PlaneGeometry(2.3, 2.3),
    disc: new CircleGeometry(1, 40),
    ring: flatShape(waterRing(1.3)),
    fan: softGeometry(fanShape(WATER_SCORPION.halfAngle)),
    edge: softGeometry(edgeShape(WATER_SCORPION.halfAngle)),
    sickle: softGeometry(sickleShape(WATER_SCORPION.halfAngle, 1)),
    otherSickle: softGeometry(sickleShape(WATER_SCORPION.halfAngle, -1)),
  };
  const pool = (shape: BufferGeometry, color: string, z: number) =>
    createPool(object, () => {
      const material = new MeshBasicMaterial({
        color,
        transparent: true,
        depthWrite: false,
        side: DoubleSide,
        ...ONE_PASS,
        vertexColors: shape.hasAttribute("color"),
      });
      const mesh = new Mesh(shape, material);
      mesh.position.z = z;
      return mesh;
    });
  const shadows = pool(shapes.disc, "#04161a", UNDER - 2);
  const warnings = pool(shapes.ring, HOT_PINK, UNDER);
  const breaths = pool(shapes.ring, LIGHT_BLUE, OVER);
  const fans = pool(shapes.fan, HOT_PINK, UNDER);
  const edges = pool(shapes.edge, HOT_PINK, UNDER + 1);
  const sickles = [pool(shapes.sickle, SLASH, OVER), pool(shapes.otherSickle, SLASH, OVER)];
  const pools = [shadows, warnings, breaths, fans, edges, ...sickles];

  const bubbleMaterial = new MeshBasicMaterial({
    map: bubbleMap,
    transparent: true,
    depthWrite: false,
  });
  const bubbles = new InstancedMesh(shapes.bubble, bubbleMaterial, MOST_BUBBLES);
  bubbles.instanceMatrix.setUsage(DynamicDrawUsage);
  bubbles.frustumCulled = false;
  bubbles.count = 0;
  bubbles.position.z = UNDER + 2;
  object.add(bubbles);

  // The wake of the shades has its own small rings: they are too many for a sound each.
  const wakes = createWaterView();
  object.add(wakes.object);
  let sinceWake = 0;
  /** True after the first picture: it has one mark of each kind with no size, so that its shader is ready before a wave. */
  let ready = false;
  let time = 0;
  const matrix = new Matrix4();

  const showBeetle = (beetle: Divingbeetle, at: Point) => {
    const shadow = beetleShadow(beetle);
    if (shadow !== null) {
      const mesh = shadows.take();
      mesh.position.set(at.x + shadow.down * 0.35, at.y - shadow.down, UNDER - 2);
      mesh.scale.set(shadow.size, shadow.size * 0.9, 1);
      mesh.material.opacity = shadow.dark;
    }
    const warning = warningRing(beetle);
    if (warning !== null) {
      // Two rings, the one in the other: thick enough to see on the dark water.
      for (const [grow, turn] of [
        [1, 1.4],
        [0.82, -2],
      ] as const) {
        const mesh = warnings.take();
        mesh.position.set(at.x, at.y, UNDER);
        mesh.scale.setScalar(warning.radius * grow);
        mesh.rotation.z = time * turn;
        mesh.material.opacity = warning.clear * (grow === 1 ? 1 : 0.6);
      }
    }
    const breath = breathRing(beetle);
    if (breath !== null) {
      const mesh = breaths.take();
      mesh.position.set(at.x, at.y, OVER);
      mesh.scale.setScalar(breath.radius * (1 + 0.04 * Math.sin(time * 9)));
      mesh.rotation.z = time * 0.8;
      mesh.material.opacity = 0.9 * breath.clear;
    }
  };

  const showScorpion = (scorpion: Waterscorpion, at: Point) => {
    const cone = strikeCone(scorpion);
    if (cone === null) return;
    const angle = Math.atan2(scorpion.aimY, scorpion.aimX);
    const place = (mesh: FlatMesh, size: number, clear: number) => {
      mesh.position.x = at.x;
      mesh.position.y = at.y;
      mesh.rotation.z = angle;
      mesh.scale.setScalar(size * WATER_SCORPION.reach);
      mesh.material.opacity = clear;
    };
    if (cone.slash > 0) {
      for (const one of sickles) place(one.take(), 1.05, cone.slash);
      return;
    }
    // The cone fills from the scorpion to its edge: when it is full, the legs shoot out.
    place(edges.take(), 1, 0.45 + 0.55 * cone.warn);
    place(fans.take(), 0.2 + 0.8 * cone.warn, 0.4 + 0.35 * cone.warn);
  };

  return {
    object,
    update(state, alpha, seconds) {
      time += seconds;
      sinceWake += seconds;
      for (const one of pools) one.start();
      const shown: Bubble[] = [];
      if (!ready) {
        ready = true;
        for (const one of pools) one.take().scale.setScalar(0);
        shown.push({ x: 0, y: 0, size: 0 });
      }
      const wake: SimEvent[] = [];
      const strokes = sinceWake >= DIVING_BEETLE.strokeSeconds;
      if (strokes) sinceWake = 0;
      for (const enemy of state.enemies) {
        if (enemy.state === "waiting") continue;
        if (enemy.kind === "divingbeetle") {
          const at = between(enemy, alpha);
          showBeetle(enemy, at);
          shown.push(...beetleBubbles(enemy, at, time));
          if (strokes && enemy.depth > 0.5)
            wake.push({ type: "water-ring", x: at.x, y: at.y, size: WAKE_SIZE });
        } else if (enemy.kind === "waterscorpion") {
          const at = between(enemy, alpha);
          showScorpion(enemy, at);
          shown.push(...scorpionBubbles(enemy, at, time));
        }
      }
      wakes.update(seconds, wake);
      const count = Math.min(shown.length, MOST_BUBBLES);
      shown.slice(0, count).forEach(({ x, y, size }, index) => {
        matrix.makeScale(size, size, 1).setPosition(x, y, 0);
        bubbles.setMatrixAt(index, matrix);
      });
      bubbles.count = count;
      bubbles.instanceMatrix.needsUpdate = true;
    },
    reset() {
      wakes.reset();
      for (const one of pools) one.start();
      bubbles.count = 0;
      sinceWake = 0;
    },
    dispose() {
      const materials: Material[] = pools.flatMap(({ things }) =>
        things.map(({ material }) => material),
      );
      for (const material of materials) material.dispose();
      for (const shape of Object.values(shapes)) shape.dispose();
      bubbles.dispose();
      bubbleMaterial.dispose();
      bubbleMap.dispose();
      wakes.dispose();
    },
  };
}
