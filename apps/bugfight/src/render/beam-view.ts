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
import { MUZZLE_Y } from "../content/tuning.ts";
import type { Beam, Player } from "../sim/state.ts";
import { createGlowTexture } from "./glow-texture.ts";
import { GLOW, LAYER } from "./stage.ts";

/**
 * The picture of the beam of the "Brennglas": the beam of light, the glow on the lens and the hot spot. Also the heat
 * of the lens: the glass glows more and more red while it gets hot, and a full lens pulses.
 */
export type BeamView = {
  object: Group;
  /** Shows the beam of the sim (`null` shows no beam) and the heat of the lens of Seven. */
  update: (beam: Beam | null, player: Player, seconds: number) => void;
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
/** Under this heat, the glass does not glow. Over it, the glow grows to full at full heat. */
const GLOW_FROM_HEAT = 0.35;
/** The glow of the hot glass: dim orange at first, red-hot near full. A full lens pulses in a bright red. */
const WARM_COLOR = new Color("#ff8a2a").multiplyScalar(GLOW * 0.5);
const HOT_COLOR = new Color("#ff3010").multiplyScalar(GLOW * 0.75);
const LOCKED_COLOR = new Color("#ff1a00").multiplyScalar(GLOW * 1.05);
/** The size of the glow of the hot glass: warm and full. */
const HEAT_WARM = 16;
const HEAT_FULL = 40;
/** The pulses of a full lens per second. */
const LOCKED_PULSES = 5;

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

/** The ricochet on a mirror shell: its length, its angle from straight down (radians), and its jumps per second. */
const RICOCHET_LENGTH = 150;
const RICOCHET_ANGLE = 0.75;
const RICOCHET_FLIPS = 7;
/** The glint of the spot on a mirror shell: a cold green white. */
const MIRROR_GLINT = new Color("#d8ffe8").multiplyScalar(GLOW);

export function createBeamView(): BeamView {
  const object = new Group();
  object.name = "beam";
  // The beam is over the enemies and their shots, under Seven: it starts at his lens.
  object.position.z = LAYER.particles - 10;
  const rayParts = new Group();
  rayParts.name = "beam-parts";
  rayParts.visible = false;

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
  // The ricochet on a mirror shell (a rose chafer): a short ray that glances off to the side. It has its own
  // uniforms: its length differs from the length of the beam.
  const bounceUniforms = {
    time: { value: 0 },
    focus: { value: 0 },
    length: { value: 1 },
    core: uniforms.core,
    edge: uniforms.edge,
  };
  const bounceMaterial = new ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    uniforms: bounceUniforms,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  });
  const bounce = new Mesh(geometry, bounceMaterial);
  bounce.name = "beam-ricochet";
  bounce.visible = false;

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
  rayParts.add(ray, bounce, lens, spot);
  // The hot glass glows in front of Seven: else the glass of his lens hides the glow.
  const heat = new Sprite(glowMaterial(WARM_COLOR.clone()));
  heat.name = "lens-heat";
  heat.visible = false;
  object.add(rayParts, heat);

  let time = 0;
  /** The glow of the hot glass. It shows only on the lens: with the lens, and while Seven lives. */
  const showHeat = (player: Player) => {
    const lens = player.gauges.lens;
    const warm = (lens.heat - GLOW_FROM_HEAT) / (1 - GLOW_FROM_HEAT);
    heat.visible = player.weapon === "lens" && player.spots > 0 && (warm > 0 || lens.locked);
    if (!heat.visible) return;
    heat.position.set(player.x, player.y + MUZZLE_Y, LAYER.player + 20 - object.position.z);
    if (lens.locked) {
      const pulse = 0.5 + 0.5 * Math.sin(time * LOCKED_PULSES * 2 * Math.PI);
      heat.material.color.copy(HOT_COLOR).lerp(LOCKED_COLOR, pulse);
      heat.scale.setScalar(HEAT_FULL * (1 + 0.25 * pulse));
      return;
    }
    const share = Math.min(warm, 1);
    heat.material.color.copy(WARM_COLOR).lerp(HOT_COLOR, share);
    heat.scale.setScalar(HEAT_WARM + (HEAT_FULL - HEAT_WARM) * share);
  };
  /**
   * The ricochet: the beam glances off a mirror shell to one side and down, and it jumps from side to side, as light
   * on a moving mirror. The spot is a cold, green glint, not a hot spot.
   */
  const showRicochet = (beam: Beam) => {
    bounce.visible = beam.mirror;
    if (!beam.mirror) return;
    const side = Math.floor(time * RICOCHET_FLIPS) % 2 === 0 ? 1 : -1;
    const angle = side * (RICOCHET_ANGLE + 0.12 * Math.sin(time * 23));
    // The ray goes from the spot down and to the side: its middle is half its length away.
    bounce.position.set(
      beam.x + Math.sin(angle) * (RICOCHET_LENGTH / 2),
      beam.toY - Math.cos(angle) * (RICOCHET_LENGTH / 2),
      0.5,
    );
    bounce.rotation.z = angle;
    bounce.scale.set(beam.halfWidth * 2 * GLOW_WIDTH_COOL, RICOCHET_LENGTH, 1);
    bounceUniforms.time.value = time;
    bounceUniforms.length.value = RICOCHET_LENGTH;
    spot.material.color.copy(MIRROR_GLINT);
  };
  return {
    object,
    update(beam, player, seconds) {
      time += seconds;
      showHeat(player);
      rayParts.visible = beam !== null;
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
      // The spot is only on an enemy or on a web. It grows and gets white while the focus grows.
      spot.visible = beam.target !== null || beam.webCell !== null;
      spot.position.set(beam.x, beam.toY, 2);
      const size = SPOT_COOL + (SPOT_HOT - SPOT_COOL) * beam.focus;
      spot.scale.setScalar(size * (1 + 0.12 * Math.sin(time * 43)));
      spot.material.color.copy(SPOT_COOL_COLOR).lerp(SPOT_HOT_COLOR, beam.focus);
      showRicochet(beam);
    },
    dispose() {
      geometry.dispose();
      material.dispose();
      bounceMaterial.dispose();
      texture.dispose();
      lens.material.dispose();
      spot.material.dispose();
      heat.material.dispose();
    },
  };
}
