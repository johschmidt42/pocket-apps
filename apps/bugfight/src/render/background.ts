import {
  AdditiveBlending,
  CanvasTexture,
  Color,
  Group,
  InstancedMesh,
  LinearFilter,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  NoColorSpace,
  PlaneGeometry,
  RepeatWrapping,
  ShaderMaterial,
  Vector2,
} from "three";
import { FIELD } from "../sim/field.ts";
import type { SceneName } from "../content/scenes.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { paintBlur, paintGround, paintNear, paintPlants } from "./garden-painter.ts";
import { DAY_LIGHTS, NIGHT_LIGHTS, type SceneLights } from "./lights.ts";
import { paintLawn, paintNightBlur, paintNightNear, paintNightPlants } from "./night-painter.ts";
import { paintDot, type Painting } from "./paint-canvas.ts";
import { paintPondBlur, paintReeds, paintSurface, paintWater } from "./pond-painter.ts";
import { LAYER } from "./stage.ts";
import { paintEarth, paintFieldBlur, paintHeads, paintStalks } from "./sunflower-painter.ts";

/**
 * The scene behind the fight, seen from above: a painted picture in four layers, for example the garden.
 * Each layer moves down at its own speed. A layer that is nearer to the camera is faster.
 * This gives the picture depth and a feeling of flight.
 */
export type Background = {
  object: Group;
  /** The lights of the scene for the figures: the sun, or the moon and a lantern. */
  lights: SceneLights;
  /** Moves the background by this time. */
  update: (seconds: number) => void;
  dispose: () => void;
};

/** The speed of the smallest dots of dust in field units per second. Larger dots are nearer and faster. */
const DUST_SPEED = 70;
const DUST_COUNT = 26;
/** How strong the dots of dust show by day, from 0 to 1. */
const DAY_DUST = 0.2;

const VERTEX = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

// Shows one painted layer. The layer repeats in the direction of the flight, and "scroll" moves it.
// The picture has its colors multiplied by its alpha (as the canvas keeps them). Thus the soft edge
// of a shape has no dark line. The shader divides, converts the color and multiplies again.
const FRAGMENT = `
  uniform sampler2D map;
  uniform vec2 scroll;
  uniform float opacity;
  varying vec2 vUv;
  vec3 toLinear(vec3 color) {
    vec3 low = color / 12.92;
    vec3 high = pow((color + 0.055) / 1.055, vec3(2.4));
    return mix(low, high, step(0.04045, color));
  }
  void main() {
    vec4 paint = texture2D(map, vec2(vUv.x, vUv.y * scroll.x + scroll.y));
    vec3 color = toLinear(paint.rgb / max(paint.a, 0.001));
    float alpha = paint.a * opacity;
    gl_FragColor = vec4(color * alpha, alpha);
    #include <colorspace_fragment>
  }
`;

// A thin dark haze over the scene and a dark frame around it. They are still, in front of the ground,
// the plants and the near blades. Only the large blurred leaves and the dust pass in front of them.
// The haze makes the scene calm, most at the top, where the enemies are. The frame moves the eye to the center.
// The top left and the bottom left corner are darker: the displays of the game lie on them.
// It is a shader and not a painted picture: a canvas adds a fine pattern of dots to a soft change of color.
const HAZE_FRAGMENT = `
  uniform vec3 dark;
  varying vec2 vUv;
  void main() {
    float haze = vUv.y > 0.4 ? mix(0.22, 0.3, (vUv.y - 0.4) / 0.6) : mix(0.12, 0.22, vUv.y / 0.4);
    float frame = 0.72 * clamp((distance(vUv, vec2(0.5)) - 0.225) / 0.35, 0.0, 1.0);
    float topLeft = 0.4 * clamp(1.0 - distance(vUv, vec2(0.0, 1.0)) / 0.34, 0.0, 1.0);
    float bottomLeft = 0.45 * clamp(1.0 - distance(vUv, vec2(0.0)) / 0.4, 0.0, 1.0);
    float alpha = 1.0 - (1.0 - haze) * (1.0 - frame) * (1.0 - topLeft) * (1.0 - bottomLeft);
    gl_FragColor = vec4(dark * alpha, alpha);
    #include <colorspace_fragment>
  }
`;

/** How a layer shows and moves. */
type LayerLook = {
  /** The distance from the camera, see `LAYER`. */
  z: number;
  /** Field units per second. */
  speed: number;
  /** False for the ground: it hides all that is behind it. */
  transparent: boolean;
  opacity: number;
};

/** One layer of a scene: its painter and how it shows and moves. */
type LayerArt = { paint: (random: () => number) => Painting; look: LayerLook };

/**
 * A scene: its layers from far to near, the dark color of its haze, the lights of its figures,
 * and how strong its dots of dust show (from 0 to 1).
 */
type SceneArt = { layers: LayerArt[]; haze: Color; lights: SceneLights; dust: number };

/**
 * The scenes. The layers are from far to near. All layers are behind the gas and the figures: they never hide the fight.
 * The first layer of each scene hides all that is behind it.
 */
/** The far layer: the ground of a scene. It covers all. Its speed depends on the scene. */
const groundLook = (speed: number): LayerLook => ({
  z: LAYER.background,
  speed,
  transparent: false,
  opacity: 1,
});
/** The three nearer layers look the same in each scene. */
const PLANTS_LOOK: LayerLook = { z: LAYER.plants, speed: 50, transparent: true, opacity: 1 };
const NEAR_LOOK: LayerLook = { z: LAYER.nearPlants, speed: 85, transparent: true, opacity: 0.9 };
const BLUR_LOOK: LayerLook = { z: LAYER.leaves, speed: 190, transparent: true, opacity: 1 };

const SCENE_ART: Record<SceneName, SceneArt> = {
  garden: {
    layers: [
      { paint: paintGround, look: groundLook(30) },
      { paint: paintPlants, look: PLANTS_LOOK },
      { paint: paintNear, look: NEAR_LOOK },
      { paint: paintBlur, look: BLUR_LOOK },
    ],
    haze: new Color(0.024, 0.1, 0.055),
    lights: DAY_LIGHTS,
    dust: DAY_DUST,
  },
  // The deep water is farther from the surface than the lawn is from the plants: it moves slower.
  pond: {
    layers: [
      { paint: paintWater, look: groundLook(24) },
      { paint: paintSurface, look: PLANTS_LOOK },
      { paint: paintReeds, look: NEAR_LOOK },
      { paint: paintPondBlur, look: BLUR_LOOK },
    ],
    haze: new Color(0.016, 0.07, 0.075),
    lights: DAY_LIGHTS,
    dust: DAY_DUST,
  },
  // The earth is far below the heads of the tall plants: it moves slower than the lawn.
  sunflowers: {
    layers: [
      { paint: paintEarth, look: groundLook(26) },
      { paint: paintHeads, look: PLANTS_LOOK },
      { paint: paintStalks, look: NEAR_LOOK },
      { paint: paintFieldBlur, look: BLUR_LOOK },
    ],
    haze: new Color(0.07, 0.035, 0.008),
    lights: DAY_LIGHTS,
    dust: DAY_DUST,
  },
  // The same lawn as by day, in the light of the moon. On the dark ground, a dot of dust shows much more
  // than by day: the dots are fainter here, so that they do not look like things to collect.
  night: {
    layers: [
      { paint: paintLawn, look: groundLook(30) },
      { paint: paintNightPlants, look: PLANTS_LOOK },
      { paint: paintNightNear, look: NEAR_LOOK },
      { paint: paintNightBlur, look: BLUR_LOOK },
    ],
    haze: new Color(0.024, 0.012, 0.04),
    lights: NIGHT_LIGHTS,
    dust: 0.1,
  },
};

type Layer = { mesh: Mesh; move: (time: number) => void; dispose: () => void };

function createLayer(painting: Painting, look: LayerLook, geometry: PlaneGeometry): Layer {
  const texture = new CanvasTexture(painting.canvas);
  // The shader reads the colors as they are in the canvas and converts them itself.
  texture.colorSpace = NoColorSpace;
  texture.premultiplyAlpha = true;
  texture.wrapT = RepeatWrapping;
  // The field shows a layer at about its own size. Thus it needs no smaller copies (mipmaps).
  // Without them, the start is faster and each frame is cheaper, most of all with WebGL in software.
  texture.generateMipmaps = false;
  texture.minFilter = LinearFilter;
  // x: the part of the tile that the field shows. y: how far the layer moved, in tiles.
  const scroll = new Vector2(FIELD.height / painting.tile, 0);
  const material = new ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    transparent: look.transparent,
    premultipliedAlpha: true,
    depthWrite: !look.transparent,
    uniforms: {
      map: { value: texture },
      scroll: { value: scroll },
      opacity: { value: look.opacity },
    },
  });
  const mesh = new Mesh(geometry, material);
  mesh.position.z = look.z;
  return {
    mesh,
    move(time) {
      // Only the part after the point: the number stays small, also after hours. Thus the picture never jumps.
      scroll.y = ((time * look.speed) / painting.tile) % 1;
    },
    dispose() {
      texture.dispose();
      material.dispose();
    },
  };
}

/** Paints the scene and makes its layers. The same scene and seed give the same picture each time. */
export function createBackground(scene: SceneName, seed: number): Background {
  const random = cosmeticRandom(seed);
  const object = new Group();
  const geometry = new PlaneGeometry(FIELD.width, FIELD.height);
  const art = SCENE_ART[scene];

  const layers = art.layers.map((layer) => createLayer(layer.paint(random), layer.look, geometry));
  for (const layer of layers) object.add(layer.mesh);

  const hazeMaterial = new ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: HAZE_FRAGMENT,
    transparent: true,
    premultipliedAlpha: true,
    depthWrite: false,
    uniforms: { dark: { value: art.haze } },
  });
  const haze = new Mesh(geometry, hazeMaterial);
  haze.position.z = LAYER.haze;
  object.add(haze);

  const dotTexture = new CanvasTexture(paintDot());
  const dotGeometry = new PlaneGeometry(1, 1);
  const dotMaterial = new MeshBasicMaterial({
    map: dotTexture,
    transparent: true,
    opacity: art.dust,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  const dust = new InstancedMesh(dotGeometry, dotMaterial, DUST_COUNT);
  dust.position.z = LAYER.dust;
  dust.frustumCulled = false;
  object.add(dust);
  const dots = Array.from({ length: DUST_COUNT }, () => {
    const size = 8 + random() * random() * 46;
    return {
      x: (random() - 0.5) * FIELD.width,
      y: (random() - 0.5) * FIELD.height,
      size,
      speed: DUST_SPEED * (1 + size / 20),
      sway: random() * 2 * Math.PI,
    };
  });
  const matrix = new Matrix4();
  let time = 0;
  const placeDust = () => {
    dots.forEach((dot, index) => {
      matrix.makeScale(dot.size, dot.size, 1);
      matrix.setPosition(dot.x + Math.sin(time * 0.6 + dot.sway) * 14, dot.y, 0);
      dust.setMatrixAt(index, matrix);
    });
    dust.instanceMatrix.needsUpdate = true;
  };
  placeDust();

  return {
    object,
    lights: art.lights,
    update(seconds) {
      time += seconds;
      for (const layer of layers) layer.move(time);
      const bottom = -FIELD.height / 2 - 40;
      for (const dot of dots) {
        dot.y -= dot.speed * seconds;
        if (dot.y < bottom) dot.y += FIELD.height + 80;
      }
      placeDust();
    },
    dispose() {
      for (const layer of layers) layer.dispose();
      geometry.dispose();
      hazeMaterial.dispose();
      dotTexture.dispose();
      dotGeometry.dispose();
      dotMaterial.dispose();
      dust.dispose();
    },
  };
}
