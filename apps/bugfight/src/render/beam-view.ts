import {
  AdditiveBlending,
  Color,
  Group,
  Mesh,
  PlaneGeometry,
  ShaderMaterial,
  Sprite,
  SpriteMaterial,
} from "three";
import type { Beam } from "../sim/state.ts";
import { createGlowTexture } from "./glow-texture.ts";
import { GLOW, LAYER } from "./stage.ts";

/** The picture of the beam of the "Brennglas": the beam of light, the glow on the lens and the hot spot. */
export type BeamView = {
  object: Group;
  /** Shows the beam of the sim. `null` shows nothing. */
  update: (beam: Beam | null, seconds: number) => void;
  dispose: () => void;
};

/**
 * The picture of the beam is wider than its hit area: the glow at its edges. A new beam is a thin line. While it
 * stays on one enemy, it gets wider with the focus. A higher level makes the hit area and thus the picture wider too.
 */
const GLOW_WIDTH_COOL = 2;
const GLOW_WIDTH_HOT = 4.5;
/** The size of the glow on the lens and of the hot spot (cool and at full focus), in field units. */
const LENS_GLOW = 26;
const SPOT_COOL = 24;
const SPOT_HOT = 64;
/** The colors of the hot spot: orange while it is cool, white-hot at full focus. */
const SPOT_COOL_COLOR = new Color("#ff8a2a").multiplyScalar(GLOW);
const SPOT_HOT_COLOR = new Color("#fff6d8").multiplyScalar(GLOW * 1.4);

const VERTEX = `
  varying vec2 vPlace;
  void main() {
    vPlace = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

// The beam is a long square. Across it: a thin white-hot core and a wide orange glow. Along it: waves of heat that
// run up, so that the light shimmers. Near the lens, the beam is a little thinner: the light comes together there.
// The colors are brighter than white: the glow effect of the stage makes them shine.
const FRAGMENT = `
  uniform float time;
  uniform float focus;
  uniform float length;
  uniform vec3 core;
  uniform vec3 edge;
  varying vec2 vPlace;
  void main() {
    float across = abs(vPlace.x - 0.5) * 2.0;
    float along = vPlace.y * length;
    float shimmer = 0.82 + 0.18 * sin(along * 0.09 - time * 26.0) * sin(along * 0.023 + time * 7.0);
    float start = smoothstep(0.0, 40.0, along);
    float coreWidth = mix(0.16, 0.2, focus) * mix(0.5, 1.0, start);
    float bright = exp(-pow(across / coreWidth, 2.0));
    float glow = exp(-pow(across / 0.42, 2.0)) * 0.55;
    vec3 color = core * bright + edge * glow * shimmer;
    float alpha = clamp(bright + glow * shimmer, 0.0, 1.0);
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(color, alpha);
    #include <colorspace_fragment>
  }
`;

export function createBeamView(): BeamView {
  const object = new Group();
  object.name = "beam";
  // The beam is over the enemies and their shots, under Seven: it starts at his lens.
  object.position.z = LAYER.particles - 10;

  const uniforms = {
    time: { value: 0 },
    focus: { value: 0 },
    length: { value: 1 },
    core: { value: new Color("#fffbe6").multiplyScalar(GLOW) },
    edge: { value: new Color("#ff9a2a").multiplyScalar(GLOW * 0.7) },
  };
  const geometry = new PlaneGeometry(1, 1);
  const material = new ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  });
  const ray = new Mesh(geometry, material);
  ray.name = "beam-ray";

  const texture = createGlowTexture();
  const glowMaterial = (color: Color) =>
    new SpriteMaterial({
      map: texture,
      color,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
    });
  const lens = new Sprite(glowMaterial(new Color("#fff2c0").multiplyScalar(GLOW)));
  lens.name = "beam-lens";
  lens.scale.setScalar(LENS_GLOW);
  const spot = new Sprite(glowMaterial(SPOT_COOL_COLOR.clone()));
  spot.name = "beam-spot";
  object.add(ray, lens, spot);
  object.visible = false;

  let time = 0;
  return {
    object,
    update(beam, seconds) {
      time += seconds;
      object.visible = beam !== null;
      if (beam === null) return;
      const length = Math.max(beam.toY - beam.fromY, 1);
      ray.position.set(beam.x, beam.fromY + length / 2, 0);
      const glowWidth = GLOW_WIDTH_COOL + (GLOW_WIDTH_HOT - GLOW_WIDTH_COOL) * beam.focus;
      ray.scale.set(beam.halfWidth * 2 * glowWidth, length, 1);
      uniforms.time.value = time;
      uniforms.focus.value = beam.focus;
      uniforms.length.value = length;
      // The lens flickers a little: the sun in the glass.
      lens.position.set(beam.x, beam.fromY, 1);
      lens.scale.setScalar(LENS_GLOW * (1 + 0.08 * Math.sin(time * 31)));
      // The spot is only on an enemy. It grows and gets white while the focus grows.
      spot.visible = beam.target !== null;
      spot.position.set(beam.x, beam.toY, 2);
      const size = SPOT_COOL + (SPOT_HOT - SPOT_COOL) * beam.focus;
      spot.scale.setScalar(size * (1 + 0.12 * Math.sin(time * 43)));
      spot.material.color.copy(SPOT_COOL_COLOR).lerp(SPOT_HOT_COLOR, beam.focus);
    },
    dispose() {
      geometry.dispose();
      material.dispose();
      texture.dispose();
      lens.material.dispose();
      spot.material.dispose();
    },
  };
}
