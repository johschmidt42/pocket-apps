import {
  AdditiveBlending,
  type BufferGeometry,
  Color,
  Group,
  InstancedBufferAttribute,
  InstancedMesh,
  type Material,
  Matrix4,
  MeshBasicMaterial,
  PlaneGeometry,
  Quaternion,
  type Texture,
  Vector3,
} from "three";
import { BOTTLES, BOTTLE_THINGS, type BottleThing } from "../content/bottles.ts";
import { FIELD } from "../sim/field.ts";
import type { Bottle, Chaser, GameState } from "../sim/state.ts";
import type { SimEvent } from "../sim/events.ts";
import { between } from "./between.ts";
import { turnedGeometry } from "./bottle-geometry.ts";
import { bottleMaterial, bottleOutline } from "./bottle-material.ts";
import {
  BOTTLE_SHAPES,
  CAMERA,
  CORK,
  FLAME,
  FLIGHT,
  LYING,
  seenAt,
  TINTS,
  TOP_OF,
  type TurnedPart,
} from "./bottle-shapes.ts";
import { paintFlame, paintGlow, paintLane, paintMark, paintShade } from "./bottle-pictures.ts";
import { createParticles, type Burst } from "./particles.ts";
import { GLOW } from "./stage.ts";
import { canvasTexture } from "./tree-perspective.ts";

/**
 * The things of the bottle run (`sim/bottles.ts`): bottles, jars, glasses and wind lights of real height on the table.
 * The camera looks down with a perspective (`bottle-shapes.ts`): a tall bottle leans away from the middle of the picture,
 * and its side turns while Seven flies past. On the table: the long shade of each thing in the moonlight, and the warm
 * pool of light around each candle. That light also shines in the glass around it.
 */
export type BottlesView = {
  object: Group;
  /** `haze`: the color of the haze of the scene. The foot of each thing stands in it, as the table. */
  update: (
    state: GameState,
    moment: { alpha: number; seconds: number; events: SimEvent[] },
    haze: Color,
  ) => void;
  reset: () => void;
  dispose: () => void;
};

/** At most so many things of one kind show at a time. */
const MOST = 32;
/** A thing that a stone hits swings like this: the angle, how fast, and how fast it stops. */
const SWING = { angle: 0.13, speed: 17, stop: 4.2 };
/** A thing falls over in this time. */
const FALL_SECONDS = 0.34;
/** The light of a candle reaches this far into the glass around it. */
const WARM_REACH = 190;

const FOAM: Burst = {
  look: "puff",
  count: 2,
  colors: [new Color("#f6fbff"), new Color("#dcebf5"), new Color("#fff8e6")],
  slowest: 60,
  fastest: 260,
  size: 13,
  seconds: 0.5,
};
const FIZZ: Burst = { ...FOAM, count: 1, slowest: 20, fastest: 90, size: 8, seconds: 0.4 };

const UP = new Vector3(0, 0, 1);

type Swing = { seconds: number; x: number; y: number };
type Pool = { mesh: InstancedMesh; used: number };

/** How far a thing leans after a hit, as an angle: it swings to and fro and stops. */
export function swingAfter(seconds: number): number {
  return SWING.angle * Math.exp(-SWING.stop * seconds) * Math.sin(SWING.speed * seconds);
}

/** How far a thing that Seven touched fell, as an angle: it falls faster and faster, then it lies (with a small bounce). */
export function fallAfter(seconds: number): number {
  const part = Math.min(seconds / FALL_SECONDS, 1);
  const after = Math.max(seconds - FALL_SECONDS, 0);
  return (
    (Math.PI / 2) * (part * part - 0.12 * Math.exp(-7 * after) * Math.abs(Math.sin(13 * after)))
  );
}

/** The turn of a standing thing around its axis: its label looks to the middle of the picture, a little to one side. */
export function labelTurn(x: number, id: number): number {
  return Math.atan2(-330, -x * 0.9) + Math.sin(id * 12.9) * 0.45;
}

export function createBottlesView(): BottlesView {
  const object = new Group();
  object.name = "bottles";
  object.visible = false;
  const matrix = new Matrix4();
  const place = new Vector3();
  const size = new Vector3();
  const turn = new Quaternion();
  const spin = new Quaternion();
  const axis = new Vector3();
  const tint = new Color();
  const haze = new Color();
  const trash: { dispose: () => void }[] = [];
  const time = { value: 0 };
  const swings = new Map<number, Swing>();
  const particles = createParticles(29);
  particles.object.position.z = 480;
  object.add(particles.object);

  const makeAll = () => {
    const opaque = bottleMaterial(false, time, haze);
    const clear = bottleMaterial(true, time, haze);
    const outline = bottleOutline();
    trash.push(opaque, clear, outline);

    /** One pool of equal things: their paint, and the outline around it. */
    const poolOf = (parts: readonly TurnedPart[], material: Material, outlined: boolean) => {
      const geometry: BufferGeometry = turnedGeometry(parts);
      const state = new InstancedBufferAttribute(new Float32Array(MOST * 2), 2);
      geometry.setAttribute("state", state);
      const mesh = new InstancedMesh(geometry, material, MOST);
      mesh.setColorAt(0, new Color("#ffffff"));
      mesh.frustumCulled = false;
      mesh.count = 0;
      object.add(mesh);
      trash.push(geometry, mesh);
      let hull: InstancedMesh | null = null;
      if (outlined) {
        hull = new InstancedMesh(geometry, outline, MOST);
        hull.instanceMatrix = mesh.instanceMatrix;
        hull.frustumCulled = false;
        object.add(hull);
      }
      let used = 0;
      return {
        add(at: Matrix4, color: Color, foam: number, warm: number) {
          if (used >= MOST) return;
          mesh.setMatrixAt(used, at);
          mesh.setColorAt(used, color);
          state.setXY(used, foam, warm);
          used += 1;
        },
        finish() {
          mesh.count = used;
          if (hull !== null) hull.count = used;
          mesh.instanceMatrix.needsUpdate = true;
          if (mesh.instanceColor !== null) mesh.instanceColor.needsUpdate = true;
          state.needsUpdate = true;
          used = 0;
        },
      };
    };
    const shapeOf = (thing: BottleThing) => {
      const { solid, clear: thin } = BOTTLE_SHAPES[thing];
      const pools = [poolOf(solid, opaque, true)];
      if (thin.length > 0) pools.push(poolOf(thin, clear, false));
      return pools;
    };
    const wine = shapeOf("wine");
    const things = {
      wine,
      // The rolling bottle has the shape of the wine: the same pool.
      rolling: wine,
      jar: shapeOf("jar"),
      light: shapeOf("light"),
      glass: shapeOf("glass"),
      sparkling: shapeOf("sparkling"),
    } satisfies Record<BottleThing, ReturnType<typeof poolOf>[]>;

    /** One pool of painted pictures that lie flat in the picture. */
    const plane = new PlaneGeometry(1, 1);
    trash.push(plane);
    const pictureOf = (texture: Texture, z: number, light: boolean): Pool => {
      const material = new MeshBasicMaterial({
        map: texture,
        transparent: true,
        depthWrite: false,
        ...(light ? { blending: AdditiveBlending } : {}),
      });
      const mesh = new InstancedMesh(plane, material, MOST * 2);
      mesh.setColorAt(0, new Color("#ffffff"));
      mesh.frustumCulled = false;
      mesh.position.z = z;
      object.add(mesh);
      trash.push(texture, material, mesh);
      return { mesh, used: 0 };
    };
    return {
      things,
      cork: poolOf(CORK, opaque, true),
      shades: pictureOf(canvasTexture(256, 128, paintShade), -188, false),
      pools: pictureOf(canvasTexture(128, 128, paintGlow), -187, true),
      flames: pictureOf(canvasTexture(64, 96, paintFlame), seenAt(0, 0, FLAME).z, true),
      halos: pictureOf(canvasTexture(128, 128, paintGlow), 440, true),
      lanes: pictureOf(canvasTexture(64, 256, paintLane), -60, false),
      marks: pictureOf(canvasTexture(96, 96, paintMark), 190, false),
    };
  };
  /** Made when the first run shows: most games have none. */
  let tools: ReturnType<typeof makeAll> | null = null;

  /** Puts a picture of the size `wide` x `high` at a place, turned by `angle`. */
  const put = (
    pool: Pool,
    at: { x: number; y: number },
    [wide, high]: [number, number],
    angle: number,
    color: Color,
  ) => {
    if (pool.used >= MOST * 2) return;
    matrix.compose(
      place.set(at.x, at.y, 0),
      turn.setFromAxisAngle(UP, angle),
      size.set(wide, high, 1),
    );
    pool.mesh.setMatrixAt(pool.used, matrix);
    pool.mesh.setColorAt(pool.used, color);
    pool.used += 1;
  };
  const finish = (pool: Pool) => {
    pool.mesh.count = pool.used;
    pool.mesh.instanceMatrix.needsUpdate = true;
    if (pool.mesh.instanceColor !== null) pool.mesh.instanceColor.needsUpdate = true;
    pool.used = 0;
  };

  /** The place of a thing as a matrix: it stands, leans, falls, rolls or flies. Returns its height over the table. */
  const standAs = (bottle: Bottle, at: { x: number; y: number }, alpha: number): number => {
    const { id, aimX, aimY } = bottle;
    const age = (bottle.stateTicks + alpha) / 120;
    if (bottle.state === "rolling" || bottle.state === "flying") {
      const flies = bottle.state === "flying";
      const radius = BOTTLES.radius[bottle.thing];
      // It lies with its axis at this height. Its place in the picture is the one of the sim.
      const height = flies ? radius + Math.min(age / 0.4, 1) * 150 : radius + 4;
      const grow = (CAMERA - height) / (CAMERA - FLIGHT);
      const small = (flies ? 1 : LYING.size) * grow;
      const lies = flies ? Math.min(age / 0.12, 1) : 1;
      axis.set(-aimY, aimX, 0).normalize();
      turn.setFromAxisAngle(axis, (lies * Math.PI) / 2);
      turn.multiply(spin.setFromAxisAngle(UP, flies ? age * 9 : (at.x / radius) * -aimY));
      const back = LYING.foot * small * lies;
      place.set(at.x * grow - aimX * back, at.y * grow - aimY * back, height * lies);
      matrix.compose(place, turn, size.setScalar(small));
      return height;
    }
    const swing = swings.get(id);
    let lean = 0;
    if (bottle.state === "knocked") {
      lean = fallAfter(age);
      axis.set(-aimY, aimX, 0).normalize();
    } else if (swing !== undefined) {
      lean = swingAfter(swing.seconds);
      axis.set(-swing.y, swing.x, 0).normalize();
    } else axis.copy(UP);
    turn.setFromAxisAngle(axis, lean);
    turn.multiply(spin.setFromAxisAngle(UP, labelTurn(at.x, id)));
    // A thing that lies is as high as it is thick.
    const lift = bottle.state === "knocked" ? Math.sin(lean) * BOTTLES.radius[bottle.thing] : 0;
    matrix.compose(place.set(at.x, at.y, lift), turn, size.setScalar(1));
    return lift;
  };

  const shadeColor = new Color("#ffffff");
  const warmColor = new Color("#d9752a");
  const flameColor = new Color("#ffffff").multiplyScalar(GLOW * 0.6);
  const haloColor = new Color("#ff8a35");

  return {
    object,
    update(state, { alpha, seconds, events }, hazeNow) {
      const show = state.wave.bottles !== undefined;
      object.visible = show;
      if (!show) {
        swings.clear();
        return;
      }
      haze.copy(hazeNow);
      tools ??= makeAll();
      time.value += seconds;
      const all = tools;
      const bottles = state.enemies.filter((enemy): enemy is Bottle => enemy.kind === "bottle");
      const wasps = state.enemies.filter((enemy): enemy is Chaser => enemy.kind === "chaser");
      for (const [id, swing] of swings) {
        swing.seconds += seconds;
        if (swing.seconds > 1.2) swings.delete(id);
      }
      for (const event of events) {
        if (event.type !== "bottle-clink" && event.type !== "chaser-crash") continue;
        const bottle = bottles.find(({ id }) => id === event.id);
        if (bottle === undefined) continue;
        const x = bottle.x - event.x;
        const y = bottle.y - event.y;
        // Many stones in a row keep it in its swing: it does not start again with each one.
        const now = swings.get(bottle.id);
        if (now === undefined || now.seconds > 0.18)
          swings.set(bottle.id, { seconds: 0, x, y: y + 0.01 });
      }
      const candles = bottles
        .filter(({ thing, state: now }) => thing === "light" && now === "standing")
        .map((bottle) => between(bottle, alpha));

      for (const bottle of bottles) {
        const at = between(bottle, alpha);
        const { id, thing } = bottle;
        const height = standAs(bottle, at, alpha);
        const warm = candles.reduce((sum, candle) => {
          const far = Math.hypot(candle.x - at.x, candle.y - at.y) / WARM_REACH;
          return sum + (thing === "light" ? 0 : 0.55 / (1 + far * far * far));
        }, 0);
        const foam = bottle.popped ? 0 : Math.min(bottle.fizz / BOTTLES.fizz, 1);
        const tints = TINTS[thing];
        tint.set(tints[id % tints.length] ?? "#ffffff");
        for (const pool of all.things[thing]) pool.add(matrix, tint, foam, Math.min(warm, 0.8));
        if (thing === "sparkling" && !bottle.popped) all.cork.add(matrix, tint, foam, 0);

        // Its shade on the table, away from the moon (it is at the top left). It is as long as the thing is tall.
        const foot = seenAt(at.x, at.y, 0);
        const radius = BOTTLES.radius[thing] * foot.scale;
        if (bottle.state === "standing") {
          const long = radius * 2.1 + TOP_OF[thing] * 0.5;
          const angle = -0.75;
          const shift = long / 2 - radius * 1.15;
          const spot = { x: foot.x + Math.cos(angle) * shift, y: foot.y + Math.sin(angle) * shift };
          put(all.shades, spot, [long, radius * 2.7], angle, shadeColor);
        } else {
          const drop = height * 0.45;
          const angle = Math.atan2(bottle.aimY, bottle.aimX);
          put(
            all.shades,
            { x: at.x + 14 + drop, y: at.y - 18 - drop },
            [330, radius * 2.6],
            angle,
            shadeColor,
          );
        }
        if (thing === "light" && bottle.state === "standing") {
          const flicker =
            1 + 0.05 * Math.sin(time.value * 11 + id) + 0.04 * Math.sin(time.value * 23 + id * 3);
          const top = seenAt(at.x, at.y, FLAME);
          put(all.pools, foot, [460 * flicker, 460 * flicker], 0, warmColor);
          const sway = Math.sin(time.value * 7 + id) * 0.12;
          put(all.flames, { x: top.x, y: top.y + 5 }, [30, 46 * flicker], sway, flameColor);
          put(all.halos, top, [190 * flicker, 190 * flicker], 0, haloColor);
        }
        // The foam of the sparkling wine: it drives a bottle that flies, and it wells out of one at the finish.
        if (seconds > 0 && thing === "sparkling") {
          if (bottle.state === "flying") particles.burst(at.x, at.y - 150, FOAM);
          else if (bottle.popped) {
            const top = seenAt(at.x, at.y, TOP_OF.sparkling);
            particles.burst(top.x, top.y, FOAM);
          } else if (foam > 0.3) {
            const top = seenAt(at.x, at.y, TOP_OF.sparkling);
            particles.burst(top.x, top.y, FIZZ);
          }
        }
      }
      // Seven and the wasps have a small shade on the table: they fly over it.
      const flying = wasps.map((wasp) => between(wasp, alpha));
      if (state.over !== "lost") flying.push(state.player);
      for (const at of flying) {
        const foot = seenAt(at.x, at.y, 0);
        put(all.shades, { x: foot.x + 42, y: foot.y - 48 }, [92, 78], -0.75, shadeColor);
      }
      for (const wasp of wasps) {
        const at = between(wasp, alpha);
        if (wasp.state === "coming") {
          // The mark at the bottom edge: here a wasp comes.
          const beat = 1 + 0.16 * Math.sin(wasp.stateTicks * 0.14);
          const edge = { x: at.x, y: -FIELD.height / 2 + 42 };
          put(all.marks, edge, [58 * beat, 58 * beat], 0, shadeColor);
        }
        if (wasp.state === "buzzing") {
          // Its lane: there it will shoot up.
          const long = FIELD.height / 2 - at.y;
          const grown = long * Math.min((wasp.stateTicks + alpha) / 30, 1);
          put(all.lanes, { x: at.x, y: at.y + grown / 2 }, [62, grown], 0, shadeColor);
        }
      }
      for (const pools of new Set(BOTTLE_THINGS.map((thing) => all.things[thing]))) {
        for (const pool of pools) pool.finish();
      }
      all.cork.finish();
      for (const pool of [all.shades, all.pools, all.flames, all.halos, all.lanes, all.marks]) {
        finish(pool);
      }
      particles.update(seconds);
    },
    reset() {
      swings.clear();
      particles.reset();
    },
    dispose() {
      for (const one of trash) one.dispose();
      particles.dispose();
    },
  };
}
