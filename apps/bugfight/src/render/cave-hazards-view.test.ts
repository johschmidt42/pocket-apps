import { Mesh, type Object3D } from "three";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { waveOfHazard, type Hazard } from "../content/campaign.ts";
import { ORGAN_PIPES } from "../content/dripstone-organ.ts";
import { ECHO_CROWDS, ECHO_ROWS } from "../content/echo-lake.ts";
import { createBot } from "../sim/bot.ts";
import type { SimEvent } from "../sim/events.ts";
import { TICKS_PER_SECOND } from "../sim/field.ts";
import { giveGun } from "../sim/play-testing.ts";
import { createState, type GameState } from "../sim/state.ts";
import { step } from "../sim/step.ts";
import { caveHazardEffects, isCaveHazardEvent } from "./cave-hazard-effects.ts";
import { createCaveHazardsView } from "./cave-hazards-view.ts";

// The bot plays a part of each level: slow on the computers of the CI.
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
function countOf(root: Object3D, name: string): number {
  const mesh = root.getObjectByName(name);
  return mesh !== undefined && isMesh(mesh) ? mesh.count : 0;
}

/** Plays a level with the bot. The view and the effects see each moment. Returns the most pictures of each batch. */
function play(
  hazard: Exclude<Hazard, "rain">,
  seconds: number,
  prepare?: (state: GameState) => void,
) {
  const state = createState(1, waveOfHazard(hazard));
  Object.assign(state.player, { weapon: "seeds", primary: "seeds", hasGas: false });
  giveGun(state, { level: 7, barrel: "double", barrelStep: 3, core: "pierce", coreStep: 3 });
  prepare?.(state);
  const view = createCaveHazardsView();
  const bot = createBot();
  const most: Record<string, number> = {};
  const burst = vi.fn();
  while (state.over === null && state.tick < seconds * TICKS_PER_SECOND) {
    const events: SimEvent[] = [];
    for (let tick = 0; tick < 6; tick++) events.push(...step(state, bot(state)));
    for (const event of events)
      if (isCaveHazardEvent(event))
        expect(caveHazardEffects(event, { burst } as never)).toBeLessThan(0.5);
    view.update(state, 0.5, 1 / 20, events);
    for (const root of [view.floor, view.over])
      root.traverse((object) => {
        if (isMesh(object) && object.name !== "")
          most[object.name] = Math.max(most[object.name] ?? 0, object.count);
      });
  }
  return { state, view, most, burst };
}

beforeEach(() => {
  fakeCanvas();
});

describe("the pictures of the hazards of the cave", () => {
  it("paint nothing in other levels", () => {
    const paint = fakeCanvas();
    const view = createCaveHazardsView();
    view.update(createState(1), 1, 0.1, []);
    expect(paint).not.toHaveBeenCalled();
    view.reset();
    view.dispose();
  });

  it("show the pipes, the air, the waves, the falls and the crystals of the organ", () => {
    const { state, view, most, burst } = play("organ", 80);
    expect(state.over).toBe("won");
    expect(most.organPipes).toBeDefined();
    // Twelve crystals, a plug and a shade.
    expect(most.organThings).toBeGreaterThanOrEqual(13);
    expect(most.organFalls).toBeGreaterThanOrEqual(2);
    // The air of all pipes and the wave of the last chord.
    expect(most.organAir).toBeGreaterThan(ORGAN_PIPES.length + 27);
    expect(burst).toHaveBeenCalled();
    // The next level has no organ.
    view.update(createState(1), 1, 0.1, []);
    expect(view.floor.getObjectByName("organ")?.visible).toBe(false);
    view.dispose();
    expect(countOf(view.floor, "organThings")).toBe(0);
  }, 60_000);

  it("show the threads, the larvae, the falls and the lights of the glowing curtain", () => {
    const { state, view, most, burst } = play("curtain", 110, ({ player }) => {
      // The test wants to see the whole level.
      player.spots = 30;
    });
    expect(state.over).toBe("won");
    expect(most.curtainThings).toBeGreaterThan(80);
    expect(most.curtainSmears).toBeGreaterThan(4);
    // The stars on the roof at the end.
    expect(most.curtainLights).toBeGreaterThan(80);
    expect(burst).toHaveBeenCalled();
    expect(view.over.getObjectByName("curtainSign")).toBeDefined();
    view.update(createState(1), 1, 0.1, []);
    expect(view.over.getObjectByName("curtainSign")).toBeUndefined();
    view.reset();
    view.dispose();
  }, 60_000);

  it("show the rocks, the lights, the eyes and the olm of the dark lake", () => {
    const { state, view, most, burst } = play("echo", 110, (state) => {
      state.player.spots = 30;
      // A short way: its first rows, an olm and a crowd show all pictures.
      const olms = [{ at: 9, from: 1 as const }];
      const echoLake = { rows: ECHO_ROWS.slice(0, 7), olms, crowds: ECHO_CROWDS.slice(0, 1) };
      Object.assign(state, { wave: { ...state.wave, echoLake } });
    });
    expect(state.over).toBe("won");
    // The crystals of the whole cave at the end.
    expect(most.echoThings).toBeGreaterThan(45);
    expect(most.echoLights).toBeGreaterThan(45);
    expect(most.olm).toBeDefined();
    expect(burst).toHaveBeenCalled();
    // The light came back: the dark is gone.
    expect(view.over.getObjectByName("echoDark")?.visible).toBe(false);
    view.update(createState(1), 1, 0.1, []);
    expect(view.over.getObjectByName("echo")).toBeUndefined();
    view.reset();
    view.dispose();
  }, 60_000);
});
