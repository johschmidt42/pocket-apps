import { BufferAttribute, BufferGeometry, Group, Line, LineBasicMaterial } from "three";
import { membersOf, pointOn } from "../sim/processionaries.ts";
import type { GameState } from "../sim/state.ts";

/**
 * The silk threads of the chains of processionary caterpillars: a thin pale line along the way of the head of each
 * chain, from the head to the last caterpillar. The thread carries them: they do not fly. It lies just under the
 * figures, and it shows over a gap too.
 */
export type ThreadsView = {
  object: Group;
  update: (state: GameState) => void;
  dispose: () => void;
};

/** The thread has a point each this way along the trail. */
const STEP = 10;

/** The most points of one thread: enough for a chain of 31 caterpillars at a spacing of 40. */
const MOST_POINTS = 128;

/** The figures are at the depth 0: the thread is a little behind them. */
const DEPTH = -6;

export function createThreadsView(): ThreadsView {
  const object = new Group();
  object.name = "chain-threads";
  object.position.z = DEPTH;
  const material = new LineBasicMaterial({ color: "#f4f1e8", transparent: true, opacity: 0.75 });
  /** One line per chain, at the number of the chain. The list grows when the sim has more chains. */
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
    update(state) {
      for (const chain of state.chains) {
        while (lines.length <= chain.id) lines.push(create());
      }
      lines.forEach((line, id) => {
        const chain = state.chains.find((one) => one.id === id);
        const last = chain === undefined ? undefined : membersOf(state, id).at(-1);
        const positions = line.geometry.getAttribute("position");
        let count = 0;
        if (chain !== undefined && last !== undefined) {
          // From the head back to the last caterpillar.
          for (let way = 0; way <= last.behind && count < MOST_POINTS; way += STEP) {
            const point = pointOn(chain, chain.crawled - way);
            positions.setXYZ(count, point.x, point.y, 0);
            count += 1;
          }
        }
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
