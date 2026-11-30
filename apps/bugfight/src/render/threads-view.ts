import { BufferAttribute, BufferGeometry, Group, Line, LineBasicMaterial } from "three";
import type { GameState, Processionary } from "../sim/state.ts";
import { between } from "./between.ts";

/**
 * The silk threads of the chains of processionary caterpillars: a thin pale line through the caterpillars of each
 * chain, from the head to the end. The thread carries them: they do not fly. It lies just under the figures.
 */
export type ThreadsView = {
  object: Group;
  update: (state: GameState, alpha: number) => void;
  dispose: () => void;
};

/** A thread has a point for each caterpillar. More caterpillars in a chain than this have no thread to the end. */
const MOST_POINTS = 32;

/** The thread is under the figures (at 0). */
const DEPTH = -6;

export function createThreadsView(): ThreadsView {
  const object = new Group();
  object.name = "chain-threads";
  object.position.z = DEPTH;
  const material = new LineBasicMaterial({ color: "#f4f1e8", transparent: true, opacity: 0.75 });
  /** One line per chain. The list grows when the sim has more chains. */
  const lines: Line[] = [];

  const create = (): Line => {
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(new Float32Array(MOST_POINTS * 3), 3));
    geometry.setDrawRange(0, 0);
    const line = new Line(geometry, material);
    line.frustumCulled = false;
    object.add(line);
    return line;
  };

  return {
    object,
    update(state, alpha) {
      const chains = new Map<number, Processionary[]>();
      for (const enemy of state.enemies) {
        if (enemy.kind !== "processionary" || enemy.state === "waiting") continue;
        const members = chains.get(enemy.chain) ?? [];
        members.push(enemy);
        chains.set(enemy.chain, members);
      }
      while (lines.length < chains.size) lines.push(create());
      const ordered = [...chains.values()];
      lines.forEach((line, index) => {
        const members = (ordered[index] ?? []).sort((a, b) => a.behind - b.behind);
        const positions = line.geometry.getAttribute("position");
        const count = Math.min(members.length, MOST_POINTS);
        members.slice(0, count).forEach((member, point) => {
          const at = between(member, alpha);
          positions.setXYZ(point, at.x, at.y, 0);
        });
        positions.needsUpdate = true;
        line.geometry.setDrawRange(0, count >= 2 ? count : 0);
      });
    },
    dispose() {
      for (const line of lines) line.geometry.dispose();
      material.dispose();
    },
  };
}
