import {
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
import { lightRadius } from "../sim/lamps.ts";
import type { GameState, Lamp } from "../sim/state.ts";
import { between } from "./between.ts";
import { textureOf } from "./canvas-of.ts";
import { LAMP_PICTURE, paintLamp } from "./lamp-painter.ts";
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
/** The lamps hang over the figures (at 0) and under the shots. */
const LAMP_DEPTH = 130;

/** The dark of the cellar is blue, and the light of each kind of lamp has its own warm color. */
const NIGHT = new Color("#1b2a55");
export const LIGHTS: Record<LampKind, Color> = {
  bulb: new Color("#ffd58a"),
  candle: new Color("#ffb765"),
  stove: new Color("#ff8a45"),
};
/** How much brighter the floor is under a lamp, as a part of its own light: in the middle of a pool, and in a flare. */
export const WARM = { calm: 3, flare: 4.2 };

const VERTEX = `
  varying vec2 at;
  void main() {
    at = position.xy;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

// Each lamp is (x, y, radius, warmth). The edge of a pool wobbles a little: no hard, perfect circle. The blending
// multiplies the floor with `gl_FragColor.rgb + gl_FragColor.a`: the light shows the stones, it does not cover them.
const FRAGMENT = `
  uniform vec4 lamps[${String(MOST_LAMPS)}];
  uniform vec3 night;
  uniform vec3 warm;
  uniform float dark;
  varying vec2 at;
  void main() {
    float light = 0.0;
    float warmth = 0.0;
    for (int i = 0; i < ${String(MOST_LAMPS)}; i++) {
      vec4 lamp = lamps[i];
      if (lamp.z <= 0.0) continue;
      vec2 way = at - lamp.xy;
      float angle = atan(way.y, way.x);
      float wobble = 1.0 + 0.025 * sin(angle * 3.0 + lamp.x) + 0.018 * sin(angle * 5.0 + lamp.x * 2.0);
      float part = length(way) / (lamp.z * wobble);
      light = 1.0 - (1.0 - light) * smoothstep(0.3, 1.1, part);
      float near = 1.0 - smoothstep(0.0, 1.05, part);
      warmth += lamp.w * near;
    }
    float cover = dark * (1.0 - light);
    gl_FragColor = vec4(night * cover * 0.5 + warm * warmth, 1.0 - cover);
  }
`;

/** The flicker of a lamp (a factor near 1): a flame flickers more than a bulb. */
export function flicker(kind: LampKind, id: number, time: number): number {
  const strength = kind === "bulb" ? 0.008 : 0.028;
  const wave = Math.sin(time * 7.3 + id * 2.1) + 0.6 * Math.sin(time * 12.7 + id * 4.7);
  return 1 + strength * wave;
}

export function createDarkView(): DarkView {
  const object = new Group();
  object.name = "dark";
  const lamps = new Group();
  lamps.name = "lamps";
  const pools = Array.from({ length: MOST_LAMPS }, () => new Vector4());
  const dark = { value: 0 };
  const warm = { value: new Color() };
  const material = new ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    uniforms: { lamps: { value: pools }, night: { value: NIGHT }, warm, dark },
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
  let time = 0;

  /** How bright the lamp itself is: it glows in its flare, and it is weak in its rest. */
  const brightness = (lamp: Lamp) => {
    if (lamp.flareTicks > 0) return 1.4;
    return (
      0.55 + 0.5 * ((lightRadius(lamp) - LAMPS.restRadius) / (LAMPS.radius - LAMPS.restRadius))
    );
  };

  return {
    object,
    lamps,
    update(state, alpha, seconds) {
      time += seconds;
      const plan = state.wave.lamps;
      cover.visible = plan !== undefined;
      dark.value = plan?.dark ?? 0;
      if (plan !== undefined) warm.value.copy(LIGHTS[plan.kind]);
      pools.forEach((pool, index) => {
        const lamp = plan === undefined ? undefined : state.lamps[index];
        const thing = things[index];
        if (thing !== undefined) thing.visible = lamp !== undefined;
        if (lamp === undefined || plan === undefined || thing === undefined) {
          pool.set(0, 0, 0, 0);
          return;
        }
        const { x, y } = between(lamp, alpha);
        const flaring = lamp.flareTicks > 0;
        const beat = flicker(plan.kind, lamp.id, time);
        pool.set(x, y, lightRadius(lamp) * beat, (flaring ? WARM.flare : WARM.calm) * beat);
        thing.position.x = x;
        thing.position.y = y;
        thing.scale.setScalar(flaring ? 1.08 * beat : 1);
        thing.material.map = pictures.get(plan.kind) ?? null;
        thing.material.color.setScalar(brightness(lamp));
      });
    },
    dispose() {
      cover.geometry.dispose();
      material.dispose();
      geometry.dispose();
      for (const thing of things) thing.material.dispose();
      for (const map of pictures.values()) map.dispose();
    },
  };
}
