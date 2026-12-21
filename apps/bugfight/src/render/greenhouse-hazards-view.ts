import { Group } from "three";
import type { SimEvent } from "../sim/events.ts";
import type { GameState } from "../sim/state.ts";
import { createHeatView } from "./heat-view.ts";
import { createPoisonView } from "./poison-view.ts";

/**
 * The two hazards of the greenhouse with no kind of their own: the poison of the gardener (`poison-view.ts`) and the
 * midday heat (`heat-view.ts`). `floor` lies on the floor, under the enemies; `over` is over the enemies.
 */
export type GreenhouseHazardsView = {
  floor: Group;
  over: Group;
  update: (state: GameState, alpha: number, seconds: number, events: readonly SimEvent[]) => void;
  reset: () => void;
  dispose: () => void;
};

export function createGreenhouseHazardsView(): GreenhouseHazardsView {
  const poison = createPoisonView();
  const heat = createHeatView();
  const floor = new Group();
  floor.name = "greenhouseHazards";
  floor.add(poison.floor, heat.floor);
  const over = new Group();
  over.name = "greenhouseHazardsOver";
  over.add(poison.over, heat.over);
  return {
    floor,
    over,
    update(state, alpha, seconds, events) {
      poison.update(state, alpha, seconds, events);
      heat.update(state, alpha, seconds, events);
    },
    reset() {
      poison.reset();
      heat.reset();
    },
    dispose() {
      poison.dispose();
      heat.dispose();
    },
  };
}
