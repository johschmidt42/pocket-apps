import { Mesh, type Object3D } from "three";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { waveOfHazard } from "../content/campaign.ts";
import { createBot } from "../sim/bot.ts";
import type { SimEvent } from "../sim/events.ts";
import { harvesterTargets } from "../sim/harvester-hits.ts";
import { createState, type GameState } from "../sim/state.ts";
import { step } from "../sim/step.ts";
import { createHarvesterView } from "./harvester-view.ts";

// One test plays the whole level.
vi.setConfig({ testTimeout: 60_000 });

/** jsdom has no canvas: a fake one that takes each call and each property. */
function fakeCanvas() {
  const gradient = { addColorStop: () => undefined };
  const context = new Proxy<Record<string, unknown>>(
    {},
    {
      get: (_target, name) =>
        String(name).startsWith("create") ? () => gradient : () => undefined,
      set: () => true,
    },
  );
  return vi
    .spyOn(HTMLCanvasElement.prototype, "getContext")
    .mockImplementation((() => context) as never);
}
const isMesh = (object: Object3D): object is Mesh => object instanceof Mesh;
/** The number of the sprites that show: a batch has one mesh for many of them. */
function seen(object: Object3D): number {
  if (!object.visible) return 0;
  const own = isMesh(object) ? object.count : 0;
  return object.children.reduce((sum, child) => sum + seen(child), own);
}

beforeEach(() => {
  fakeCanvas();
});

describe("the picture of the harvester", () => {
  it("paints nothing in other levels", () => {
    const paint = fakeCanvas();
    const view = createHarvesterView();
    view.update(createState(1), 1, 0.1, []);
    expect(seen(view.floor)).toBe(0);
    expect(seen(view.over)).toBe(0);
    expect(paint).not.toHaveBeenCalled();
    view.reset();
    view.dispose();
  });

  it("shows each act of the level: the animals, the reel, the heads, the parts, the steam and the seeds", () => {
    const view = createHarvesterView();
    const state = createState(3, waveOfHazard("harvester"), { toughness: 0.4 });
    const machine = state.attacks.harvester;
    Object.assign(state.player, { level: 7, barrel: "double", barrelStep: 3 });
    const bot = createBot();
    /** Plays in 20 pictures per second until the condition is true. */
    const until = (ready: () => boolean, more: SimEvent[] = []) => {
      for (let frame = 0; frame < 1200; frame++) {
        const events: SimEvent[] = [...more];
        for (let tick = 0; tick < 6; tick++) {
          state.player.safeTicks = 100;
          state.player.spots = 7;
          events.push(...step(state, bot(state)));
        }
        view.update(state, 0.5, 0.05, events);
        if (ready()) return;
      }
      throw new Error(`the machine never came so far: ${machine.act} ${String(machine.station)}`);
    };
    const blow = (game: GameState) => {
      for (const target of harvesterTargets(game, machine, [])) target.hit(1e7);
    };
    until(() => machine.act === "chasing" && machine.front > -420);
    expect(seen(view.floor)).toBeGreaterThan(10);
    expect(seen(view.over)).toBeGreaterThan(3);
    // The bot does not always burst a head or hit a clod.
    const at = { x: 0, y: 200 };
    until(
      () => machine.act === "jammed",
      [
        { type: "harvester-head-bursts", ...at },
        { type: "harvester-clod-hit", id: 1, ...at },
      ],
    );
    until(() => machine.heads.some(({ ticks }) => ticks > 150));
    until(() => machine.act === "breaking");
    machine.fuses.fill(1e6);
    for (let station = 0; station < 4; station++) {
      until(() => machine.act === "holding" && machine.station === station);
      until(() => machine.beat.phase === "warn");
      until(() => machine.beat.phase === "work");
      until(() => machine.beat.phase === "rest");
      expect(seen(view.floor)).toBeGreaterThan(10);
      blow(state);
    }
    until(() => machine.act === "standing");
    until(() => machine.act === "raining" && machine.actTicks > 60);
    expect(seen(view.over)).toBeGreaterThan(30);
    view.reset();
    view.dispose();
  });
});
