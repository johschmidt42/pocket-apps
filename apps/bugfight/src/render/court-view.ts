import { ARRIVAL } from "../content/tuning.ts";
import {
  CanvasTexture,
  DynamicDrawUsage,
  Group,
  InstancedBufferAttribute,
  InstancedMesh,
  LinearFilter,
  LinearMipmapLinearFilter,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  NoColorSpace,
  PlaneGeometry,
  Quaternion,
  ShaderMaterial,
  SRGBColorSpace,
  Vector3,
} from "three";
import { TO_LINEAR } from "./glsl.ts";
import { ANT_QUEEN } from "../content/enemies.ts";
import { clamp } from "../models/pose.ts";
import { FIELD } from "../sim/field.ts";
import { context2d } from "./paint-canvas.ts";
import type { Point, Tone } from "./paint-shapes.ts";
import { LAYER } from "./stage.ts";
import {
  courtierPose,
  courtiers,
  fleeOpacity,
  FLEE_SECONDS,
  HILL,
  onHill,
  type CourtMoment,
} from "./court.ts";
import {
  ENTRANCE_REACH,
  ENTRANCE_UNITS,
  ENTRANCE_WAY,
  paintEntrance,
  paintRoad,
  ROAD_REACH,
} from "./hall-painter.ts";
import { upFromTunnel } from "./enemy-looks.ts";
import { paintWorker } from "./workers-view.ts";

/**
 * The hall of the queen of the ants in the picture (see `court.ts`): the hill at its top, the road, and her court in two
 * meshes, one for each step of the legs, each with all workers in one draw call. The hall shows only in the ant nest.
 * The hill and the road come with the ground in the arrival, and her workers come out of the tunnel and from out of
 * the picture.
 * After her death, her workers run away. The hill and the road stay until the scene changes.
 */
export type CourtView = {
  object: Group;
  update: (moment: CourtScene) => void;
  reset: () => void;
  dispose: () => void;
};

/**
 * `show`: the scene is the ant nest. `queen`: her place, or `null` when she is not in the game. `rise`: her height
 * (`AntQueen.rise`: less than 1 while she comes up out of her tunnel). `drum`: how far the court drums to her now.
 * `frenzy`: from 0 to 1, from her phase. `seconds`: the time since the last update.
 */
export type CourtScene = {
  show: boolean;
  /**
   * The way of the ground to the hall that is still to come, in field units (`arrival.ts`): at the start of her fight,
   * Seven flies to her hall, and the hill, the road and the court come with the ground. 0 without an arrival.
   */
  arrival: number;
  queen: Point | null;
  rise: number;
  drum: number;
  frenzy: number;
  seconds: number;
};

/**
 * The side of the square of one worker of the court, in field units (the worker fills about a third of it). It is on
 * the floor, far below Seven: bigger than the workers on the trails, and much smaller than the flying ants.
 */
export const COURTIER_SIZE = 62;

/**
 * The hill and the road are this much farther from the camera than the court: the workers walk on them. They are
 * still over the workers on the trails (`LAYER.workers`).
 */
const HILL_DEPTH = 2;
const ROAD_DEPTH = 3;
/** Her shade is over the haze (`LAYER.haze`): this much nearer to the camera than the court. */
const SHADE_RISE = LAYER.haze - LAYER.court + 5;

/**
 * Her shade on the floor while she comes up out of her tunnel: its size at the floor, how far it lies from her at the
 * floor, and how far more at her full height (to the bottom right: the light comes from the top left). It shows when
 * she comes out of the dark of the tunnel, and it fades as she flies up: then her shade is far and soft.
 */
const SHADE = {
  wide: 300,
  high: 200,
  floor: { x: 16, y: -22 },
  away: { x: 150, y: -190 },
  dark: 1,
};

/** The number of pixels of one picture of a worker, as the picture of a worker on a trail. */
const CELL = 64;
/** The number of pixels of the picture of the hill. */
const HILL_PIXELS = 512;
/**
 * The road runs from the foot of the ramp to far under the bottom edge of the field. In the arrival, the hall lies up
 * to `ARRIVAL.distance` higher: then the end of the road must still be under the bottom edge (the user saw it end in
 * the middle of the picture, 2026-12-09).
 */
const ROAD_TOP = onHill(ENTRANCE_WAY.rampFoot).y;
const ROAD_LENGTH = ROAD_TOP + FIELD.height / 2 + ARRIVAL.distance + 30;
/** The picture of the road has about 0.8 pixels for each field unit along it. */
const ROAD_PIXELS = { across: 160, along: Math.round(ROAD_LENGTH * 0.82) };

/** The workers of the court are a dark warm brown, a little lighter than the workers on the trails. */
const COURT_TONE: Tone = { hue: 18, saturation: 34, lightness: 17 };
const COURT_SHINE: Tone = { hue: 24, saturation: 28, lightness: 38 };

/**
 * The shader of the workers of the court: each one has its own opacity. The colors of the picture are multiplied by
 * its alpha, as in the workers on the trails (`workers-view.ts`).
 */
const CROWD_VERTEX = `
  attribute float opacity;
  varying vec2 vUv;
  varying float vOpacity;
  void main() {
    vUv = uv;
    vOpacity = opacity;
    gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
  }
`;

const CROWD_FRAGMENT = `
  uniform sampler2D map;
  uniform float fade;
  varying vec2 vUv;
  varying float vOpacity;
  ${TO_LINEAR}
  void main() {
    vec4 paint = texture2D(map, vUv);
    vec3 color = toLinear(paint.rgb / max(paint.a, 0.001));
    float alpha = paint.a * vOpacity * fade;
    gl_FragColor = vec4(color * alpha, alpha);
    #include <colorspace_fragment>
  }
`;

/** The picture of a worker of the court with its legs in one step, for the shader of the workers. */
function workerPicture(step: number): CanvasTexture {
  const texture = picture(CELL, (context) => {
    paintWorker(context, 0, step, null, COURT_TONE, COURT_SHINE);
  });
  texture.colorSpace = NoColorSpace;
  texture.premultiplyAlpha = true;
  return texture;
}

/** A texture of a canvas that `paint` paints. */
function picture(
  pixels: number,
  paint: (context: CanvasRenderingContext2D) => void,
  high = pixels,
): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = pixels;
  canvas.height = high;
  paint(context2d(canvas));
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.magFilter = LinearFilter;
  return texture;
}

/** The picture of the hill: its middle is the middle of the canvas. */
function hillPicture(): CanvasTexture {
  return picture(HILL_PIXELS, (context) => {
    context.translate(HILL_PIXELS / 2, HILL_PIXELS / 2);
    context.scale(HILL_PIXELS / (2 * ENTRANCE_REACH), HILL_PIXELS / (2 * ENTRANCE_REACH));
    paintEntrance(context);
  });
}

/** From 0 at `from` to 1 at `to`. */
function ramp(value: number, from: number, to: number): number {
  return clamp((value - from) / (to - from), 0, 1);
}

/** The picture of a soft dark shade: dark in the middle, with no edge. */
function shadePicture(): CanvasTexture {
  const pixels = 128;
  return picture(pixels, (context) => {
    const middle = pixels / 2;
    const gradient = context.createRadialGradient(middle, middle, 0, middle, middle, middle);
    gradient.addColorStop(0, "rgba(6, 4, 2, 0.95)");
    gradient.addColorStop(0.5, "rgba(6, 4, 2, 0.7)");
    gradient.addColorStop(1, "rgba(8, 5, 3, 0)");
    context.fillStyle = gradient;
    context.fillRect(0, 0, pixels, pixels);
  });
}

/** The picture of the road: the middle of its top is the middle of the top of the canvas. */
function roadPicture(): CanvasTexture {
  const { across, along } = ROAD_PIXELS;
  return picture(
    across,
    (context) => {
      context.scale(across / (2 * ROAD_REACH), along / ROAD_LENGTH);
      context.translate(ROAD_REACH, 0);
      paintRoad(context, ROAD_LENGTH);
    },
    along,
  );
}

export function createCourtView(): CourtView {
  const object = new Group();
  object.name = "court";
  object.position.z = LAYER.court;
  object.visible = false;
  const court = courtiers();
  const geometry = new PlaneGeometry(1, 1);
  // One mesh for each step of the legs. Each worker has its own opacity: it comes out of the dark of the tunnel.
  const crowds = [0, 1].map(() => {
    const shape = new PlaneGeometry(1, 1);
    const opacities = new InstancedBufferAttribute(new Float32Array(court.length), 1);
    opacities.setUsage(DynamicDrawUsage);
    shape.setAttribute("opacity", opacities);
    const map: { value: CanvasTexture | null } = { value: null };
    const fade = { value: 1 };
    const material = new ShaderMaterial({
      vertexShader: CROWD_VERTEX,
      fragmentShader: CROWD_FRAGMENT,
      transparent: true,
      premultipliedAlpha: true,
      depthWrite: false,
      uniforms: { map, fade },
    });
    const mesh = new InstancedMesh(shape, material, court.length);
    mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    mesh.frustumCulled = false;
    mesh.count = 0;
    object.add(mesh);
    return { mesh, material, opacities, shape, map, fade };
  });
  // The hill and the road lie under the workers: the workers climb out of the tunnel and walk on them.
  const hillMaterial = new MeshBasicMaterial({ transparent: true, depthWrite: false });
  const hill = new Mesh(geometry, hillMaterial);
  hill.name = "hill";
  const hillSide = (2 * ENTRANCE_REACH * HILL.radius) / ENTRANCE_UNITS;
  hill.scale.set(hillSide, hillSide, 1);
  hill.position.set(HILL.x, HILL.y, -HILL_DEPTH);
  const roadMaterial = new MeshBasicMaterial({ transparent: true, depthWrite: false });
  const road = new Mesh(geometry, roadMaterial);
  road.name = "road";
  road.scale.set(2 * ROAD_REACH, ROAD_LENGTH, 1);
  road.position.set(HILL.x, ROAD_TOP - ROAD_LENGTH / 2, -ROAD_DEPTH);
  object.add(road, hill);
  // Her shade lies over the workers and the hill: it falls on them. It is over the haze too: under it, the dark floor
  // hid it.
  const shadeMaterial = new MeshBasicMaterial({ transparent: true, depthWrite: false, opacity: 0 });
  const shade = new Mesh(geometry, shadeMaterial);
  shade.name = "shade";
  shade.position.z = SHADE_RISE;
  shade.visible = false;
  object.add(shade);

  /** The pictures are painted the first time that the hall shows: most games never show it. */
  let painted = false;
  /** The time since the hall came, or `null` while it does not show. */
  let time: number | null = null;
  /** The time since her death, or `null` while she lives. */
  let fled: number | null = null;
  /** Her last frenzy: it stays while the court runs away. */
  let frenzy = 0;

  const matrix = new Matrix4();
  const turn = new Quaternion();
  const zAxis = new Vector3(0, 0, 1);
  const place = new Vector3();
  const scale = new Vector3();

  const paint = () => {
    if (painted) return;
    painted = true;
    crowds.forEach(({ map }, step) => {
      map.value = workerPicture(step);
    });
    hillMaterial.map = hillPicture();
    hillMaterial.needsUpdate = true;
    roadMaterial.map = roadPicture();
    roadMaterial.needsUpdate = true;
    shadeMaterial.map = shadePicture();
    shadeMaterial.needsUpdate = true;
  };

  const hide = () => {
    object.visible = false;
    time = null;
    fled = null;
  };

  /** Places her shade under her while she comes up out of her tunnel. */
  const placeShade = (scene: CourtScene) => {
    const { queen, rise } = scene;
    const { crawl } = ANT_QUEEN.hall;
    const opacity =
      queen === null
        ? 0
        : SHADE.dark * upFromTunnel(rise) * Math.sqrt(1 - ramp(rise, crawl.rise, 1));
    shade.visible = opacity > 0;
    if (queen === null || opacity <= 0) return;
    shadeMaterial.opacity = opacity;
    // Her height over the floor: 0 at the foot of the ramp.
    const height = Math.max(rise - crawl.rise, 0) / (1 - crawl.rise);
    const size = crawl.rise * (1 + 0.6 * height);
    shade.scale.set(SHADE.wide * size, SHADE.high * size, 1);
    shade.position.x = queen.x + SHADE.floor.x + SHADE.away.x * height;
    shade.position.y = queen.y + SHADE.floor.y + SHADE.away.y * height;
  };

  /** Places the workers of the court at a moment. */
  const placeCourt = (moment: CourtMoment) => {
    const counts = [0, 0];
    for (const courtier of court) {
      const pose = courtierPose(courtier, moment);
      place.set(pose.x, pose.y, 0);
      turn.setFromAxisAngle(zAxis, pose.turn);
      scale.set(COURTIER_SIZE * pose.size, COURTIER_SIZE * pose.size, 1);
      matrix.compose(place, turn, scale);
      const count = counts[pose.step] ?? 0;
      const crowd = crowds[pose.step];
      crowd?.mesh.setMatrixAt(count, matrix);
      crowd?.opacities.setX(count, pose.opacity);
      counts[pose.step] = count + 1;
    }
    crowds.forEach(({ mesh, opacities }, step) => {
      mesh.count = counts[step] ?? 0;
      mesh.instanceMatrix.needsUpdate = true;
      opacities.needsUpdate = true;
    });
  };

  return {
    object,
    update(scene) {
      if (!scene.show) {
        hide();
        return;
      }
      if (scene.queen !== null) {
        // She came, or she came again after the court ran away.
        if (time === null || fled !== null) time = 0;
        fled = null;
        frenzy = scene.frenzy;
      } else if (time === null) {
        object.visible = false;
        return;
      } else {
        // She is dead: the court runs away. The hill and the road stay.
        fled = (fled ?? 0) + scene.seconds;
      }
      time += scene.seconds;
      paint();
      object.visible = true;
      // The hall lies on the floor: it comes with the ground (the user's wish, 2026-12-09: nothing fades in).
      object.position.y = scene.arrival;
      placeShade(scene);
      const gone = fled !== null && fled >= FLEE_SECONDS;
      if (gone) {
        for (const { mesh } of crowds) mesh.count = 0;
        return;
      }
      placeCourt({ time, queen: scene.queen, drum: fled === null ? scene.drum : 0, frenzy, fled });
      for (const { fade } of crowds) fade.value = fleeOpacity(fled);
    },
    reset: hide,
    dispose() {
      geometry.dispose();
      for (const material of [hillMaterial, roadMaterial, shadeMaterial]) {
        material.map?.dispose();
        material.dispose();
      }
      for (const { mesh, material, shape, map } of crowds) {
        map.value?.dispose();
        material.dispose();
        shape.dispose();
        mesh.dispose();
      }
    },
  };
}
