import { Group } from "three";
import type { SimEvent } from "../sim/events.ts";
import type { GameState } from "../sim/state.ts";
import { createCurtainView } from "./curtain-view.ts";
import { createEchoView } from "./echo-view.ts";
import { createOrganView } from "./organ-view.ts";

/**
 * The pictures of the three hazard levels of the cave: the dripstone organ, the glowing curtain and the echo. Each one
 * paints its pictures only in its own level.
 */
export type CaveHazardsView = {
  /** Under the enemies. */
  floor: Group;
  /** Over the enemies. */
  over: Group;
  update: (state: GameState, alpha: number, seconds: number, events: readonly SimEvent[]) => void;
  reset: () => void;
  dispose: () => void;
};

export function createCaveHazardsView(): CaveHazardsView {
  const views = [createOrganView(), createCurtainView(), createEchoView()];
  const floor = new Group();
  floor.name = "caveHazards";
  const over = new Group();
  over.name = "caveHazardsOver";
  floor.add(...views.map((view) => view.floor));
  over.add(...views.map((view) => view.over));
  return {
    floor,
    over,
    update(state, alpha, seconds, events) {
      for (const view of views) view.update(state, alpha, seconds, events);
    },
    reset() {
      for (const view of views) view.reset();
    },
    dispose() {
      for (const view of views) view.dispose();
    },
  };
}
