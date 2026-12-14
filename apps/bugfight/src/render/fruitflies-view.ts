import {
  CanvasTexture,
  DynamicDrawUsage,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  PlaneGeometry,
  ShaderMaterial,
  SRGBColorSpace,
  Vector3,
} from "three";
import { FRUIT_FLY } from "../content/flies.ts";
import { FRUIT_FLY_COLORS } from "../models/fruitfly.ts";
import type { SimEvent } from "../sim/events.ts";
import { TICK_SECONDS, TICKS_PER_SECOND } from "../sim/field.ts";
import { swarmOf } from "../sim/fly-swarms.ts";
import type { FlySwarm, GameState } from "../sim/state.ts";
import { between } from "./between.ts";

/**
 * The picture of the clouds of fruit flies: all flies in one mesh (one draw call). A fly is a small painted picture with
 * three positions of the wings, in the colors of `models/fruitfly.ts`. A cloud that warns blinks and glows in the pink
 * of all that hurts; a frightened one trembles and is pale.
 */
export type FruitfliesView = {
  object: InstancedMesh;
  update: (state: GameState, alpha: number, seconds: number, events: SimEvent[]) => void;
  /** Removes all dying flies. For a new game. */
  reset: () => void;
  dispose: () => void;
};

/** The picture shows at most this many flies, with the dying ones. */
const MOST = 400;
/** Half the side of the square of one fly, in field units. The fly fills about two thirds of it. */
const SIZE = 25;
/** In front of the figures of the other enemies, behind the shots. */
const DEPTH = 160;
/** One picture of the sheet is this wide and high, in pixels. */
const TILE = 128;
/** The positions of the wings: how far they are open (radians from the body). */
const WINGS = [0.75, 1.25, 1.7];
const OUTLINE = "#2a120c";
/** The wings beat this many pictures per second. */
const BEATS = 34;
/** A dead fly spins away for this time. */
const DEATH_SECONDS = 0.42;

const VERTEX = `
  attribute vec3 fly;
  varying vec2 vPlace;
  varying vec3 vFly;
  void main() {
    vPlace = position.xy;
    vFly = fly;
    gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
  }
`;

// `fly`: the picture of the wings, the danger (0 to 1: a pink glow around the fly), the flash (0 to 1: white).
const FRAGMENT = `
  uniform sampler2D sheet;
  varying vec2 vPlace;
  varying vec3 vFly;
  void main() {
    vec2 uv = vec2((vFly.x + vPlace.x * 0.5 + 0.5) / ${WINGS.length.toFixed(1)}, vPlace.y * 0.5 + 0.5);
    vec4 paint = texture2D(sheet, uv);
    vec3 body = mix(paint.rgb, vec3(1.0, 0.93, 0.86), vFly.z * 0.85);
    float glow = vFly.y * 0.8 * pow(max(1.0 - length(vPlace), 0.0), 1.6);
    float alpha = paint.a + glow * (1.0 - paint.a);
    if (alpha < 0.01) discard;
    vec3 pink = vec3(1.25, 0.06, 0.33);
    gl_FragColor = vec4(mix(pink, body, paint.a / max(alpha, 0.001)), alpha);
    #include <colorspace_fragment>
  }
`;

/** Paints one fly from above, its head up, in a square from -32 to 32. `open`: the position of its wings. */
function paintFly(context: CanvasRenderingContext2D, open: number): void {
  const { body, back, band, eye, leg, wing, vein } = FRUIT_FLY_COLORS;
  const oval = (x: number, y: number, rx: number, ry: number, turn = 0) => {
    context.beginPath();
    context.ellipse(x, y, rx, ry, turn, 0, 2 * Math.PI);
  };
  const inked = (fill: string, width = 3.4) => {
    context.strokeStyle = OUTLINE;
    context.lineWidth = width;
    context.stroke();
    context.fillStyle = fill;
    context.fill();
  };
  context.lineCap = "round";
  context.lineJoin = "round";
  // Six legs, with knees.
  for (const side of [-1, 1]) {
    for (const [fromY, kneeX, kneeY, footX, footY] of [
      [-5, 9, -11, 11, -17],
      [-1, 12, 1, 16, 5],
      [3, 10, 9, 13, 17],
    ] as const) {
      for (const [color, width] of [
        [OUTLINE, 3.2],
        [leg, 1.5],
      ] as const) {
        context.beginPath();
        context.moveTo(side * 3, fromY);
        context.lineTo(side * kneeX, kneeY);
        context.lineTo(side * footX, footY);
        context.strokeStyle = color;
        context.lineWidth = width;
        context.stroke();
      }
    }
  }
  // The back part with its bands.
  oval(0, 9, 7.6, 11);
  inked(back);
  context.save();
  oval(0, 9, 7.6, 11);
  context.clip();
  context.fillStyle = band;
  for (const y of [5, 10, 15]) context.fillRect(-9, y, 18, 2.4);
  context.restore();
  // The front part and the head.
  oval(0, -4, 7.4, 7.6);
  inked(body);
  oval(0, -13.5, 6, 4.6);
  inked(body);
  // The large red eyes.
  for (const side of [-1, 1]) {
    oval(side * 5, -14, 4.1, 5, side * 0.25);
    inked(eye, 2.6);
    oval(side * 4.4, -16, 1.3, 1.5);
    context.fillStyle = "#ffe1d2";
    context.fill();
  }
  // A light on the back.
  oval(-2.2, -6, 2, 2.8, 0.4);
  context.fillStyle = "rgba(255, 238, 200, 0.75)";
  context.fill();
  // The two wings lie over the body.
  for (const side of [-1, 1]) {
    context.save();
    context.translate(side * 4, -4);
    context.rotate(-side * open);
    oval(side * 1.5, 12, 5, 13);
    context.globalAlpha = 0.72;
    context.fillStyle = wing;
    context.fill();
    context.globalAlpha = 0.95;
    context.strokeStyle = OUTLINE;
    context.lineWidth = 1.6;
    context.stroke();
    context.beginPath();
    context.moveTo(side * 1, 2);
    context.lineTo(side * 3, 21);
    context.strokeStyle = vein;
    context.lineWidth = 1.1;
    context.stroke();
    context.restore();
  }
}

/** The sheet with one picture for each position of the wings. */
function paintSheet(): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = TILE * WINGS.length;
  canvas.height = TILE;
  const context = canvas.getContext("2d");
  if (context === null) throw new Error("The browser has no 2D canvas.");
  WINGS.forEach((open, index) => {
    context.save();
    context.translate(TILE * (index + 0.5), TILE / 2);
    context.scale(TILE / 64, TILE / 64);
    paintFly(context, open);
    context.restore();
  });
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

/** The danger that a cloud shows: it blinks in its warning and glows in its attack. */
export function dangerOf(swarm: FlySwarm | undefined): { glow: number; flash: number } {
  if (swarm === undefined || swarm.phase === "resting") return { glow: 0, flash: 0 };
  const seconds = swarm.ticks * TICK_SECONDS;
  switch (swarm.phase) {
    case "gathering":
      return { glow: Math.min(seconds * 0.45, 0.35), flash: 0 };
    case "warning": {
      const blink = Math.max(Math.sin(seconds * 2 * Math.PI * 5), 0);
      return { glow: 0.5 + 0.5 * blink, flash: blink };
    }
    case "striking":
      return { glow: 0.85, flash: 0 };
  }
}

/** A fly that died: it spins away from its place. */
type Dying = { x: number; y: number; seconds: number; way: number; turn: number };

export function createFruitfliesView(): FruitfliesView {
  // A square from -1 to 1. Its size and turn are in the matrix of each fly.
  const geometry = new PlaneGeometry(2, 2);
  const flyData = new InstancedBufferAttribute(new Float32Array(MOST * 3), 3);
  flyData.setUsage(DynamicDrawUsage);
  geometry.setAttribute("fly", flyData);
  const sheet = paintSheet();
  const material = new ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    transparent: true,
    depthWrite: false,
    uniforms: { sheet: { value: sheet } },
  });
  const object = new InstancedMesh(geometry, material, MOST);
  object.name = "fruitflies";
  object.instanceMatrix.setUsage(DynamicDrawUsage);
  object.position.z = DEPTH;
  object.frustumCulled = false;
  // With no fly, it draws one of size 0: the graphics card gets ready before the first cloud comes, not in the fight.
  object.setMatrixAt(0, new Matrix4().makeScale(0, 0, 0));
  object.count = 1;

  const matrix = new Matrix4();
  const size = new Vector3(1, 1, 1);
  let time = 0;
  let count = 0;
  let dying: Dying[] = [];
  const show = (
    x: number,
    y: number,
    angle: number,
    wide: number,
    long: number,
    look: { wings: number; glow: number; flash: number },
  ) => {
    if (count >= MOST) return;
    matrix.makeRotationZ(angle);
    matrix.scale(size.set(SIZE * wide, SIZE * long, 1));
    matrix.setPosition(x, y, 0);
    object.setMatrixAt(count, matrix);
    flyData.setXYZ(count, look.wings, look.glow, look.flash);
    count += 1;
  };

  return {
    object,
    update(state, alpha, seconds, events) {
      time += seconds;
      count = 0;
      for (const event of events) {
        if (event.type !== "enemy-died" || event.kind !== "fruitfly") continue;
        const { x, y, id } = event;
        dying.push({ x, y, seconds: 0, way: id * 2.4, turn: id % 2 === 0 ? 1 : -1 });
      }
      dying = dying.filter((fly) => fly.seconds < DEATH_SECONDS);
      for (const fly of dying) {
        fly.seconds += seconds;
        const part = Math.min(fly.seconds / DEATH_SECONDS, 1);
        const far = 46 * (1 - (1 - part) ** 2);
        const grown = (1 + 0.5 * Math.sin(Math.PI * Math.min(part * 3, 1))) * (1 - part ** 3);
        show(
          fly.x + Math.cos(fly.way) * far,
          fly.y + Math.sin(fly.way) * far - 30 * part * part,
          fly.turn * fly.seconds * 20,
          grown,
          grown,
          { wings: 2, glow: 0, flash: 1 - Math.min(part * 4, 1) },
        );
      }
      const looks = new Map(
        state.attacks.fruitfly.swarms.map((swarm) => [swarm.number, dangerOf(swarm)]),
      );
      for (const enemy of state.enemies) {
        if (enemy.kind !== "fruitfly" || enemy.state === "waiting") continue;
        const at = between(enemy, alpha);
        const look = looks.get(enemy.swarm) ?? { glow: 0, flash: 0 };
        const frightened = swarmOf(state, enemy.swarm)?.frightened === true;
        // Squash and stretch: a fast fly is long and thin.
        const speed = Math.hypot(enemy.x - enemy.prevX, enemy.y - enemy.prevY) * TICKS_PER_SECOND;
        const stretch = Math.min(speed / FRUIT_FLY.speed, 1) * 0.35;
        const shake = frightened ? Math.sin(time * 60 + enemy.id) * 0.35 : 0;
        const angle = Math.atan2(enemy.aimY, enemy.aimX) - Math.PI / 2 + shake;
        const wings = Math.floor(time * BEATS + enemy.phase * 8) % WINGS.length;
        show(at.x, at.y, angle, 1 - stretch * 0.5, 1 + stretch, { wings, ...look });
      }
      if (count === 0) show(0, 0, 0, 0, 0, { wings: 0, glow: 0, flash: 0 });
      object.count = count;
      object.instanceMatrix.needsUpdate = true;
      flyData.needsUpdate = true;
    },
    reset() {
      dying = [];
    },
    dispose() {
      geometry.dispose();
      material.dispose();
      sheet.dispose();
      object.dispose();
    },
  };
}
