import {
  AdditiveBlending,
  Color,
  CustomBlending,
  Group,
  Mesh,
  MeshBasicMaterial,
  DstColorFactor,
  PlaneGeometry,
  ShaderMaterial,
  SrcAlphaFactor,
  Vector4,
} from "three";
import { LAMP_KINDS, LAMPS, type LampKind } from "../content/lamps.ts";
import { FIELD } from "../sim/field.ts";
import { darkOf, lightRadius } from "../sim/lamps.ts";
import type { GameState, Lamp } from "../sim/state.ts";
import { between } from "./between.ts";
import { textureOf } from "./canvas-of.ts";
import { HALO_PICTURE, LAMP_PICTURE, paintHalo, paintLamp } from "./lamp-painter.ts";
import { LAYER } from "./stage.ts";

/**
 * The dark of the cellar and its lamps (chapter 5, `sim/lamps.ts`). The dark lies only over the floor, under all marks and
 * figures: it never hides Seven, a shot or a warning. Each lamp gives a warm pool of light in it. The figures of the
 * enemies get darker out of the light themselves (`enemies-view.ts`).
 */
export type DarkView = {
  /** The dark over the floor. */
  object: Group;
  /** The lamps, over the enemies: they hang from the vault. */
  lamps: Group;
  update: (state: GameState, alpha: number, seconds: number) => void;
  dispose: () => void;
};

/** At most so many lamps are in the picture at a time. */
export const MOST_LAMPS = 8;

/** The dark lies over the floor, the haze and the dust, and under the marks (`LAYER.mark`). */
const DARK_DEPTH = LAYER.dust + 15;
/** In a flight, the lamps hang over the figures (at 0) and under the shots. */
const LAMP_DEPTH = 130;
/** In an arena, the lamps stand on the floor: the boss goes over them. */
const ARENA_LAMP_DEPTH = DARK_DEPTH + 5;

/** The dark of the cellar is blue, and the light of each kind of lamp has its own warm color. */
const NIGHT = new Color("#1b2a55");
export const LIGHTS: Record<LampKind, Color> = {
  bulb: new Color("#ffd58a"),
  // More yellow than a real candle: on the blue stone of the vault, orange light looks pink, as an enemy shot.
  candle: new Color("#ffcb74"),
  stove: new Color("#ff9c50"),
  lantern: new Color("#ffbd6c"),
  // The gas light of a miner is nearly white and a little green.
  miner: new Color("#e4ecd6"),
  ship: new Color("#f0eaa4"),
  brazier: new Color("#ffc070"),
  // The big bulb in the hall of the Cockroach King: bright and nearly white.
  hall: new Color("#ffe9bd"),
};
/** How much brighter the floor is under a lamp, as a part of its own light: in the middle of a pool, and in a flare. */
export const WARM = { calm: 2.5, flare: 2.8 };
/** The same for a lamp with a switch: its light fills the whole field, and the floor must not get white. */
const WARM_HALL = 0.75;
/**
 * How bright the picture of a lamp is. It never gets brighter than it is painted: over 1, the glow of the stage (bloom) makes
 * a white spot of it, and the player does not see the lamp any more. The halo around it shows the flare.
 */
const LAMP_LIGHT = { rest: 0.5, calm: 0.84, flare: 1 };
/** How strong the halo is: in the rest, in the calm light, and in a flare. */
const HALO = { rest: 0.05, calm: 0.2, flare: 0.62 };

const VERTEX = `
  varying vec2 at;
  void main() {
    at = position.xy;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

/** How strong the two waves of the edge of a pool are. */
const WOBBLE = { three: 0.025, five: 0.018 };
/** The light of a lamp ends at 1.1 times its radius, and the waves move this edge: so far, squared. */
const POOL_REACH = ((1.1 * (1 + WOBBLE.three + WOBBLE.five)) ** 2).toFixed(4);

/**
 * The waves at the edge of a pool, for its place: `three * sin(3 a + x) + five * sin(5 a + 2 x)` at the angle a. The shader
 * multiplies these with the cosine and the sine of 3 a and 5 a.
 */
export function wavesAt(x: number): [number, number, number, number] {
  return [
    WOBBLE.three * Math.sin(x),
    WOBBLE.three * Math.cos(x),
    WOBBLE.five * Math.sin(2 * x),
    WOBBLE.five * Math.cos(2 * x),
  ];
}

// Each lamp is (x, y, radius, warmth). The edge of a pool wobbles a little: no hard, perfect circle. The blending
// multiplies the floor with `gl_FragColor.rgb + gl_FragColor.a`: the light shows the stones, it does not cover them.
const FRAGMENT = `
  uniform vec4 lamps[${String(MOST_LAMPS)}];
  uniform vec4 waves[${String(MOST_LAMPS)}];
  uniform int count;
  uniform vec3 night;
  uniform vec3 warm;
  uniform float dark;
  varying vec2 at;
  void main() {
    float light = 0.0;
    float warmth = 0.0;
    for (int i = 0; i < count; i++) {
      vec4 lamp = lamps[i];
      vec2 way = at - lamp.xy;
      float far = dot(way, way);
      // Out of the pool, also with the wobble: most pixels are there. A lamp that is off has a radius of 0.
      if (far >= lamp.z * lamp.z * ${POOL_REACH}) continue;
      far = sqrt(far);
      // The direction turned 3 and 5 times (complex numbers) gives the sine of 3 and 5 times its angle, with no atan and
      // no sine. This runs for each pixel of the field.
      vec2 one = way / max(far, 0.001);
      vec2 two = vec2(one.x * one.x - one.y * one.y, 2.0 * one.x * one.y);
      vec2 three = vec2(two.x * one.x - two.y * one.y, two.x * one.y + two.y * one.x);
      vec2 five = vec2(three.x * two.x - three.y * two.y, three.x * two.y + three.y * two.x);
      float wobble = 1.0 + dot(three, waves[i].xy) + dot(five, waves[i].zw);
      float part = far / (lamp.z * wobble);
      light = 1.0 - (1.0 - light) * smoothstep(0.3, 1.1, part);
      float near = 1.0 - smoothstep(0.0, 1.05, part);
      warmth += lamp.w * near;
    }
    float cover = dark * (1.0 - light);
    gl_FragColor = vec4(night * cover * 0.5 + warm * warmth, 1.0 - cover);
  }
`;

/** The lamps with no open flame. */
const STEADY = new Set<LampKind>(["bulb", "ship", "hall"]);

/** The flicker of a lamp (a factor near 1): a flame flickers more than a bulb. */
export function flicker(kind: LampKind, id: number, time: number): number {
  const strength = STEADY.has(kind) ? 0.008 : 0.028;
  const wave = Math.sin(time * 7.3 + id * 2.1) + 0.6 * Math.sin(time * 12.7 + id * 4.7);
  return 1 + strength * wave;
}

export function createDarkView(): DarkView {
  const object = new Group();
  object.name = "dark";
  const lamps = new Group();
  lamps.name = "lamps";
  const pools = Array.from({ length: MOST_LAMPS }, () => new Vector4());
  const waves = Array.from({ length: MOST_LAMPS }, () => new Vector4());
  const count = { value: 0 };
  const dark = { value: 0 };
  const warm = { value: new Color() };
  const material = new ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    uniforms: {
      lamps: { value: pools },
      waves: { value: waves },
      count,
      night: { value: NIGHT },
      warm,
      dark,
    },
    transparent: true,
    depthWrite: false,
    blending: CustomBlending,
    blendSrc: DstColorFactor,
    blendDst: SrcAlphaFactor,
  });
  const cover = new Mesh(new PlaneGeometry(FIELD.width + 80, FIELD.height + 80), material);
  cover.position.z = DARK_DEPTH;
  cover.visible = false;
  object.add(cover);

  const geometry = new PlaneGeometry(LAMP_PICTURE, LAMP_PICTURE);
  const pictures = new Map(
    LAMP_KINDS.map((kind) => {
      const map = textureOf(paintLamp(kind));
      return [kind, map];
    }),
  );
  const things = Array.from({ length: MOST_LAMPS }, () => {
    const mesh = new Mesh(
      geometry,
      new MeshBasicMaterial({ transparent: true, alphaTest: 0.05, depthWrite: false }),
    );
    mesh.position.z = LAMP_DEPTH;
    mesh.visible = false;
    lamps.add(mesh);
    return mesh;
  });
  const ring = textureOf(paintHalo());
  const around = new PlaneGeometry(HALO_PICTURE, HALO_PICTURE);
  const halos = things.map(() => {
    const mesh = new Mesh(
      around,
      new MeshBasicMaterial({
        ...{ map: ring, transparent: true, depthWrite: false },
        blending: AdditiveBlending,
      }),
    );
    mesh.name = "halo";
    mesh.position.z = LAMP_DEPTH - 1;
    mesh.visible = false;
    object.add(mesh);
    return mesh;
  });
  let time = 0;

  /** A value of a lamp now: full in its flare, weak in its rest, and it grows slowly back after it. */
  const strengthOf = (lamp: Lamp, look: { rest: number; calm: number; flare: number }) => {
    const { radius, flareRadius, restRadius } = LAMPS;
    const light = lightRadius(lamp);
    if (light <= radius) {
      return look.rest + (look.calm - look.rest) * ((light - restRadius) / (radius - restRadius));
    }
    return look.calm + (look.flare - look.calm) * ((light - radius) / (flareRadius - radius));
  };

  return {
    object,
    lamps,
    update(state, alpha, seconds) {
      time += seconds;
      const plan = state.wave.lamps;
      cover.visible = plan !== undefined;
      dark.value = darkOf(state);
      if (plan !== undefined) warm.value.copy(LIGHTS[plan.kind]);
      count.value = plan === undefined ? 0 : Math.min(state.lamps.length, MOST_LAMPS);
      pools.forEach((pool, index) => {
        const lamp = plan === undefined ? undefined : state.lamps[index];
        const thing = things[index];
        const halo = halos[index];
        // A lamp with a switch has its own view, with its cord (`roachking-hall-view.ts`): here it gives only its light. The
        // candles on the wheel have their own picture too (`candles-view.ts`).
        const hangs = lamp?.ball === null;
        if (thing !== undefined) thing.visible = hangs && lamp.glow === undefined;
        if (halo !== undefined) halo.visible = hangs && lamp.glow !== 0;
        if (lamp === undefined || plan === undefined || thing === undefined || halo === undefined) {
          pool.set(0, 0, 0, 0);
          return;
        }
        const { x, y } = between(lamp, alpha);
        waves[index]?.set(...wavesAt(x));
        const flaring = lamp.flareTicks > 0;
        const beat = flicker(plan.kind, lamp.id, time);
        if (lamp.ball !== null) {
          pool.set(x, y, lightRadius(lamp) * beat, WARM_HALL * beat);
          return;
        }
        pool.set(x, y, lightRadius(lamp) * beat, (flaring ? WARM.flare : WARM.calm) * beat);
        const depth = plan.places === null ? LAMP_DEPTH : ARENA_LAMP_DEPTH;
        thing.position.set(x, y, depth);
        thing.scale.setScalar(flaring ? 1.08 * beat : 1);
        thing.material.map = pictures.get(plan.kind) ?? null;
        thing.material.color.setScalar(strengthOf(lamp, LAMP_LIGHT));
        halo.position.set(x, y, depth - 1);
        halo.scale.setScalar(0.8 + 0.5 * (lightRadius(lamp) / LAMPS.flareRadius));
        halo.material.color.copy(LIGHTS[plan.kind]);
        halo.material.opacity = strengthOf(lamp, HALO) * beat;
      });
    },
    dispose() {
      cover.geometry.dispose();
      material.dispose();
      geometry.dispose();
      for (const thing of things) thing.material.dispose();
      for (const halo of halos) halo.material.dispose();
      around.dispose();
      ring.dispose();
      for (const map of pictures.values()) map.dispose();
    },
  };
}
