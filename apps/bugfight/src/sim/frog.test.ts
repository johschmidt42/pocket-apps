import { describe, expect, test } from "vitest";
import { waveOfHazard } from "../content/campaign.ts";
import { baitGrains, FROG, FROG_POLLEN, type FrogGroup, type FrogVisit } from "../content/frog.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICKS_PER_SECOND } from "./field.ts";
import {
  bumpNut,
  farFromLine,
  frogHeight,
  frogLength,
  frogLids,
  frogPart,
  frogSeconds,
  frogsOf,
  isFrogThere,
  isWatching,
  mouthOf,
  secondsToLook,
  tongueEnd,
  tongueOut,
} from "./frog.ts";
import { NO_INPUT, type Input } from "./input.ts";
import { lessonHint } from "./lesson.ts";
import { createState, type Frog, type GameState, type Midge, type WaterNut } from "./state.ts";
import { step } from "./step.ts";

/** A frog at the top that looks from second 2 to 4. */
const VISIT: FrogVisit = { seat: "top", come: 0, looks: [{ at: 2, seconds: 2 }] };

function frogGame(group: Partial<FrogGroup> = {}): GameState {
  const state = createState(1, {
    frog: { visits: [VISIT], swarms: [], nuts: [], baits: [], ...group },
  });
  state.round.budget = FROG_POLLEN;
  return state;
}

/** Runs the game for some seconds. `input`: what the player does. Returns all events. */
function run(
  state: GameState,
  seconds: number,
  input: (state: GameState) => Input = () => NO_INPUT,
): SimEvent[] {
  const events: SimEvent[] = [];
  const end = state.tick + Math.round(seconds * TICKS_PER_SECOND);
  while (state.tick < end) events.push(...step(state, input(state)));
  return events;
}
const typesOf = (events: SimEvent[]) => events.map(({ type }) => type);
const fly = (perSecond: number) => () => ({ ...NO_INPUT, moveX: perSecond / TICKS_PER_SECOND });

/** Flies at 700 units in a second until the frog sees Seven. The frog must see him. */
function getSeen(state: GameState): SimEvent[] {
  for (let tick = 0; tick < 60; tick++) {
    const events = step(state, fly(700)());
    if (events.some(({ type }) => type === "frog-spot")) return events;
  }
  throw new Error("The frog did not see Seven.");
}

/** The only frog. */
function frogOf(state: GameState): Frog {
  const [frog] = frogsOf(state);
  if (frog === undefined) throw new Error("No frog.");
  return frog;
}

const still = { hitPoints: 8, stateTicks: 0, delayTicks: 0, gasTicks: 0 };
/** Puts a midge of no swarm at a place: it stays there. */
function putMidge(state: GameState, x: number, y: number): Midge {
  const midge: Midge = {
    ...{ ...still, id: state.nextId, kind: "midge", state: "flying" },
    ...{ x, y, prevX: x, prevY: y, swarm: -1, seatA: 0.5, seatB: 0.5, aimX: 0, aimY: 1 },
  };
  state.nextId += 1;
  state.enemies.push(midge);
  return midge;
}
function putNut(state: GameState, x: number, y: number): WaterNut {
  const nut: WaterNut = {
    ...{ ...still, id: state.nextId, kind: "waternut", state: "drifting" },
    ...{ x, y, prevX: x, prevY: y, homeX: x, speedY: 0, bump: 0 },
  };
  state.nextId += 1;
  state.enemies.push(nut);
  return nut;
}

describe("the level of the pond frog", () => {
  test("is about 70 seconds long, with its things in the order of their times", () => {
    expect(frogLength(FROG)).toBeGreaterThan(60);
    expect(frogLength(FROG)).toBeLessThan(80);
    for (const list of [FROG.swarms, FROG.nuts, FROG.baits]) {
      const times = list.map(({ at }) => at);
      expect(times).toEqual([...times].sort((a, b) => a - b));
    }
    // The pollen on the water is less than a half of all pollen: the rest is in the midges.
    expect(baitGrains(FROG)).toBeLessThan(FROG_POLLEN / 2);
  });

  test("shows its hint, and its part goes from 0 to 1", () => {
    const state = frogGame();
    expect(lessonHint(state)).toBe("frog");
    expect(frogPart(state)).toBe(0);
    expect(isFrogThere(state)).toBe(true);
    run(state, 6.1);
    expect(lessonHint(state)).toBeNull();
    expect(frogPart(state)).toBeGreaterThan(0.8);
    run(state, 2);
    expect(state.over).toBe("won");
    const other = createState(1);
    expect([frogPart(other), isFrogThere(other), frogsOf(other).length]).toEqual([0, false, 0]);
  });

  test("the frog comes up with rings, opens its eyes, closes them and dives", () => {
    const state = frogGame();
    const types = typesOf(run(state, 6));
    const order = ["water-ring", "frog-come", "frog-open", "frog-close", "frog-dive"] as const;
    const places = order.map((type) => types.indexOf(type));
    expect(places).toEqual([...places].sort((a, b) => a - b));
    expect(places[0]).toBeGreaterThanOrEqual(0);
    expect(frogsOf(state)).toHaveLength(0);
  });

  test("its lids go up slowly before a look, and half down in a fake blink", () => {
    const frog = {
      visit: { ...VISIT, looks: [{ at: 2, seconds: 2, fake: 1 }] },
      shut: null,
    };
    expect(frogLids(frog, 1.4)).toBe(0);
    expect(frogLids(frog, 1.75)).toBeGreaterThan(0);
    expect(frogLids(frog, 1.75)).toBeLessThan(0.4);
    expect(frogLids(frog, 2.5)).toBe(1);
    expect(frogLids(frog, 3 + FROG.lids.fake / 2)).toBeCloseTo(0.38);
    expect(frogLids(frog, 4.3)).toBe(0);
    expect(frogHeight(frog, 0)).toBe(0);
    expect(frogHeight(frog, 2)).toBe(1);
  });
});

describe("the eyes of the frog", () => {
  test("do not see Seven when he stands still or drifts slowly", () => {
    const state = frogGame();
    expect(secondsToLook(state)).toBe(2);
    run(state, 2);
    expect(isWatching(frogOf(state), frogSeconds(state))).toBe(true);
    const types = typesOf(run(state, 2.1, fly(60)));
    expect(types).not.toContain("frog-spot");
  });

  test("see a fast flight: the tongue shoots at that place, and Seven loses a spot if he stays", () => {
    const state = frogGame();
    run(state, 2.4);
    getSeen(state);
    const types = typesOf(run(state, FROG.tongue.aim + 0.2));
    expect(types).toContain("frog-tongue");
    expect(types).toContain("player-hit");
    // The frog is content: it closes its eyes at once.
    expect(frogOf(state).shut).not.toBeNull();
  });

  test("let Seven get away from the mark: the frog is blind while its tongue is out", () => {
    const state = frogGame();
    run(state, 2.4);
    getSeen(state);
    const types = typesOf(run(state, FROG.tongue.aim + 0.3, fly(500)));
    expect(types).toContain("frog-tongue");
    expect(types).not.toContain("player-hit");
  });

  test("give some time at the start of a look: a late stop does no harm", () => {
    const state = frogGame();
    run(state, 1.9);
    const late = run(state, 0.1 + FROG.alarm.grace - 0.05, fly(900));
    expect(typesOf([...late, ...run(state, 1)])).not.toContain("frog-spot");
  });

  test("a closed eye sees nothing", () => {
    const state = frogGame();
    expect(typesOf(run(state, 1.9, fly(300)))).not.toContain("frog-spot");
  });

  test("aims ahead of Seven the second time", () => {
    const state = frogGame({ visits: [{ ...VISIT, looks: [{ at: 2, seconds: 6 }] }] });
    run(state, 2.4);
    state.player.x = -700;
    const spots = run(state, 3, fly(400)).filter((event) => event.type === "frog-spot");
    expect(spots.length).toBeGreaterThan(1);
  });
});

describe("the tongue", () => {
  /** Lures the tongue through `count` midges on the line from the mouth to Seven. */
  function lure(count: number) {
    const state = frogGame();
    run(state, 2.4);
    for (let index = 0; index < count; index++) putMidge(state, 0, 120 - index * 45);
    const events = run(state, 0.2, fly(650));
    const { x } = state.player;
    state.enemies.forEach((enemy) => {
      enemy.x = x * 0.4;
    });
    events.push(...run(state, 1.4, fly(500)));
    return { state, events };
  }

  test("takes the midges on its line when Seven lures it, and sends their pollen to him", () => {
    const { state, events } = lure(6);
    const caught = events.filter((event) => event.type === "midge-caught");
    expect(caught.length).toBeGreaterThanOrEqual(FROG.feast);
    expect(caught.at(-1)).toMatchObject({ lured: true, count: caught.length });
    expect(state.score + state.loot.length).toBeGreaterThan(caught.length - 1);
    // So many midges make it happy: it croaks and closes its eyes.
    expect(typesOf(events)).toContain("frog-croak");
    expect(frogOf(state).eaten).toBe(caught.length);
  });

  test("takes a few midges without a croak", () => {
    const types = typesOf(lure(2).events);
    expect(types).toContain("frog-gulp");
    expect(types).not.toContain("frog-croak");
  });

  test("snaps at a midge by itself after a while, for no pollen", () => {
    const state = frogGame();
    putMidge(state, 500, -100);
    const events = run(state, 4);
    expect(events).toContainEqual(expect.objectContaining({ type: "frog-spot", lured: false }));
    expect(events).toContainEqual(expect.objectContaining({ type: "midge-caught", lured: false }));
    expect(state.loot).toHaveLength(0);
  });

  test("a gentle frog snaps only far from Seven", () => {
    const state = frogGame({ visits: [{ ...VISIT, gentle: true }] });
    putMidge(state, 5, -220);
    expect(typesOf(run(state, 4))).not.toContain("frog-spot");
  });

  test("a water caltrop in its mouth dazes the frog", () => {
    const state = frogGame();
    run(state, 2.4);
    run(state, 0.2, fly(650));
    putNut(state, state.player.x * 0.5, -60);
    const types = typesOf(run(state, 1.4, fly(500)));
    expect(types).toContain("frog-ouch");
    expect(types).toContain("frog-dazed");
    expect(isWatching(frogOf(state), frogSeconds(state))).toBe(false);
    expect(state.enemies).toHaveLength(0);
  });

  test("goes out fast and comes back, a little past its goal", () => {
    expect(tongueOut({ phase: "aim", ticks: 30 })).toBe(0);
    expect(tongueOut({ phase: "out", ticks: 100 })).toBe(1);
    expect(tongueOut({ phase: "back", ticks: 100 })).toBe(0);
    const from = mouthOf({ visit: VISIT });
    expect(from.y).toBeCloseTo(FROG.seats.top.y - FROG.mouth);
    const end = tongueEnd({ visit: VISIT }, { to: { x: 0, y: -100 } });
    expect(end.y).toBeCloseTo(-100 - FROG.tongue.past);
    expect(farFromLine({ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 5, y: 3 })).toBe(3);
    expect(farFromLine({ x: 1, y: 1 }, { x: 1, y: 1 }, { x: 1, y: 5 })).toBe(4);
  });
});

describe("the things on the pond", () => {
  test("a swarm dances, draws together, flies at Seven, and leaves the field", () => {
    const dance = { x: -200, y: 60, stay: 0.4 };
    const state = frogGame({
      visits: [{ ...VISIT, come: 20, looks: [{ at: 24, seconds: 1 }] }],
      swarms: [
        { at: 0, count: 5, from: { x: -500, y: 60 }, dance },
        { at: 0.5, count: 3, from: { x: 900, y: 0 } },
      ],
    });
    run(state, 1);
    expect(state.enemies).toHaveLength(8);
    const phases = () => state.attacks.midge.swarms.map(({ phase }) => phase);
    expect(phases()).toEqual(["dancing", "flying"]);
    const types = typesOf(run(state, 2.5));
    expect(types).toContain("midges-fly");
    expect(types).toContain("player-hit");
    run(state, 4);
    expect(state.enemies).toHaveLength(0);
  });

  test("a shot midge drops a grain by chance", () => {
    const state = frogGame();
    Object.assign(state.player, { weapon: "seeds", primary: "seeds", level: 5 });
    const shots = () => {
      if (state.enemies.length === 0) putMidge(state, 0, 0);
      return { ...NO_INPUT, fire: true };
    };
    const events = run(state, 1.9, shots);
    expect(events.filter((event) => event.type === "enemy-died").length).toBeGreaterThan(5);
    expect(state.dropped).toBeGreaterThan(0);
    expect(state.dropped).toBeLessThan(8);
  });

  test("no stone breaks a caltrop, but each one pushes it back", () => {
    const state = frogGame({ nuts: [{ at: 0, x: 0 }] });
    Object.assign(state.player, { weapon: "seeds", primary: "seeds", level: 5 });
    run(state, 1.2);
    const [nut] = state.enemies;
    const before = nut?.y ?? 0;
    const types = typesOf(run(state, 0.8, () => ({ ...NO_INPUT, fire: true })));
    expect(types).toContain("nut-clink");
    expect(nut?.y).toBeGreaterThan(before);
    expect(nut?.hitPoints).toBe(100);
    // From above, a stone pushes it down.
    const other = putNut(state, 300, 0);
    bumpNut(other, { x: 300, y: 40 }, 10, []);
    expect(other.speedY).toBeLessThan(0);
  });

  test("the caltrops drift away after the last look", () => {
    const state = frogGame();
    putNut(state, 400, 100);
    run(state, 4.2);
    expect(state.enemies).toHaveLength(1);
    run(state, 1.5);
    expect(state.enemies).toHaveLength(0);
  });

  test("the bait lies on the other side of the field than Seven", () => {
    const state = frogGame({ baits: [{ at: 0.1, places: [{ x: 300, y: -100 }] }] });
    state.player.x = 200;
    run(state, 0.5);
    expect(state.loot).toHaveLength(1);
    expect(state.loot[0]?.x).toBeLessThan(0);
    expect(state.loot[0]?.y).toBeLessThan(-100);
    expect(state.loot[0]?.y).toBeGreaterThan(-FIELD.height / 2);
  });

  test("the free play knows its wave", () => {
    expect(waveOfHazard("frog").frog?.visits).toHaveLength(FROG.visits.length);
  });
});
