import {
  Color,
  Euler,
  Group,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  SphereGeometry,
  TorusGeometry,
  type BufferGeometry,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { bodyOf } from "../content/enemies.ts";
import { TICKS_PER_SECOND } from "../sim/field.ts";
import type { GameState } from "../sim/state.ts";
import { LAYER } from "./stage.ts";
import { between } from "./between.ts";

/**
 * The silk around the wrapped enemies: a pale veil of silk and white threads in all directions. The threads close
 * around the enemy when the net catches it. Before the silk tears, the threads shake and loosen: the player sees that
 * the enemy gets free soon. The bits of the torn silk come from `effects.ts`.
 */
export type CocoonsView = {
  object: Group;
  update: (state: GameState, alpha: number, seconds: number) => void;
  dispose: () => void;
};

/** The threads close in this time. */
const CLOSE_SECONDS = 0.25;
/** In this last time before the silk tears, the threads shake and loosen. */
const WARN_SECONDS = 0.7;
/** The cocoon is this much larger than the body of the enemy. */
const SIZE = 1.25;
/**
 * The threads: each one goes around the enemy in another direction (three angles), with its own size. They are not
 * even: a cocoon is wound in a hurry.
 */
const THREADS: { turn: [number, number, number]; size: number }[] = [
  { turn: [0.35, 0, 0], size: 1 },
  { turn: [1.2, 0.2, 0.5], size: 0.94 },
  { turn: [-0.9, 0.8, 0], size: 1.04 },
  { turn: [0.5, -1.2, 1.1], size: 0.9 },
  { turn: [1.55, 0, 2.2], size: 1.06 },
  { turn: [-0.3, 1.45, 0.9], size: 0.97 },
  { turn: [1.0, -0.6, -0.7], size: 0.86 },
  { turn: [-1.3, -0.3, 1.9], size: 1.02 },
];
/** The threads are white, but not brighter than white: a cocoon does not glow, and the enemy shows through it. */
const SILK = new Color("#f1eff7");

/**
 * All threads in one geometry: a cocoon is two meshes (the veil and the threads), not nine. A computer without a
 * graphics card draws a net over a block of ants fast enough.
 */
function threadsGeometry(): BufferGeometry {
  const ring = new TorusGeometry(1, 0.06, 5, 40);
  const parts = THREADS.map(({ turn, size }) =>
    ring
      .clone()
      .applyMatrix4(new Matrix4().makeRotationFromEuler(new Euler(...turn)))
      .applyMatrix4(new Matrix4().makeScale(size, size, size)),
  );
  const merged = mergeGeometries(parts);
  ring.dispose();
  for (const part of parts) part.dispose();
  return merged;
}

type Wrap = {
  group: Group;
  threads: Mesh;
  /** The full time of the cocoon in ticks: the most that this picture saw (the power of the silk bomb makes it longer). */
  full: number;
};

export function createCocoonsView(): CocoonsView {
  const object = new Group();
  object.name = "cocoons";
  // In front of the enemies, behind the shots.
  object.position.z = LAYER.shots - 40;

  const ball: BufferGeometry = new SphereGeometry(1, 20, 14);
  const rings = threadsGeometry();
  const veil = new MeshBasicMaterial({
    color: "#f4f2ff",
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
  });
  const thread = new MeshBasicMaterial({ color: SILK });
  /** One picture per wrapped enemy, by its id. */
  const wraps = new Map<number, Wrap>();
  let time = 0;

  const create = (): Wrap => {
    const group = new Group();
    const threads = new Mesh(rings, thread);
    group.add(new Mesh(ball, veil), threads);
    object.add(group);
    return { group, threads, full: 0 };
  };

  return {
    object,
    update(state, alpha, seconds) {
      time += seconds;
      const shown = new Set<number>();
      for (const cocoon of state.cocoons) {
        // The sand of the funnel of the ant lion holds an enemy too, but it has no silk.
        if (cocoon.wrapTicks <= 0 || cocoon.sand === true) continue;
        const enemy = state.enemies.find((candidate) => candidate.id === cocoon.id);
        if (enemy === undefined) continue;
        shown.add(enemy.id);
        let wrap = wraps.get(enemy.id);
        if (wrap === undefined) {
          wrap = create();
          wraps.set(enemy.id, wrap);
        }
        wrap.full = Math.max(wrap.full, cocoon.wrapTicks);
        const age = (wrap.full - cocoon.wrapTicks) / TICKS_PER_SECOND;
        const left = cocoon.wrapTicks / TICKS_PER_SECOND;
        // The threads close from far out. At the end, they shake and get loose.
        const close = Math.min(age / CLOSE_SECONDS, 1);
        const loose = Math.max(1 - left / WARN_SECONDS, 0);
        const shake = loose * Math.sin(time * 38 + enemy.id) * 0.08;
        const radius = bodyOf(enemy.kind).radius * SIZE;
        const at = between(enemy, alpha);
        wrap.group.position.set(at.x, at.y, 0);
        // A cocoon is a little longer than wide, as the bodies are.
        wrap.group.scale.set(radius, radius * 1.12, radius * 0.6);
        wrap.group.rotation.z = shake;
        const throb = loose * 0.09 * (1 + Math.sin(time * 21 + enemy.id));
        wrap.threads.scale.setScalar(1 + 1.6 * (1 - close) ** 2 + throb);
        wrap.threads.rotation.set(shake, -shake, 0);
      }
      for (const [id, wrap] of wraps) {
        if (shown.has(id)) continue;
        object.remove(wrap.group);
        wraps.delete(id);
      }
    },
    dispose() {
      for (const wrap of wraps.values()) object.remove(wrap.group);
      wraps.clear();
      ball.dispose();
      rings.dispose();
      veil.dispose();
      thread.dispose();
    },
  };
}
