import {
  AdditiveBlending,
  CanvasTexture,
  Float32BufferAttribute,
  type Color,
  Group,
  InstancedMesh,
  LinearFilter,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  NoColorSpace,
  type Object3D,
  PlaneGeometry,
  RepeatWrapping,
  ShaderMaterial,
  Vector2,
  Vector3,
} from "three";
import type { FieldView } from "../content/field-view.ts";
import { FIELD, SIDE_FIELD, SIDE_MIDDLE } from "../sim/field.ts";
import type { SceneForm, SceneName } from "../content/scenes.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import type { SceneLights } from "./lights.ts";
import { FULL, paintDot, type Painting } from "./paint-canvas.ts";
import { SCENE_SCALE, type PaintLayer, type SceneArt, type Sway } from "./scene-art.ts";
import { artOf } from "./scenes.ts";
import { LAYER } from "./stage.ts";
import { createFliersView } from "./fliers-view.ts";
import { createSparksView } from "./sparks-view.ts";
import { createFilmsView } from "./water-films-view.ts";
import { createDriftersView, createFishView, createMarksView } from "./water-things-view.ts";
import { createWorkersView } from "./workers-view.ts";
import { wrap } from "./workers.ts";
import { HAZE_OF } from "./glsl.ts";
import { createJoinedLayers, type JoinedPart, layerCode } from "./joined-layers.ts";

/**
 * The scene behind the fight, seen from above: a painted picture in four layers, for example the garden.
 * The painter of each scene gives its layers, its haze, its lights and its dust (see `scenes.ts`), the small animals that
 * walk on its floor (for example the worker ants of the ant nest), and the insects that fly low over it (the dragonflies
 * of the pond). Each layer moves down at its own speed. A layer that is nearer to the camera is faster. This gives the
 * picture depth and a feeling of flight.
 */
export type Background = {
  object: Group;
  /** The color of the haze of the scene. */
  haze: Color;
  /** The lights of the scene for the figures: the sun, or the moon and a lantern. */
  lights: SceneLights;
  /**
   * The speed of the ground at full pace on the screen, in field units per second. Things that lie on the ground move
   * with it. The floor is larger than the field (`SCENE_SCALE`): this is the speed of its painting times that scale.
   */
  groundSpeed: number;
  /**
   * Moves the background by this time. `pace` (0 to 1) is the part of the full speed of the flight: 0 in the arena of
   * a boss. `rush` is the fast flight of the bottle run. The layers and the floor move at this part of their speeds. The
   * walkers walk on, and the dust drifts on slowly.
   */
  update: (seconds: number, pace: number, rush?: Rush) => void;
  /**
   * Puts the floor so that the arena of the scene (`SceneArt.arena`) is in the middle of the field after `way` more
   * field units. A scene with no arena does not change.
   */
  aim: (way: number) => void;
  /**
   * Tells the background what other views show between its layers now: on the `floor` (under the plants), and over the
   * `haze` (under the blurred leaves). These layers then draw one after the other. Else they are joined
   * (`joined-layers.ts`): the same picture with less work.
   */
  setBetween: (between: Between) => void;
  /**
   * Turns the scene for a level from the side: it then covers the narrow and high field (`SIDE_FIELD`). It shows the
   * middle part of the paintings, at the same size.
   */
  setView: (view: FieldView) => void;
  dispose: () => void;
};

export type Between = { floor: boolean; haze: boolean };

export { SCENE_SCALE };

/** The speed of the smallest dots of dust in field units per second. Larger dots are nearer and faster. */
const DUST_SPEED = 70;
/** The dust drifts at this part of its speed at least, also when the flight stops: the air is never still. */
const DUST_LEAST = 0.25;
/** The time in seconds in which the pace of the flight gets about two thirds of the way to its new value. */
export const PACE_SECONDS = 1.2;

/**
 * The pace of the flight after `seconds`, from `pace` toward `target` (0 to 1): it changes softly, as a ship that
 * brakes or starts.
 */
export function paceToward(pace: number, target: number, seconds: number): number {
  return target + (pace - target) * Math.exp(-seconds / PACE_SECONDS);
}
const DUST_COUNT = 26;

const VERTEX = `
  attribute vec2 screen;
  varying vec2 vUv;
  varying vec2 vScreen;
  void main() {
    vUv = uv;
    vScreen = screen;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

// Shows one painted layer. The layer repeats in the direction of the flight, and "scroll" moves it: x is the part of the
// painting that the field shows, y is how far it moved. For a sway, "sway" is how far it goes (in parts of the picture),
// "wave" is the size of the field in waves and the turn of the waves now. The code is in `joined-layers.ts`.
// "screen" is the place on the screen, from 0 to 1: in a level from the side, it is not the place on the painting.
// A thin dark haze over the scene and a dark frame around it. They are still, in front of the ground,
// the plants and the near blades. Only the large blurred leaves and the dust pass in front of them.
// The haze makes the scene calm, most at the top, where the enemies are. The frame moves the eye to the center.
// The top left and the bottom left corner are darker: the displays of the game lie on them.
// It is a shader and not a painted picture: a canvas adds a fine pattern of dots to a soft change of color.
// Its formula is `HAZE_OF` in `glsl.ts`.
const HAZE_FRAGMENT = `
  uniform vec3 dark;
  varying vec2 vScreen;
  ${HAZE_OF}
  void main() {
    float alpha = hazeOf(vScreen);
    gl_FragColor = vec4(dark * alpha, alpha);
    #include <colorspace_fragment>
  }
`;

/**
 * The fast flight of the bottle run (`bottles-view.ts`), on top of the slow one. `way`: how far the table went in all, in
 * field units of the picture. `speed`: its speed now, in field units per second.
 */
export type Rush = { way: number; speed: number };
const NO_RUSH: Rush = { way: 0, speed: 0 };
/** At this speed of a rush, the dust is all streaks at the two sides, and the blurred leaves are gone. */
const FULL_RUSH = 300;

/** The size of a dot of dust in a rush (`fast` from 0 to 1): a long line at the sides, nothing in the middle. */
export function streakOf(x: number, size: number, fast: number): { wide: number; high: number } {
  const edge = Math.min(Math.max((Math.abs(x) - 480) / 200, 0), 1);
  const stays = 1 - fast * (1 - edge);
  return { wide: size * stays * (1 - 0.8 * fast), high: size * stays * (1 + 7 * fast) };
}

/**
 * The plane of the painted layers. From the side, the plane is narrow and high, and it shows the middle of the paintings
 * and more of their way: 1 in `uv.y` is the height of the normal field.
 */
export function groundPlane(view: FieldView): PlaneGeometry {
  const side = view === "side";
  const { width, height } = side ? SIDE_FIELD : FIELD;
  const plane = new PlaneGeometry(width, height);
  const across = width / FIELD.width;
  const along = height / FIELD.height;
  const screens: number[] = [];
  const places: number[] = [];
  const uv = plane.getAttribute("uv");
  for (let index = 0; index < uv.count; index++) {
    const x = uv.getX(index);
    const y = uv.getY(index);
    // Up in the field is right on the screen, and right is down.
    screens.push(...(side ? [y, 1 - x] : [x, y]));
    places.push((1 - across) / 2 + x * across, y * along);
  }
  plane.setAttribute("screen", new Float32BufferAttribute(screens, 2));
  plane.setAttribute("uv", new Float32BufferAttribute(places, 2));
  return plane;
}

/** The waves of a sway run at 1, 1.3, 0.9 and 1.2 times its pace: after ten turns, all of them start again. */
const SWAY_TURNS = 10;

/** How a layer shows and moves. */
type LayerLook = {
  /** The distance from the camera, see `LAYER`. */
  z: number;
  /** Field units per second. */
  speed: number;
  /** False for the ground: it hides all that is behind it. */
  transparent: boolean;
  opacity: number;
  /** In a rush, it goes so many times as far as the table. */
  rush: number;
  /** How it sways under moving water or in the wind, if it does. */
  sway?: Sway | undefined;
};

/** One layer of a scene: its painter and how it shows and moves. */
type LayerArt = { paint: PaintLayer; look: LayerLook };

/** The far layer: the ground of a scene. It covers all. Its speed depends on the scene. */
const groundLook = (speed: number): LayerLook => ({
  z: LAYER.background,
  speed,
  transparent: false,
  opacity: 1,
  rush: 1,
});
/** The plants layer: its speed depends on the scene. The two nearer layers look the same in each scene. */
const plantsLook = (speed: number): LayerLook => ({
  z: LAYER.plants,
  speed,
  transparent: true,
  opacity: 1,
  rush: 1,
});
const NEAR_LOOK: LayerLook = {
  z: LAYER.nearPlants,
  speed: 85,
  transparent: true,
  opacity: 0.9,
  rush: 1.12,
};
const BLUR_LOOK: LayerLook = {
  z: LAYER.leaves,
  speed: 190,
  transparent: true,
  opacity: 1,
  rush: 1.3,
};

/**
 * The four layers of a scene from far to near. All layers are behind the gas and the figures: they never hide the fight.
 * The first layer hides all that is behind it.
 */
function layersOf(art: SceneArt): LayerArt[] {
  return [
    { paint: art.ground.paint, look: { ...groundLook(art.ground.speed), sway: art.water?.ground } },
    { paint: art.plants.paint, look: { ...plantsLook(art.plants.speed), sway: art.water?.plants } },
    { paint: art.near, look: { ...NEAR_LOOK, sway: art.water?.near } },
    { paint: art.blur, look: BLUR_LOOK },
  ];
}

type Layer = {
  mesh: Mesh<PlaneGeometry, ShaderMaterial>;
  tile: number;
  move: (time: number, rush: Rush) => void;
  /** Moves its sway on. `time` is the time of the scene in seconds. */
  swing: (time: number) => void;
  dispose: () => void;
};

/** The values of the shader for a sway: how far, and the waves over the field (their turn is the last value). */
function swayUniforms(sway: Sway, tile: number) {
  const waves = FULL / sway.length;
  return {
    sway: { value: new Vector2(sway.x / FIELD.width, sway.y / tile) },
    wave: { value: new Vector3(FIELD.width * waves, FIELD.height * waves, 0) },
  };
}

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
  const swaying = look.sway === undefined ? null : swayUniforms(look.sway, painting.tile);
  const opacity = { value: look.opacity };
  const material = new ShaderMaterial({
    vertexShader: VERTEX,
    transparent: look.transparent,
    premultipliedAlpha: true,
    depthWrite: !look.transparent,
    uniforms: { map: { value: texture }, scroll: { value: scroll }, opacity, ...swaying },
  });
  const alone = layerCode([{ kind: "paint", material }]);
  material.fragmentShader = alone.fragment;
  Object.assign(material.uniforms, alone.uniforms);
  const mesh = new Mesh(geometry, material);
  mesh.position.z = look.z;
  return {
    mesh,
    tile: painting.tile,
    move(time, rush) {
      // Only the part after the point: the number stays small, also after hours. Thus the picture never jumps.
      const way = time * look.speed + (rush.way * look.rush) / SCENE_SCALE;
      scroll.y = (way / painting.tile) % 1;
      // The large blurred leaves would wipe over the picture in a rush: they go.
      if (look.z !== LAYER.leaves) return;
      const stays = 1 - Math.min(rush.speed / FULL_RUSH, 1);
      opacity.value = look.opacity * stays;
    },
    swing(time) {
      if (swaying === null || look.sway === undefined) return;
      swaying.wave.value.z = ((time / look.sway.seconds) % SWAY_TURNS) * FULL;
    },
    dispose() {
      texture.dispose();
      material.dispose();
    },
  };
}

/** A moving part of the water, and the speed of the layer that it goes with. */
type WaterPart = {
  object: Object3D;
  speed: number;
  update: (time: number, way: number, size?: { width: number; height: number }) => void;
  dispose: () => void;
};

/** The moving water of a scene (`SceneArt.water`): its fish, its films, the marks on it and what drifts on it. */
function createWater(art: SceneArt, seed: number): WaterPart[] {
  const { water } = art;
  if (water === undefined) return [];
  const parts: WaterPart[] = [];
  // Each part has its own random numbers: a change of one does not change the others.
  if (water.films !== undefined) {
    parts.push({
      ...createFilmsView(water.films, cosmeticRandom(seed + 2)),
      speed: art.ground.speed,
    });
  }
  if (water.fish !== undefined) {
    parts.push({ ...createFishView(cosmeticRandom(seed + 3), water.fish), speed: 0 });
  }
  if (water.marks !== undefined) {
    parts.push({
      ...createMarksView(cosmeticRandom(seed + 4), water.marks),
      speed: art.plants.speed,
    });
  }
  if (water.drifters !== undefined) {
    parts.push({
      ...createDriftersView(cosmeticRandom(seed + 5), water.drifters),
      speed: art.plants.speed,
    });
  }
  return parts;
}

/**
 * Paints the scene (in its form, if it has one) and makes its layers. The same scene, form and seed give the same
 * picture each time.
 */
export function createBackground(
  scene: SceneName,
  seed: number,
  form: SceneForm | null = null,
): Background {
  const random = cosmeticRandom(seed);
  const object = new Group();
  let geometry = groundPlane("front");
  const art = artOf(scene, form);

  const layers = layersOf(art).map((layer) =>
    createLayer(layer.paint(random), layer.look, geometry),
  );
  for (const layer of layers) object.add(layer.mesh);
  // The workers walk on the ground: they move with it, at its speed. The water striders walk on the surface of the
  // pond, the plants layer there: they move with it.
  const walkers = art.workers === null ? null : art.workers();
  const workers =
    walkers === null
      ? null
      : createWorkersView(
          walkers,
          walkers.layer === "plants" ? art.plants.speed : art.ground.speed,
        );
  if (workers !== null) object.add(workers.object);
  workers?.update(0, 0);
  // The fliers fly over the ground: their shadows move with it, they themselves move a little faster.
  const fliers = art.fliers === null ? null : createFliersView(art.fliers());
  if (fliers !== null) object.add(fliers.object);
  fliers?.update(0, 0);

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

  // The layers of a water have fish and films between them. The plants and the floor have nothing else between them than
  // what the view knows (`setBetween`), also the near plants, the haze and the blurred leaves.
  const films = art.water?.films ?? [];
  const joins = {
    floor: art.water?.fish === undefined && films.every(({ over }) => over !== "ground"),
    haze: films.every(({ over }) => over !== "near"),
  };
  const painted = layers.map(({ mesh }): JoinedPart => ({
    kind: "paint",
    material: mesh.material,
  }));
  const veil: JoinedPart = { kind: "haze", material: hazeMaterial };
  const floor = createJoinedLayers(painted.slice(0, 2), geometry, VERTEX, true);
  const front = createJoinedLayers(
    [...painted.slice(2, 3), veil, ...painted.slice(3)],
    geometry,
    VERTEX,
    false,
  );
  floor.name = "joined-floor";
  floor.position.z = LAYER.background;
  front.name = "joined-front";
  front.position.z = LAYER.leaves;
  object.add(floor, front);
  const setBetween = (between: Between) => {
    floor.visible = joins.floor && !between.floor;
    front.visible = joins.haze && !between.haze;
    layers.forEach(({ mesh }, index) => {
      mesh.visible = !(index < 2 ? floor : front).visible;
    });
    haze.visible = !front.visible;
  };
  setBetween({ floor: false, haze: false });

  /** The part of the field that the scene covers now, and how far its things lie under their place. */
  let across = 1;
  let size: { width: number; height: number } = FIELD;
  const setView = (view: FieldView) => {
    const side = view === "side";
    const next = side ? SIDE_FIELD : FIELD;
    if (next.height === size.height) return;
    size = next;
    across = next.width / FIELD.width;
    geometry.dispose();
    geometry = groundPlane(view);
    for (const mesh of [...layers.map((layer) => layer.mesh), haze, floor, front])
      mesh.geometry = geometry;
    object.position.y = side ? SIDE_MIDDLE : 0;
    const down = (FIELD.height - size.height) / 2;
    if (workers !== null) workers.object.position.y = down;
    if (fliers !== null) fliers.object.position.y = down;
  };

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
  // The sparks have their own random numbers: the picture of the other scenes does not change.
  const sparks =
    art.sparks === undefined ? null : createSparksView(cosmeticRandom(seed + 1), art.sparks);
  if (sparks !== null) object.add(sparks.object);
  const water = createWater(art, seed);
  for (const part of water) object.add(part.object);
  const matrix = new Matrix4();
  let time = 0;
  let travel = 0;
  const placeDust = (fast: number) => {
    dots.forEach((dot, index) => {
      const { wide, high } = streakOf(dot.x, dot.size, fast);
      matrix.makeScale(wide, high, 1);
      matrix.setPosition(dot.x * across + Math.sin(time * 0.6 + dot.sway) * 14, dot.y, 0);
      dust.setMatrixAt(index, matrix);
    });
    dust.instanceMatrix.needsUpdate = true;
  };
  placeDust(0);

  return {
    object,
    haze: art.haze,
    lights: art.lights,
    // The user saw the hill of the queen slide on its base in the arrival: the things on the floor went 5 % slower than
    // the floor on the screen. Thus the speed on the screen, not the one of the painting.
    groundSpeed: art.ground.speed * SCENE_SCALE,
    update(seconds, pace, rush = NO_RUSH) {
      time += seconds;
      travel += seconds * pace;
      sparks?.update(time);
      for (const layer of layers) {
        layer.move(travel, rush);
        layer.swing(time);
      }
      // The walkers and the fliers are on the table and over it: it takes them along.
      const along = rush.way / SCENE_SCALE / art.ground.speed;
      workers?.update(time, travel + along, size.height);
      fliers?.update(time, travel + along, size.height);
      for (const part of water) part.update(time, (travel + along) * part.speed, size);
      const bottom = -size.height / 2 - 40;
      const drift = Math.max(pace, DUST_LEAST);
      for (const dot of dots) {
        dot.y -= (dot.speed * drift + rush.speed * 1.4) * seconds;
        if (dot.y < bottom) dot.y += size.height + 80;
      }
      placeDust(Math.min(rush.speed / FULL_RUSH, 1));
    },
    aim(way) {
      const tile = layers[0]?.tile;
      if (art.arena === undefined || tile === undefined) return;
      // `way` is on the screen: on the painting, it is smaller by the scale of the floor.
      travel =
        wrap(tile - FIELD.height / 2 - way / SCENE_SCALE - art.arena, tile) / art.ground.speed;
    },
    setBetween,
    setView,
    dispose() {
      for (const layer of layers) layer.dispose();
      for (const mesh of [floor, front]) mesh.material.dispose();
      workers?.dispose();
      fliers?.dispose();
      sparks?.dispose();
      for (const part of water) part.dispose();
      geometry.dispose();
      hazeMaterial.dispose();
      dotTexture.dispose();
      dotGeometry.dispose();
      dotMaterial.dispose();
      dust.dispose();
    },
  };
}
