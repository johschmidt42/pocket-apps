import { Color, Group } from "three";
import type { Point } from "../sim/enemy-helpers.ts";
import type { SimEvent } from "../sim/events.ts";
import { linkedNets } from "../sim/silk-links.ts";
import type { GameState } from "../sim/state.ts";
import { between } from "./between.ts";
import { createRibbons, softCurve } from "./ribbons.ts";
import { LAYER } from "./stage.ts";

/**
 * The silk between the linked cocoons (the last step of the silk bomb, `sim/silk-links.ts`): each net is one web, and each
 * cocoon hangs on its nearest neighbor. Two threads twist around each other from cocoon to cocoon. When a hit runs through
 * the net, its threads flash and shake.
 */
export type SilkLinksView = {
  object: Group;
  update: (state: GameState, events: SimEvent[], alpha: number, seconds: number) => void;
  /** Forgets the flashes: a new game starts. */
  reset: () => void;
  dispose: () => void;
};

/** The places of one thread, and the most places of all threads together: 100 links of two threads with a shade each. */
const PLACES = 14;
const MOST_PLACES = PLACES * 4 * 100;
/** The flash of a hit in the net lasts this long. */
const FLASH_SECONDS = 0.28;
const SILK = new Color("#f1eff7");
const SHADE = new Color("#8f8ba6");
const BRIGHT = new Color("#d8f2ff").multiplyScalar(1.7);

/**
 * The shortest web that holds all points together: pairs of their indexes. Each new point joins at its nearest point in the
 * web. It runs in each frame: thus each point out of the web remembers its nearest point in it.
 */
export function webOf(points: readonly Point[]): [number, number][] {
  const web: [number, number][] = [];
  let outside = points
    .slice(1)
    .map((point, index) => ({ point, index: index + 1, from: 0, way: Infinity }));
  let last = { point: points[0], index: 0 };
  while (outside.length > 0) {
    const { point: joined, index: from } = last;
    let next = outside[0];
    for (const one of outside) {
      const way =
        joined === undefined ? 0 : Math.hypot(one.point.x - joined.x, one.point.y - joined.y);
      if (way < one.way) Object.assign(one, { from, way });
      if (next === undefined || one.way < next.way) next = one;
    }
    if (next === undefined) break;
    web.push([next.from, next.index]);
    last = next;
    outside = outside.filter((one) => one !== next);
  }
  return web;
}

export function createSilkLinksView(): SilkLinksView {
  const object = new Group();
  object.name = "silk-links";
  // Under the cocoons, over the enemies.
  object.position.z = LAYER.shots - 42;
  const threads = createRibbons(MOST_PLACES);
  object.add(threads.mesh);
  /** The seconds since the last hit in each net that flashes. */
  const flashes = new Map<number, number>();
  let time = 0;

  return {
    object,
    update(state, events, alpha, seconds) {
      time += seconds;
      for (const [net, age] of flashes) {
        if (age + seconds >= FLASH_SECONDS) flashes.delete(net);
        else flashes.set(net, age + seconds);
      }
      for (const event of events) if (event.type === "silk-shared") flashes.set(event.net, 0);
      threads.clear();
      for (const [net, enemies] of linkedNets(state)) {
        const flash = 1 - (flashes.get(net) ?? FLASH_SECONDS) / FLASH_SECONDS;
        const color = SILK.clone().lerp(BRIGHT, flash);
        const places = enemies.map((enemy) => between(enemy, alpha));
        for (const [one, other] of webOf(places)) {
          const from = places[one];
          const to = places[other];
          if (from === undefined || to === undefined) continue;
          const long = Math.max(Math.hypot(to.x - from.x, to.y - from.y), 1);
          const acrossX = -(to.y - from.y) / long;
          const acrossY = (to.x - from.x) / long;
          for (const side of [-1, 1]) {
            const knots = [0, 0.25, 0.5, 0.75, 1].map((part, knot) => {
              // The two threads cross at the middle; a hit makes them swing.
              const swing =
                Math.sin(time * (3 + 40 * flash) + knot * 2.1 + one) * (1.5 + 7 * flash);
              const out =
                Math.sin(part * 2 * Math.PI) * 6 * side + Math.sin(part * Math.PI) * swing;
              return {
                x: from.x + (to.x - from.x) * part + acrossX * out,
                y: from.y + (to.y - from.y) * part + acrossY * out,
              };
            });
            const curve = softCurve(knots, PLACES);
            // A darker thread under the white one: the silk shows on a bright ground too.
            threads.add(curve, () => ({ half: 4.4 + 3 * flash, color: SHADE, alpha: 0.5 }), true);
            threads.add(curve, () => ({ half: 2.4 + 1.8 * flash, color, alpha: 0.95 }));
          }
        }
      }
      threads.done();
    },
    reset() {
      flashes.clear();
    },
    dispose() {
      threads.dispose();
    },
  };
}
