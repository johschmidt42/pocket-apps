import {
  AdditiveBlending,
  AmbientLight,
  Color,
  DirectionalLight,
  Group,
  Mesh,
  MeshBasicMaterial,
  OrthographicCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  WebGLRenderTarget,
  type CanvasTexture,
  type WebGLRenderer,
} from "three";
import { BOSS_DEATH } from "../content/boss-death.ts";
import { GIANT_MOSQUITO as BOSS, LILY_PAD, WATER_MOON } from "../content/giantmosquito.ts";
import { giantMosquito } from "../models/giantmosquito.ts";
import { clamp } from "../models/pose.ts";
import { ticksOf } from "../sim/enemy-helpers.ts";
import type { SimEvent } from "../sim/events.ts";
import { FIELD, TICK_SECONDS } from "../sim/field.ts";
import { mirrorOf } from "../sim/giantmosquito.ts";
import { padUp } from "../sim/mosquito-stabs.ts";
import type { GameState, GiantMosquito, LilyPad } from "../sim/state.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { lookOf } from "./enemy-looks.ts";
import { createFigureView, type FigureView } from "./figure-view.ts";
import { paintLilyPad } from "./pond-plants.ts";
import { LAYER } from "./stage.ts";
import { canvasTexture } from "./tree-perspective.ts";

/**
 * The water under the giant mosquito (`sim/giantmosquito.ts`), in her arena of black, still water:
 * - her mirror image: the same figure in the same pose. It is drawn into a picture of its own, and the water bends that
 *   picture with small waves, dark and silver. It comes before her in her entrance, it sings the second voice in a duet,
 *   and in the mist it tells who is the real one;
 * - the moon in the water: it glints, it swings at each of her sips, and her red light runs into it;
 * - the mist of her fourth phase, thin in the middle of the field;
 * - the leaves of the water lilies, with the hole of her needle.
 * All of it lies under the marks, the enemies and the shots.
 */
export type MosquitoMirrorView = {
  object: Group;
  /** `ground`: the way of the ground that is still to come, or less than 0: the way that it made since the end of the fight. */
  update: (state: GameState, events: readonly SimEvent[], seconds: number, ground: number) => void;
  /** Draws her mirror image into its own picture, if it shows. It must be done before the stage draws (`Stage.drawFirst`). */
  drawImage: (renderer: WebGLRenderer) => void;
  reset: () => void;
  dispose: () => void;
};

const PLANE_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

/** Reads her picture at 8 places around a point: their sum shows where her edge is. The places are numbers, not math. */
const AROUND = Array.from({ length: 8 }, (_, index) => {
  const angle = (index / 8) * 2 * Math.PI;
  const at = [Math.cos(angle), Math.sin(angle)].map((part) => (0.0062 * part).toFixed(6));
  return `around += texture2D(picture, at + vec2(${at.join(", ")})).a;`;
}).join("\n    ");

/** Her mirror image: `tremble` makes the waves stronger (her song, a stab). `part`: how clear it is. */
const IMAGE_FRAGMENT = /* glsl */ `
  uniform sampler2D picture;
  uniform float time;
  uniform float tremble;
  uniform float part;
  varying vec2 vUv;
  vec2 bend(vec2 at) {
    float wave_ = sin(at.y * 31.0 + time * 2.1) * 0.0035 + sin(at.y * 67.0 - time * 3.3 + at.x * 9.0) * 0.0018;
    float shake = sin(at.y * 120.0 + time * 38.0) * 0.006 * tremble;
    return at + vec2(wave_ * (1.0 + 2.5 * tremble) + shake, sin(at.x * 23.0 + time * 1.7) * 0.0022);
  }
  void main() {
    vec2 at = bend(vUv);
    vec4 here = texture2D(picture, at);
    float around = 0.0;
    ${AROUND}
    around /= 8.0;
    float light = dot(here.rgb, vec3(0.3, 0.55, 0.15));
    // Dark as ink with cold light: on the moon she is a silhouette, on the black water her silver rim shows her.
    vec3 body = mix(vec3(0.012, 0.018, 0.045), vec3(0.42, 0.55, 0.8), clamp(light * 0.68, 0.0, 1.0));
    // The red of her eyes and of her belly stays.
    body += vec3(0.55, 0.03, 0.05) * clamp(here.r - max(here.g, here.b) - 0.15, 0.0, 1.0);
    float rim = clamp(around * 1.5 - here.a, 0.0, 1.0);
    float streak = 0.82 + 0.18 * sin(at.y * 90.0 + sin(at.x * 14.0 + time) * 2.0);
    vec3 color = mix(vec3(0.45, 0.6, 0.85), body, here.a);
    float alpha = max(here.a * 0.86, rim * 0.5) * streak * part;
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(color, alpha);
    #include <colorspace_fragment>
  }
`;

/**
 * The light on the moon. `sip`: the seconds since her last sip. `drunk`: how red it is, from 0 to 1. `shine`: how strong all
 * of it is, from 0 to 1.
 */
const MOON_FRAGMENT = /* glsl */ `
  uniform float time;
  uniform float sip;
  uniform float drunk;
  uniform float shine;
  varying vec2 vUv;
  void main() {
    vec2 p = (vUv - 0.5) * 2.6;
    float far = length(p);
    float inside = 1.0 - smoothstep(0.97, 1.02, far);
    // Short glints lie across the moon, as on still water.
    float row = p.y * 34.0 + sin(p.x * 5.0 + time * 0.7) * 0.8;
    float glint = smoothstep(0.86, 1.0, sin(row + time * 1.1)) * smoothstep(0.45, 1.0, sin(p.x * 7.0 + floor(row / 6.2832) * 2.4 + time * 0.5));
    vec3 light = vec3(0.5, 0.62, 0.8) * glint * inside * 0.3;
    // A sip: one wave runs out over the edge of the moon.
    float at = sip * 0.95;
    float wave_ = (1.0 - smoothstep(0.0, 0.07, abs(far - at))) * (1.0 - smoothstep(0.5, 1.3, at));
    light += vec3(0.75, 0.85, 1.0) * wave_ * 0.5;
    // Her red runs into the moon in thin streaks around her needle.
    float angle = atan(p.y, p.x);
    float swirl = sin(angle * 5.0 + far * 11.0 - time * 2.4) * 0.5 + 0.5;
    float red = drunk * (1.0 - smoothstep(0.0, 0.45 + 0.5 * drunk * (0.5 + 0.5 * swirl), far)) * inside;
    light += vec3(0.75, 0.03, 0.06) * red;
    gl_FragColor = vec4(light * shine, 1.0);
    #include <colorspace_fragment>
  }
`;

/** The mist: soft clouds that drift. It is thick at the edges and thin where the fight is. */
const MIST_FRAGMENT = /* glsl */ `
  uniform float time;
  uniform float strength;
  varying vec2 vUv;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 cell = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(cell), hash(cell + vec2(1.0, 0.0)), f.x), mix(hash(cell + vec2(0.0, 1.0)), hash(cell + vec2(1.0, 1.0)), f.x), f.y);
  }
  void main() {
    vec2 p = vec2(vUv.x * 1.78, vUv.y);
    float cloud = noise(p * 3.0 + vec2(time * 0.09, 0.0)) * 0.55 + noise(p * 6.5 - vec2(time * 0.13, time * 0.04)) * 0.3 + noise(p * 14.0 + vec2(time * 0.2, 0.0)) * 0.15;
    vec2 middle = (vUv - vec2(0.5, 0.42)) * vec2(1.7, 1.75);
    float edge = smoothstep(0.35, 1.1, length(middle));
    float alpha = strength * smoothstep(0.3, 0.75, cloud) * (0.16 + 0.5 * edge);
    gl_FragColor = vec4(vec3(0.34, 0.42, 0.55), alpha);
    #include <colorspace_fragment>
  }
`;

/** The last rings on the water, where she sank: four soft waves, one after the other. `age`: their seconds. */
const RIPPLE_FRAGMENT = /* glsl */ `
  uniform float age;
  varying vec2 vUv;
  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    float far = length(p);
    float turn = atan(p.y, p.x);
    float wobble = far * (0.03 * sin(turn * 3.0 + 1.0) + 0.018 * sin(turn * 5.0 + 2.6));
    float light = 0.0;
    for (int index = 0; index < 4; index++) {
      float own = age - float(index) * 0.3;
      float at = own * 0.36;
      light += step(0.0, own) * (1.0 - smoothstep(0.0, 0.009 + 0.011 * at, abs(far - at + wobble))) * (1.0 - smoothstep(0.2, 0.95, at));
    }
    gl_FragColor = vec4(vec3(0.6, 0.75, 1.0) * light * 0.5, 1.0);
    #include <colorspace_fragment>
  }
`;

/** The plane of her mirror image is this wide, in field units, and its picture has this many pixels. */
const IMAGE = { size: 640, pixels: 768 };
/** Her mirror image glides to its place with this speed: the share of the way in a second. */
const EASE = 9;

/** Her figure in a scene of its own, and the picture of it. */
function createImage(plane: PlaneGeometry) {
  const figure = createFigureView(giantMosquito);
  const scene = new Scene();
  const light = new DirectionalLight("#dfe9ff", 2.6);
  light.position.set(-0.5, 0.8, 1);
  scene.add(new AmbientLight("#ffffff", 0.9), light, figure.object);
  const half = IMAGE.size / 2;
  const camera = new OrthographicCamera(-half, half, half, -half, 1, 2000);
  camera.position.z = 1000;
  const target = new WebGLRenderTarget(IMAGE.pixels, IMAGE.pixels);
  const uniforms = {
    picture: { value: target.texture },
    time: { value: 0 },
    tremble: { value: 0 },
    part: { value: 0 },
  };
  const material = new ShaderMaterial({
    vertexShader: PLANE_VERTEX,
    fragmentShader: IMAGE_FRAGMENT,
    uniforms,
    transparent: true,
    depthWrite: false,
  });
  const mesh = new Mesh(plane, material);
  mesh.scale.set(IMAGE.size, IMAGE.size, 1);
  mesh.position.z = LAYER.weather + 12;
  const draw = (renderer: WebGLRenderer) => {
    if (mesh.visible) drawInto(renderer, target, scene, camera);
  };
  return { figure, mesh, uniforms, target, material, draw };
}

const oldClear = new Color();

/** Draws a scene into a picture with a clear ground. It leaves the renderer as it was. */
function drawInto(
  renderer: WebGLRenderer,
  target: WebGLRenderTarget,
  scene: Scene,
  camera: OrthographicCamera,
): void {
  const before = renderer.getRenderTarget();
  renderer.getClearColor(oldClear);
  const alpha = renderer.getClearAlpha();
  const { autoClear } = renderer;
  renderer.setRenderTarget(target);
  renderer.setClearColor("#000000", 0);
  renderer.autoClear = true;
  renderer.render(scene, camera);
  renderer.autoClear = autoClear;
  renderer.setClearColor(oldClear, alpha);
  renderer.setRenderTarget(before);
}

/** The looks of the leaves: dark greens of the night. */
const PAD_LOOKS = [
  {
    tone: { hue: 150, saturation: 34, lightness: 27 },
    rim: { hue: 344, saturation: 30, lightness: 34 },
    gloss: 0.7,
  },
  {
    tone: { hue: 138, saturation: 30, lightness: 24 },
    rim: { hue: 350, saturation: 26, lightness: 30 },
    gloss: 0.6,
  },
];
/** The picture of a leaf: its pixels, and the radius of the leaf in it. */
const PAD_PICTURE = { size: 384, radius: 168 };
/** No more leaves than this show at a time. */
const MOST_PADS = 5;

/** The hole of her needle in a leaf: the black water, with a torn, light edge. */
function paintHole(context: CanvasRenderingContext2D): void {
  const random = cosmeticRandom(77);
  const tear = (radius: number, rough: number) => {
    context.beginPath();
    for (let index = 0; index <= 22; index++) {
      const angle = (index / 22) * 2 * Math.PI;
      const far = radius * (1 + (index % 2 === 0 ? rough : -rough) * random());
      context.lineTo(64 + Math.cos(angle) * far, 64 + Math.sin(angle) * far);
    }
    context.closePath();
    context.fill();
  };
  context.fillStyle = "#a9c98f";
  tear(50, 0.35);
  context.fillStyle = "#04060e";
  tear(37, 0.4);
}

function createPads(plane: PlaneGeometry) {
  const textures: CanvasTexture[] = PAD_LOOKS.map((look, index) =>
    canvasTexture(PAD_PICTURE.size, PAD_PICTURE.size, (context) => {
      context.translate(PAD_PICTURE.size / 2, PAD_PICTURE.size / 2);
      paintLilyPad(context, cosmeticRandom(410 + index), PAD_PICTURE.radius, 0.7, look);
    }),
  );
  const hole = canvasTexture(128, 128, paintHole);
  const pads = Array.from({ length: MOST_PADS }, (_, index) => {
    const material = new MeshBasicMaterial({
      map: textures[index % textures.length] ?? hole,
      transparent: true,
      depthWrite: false,
    });
    const holeMaterial = new MeshBasicMaterial({ map: hole, transparent: true, depthWrite: false });
    const leaf = new Mesh(plane, material);
    const torn = new Mesh(plane, holeMaterial);
    const group = new Group();
    torn.position.z = 1;
    group.add(leaf, torn);
    group.position.z = LAYER.weather + 14 + index * 0.02;
    return { group, leaf, torn, material, holeMaterial };
  });
  return { pads, textures: [...textures, hole] };
}

function create(object: Group) {
  const plane = new PlaneGeometry(1, 1);
  const image = createImage(plane);
  const moonLook = {
    time: { value: 0 },
    sip: { value: 9 },
    drunk: { value: 0 },
    shine: { value: 0 },
  };
  const moonMaterial = new ShaderMaterial({
    vertexShader: PLANE_VERTEX,
    fragmentShader: MOON_FRAGMENT,
    uniforms: moonLook,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  });
  const moon = new Mesh(plane, moonMaterial);
  moon.scale.set(WATER_MOON.radius * 2.6, WATER_MOON.radius * 2.6, 1);
  moon.position.set(WATER_MOON.x, WATER_MOON.y, LAYER.weather + 10);
  const mistLook = { time: { value: 0 }, strength: { value: 0 } };
  const mistMaterial = new ShaderMaterial({
    vertexShader: PLANE_VERTEX,
    fragmentShader: MIST_FRAGMENT,
    uniforms: mistLook,
    transparent: true,
    depthWrite: false,
  });
  const mist = new Mesh(plane, mistMaterial);
  mist.scale.set(FIELD.width * 1.06, FIELD.height * 1.06, 1);
  mist.position.z = LAYER.weather + 16;
  const rippleLook = { age: { value: 0 } };
  const rippleMaterial = new ShaderMaterial({
    vertexShader: PLANE_VERTEX,
    fragmentShader: RIPPLE_FRAGMENT,
    uniforms: rippleLook,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  });
  const ripple = new Mesh(plane, rippleMaterial);
  ripple.scale.set(RIPPLE.size, RIPPLE.size, 1);
  ripple.position.z = LAYER.weather + 18;
  ripple.visible = false;
  const { pads, textures } = createPads(plane);
  object.add(moon, image.mesh, ...pads.map(({ group }) => group), mist, ripple);
  return {
    plane,
    image,
    moon,
    moonMaterial,
    moonLook,
    mist,
    mistMaterial,
    mistLook,
    ripple,
    rippleLook,
    rippleMaterial,
    pads,
    textures,
  };
}

type Parts = ReturnType<typeof create>;

/** The leaves: they come up out of the deep, float, shake under her needle and sink. */
function showPads({ pads }: Parts, list: readonly LilyPad[], boss: GiantMosquito, time: number) {
  pads.forEach(({ group, leaf, torn, material, holeMaterial }, index) => {
    const pad = list[index];
    group.visible = pad !== undefined;
    if (pad === undefined) return;
    const up = padUp(pad);
    const pulled = pad.hole !== null && pad.sinkTicks === 0 && boss.state === "stuck";
    const shake = pulled ? Math.sin(time * 70) * 3 * Math.max(Math.sin(time * 9.4), 0) : 0;
    group.position.x = pad.x + shake;
    group.position.y = pad.y + Math.sin(time * 0.9 + pad.id) * 3;
    group.rotation.z = pad.id * 2.1 + time * 0.05 * (pad.id % 2 === 0 ? 1 : -1);
    const size =
      ((LILY_PAD.radius * 1.06 * PAD_PICTURE.size) / PAD_PICTURE.radius) * (0.7 + 0.3 * up);
    leaf.scale.set(size, size, 1);
    // Deep in the water it is a dark shade.
    material.color.setRGB(0.25 + 0.75 * up, 0.3 + 0.7 * up, 0.42 + 0.58 * up);
    material.opacity = Math.min(up * 1.3, 1);
    torn.visible = pad.hole !== null;
    holeMaterial.opacity = material.opacity;
    if (pad.hole === null) return;
    const turn = -group.rotation.z;
    torn.position.x = pad.hole.x * Math.cos(turn) - pad.hole.y * Math.sin(turn);
    torn.position.y = pad.hole.x * Math.sin(turn) + pad.hole.y * Math.cos(turn);
    const open = 62 + 60 * (1 - up);
    torn.scale.set(open, open, 1);
  });
}

/** A thinner mist does not show: then it does not draw. It covers the whole field, and its clouds take much math. */
const LEAST_MIST = 0.002;
/** How strong the mist is: it comes with her cry at the start of the phase of the mirror, and gets thin in the last phase. */
export function mistOf(boss: GiantMosquito): number {
  if (boss.phase < 4) return 0;
  const raged =
    boss.state === "raging" ? clamp(boss.stateTicks / ticksOf(BOSS.rageSeconds), 0, 1) : 1;
  return boss.phase === 4 ? raged : 1 - 0.55 * raged;
}

/** She sinks into her mirror image in this time after her death. */
const SINK_SECONDS = BOSS_DEATH.blastSeconds;
/** The last rings start this long after her death, and run out in this time over a plane of this size. */
const RIPPLE = { after: 1.5, seconds: 3.2, size: 1250 };

/** The light on the moon gets strong in this time: in a journey, the fight starts before the picture changes to her pond. */
const SHINE_SECONDS = 2;

/** The mirror image is this strong. In the mist it is clearer: the player looks for it. */
const imagePart = (boss: GiantMosquito) => (SEEN_STATES.includes(boss.state) ? 1 : 0.64);

/** In these states, her mirror image says something: it comes before her, it sings, or it tells who is the real one. */
const SEEN_STATES: readonly GiantMosquito["state"][] = [
  "entering",
  "descending",
  "breathing",
  "singing",
  "misting",
  "dancing",
  "posing",
];

export function createMosquitoMirrorView(): MosquitoMirrorView {
  const object = new Group();
  object.name = "giant-mosquito-mirror";
  object.visible = false;
  let parts: Parts | null = null;
  /** The place of her mirror image in the last picture: it glides to its next place. */
  let place: { x: number; y: number } | null = null;
  let warm = false;
  let tremble = 0;
  let sip = 9;
  let drunk = 0;
  let shine = 0;
  /** The way of the ground in the last picture after her death: the leaves go with it. */
  let before = 0;
  /** After her death: where she died, with the direction of her head, and the seconds since. */
  let dead: { x: number; y: number; turn: number; seconds: number } | null = null;

  const play = (figure: FigureView, motion: string) => {
    if (figure.motion() !== motion) figure.play(motion);
  };

  /** Her mirror image in the fight. */
  const showImage = ({ image }: Parts, state: GameState, boss: GiantMosquito, seconds: number) => {
    const now = mirrorOf(state, boss);
    // Before it comes, the first picture draws it one time, clear as glass: the graphics card gets its shaders early.
    image.mesh.visible = now !== null || !warm;
    warm = true;
    if (now === null) {
      image.uniforms.part.value = 0;
      place = null;
      return;
    }
    const look = lookOf(boss.kind);
    play(image.figure, boss.state === "entering" ? "glide" : look.motion(boss));
    image.figure.update(seconds, { lean: [0, 0], look: [0, 0], spots: 0, ...look.input?.(boss) });
    image.figure.object.rotation.z = Math.atan2(now.aimX, -now.aimY);
    // In her entrance it follows its way exactly. Later it glides to its new place, for example to the other side.
    const share = boss.state === "entering" || place === null ? 1 : 1 - Math.exp(-EASE * seconds);
    place = {
      x: (place?.x ?? now.x) + (now.x - (place?.x ?? now.x)) * share,
      y: (place?.y ?? now.y) + (now.y - (place?.y ?? now.y)) * share,
    };
    image.mesh.position.x = place.x;
    image.mesh.position.y = place.y;
    image.uniforms.part.value = now.part * imagePart(boss);
  };

  /** After her death: the mirror image waits for her under the water. She sinks into it, and both are gone. */
  const showDead = ({ image, ripple, rippleLook }: Parts, seconds: number, ground: number) => {
    if (dead === null) return;
    dead.seconds += seconds;
    const age = dead.seconds - RIPPLE.after;
    ripple.visible = age > 0 && age < RIPPLE.seconds;
    ripple.position.x = dead.x;
    ripple.position.y = dead.y + ground;
    rippleLook.age.value = age;
    const part = clamp(dead.seconds / SINK_SECONDS, 0, 1);
    image.mesh.visible = part < 1;
    if (part >= 1) return;
    play(image.figure, "death");
    image.figure.update(seconds, { lean: [0, 0], look: [0, 0], spots: 0, wear: 3, angry: true });
    image.figure.object.rotation.z = dead.turn;
    const from = place ?? dead;
    image.mesh.position.x = from.x + (dead.x - from.x) * part ** 2;
    image.mesh.position.y = from.y + (dead.y - from.y) * part ** 2 + ground;
    image.uniforms.part.value = 0.85 * (1 - part ** 4);
  };

  return {
    object,
    update(state, events, seconds, ground) {
      const boss = state.enemies.find(
        (enemy): enemy is GiantMosquito => enemy.kind === "giantmosquito",
      );
      for (const event of events) {
        if (event.type === "giant-mosquito-sip") sip = 0;
        if (event.type === "giant-mosquito-stab" && event.kind !== "stitch") tremble = 1;
        if (event.type === "enemy-died" && event.kind === "giantmosquito" && parts !== null)
          dead = { x: event.x, y: event.y, turn: parts.image.figure.object.rotation.z, seconds: 0 };
      }
      if (boss !== undefined || ground < -2 * FIELD.height) dead = null;
      object.visible = (boss !== undefined && boss.state !== "waiting") || dead !== null;
      if (!object.visible) return;
      parts ??= create(object);
      const time = state.tick * TICK_SECONDS;
      sip += seconds;
      const trembles = boss?.state === "singing" || boss?.state === "raging" ? 0.7 : 0;
      tremble = Math.max(tremble * Math.exp(-4 * seconds), trembles);
      const drinks = boss?.state === "drinking";
      drunk = clamp(drunk + (drinks ? seconds / BOSS.drink.drinkSeconds : -seconds / 2.5), 0, 1);
      parts.image.uniforms.time.value = time;
      parts.image.uniforms.tremble.value = tremble;
      parts.moonLook.time.value = time;
      parts.moonLook.sip.value = sip;
      parts.moonLook.drunk.value = drunk;
      shine = Math.min(shine + seconds / SHINE_SECONDS, 1);
      parts.moonLook.shine.value = shine ** 2;
      // The moon is a thing of the ground: it comes with it, and stays behind when Seven flies on (the user, 2026-12-14: its
      // glints flew with him).
      parts.moon.position.y = WATER_MOON.y + ground;
      parts.mistLook.time.value = time;
      if (boss === undefined) {
        parts.mistLook.strength.value *= Math.exp(-1.6 * seconds);
        parts.mist.visible = parts.mistLook.strength.value > LEAST_MIST;
        for (const { material, holeMaterial } of parts.pads) {
          material.opacity *= Math.exp(-1.2 * seconds);
          holeMaterial.opacity = material.opacity;
        }
        for (const { group } of parts.pads) group.position.y -= before - ground;
        before = ground;
        showDead(parts, seconds, ground);
        return;
      }
      before = 0;
      parts.ripple.visible = false;
      parts.mistLook.strength.value = mistOf(boss);
      parts.mist.visible = parts.mistLook.strength.value > LEAST_MIST;
      showPads(parts, boss.pads, boss, time);
      showImage(parts, state, boss, seconds);
    },
    drawImage(renderer) {
      parts?.image.draw(renderer);
    },
    reset() {
      place = null;
      dead = null;
      tremble = 0;
      sip = 9;
      drunk = 0;
      shine = 0;
      object.visible = false;
    },
    dispose() {
      if (parts === null) return;
      parts.image.figure.dispose();
      parts.image.target.dispose();
      for (const material of [
        parts.image.material,
        parts.moonMaterial,
        parts.mistMaterial,
        parts.rippleMaterial,
      ])
        material.dispose();
      for (const { material, holeMaterial } of parts.pads) {
        material.dispose();
        holeMaterial.dispose();
      }
      for (const texture of parts.textures) texture.dispose();
      parts.plane.dispose();
    },
  };
}
