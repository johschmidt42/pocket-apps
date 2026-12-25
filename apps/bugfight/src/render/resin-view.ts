import { Group, Mesh, MeshBasicMaterial, PlaneGeometry } from "three";
import { bodyOf } from "../content/enemies.ts";
import type { SimEvent } from "../sim/events.ts";
import type { GameState } from "../sim/state.ts";
import { between } from "./between.ts";
import { paintAmber, paintResin } from "./pod-painter.ts";
import { LAYER } from "./stage.ts";

/**
 * The resin of the resin stones: a splash of gold that spreads over the circle in which the enemies stick, and a thick
 * golden spot under each enemy that sticks. Hard resin (the last step) closes over the enemy. The drops that fall from it are particles (`effects.ts`).
 */
export type ResinView = {
  object: Group;
  update: (state: GameState, events: SimEvent[], alpha: number, seconds: number) => void;
  /** Forgets the splashes: a new game starts. */
  reset: () => void;
  dispose: () => void;
};

/** The picture of the splash is this many times as large as its circle. */
const PICTURE = 2.4;
/** A splash spreads in the first part of this time, and fades until its end. */
const SPLASH_SECONDS = 0.42;
/**
 * How strong a splash covers the field. A splash with a radius over `THIN_FROM` is thinner: the wide ones of the last step
 * lie on each other, and the enemies must stay easy to see.
 */
const SPLASH_OPACITY = 0.42;
const THIN_FROM = 85;
/** No more splashes than this at one time: a fast shooter makes many. The oldest one goes. */
const MOST_SPLASHES = 10;
/** The spot under a sticky enemy, in radii of the enemy. It gets small in its last ticks. */
const SPOT_SIZE = 3.5;
const DRY_TICKS = 24;
/** The hard resin over a stiff enemy, in radii of the enemy, and its place in front of the enemies. */
const HARD = { size: 3.7, z: LAYER.shots + 30 };

type Splash = { x: number; y: number; radius: number; seconds: number; turn: number };

export function createResinView(): ResinView {
  const object = new Group();
  object.name = "resin";
  // Under the enemies, over the gas.
  object.position.z = -60;
  const plane = new PlaneGeometry(1, 1);
  const texture = paintResin();
  const spotMaterial = new MeshBasicMaterial({
    map: texture,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
  });
  const splashes = Array.from({ length: MOST_SPLASHES }, () => {
    const material = spotMaterial.clone();
    const mesh = new Mesh(plane, material);
    mesh.visible = false;
    object.add(mesh);
    return { mesh, material };
  });
  const amber = paintAmber();
  const hardMaterial = new MeshBasicMaterial({ map: amber, transparent: true, depthWrite: false });
  const spots: Mesh[] = [];
  const shells: Mesh[] = [];
  let live: Splash[] = [];

  return {
    object,
    update(state, events, alpha, seconds) {
      for (const event of events) {
        if (event.type !== "seed-stick") continue;
        const { x, y, radius } = event;
        live.push({ x, y, radius, seconds: 0, turn: x * 0.21 + y * 0.17 });
      }
      live = live.slice(-MOST_SPLASHES);
      for (const splash of live) splash.seconds += seconds;
      live = live.filter((splash) => splash.seconds < SPLASH_SECONDS);
      splashes.forEach(({ mesh, material }, index) => {
        const splash = live[index];
        mesh.visible = splash !== undefined;
        if (splash === undefined) return;
        const part = splash.seconds / SPLASH_SECONDS;
        const open = 1 - (1 - Math.min(part * 2.6, 1)) ** 2;
        mesh.position.set(splash.x, splash.y, 1);
        mesh.rotation.z = splash.turn;
        mesh.scale.setScalar(splash.radius * PICTURE * (0.25 + 0.75 * open));
        material.opacity =
          SPLASH_OPACITY * Math.min(THIN_FROM / splash.radius, 1) * Math.min((1 - part) * 1.8, 1);
      });

      let used = 0;
      for (const { id, ticks } of state.sticky) {
        const enemy = state.enemies.find((candidate) => candidate.id === id);
        if (enemy === undefined) continue;
        let spot = spots[used];
        if (spot === undefined) {
          spot = new Mesh(plane, spotMaterial);
          spots.push(spot);
          object.add(spot);
        }
        used += 1;
        const at = between(enemy, alpha);
        spot.visible = true;
        spot.position.set(at.x, at.y - 2, 0);
        spot.rotation.z = id * 1.7;
        spot.scale.setScalar(
          bodyOf(enemy.kind).radius * SPOT_SIZE * (0.4 + 0.6 * Math.min(ticks / DRY_TICKS, 1)),
        );
      }
      for (const spot of spots.slice(used)) spot.visible = false;

      let closed = 0;
      for (const { id, ticks } of state.stiff) {
        const enemy = state.enemies.find((candidate) => candidate.id === id);
        if (enemy === undefined || ticks <= 0) continue;
        const shell = shells[closed] ?? new Mesh(plane, hardMaterial);
        if (closed === shells.length) {
          shells.push(shell);
          object.add(shell);
        }
        closed += 1;
        const at = between(enemy, alpha);
        shell.visible = true;
        shell.position.set(at.x, at.y, HARD.z);
        shell.scale.setScalar(bodyOf(enemy.kind).radius * HARD.size);
      }
      for (const shell of shells.slice(closed)) shell.visible = false;
    },
    reset() {
      live = [];
    },
    dispose() {
      plane.dispose();
      texture.dispose();
      spotMaterial.dispose();
      amber.dispose();
      hardMaterial.dispose();
      for (const { material } of splashes) material.dispose();
    },
  };
}
