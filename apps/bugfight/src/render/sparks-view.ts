import {
  AdditiveBlending,
  CanvasTexture,
  Color,
  DynamicDrawUsage,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  PlaneGeometry,
} from "three";
import { FIELD } from "../sim/field.ts";
import { paintDot } from "./paint-canvas.ts";
import { between, FULL } from "./paint-shapes.ts";
import type { Sparks } from "./scene-art.ts";
import { LAYER } from "./stage.ts";

/**
 * The sparks of a fire in a scene (the grill of the picnic): small glowing dots that the hot air carries up and to the
 * side. They swirl, they glow and fade, and then they start again at another place. They are behind all figures and
 * shots. All sparks are one mesh (one draw call).
 */

/** One spark: where it starts in the field, how long it lives, and how it flies. */
export type Spark = {
  x: number;
  y: number;
  /** The seconds of one life, and where in it the spark is at the time 0 (0 to 1). */
  life: number;
  phase: number;
  /** How fast it rises and drifts, in field units per second, and how far it swirls. */
  rise: number;
  drift: number;
  swirl: number;
  size: number;
};

/** Where a spark is at one time, how large it is, and how bright (0 to 1). */
export type SparkPose = { x: number; y: number; size: number; bright: number };

/** Makes the sparks: most of them start in the lower half of the field. */
export function makeSparks(random: () => number, count: number): Spark[] {
  return Array.from({ length: count }, () => ({
    x: between(random, -0.5, 0.5) * FIELD.width,
    y: FIELD.height * (random() ** 1.5 - 0.5),
    life: between(random, 2.4, 5),
    phase: random(),
    rise: between(random, 60, 130),
    drift: between(random, 10, 60),
    swirl: between(random, 8, 30),
    size: between(random, 5, 11),
  }));
}

/**
 * A spark at a time in seconds. In each life, it starts at another place: `life` counts them. It starts dark, glows, and
 * goes out. It flickers.
 */
export function sparkAt(spark: Spark, time: number): SparkPose {
  const lives = time / spark.life + spark.phase;
  const round = Math.floor(lives);
  const part = lives - round;
  const age = part * spark.life;
  // The golden ratio spreads the starts of the lives over the width of the field.
  const start = (((spark.x / FIELD.width + 0.5 + round * 0.618) % 1) - 0.5) * FIELD.width;
  const turn = spark.phase * FULL + age * 2.6;
  const flicker = 0.75 + 0.25 * Math.sin(time * 17 + spark.phase * 40);
  return {
    x: start + spark.drift * age + Math.sin(turn) * spark.swirl,
    y: spark.y + spark.rise * age + Math.cos(turn * 0.7) * spark.swirl * 0.5,
    size: spark.size * (1 - 0.4 * part),
    bright: Math.sin(Math.PI * Math.min(part * 1.25, 1)) * flicker,
  };
}

/**
 * A firefly far off at a time: it wanders around its place, lights up softly, goes out, and stays dark for a while. Most
 * of them are at the sides of the field.
 */
export function fireflyAt(spark: Spark, time: number): SparkPose {
  const lives = time / (spark.life * 1.6) + spark.phase;
  const round = Math.floor(lives);
  const part = lives - round;
  // From the middle to the sides: the place across goes out by its root.
  const across = ((spark.x / FIELD.width + 0.5 + round * 0.618) % 1) * 2 - 1;
  const turn = spark.phase * FULL;
  return {
    x:
      (Math.sign(across) * Math.sqrt(Math.abs(across)) * FIELD.width) / 2 +
      spark.drift * Math.sin(time * 0.5 + turn),
    y:
      ((spark.y / FIELD.height + 0.5 + round * 0.382) % 1) * FIELD.height -
      FIELD.height / 2 +
      spark.swirl * Math.sin(time * 0.8 + 2 * turn),
    size: spark.size,
    bright: Math.sin(Math.PI * Math.min(part * 2.2, 1)) ** 2,
  };
}

export type SparksView = {
  object: InstancedMesh;
  /** Puts the sparks at their places. `time` is the time of the background in seconds. */
  update: (time: number) => void;
  dispose: () => void;
};

/** Makes the mesh of the sparks of a scene. */
export function createSparksView(random: () => number, look: Sparks): SparksView {
  const sparks = makeSparks(random, look.count);
  const texture = new CanvasTexture(paintDot());
  const geometry = new PlaneGeometry(1, 1);
  const material = new MeshBasicMaterial({
    map: texture,
    transparent: true,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  const object = new InstancedMesh(geometry, material, look.count);
  object.name = "sparks";
  object.position.z = LAYER.dust;
  object.frustumCulled = false;
  object.instanceMatrix.setUsage(DynamicDrawUsage);
  const glowing = new Color(look.color);
  const color = new Color();
  const matrix = new Matrix4();
  const poseAt = look.flight === "wander" ? fireflyAt : sparkAt;
  const update = (time: number) => {
    sparks.forEach((spark, index) => {
      const { x, y, size, bright } = poseAt(spark, time);
      matrix.makeScale(size, size, 1);
      matrix.setPosition(x, y, 0);
      object.setMatrixAt(index, matrix);
      object.setColorAt(index, color.copy(glowing).multiplyScalar(bright * look.strength));
    });
    object.instanceMatrix.needsUpdate = true;
    if (object.instanceColor !== null) object.instanceColor.needsUpdate = true;
  };
  update(0);
  return {
    object,
    update,
    dispose() {
      texture.dispose();
      geometry.dispose();
      material.dispose();
      object.dispose();
    },
  };
}
