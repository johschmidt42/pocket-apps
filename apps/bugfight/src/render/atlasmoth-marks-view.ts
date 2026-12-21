import {
  CircleGeometry,
  Color,
  Group,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  PlaneGeometry,
  RingGeometry,
} from "three";
import { ATLAS_MOTH } from "../content/atlasmoth.ts";
import { atlasMothOf, atlasMothPhase, cobraHead, cobraPose } from "../sim/atlasmoth-body.ts";
import { FIELD, TICK_SECONDS } from "../sim/field.ts";
import type { Point } from "../sim/enemy-helpers.ts";
import type { AtlasMoth, GameState } from "../sim/state.ts";
import { LAYER } from "./stage.ts";

/**
 * The marks of the Atlas Moth (`sim/atlasmoth.ts`) on the floor, under the enemies:
 * - its wind: long dusty strokes that run over the field to the side to which it bends the stones;
 * - the mark of a snake head: a pink ring at the place where it strikes, and a row of dots from the head to it. The ring
 *   closes while the head rears; when the aim is fixed, it beats;
 * - its shadow in the threat display: a dark spot with a pink rim, as wide as its fall;
 * - the line of its dive at the end of the spiral, with a ring at its end.
 */
export type AtlasMothMarksView = {
  object: Group;
  update: (state: GameState, seconds: number) => void;
  /** A new game: the wind starts again. */
  reset: () => void;
  dispose: () => void;
};

/** The color of all enemy danger (see `drops-view.ts`). */
const HOT_PINK = "#ff2e88";
const STROKES = 24;
const MOST_DOTS = 40;
/** The strokes of the wind run this fast at its full strength. */
const WIND_SPEED = 1100;

const clear = (color: string | Color) =>
  new MeshBasicMaterial({ color, transparent: true, depthWrite: false });

function create() {
  const square = new PlaneGeometry(1, 1);
  const disc = new CircleGeometry(1, 40);
  const ringShape = new RingGeometry(0.9, 1, 56);

  const strokes = new InstancedMesh(square, clear("#efe4cf"), STROKES);
  strokes.position.z = LAYER.mark + 1;
  strokes.frustumCulled = false;

  const dots = new InstancedMesh(disc, clear(HOT_PINK), MOST_DOTS);
  dots.position.z = LAYER.mark + 3;
  dots.frustumCulled = false;

  const ring = new Mesh(ringShape, clear(new Color(HOT_PINK).multiplyScalar(1.2)));
  ring.position.z = LAYER.mark + 3;

  const shadow = new Mesh(disc, clear("#1c0a08"));
  shadow.position.z = LAYER.mark + 2;
  const rim = new Mesh(ringShape, clear(HOT_PINK));
  rim.position.z = LAYER.mark + 3;

  return { square, disc, ringShape, strokes, dots, ring, shadow, rim };
}
type Parts = ReturnType<typeof create>;

const place = new Object3D();

/** The strokes of the wind: `drift` is how far the wind carried them up to now. */
function showWind({ strokes }: Parts, wind: number, drift: number, time: number): void {
  const power = Math.abs(wind);
  strokes.visible = power > 0.02;
  if (!strokes.visible) return;
  const wide = FIELD.width + 600;
  for (let index = 0; index < STROKES; index++) {
    const row = ((index * 0.618) % 1) * FIELD.height - FIELD.height / 2;
    const y = row + 14 * Math.sin(time * 1.4 + index);
    const start = ((index * 0.382 * 7) % 1) * wide + drift * (0.8 + 0.4 * ((index * 0.27) % 1));
    const x = (((start % wide) + wide) % wide) - wide / 2;
    place.position.set(x, y, 0);
    place.rotation.z = 0.06 * Math.sin(time * 2 + index);
    place.scale.set(70 + 200 * power, (2 + (index % 3)) * (0.5 + power), 1);
    place.updateMatrix();
    strokes.setMatrixAt(index, place.matrix);
  }
  place.rotation.z = 0;
  strokes.instanceMatrix.needsUpdate = true;
  strokes.material.opacity = 0.32 * power;
}

/** A row of dots from `from` to `to`. They run to `to`. Returns the next free dot. */
function putDots(dots: InstancedMesh, from: Point, to: Point, first: number, time: number): number {
  const far = Math.hypot(to.x - from.x, to.y - from.y);
  const gap = 46;
  let count = first;
  for (let step = 0; step * gap < far && count < MOST_DOTS; step++) {
    const along = Math.min((step + ((time * 2.6) % 1)) * gap, far) / Math.max(far, 1);
    place.position.set(from.x + (to.x - from.x) * along, from.y + (to.y - from.y) * along, 0);
    place.scale.setScalar(6 + 2 * along);
    place.updateMatrix();
    dots.setMatrixAt(count, place.matrix);
    count += 1;
  }
  return count;
}

/** The ring at a mark: wide at first, it closes to `radius`. A fixed aim beats. */
function putRing(
  ring: Mesh<RingGeometry, MeshBasicMaterial>,
  at: Point,
  radius: number,
  part: number,
  locked: boolean,
  time: number,
): void {
  ring.visible = true;
  ring.position.x = at.x;
  ring.position.y = at.y;
  ring.scale.setScalar(radius * (1.9 - 0.9 * Math.min(part, 1)));
  ring.material.opacity = locked ? 0.75 + 0.25 * Math.sin(time * 40) : 0.3 + 0.5 * part;
}

/** How far the moth is in its state now, in seconds. */
const secondsIn = (boss: AtlasMoth): number => boss.stateTicks * TICK_SECONDS;

/** The marks of the snake head and of the dive. */
function showAims(parts: Parts, boss: AtlasMoth, time: number): void {
  const { dots, ring } = parts;
  ring.visible = false;
  let count = 0;
  const mark = { x: boss.markX, y: boss.markY };
  const pose = cobraPose(boss);
  if (boss.state === "rearing" && pose !== null) {
    const { rearSeconds } = atlasMothPhase(boss);
    const part = secondsIn(boss) / rearSeconds;
    const locked = secondsIn(boss) >= rearSeconds - ATLAS_MOTH.cobra.lockSeconds;
    putRing(ring, mark, ATLAS_MOTH.cobra.headRadius * 1.2, part, locked, time);
    count = putDots(dots, cobraHead(boss, pose), mark, count, time);
  }
  if (boss.state === "aiming") {
    const { aimSeconds, lockSeconds } = ATLAS_MOTH.spiral;
    const part = secondsIn(boss) / aimSeconds;
    const locked = secondsIn(boss) >= aimSeconds - lockSeconds;
    putRing(ring, mark, ATLAS_MOTH.radius * 1.3, part, locked, time);
    count = putDots(dots, boss, mark, count, time);
  }
  dots.count = count;
  dots.visible = count > 0;
  dots.instanceMatrix.needsUpdate = true;
  dots.material.opacity = 0.75;
}

/** Its shadow in the threat display: it grows darker while it is high, and its rim beats when the place is fixed. */
function showShadow({ shadow, rim }: Parts, boss: AtlasMoth, time: number): void {
  const shows = boss.state === "shadowing" || boss.state === "falling";
  shadow.visible = shows;
  rim.visible = shows;
  if (!shows) return;
  const { shadowSeconds, lockSeconds, slamRadius } = ATLAS_MOTH.display;
  const part = boss.state === "falling" ? 1 : Math.min(secondsIn(boss) / shadowSeconds, 1);
  const locked = boss.state === "falling" || secondsIn(boss) >= shadowSeconds - lockSeconds;
  for (const mesh of [shadow, rim]) {
    mesh.position.x = boss.markX;
    mesh.position.y = boss.markY;
  }
  shadow.scale.setScalar(slamRadius * (0.7 + 0.3 * part));
  shadow.material.opacity = 0.18 + 0.3 * part;
  rim.scale.setScalar(slamRadius * (1 + 0.02 * Math.sin(time * 30)));
  rim.material.opacity = locked ? 0.7 + 0.3 * Math.sin(time * 40) : 0.25 + 0.45 * part;
}

export function createAtlasMothMarksView(): AtlasMothMarksView {
  const object = new Group();
  object.name = "atlasmoth-marks";
  object.visible = false;
  const parts = create();
  const { strokes, dots, ring, shadow, rim } = parts;
  object.add(strokes, dots, ring, shadow, rim);
  let drift = 0;
  return {
    object,
    update(state, seconds) {
      const boss = atlasMothOf(state);
      object.visible = boss !== undefined && boss.state !== "waiting";
      if (boss === undefined || !object.visible) return;
      const time = state.tick * TICK_SECONDS;
      drift += boss.wind * WIND_SPEED * seconds;
      showWind(parts, boss.wind, drift, time);
      showAims(parts, boss, time);
      showShadow(parts, boss, time);
    },
    reset() {
      drift = 0;
    },
    dispose() {
      for (const shape of [parts.square, parts.disc, parts.ringShape]) shape.dispose();
      for (const mesh of [ring, shadow, rim]) mesh.material.dispose();
      for (const mesh of [strokes, dots]) {
        mesh.material.dispose();
        mesh.dispose();
      }
    },
  };
}
