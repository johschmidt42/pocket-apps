import { Mesh, type MeshBasicMaterial, type Object3D } from "three";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { PEARL, PEARL_GIFTS, type PearlPicture } from "../content/pearl.ts";
import type { SimEvent } from "../sim/events.ts";
import { tilesOf } from "../sim/pearl-plants.ts";
import { pearlGame, throwPearl } from "../sim/pearl-testing.ts";
import { pearlsOf } from "../sim/pearl.ts";
import { NO_INPUT } from "../sim/input.ts";
import { createState, type GameState } from "../sim/state.ts";
import { step } from "../sim/step.ts";
import { createPearlView } from "./pearl-view.ts";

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

/** The number of the pictures that show. */
function seen(object: Object3D): number {
  if (!object.visible) return 0;
  const own =
    object instanceof Mesh && (object.material as MeshBasicMaterial).opacity > 0.01 ? 1 : 0;
  return object.children.reduce((sum, child) => sum + seen(child), own);
}

const picture = (index: number): PearlPicture => {
  const one = PEARL.pictures[index];
  if (one === undefined) throw new Error("No picture.");
  return one;
};

/** A picture of the game, some seconds after its start. */
function viewOf(state: GameState) {
  const view = createPearlView();
  const play = (seconds: number) => {
    for (let frame = 0; frame < seconds * 20; frame++) {
      const events: SimEvent[] = [];
      for (let tick = 0; tick < 6; tick++) events.push(...step(state, NO_INPUT));
      view.update(state, 0.5, 1 / 20, events);
    }
  };
  const show = (events: SimEvent[] = []) => {
    view.update(state, 0.5, 1 / 60, events);
  };
  return { view, play, show };
}

beforeEach(() => {
  fakeCanvas();
});

describe("the picture of the water pearl", () => {
  it("paints nothing in other levels, and paints one time when the level shows", () => {
    const paint = fakeCanvas();
    const view = createPearlView();
    view.update(createState(1, {}), 1, 0.1, []);
    expect(view.floor.visible).toBe(false);
    expect(paint).not.toHaveBeenCalled();
    const { play, view: own } = viewOf(pearlGame(picture(0)));
    play(0.1);
    const painted = paint.mock.calls.length;
    expect(painted).toBeGreaterThan(20);
    play(0.2);
    expect(paint.mock.calls.length).toBe(painted);
    own.dispose();
    view.dispose();
  });

  it("shows each plant of each picture, with the leaf of the pearl and its fish", () => {
    for (const index of [0, 1, 2, 3]) {
      const state = pearlGame(picture(index));
      const { view, play } = viewOf(state);
      play(1.9);
      // Each plant has at least its shade and itself.
      expect(seen(view.floor)).toBeGreaterThan(tilesOf(state).length * 2);
      expect(pearlsOf(state)[0]?.state).toBe("rolling");
      expect(seen(view.over)).toBeGreaterThanOrEqual(2);
      play(1);
      expect(pearlsOf(state)[0]?.state).toBe("bouncing");
      view.dispose();
    }
  });

  it("shows the shade of a pearl that falls, and none for one that flies up", () => {
    const state = pearlGame({ rows: ["ddddd"] });
    const { view, play, show } = viewOf(state);
    play(4);
    throwPearl(state, { x: 300, y: 0, speedX: 0, speedY: 400 });
    show();
    const without = seen(view.floor);
    throwPearl(state, { x: 300, y: 0, speedX: 0, speedY: -400 });
    show();
    expect(seen(view.floor)).toBe(without + 2);
  });

  it("shows the gifts, the leaf of Seven, the net, the heavy pearl and the row", () => {
    const state = pearlGame({ rows: ["ddddd"] });
    const { view, play, show } = viewOf(state);
    play(4);
    throwPearl(state, { x: 300, y: 0, speedX: 0, speedY: 400 });
    show();
    const plain = { floor: seen(view.floor), over: seen(view.over) };
    const director = state.attacks.pearl;
    director.gifts = PEARL_GIFTS.map((gift, index) => ({
      ...{ gift, x: index * 90, y: 0, prevX: index * 90, prevY: 0, homeX: index * 90, ticks: 60 },
    }));
    director.trayTicks = 600;
    director.steelTicks = 600;
    director.net = true;
    show([
      { type: "plant-broken", x: 0, y: 200, plant: "duckweed", row: 1 },
      { type: "plant-broken", x: 0, y: 200, plant: "duckweed", row: 3 },
    ]);
    // Three pictures for each gift, the leaf and the number.
    expect(seen(view.over)).toBe(plain.over + 3 * 4 + 1 + 1);
    expect(seen(view.floor)).toBeGreaterThan(plain.floor);
    view.reset();
    director.gifts = [];
    director.trayTicks = 0;
    director.net = false;
    show();
    expect(seen(view.over)).toBeLessThanOrEqual(plain.over);
  });

  it("shows for a moment what happened: a bloom, a petal, a snail with no shell, an arc, a torn net", () => {
    const state = pearlGame(picture(2));
    const { view, play, show } = viewOf(state);
    play(4);
    show();
    const [tile] = tilesOf(state);
    if (tile === undefined) throw new Error("No plant.");
    const before = seen(view.floor) + seen(view.over);
    const at = { x: 0, y: 100 };
    show([
      { type: "plant-broken", ...at, plant: "bud", row: 1 },
      { type: "plant-broken", ...at, plant: "petal", row: 1 },
      { type: "plant-broken", ...at, plant: "snail", row: 1 },
      { type: "plant-hit", ...at, plant: "petal" },
      { type: "pearl-back", ...at, tray: true },
      { type: "pearl-net", ...at },
      { type: "pearl-burst", ...at, last: true },
      // A stone broke a plant: the view knows its place.
      { type: "enemy-died", id: tile.id, kind: "pondtile", x: tile.x, y: tile.y },
    ]);
    expect(seen(view.floor) + seen(view.over)).toBeGreaterThan(before + 8);
    view.dispose();
  });

  it("opens the great water lily, and the pearl flies to it at the end", () => {
    const state = pearlGame({ ...picture(3), midges: [] });
    const { view, play, show } = viewOf(state);
    play(3.4);
    throwPearl(state, { x: 600, y: 300, speedX: 0, speedY: 300 });
    state.enemies = state.enemies.filter(
      (enemy) => enemy.kind !== "pondtile" || enemy.plant === "heart",
    );
    show();
    play(1.4);
    expect(state.attacks.pearl.phase).toBe("ending");
    expect(pearlsOf(state)).toHaveLength(0);
    // The pearl on its way, over the open lily.
    expect(seen(view.over)).toBeGreaterThan(0);
    expect(seen(view.floor)).toBeGreaterThanOrEqual(2);
    view.dispose();
  });
});
