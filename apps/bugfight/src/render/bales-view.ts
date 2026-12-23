import { CanvasTexture, Group, NoColorSpace, PlaneGeometry, RepeatWrapping } from "three";
import { baleBody, baleStormOf, lanePart } from "../sim/bales.ts";
import type { SimEvent } from "../sim/events.ts";
import { SIDE_FIELD, SIDE_MIDDLE, TICKS_PER_SECOND, toScreen } from "../sim/field.ts";
import type { GameState } from "../sim/state.ts";
import { paintStraw } from "./bale-painter.ts";
import { createChainNumbers } from "./chain-numbers.ts";
import { TO_LINEAR } from "./glsl.ts";
import { createInstances, MARK_VERTEX } from "./mark-instances.ts";
import { LAYER } from "./stage.ts";

/**
 * The bales of straw of "Rolling Bales" (`sim/bales.ts`), seen from above: a rolling cylinder, whose straw goes round with
 * it. Also the lines of dust in a lane before its bale comes, and the number of the enemies that a bale rolled over. All
 * bales, their shades and the dust are one draw call. The level plays only from the side: the light comes from the top left
 * of the turned screen.
 */
export type BalesView = {
  object: Group;
  update: (state: GameState, alpha: number, seconds: number, events: readonly SimEvent[]) => void;
  reset: () => void;
  dispose: () => void;
};

/** The marks of the shader: `vLook.w`. */
const SHADE = 0;
const DUST = 1;
const BALE = 2;
/** The picture of a bale is this much larger than its body: loose straw stands out of it. */
const ROOM = 1.16;
/** The most marks of one picture: each bale has a shade, and each lane has its dust. */
const MOST = 40;
/** The dust of a lane stays for this time behind the start of its bale. */
const LINGER = 0.5;
/** The place of the light in the turned field: top left on the screen. */
const LIGHT = "vec2(-0.8, -0.6)";

const FRAGMENT = /* glsl */ `
  uniform float time;
  uniform sampler2D straw;
  varying vec2 vUv;
  varying vec4 vLook;
  varying vec2 vSize;
  ${TO_LINEAR}
  float hash(float n) {
    return fract(sin(mod(n, 997.0) * 12.9898) * 43758.5453);
  }
  float noise(vec2 at) {
    vec2 cell = floor(at);
    vec2 part = fract(at);
    part = part * part * (3.0 - 2.0 * part);
    float low = mix(hash(cell.x + cell.y * 57.0), hash(cell.x + 1.0 + cell.y * 57.0), part.x);
    float up = mix(hash(cell.x + (cell.y + 1.0) * 57.0), hash(cell.x + 1.0 + (cell.y + 1.0) * 57.0), part.x);
    return mix(low, up, part.y);
  }
  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    vec3 color;
    float alpha;
    if (vLook.w < 0.5) {
      // The soft shade on the ground.
      vec2 far = max(abs(p) - 0.45, 0.0) / 0.55;
      alpha = 0.62 * (1.0 - smoothstep(0.0, 1.0, length(far)));
      color = vec3(0.012, 0.008, 0.004);
    } else if (vLook.w < 1.5) {
      // Dust in a lane: clouds and blown straws that fly with the wind (x: how far the warning is, y: how clear it is).
      float across = vUv.x * vSize.x;
      float way = vUv.y * vSize.y + time * 1500.0;
      float clouds = noise(vec2(across / 26.0 + vLook.z, way / 210.0)) * 0.6
        + noise(vec2(across / 9.0, way / 90.0 + vLook.z)) * 0.4;
      float column = floor(across / 9.0);
      float own = hash(column + vLook.z);
      float run = fract((way * (0.8 + 0.5 * own)) / 420.0 + own * 7.0);
      float straws = smoothstep(0.62, 0.74, run) * (1.0 - smoothstep(0.86, 0.98, run))
        * step(0.45, own + 0.5 * vLook.x) * smoothstep(0.75, 0.2, abs(fract(across / 9.0) - 0.5) * 2.0);
      // The dust is thickest at the two edges: they show how wide the bale is.
      float edge = exp(-pow((abs(p.x) - 0.88) / 0.1, 2.0));
      float soft = 1.0 - smoothstep(0.86, 1.0, abs(p.x) + 0.1 * (clouds - 0.5));
      alpha = (0.05 + 0.3 * smoothstep(0.35, 0.8, clouds) * (0.4 + 0.6 * vLook.x) + 0.42 * straws
        + (0.18 + 0.3 * vLook.x) * edge * (0.5 + 0.7 * clouds)) * soft * vLook.y * 0.72;
      color = toLinear(mix(vec3(0.72, 0.62, 0.44), vec3(0.9, 0.8, 0.56), straws));
    } else {
      // The bale: the straw is wound around a cylinder that rolls (x: its roll, y: how much it is broken, z: its seed).
      vec2 q = p * ${ROOM.toFixed(2)};
      float long_ = vSize.x / ${ROOM.toFixed(2)} * 0.5;
      float deep = vSize.y / ${ROOM.toFixed(2)} * 0.5;
      float around = (asin(clamp(q.y, -1.0, 1.0)) + vLook.x) / 6.2832;
      // A small bale shows a smaller part of the carpet: its straw is as thick as the one of a big bale.
      vec2 at = vec2(0.5 + q.x * vSize.x / 520.0 + vLook.z, around);
      vec3 paint = texture2D(straw, at).rgb;
      // The outline: a barrel with round ends, and single straws stand out of it, more of them in a broken bale.
      float turned = around * 6.2832 * deep;
      float tuft = noise(vec2(turned / 9.0, vLook.z * 9.0)) * 0.6 + hash(floor(turned / 2.6) + vLook.z) * 0.4;
      float comb = noise(vec2(q.x * long_ / 11.0 + vLook.z * 5.0, vLook.x * 1.6)) * 0.6
        + hash(floor(q.x * long_ / 2.6) + floor(vLook.x * 2.0)) * 0.4;
      float loose = 7.0 + 9.0 * vLook.y;
      float endAt = long_ * (1.0 - 0.09 * pow(abs(q.y), 3.0)) - 5.0 + loose * (tuft - 0.4);
      float sideAt = deep * (1.0 - 0.1 * pow(abs(q.x), 6.0)) - 3.0 + loose * 0.7 * (comb - 0.4);
      alpha = smoothstep(1.2, -1.2, abs(q.x) * long_ - endAt) * smoothstep(1.2, -1.2, abs(q.y) * deep - sideAt);
      // Cracks: the straw comes off in a broken bale, and the dark inside shows.
      float rough = noise(vec2(q.x * long_ / 6.0 + vLook.z * 7.0, turned / 34.0));
      float crack = smoothstep(1.02 - 0.5 * vLook.y, 1.12 - 0.5 * vLook.y, rough);
      paint = mix(paint, vec3(0.2, 0.13, 0.06), crack * 0.85);
      // Soft volume: the light comes from the top left of the screen.
      float high = sqrt(max(1.0 - q.y * q.y, 0.0));
      float ends = smoothstep(0.55, 1.05, abs(q.x));
      vec2 lit = vec2(sign(q.x) * ends * 0.75, q.y);
      float light = 0.12 + 0.86 * pow(high, 1.8) + 0.5 * dot(lit, ${LIGHT}) - 0.18 * ends;
      color = toLinear(paint) * clamp(light, 0.07, 1.3) * mix(vec3(0.86, 0.9, 1.05), vec3(1.1, 1.02, 0.88), high);
    }
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(color, alpha);
    #include <colorspace_fragment>
  }
`;

export function createBalesView(): BalesView {
  const object = new Group();
  object.name = "bales";
  const time = { value: 0 };
  const plane = new PlaneGeometry(1, 1);
  const marks = createInstances(plane, MOST, MARK_VERTEX, FRAGMENT, time);
  const straw = new CanvasTexture(paintStraw(11));
  straw.colorSpace = NoColorSpace;
  straw.wrapS = RepeatWrapping;
  straw.wrapT = RepeatWrapping;
  marks.mesh.material.uniforms.straw = { value: straw };
  marks.mesh.position.z = LAYER.gas + 20;
  const numbers = createChainNumbers();
  // The numbers stand upright on the turned screen.
  numbers.object.rotation.z = Math.PI / 2;
  numbers.object.position.y = SIDE_MIDDLE;
  object.add(marks.mesh, numbers.object);
  /** The lanes whose bale just came: their dust blows away. */
  let old: { x: number; wide: number; seed: number; age: number }[] = [];
  let shown = new Map<number, { x: number; wide: number; seed: number }>();

  const dust = (lane: { x: number; wide: number; seed: number }, part: number, clear: number) => {
    marks.add([lane.x, SIDE_MIDDLE, lane.wide, SIDE_FIELD.height + 40], 0, [
      part,
      clear,
      lane.seed,
      DUST,
    ]);
  };

  return {
    object,
    update(state, alpha, seconds, events) {
      const storm = baleStormOf(state);
      object.visible = storm !== null;
      if (storm === null) return;
      time.value = (time.value + seconds) % 600;
      for (const event of events) {
        if (event.type !== "bale-flattened" || event.chain < 2) continue;
        const at = toScreen(state.field, event);
        numbers.show(event.chain, event.chain, at.x, at.y);
      }
      numbers.update(seconds);

      marks.clear();
      const now = new Map(
        storm.lanes.map((lane) => [
          lane.id,
          { x: lane.x, wide: baleBody(lane.size).wide * 1.04, seed: lane.id % 17 },
        ]),
      );
      for (const [id, lane] of shown) if (!now.has(id)) old.push({ ...lane, age: 0 });
      shown = now;
      for (const lane of old) lane.age += seconds;
      old = old.filter(({ age }) => age < LINGER);
      for (const lane of old) dust(lane, 1, 1 - lane.age / LINGER);
      for (const lane of storm.lanes) {
        const place = now.get(lane.id);
        if (place !== undefined)
          dust(place, lanePart(lane), Math.min((lane.ticks / TICKS_PER_SECOND) * 4, 1));
      }
      const placed = storm.bales.map((bale) => ({
        bale,
        x: bale.prevX + (bale.x - bale.prevX) * alpha,
        y: bale.prevY + (bale.y - bale.prevY) * alpha,
        yaw: bale.prevYaw + (bale.yaw - bale.prevYaw) * alpha,
      }));
      // The shades first: no shade lies on a bale. On the screen, it falls to the bottom right.
      for (const { bale, x, y, yaw } of placed) {
        const { wide, radius } = baleBody(bale.size);
        marks.add([x + 22, y + 16, wide * 1.42, radius * 3], yaw, [0, 0, 0, SHADE]);
      }
      for (const { bale, x, y, yaw } of placed) {
        const { wide, radius, hitPoints } = baleBody(bale.size);
        const turn = bale.prevTurn + (bale.turn - bale.prevTurn) * alpha;
        const broken = Math.min(1 - bale.hitPoints / hitPoints, 1);
        // A stone makes it shiver.
        const jolt = Math.max(1 - bale.hitTicks / (0.12 * TICKS_PER_SECOND), 0);
        const size = ROOM * (1 + 0.035 * jolt);
        marks.add([x, y, wide * size, radius * 2 * size], yaw, [
          turn % (2 * Math.PI),
          broken,
          (bale.id * 0.37) % 1,
          BALE,
        ]);
      }
      marks.done();
    },
    reset() {
      old = [];
      shown = new Map();
      numbers.reset();
    },
    dispose() {
      plane.dispose();
      marks.dispose();
      straw.dispose();
      numbers.dispose();
    },
  };
}
