import {
  Color,
  Group,
  Mesh,
  MeshBasicMaterial,
  SphereGeometry,
  TorusGeometry,
  type BufferGeometry,
} from "three";
import { bodyOf } from "../content/enemies.ts";
import { SILK_BOMB } from "../content/weapons.ts";
import { TICKS_PER_SECOND } from "../sim/field.ts";
import type { GameState } from "../sim/state.ts";
import { LAYER } from "./stage.ts";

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

const WRAP_TICKS = Math.round(SILK_BOMB.wrapSeconds * TICKS_PER_SECOND);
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

type Wrap = { group: Group; threads: Mesh[] };

export function createCocoonsView(): CocoonsView {
  const object = new Group();
  object.name = "cocoons";
  // In front of the enemies, behind the shots.
  object.position.z = LAYER.shots - 40;

  const ball: BufferGeometry = new SphereGeometry(1, 20, 14);
  const ring: BufferGeometry = new TorusGeometry(1, 0.06, 5, 40);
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
    group.add(new Mesh(ball, veil));
    const threads = THREADS.map(({ turn }) => {
      const mesh = new Mesh(ring, thread);
      mesh.rotation.set(...turn);
      group.add(mesh);
      return mesh;
    });
    object.add(group);
    return { group, threads };
  };

  return {
    object,
    update(state, alpha, seconds) {
      time += seconds;
      const shown = new Set<number>();
      for (const cocoon of state.cocoons) {
        if (cocoon.wrapTicks <= 0) continue;
        const enemy = state.enemies.find((candidate) => candidate.id === cocoon.id);
        if (enemy === undefined) continue;
        shown.add(enemy.id);
        let wrap = wraps.get(enemy.id);
        if (wrap === undefined) {
          wrap = create();
          wraps.set(enemy.id, wrap);
        }
        const age = (WRAP_TICKS - cocoon.wrapTicks) / TICKS_PER_SECOND;
        const left = cocoon.wrapTicks / TICKS_PER_SECOND;
        // The threads close from far out. At the end, they shake and get loose.
        const close = Math.min(age / CLOSE_SECONDS, 1);
        const loose = Math.max(1 - left / WARN_SECONDS, 0);
        const shake = loose * Math.sin(time * 38 + enemy.id) * 0.08;
        const radius = bodyOf(enemy.kind).radius * SIZE;
        wrap.group.position.set(
          enemy.prevX + (enemy.x - enemy.prevX) * alpha,
          enemy.prevY + (enemy.y - enemy.prevY) * alpha,
          0,
        );
        // A cocoon is a little longer than wide, as the bodies are.
        wrap.group.scale.set(radius, radius * 1.12, radius * 0.6);
        wrap.group.rotation.z = shake;
        wrap.threads.forEach((mesh, index) => {
          const size = THREADS[index]?.size ?? 1;
          const open = 1 + 1.6 * (1 - close) ** 2 + loose * 0.18 * (1 + Math.sin(index * 2.1));
          mesh.scale.setScalar(size * open);
        });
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
      ring.dispose();
      veil.dispose();
      thread.dispose();
    },
  };
}
