import { describe, expect, test } from "vitest";
import { FLOOD, RAFT, type FloodGroup } from "../content/flood.ts";
import { FIELD, TICKS_PER_SECOND } from "./field.ts";
import { floodJets, floodLength, inJet, isFloodRunning, raftWarning } from "./flood.ts";
import { NO_INPUT } from "./input.ts";
import { lessonHint } from "./lesson.ts";
import { roundProgress } from "./round.ts";
import { createState, type GameState, type Raft } from "./state.ts";
import { step } from "./step.ts";
import { runUntil } from "./testing.ts";

/** A game of a flood with these rafts and jets. Seven waits at the bottom. */
function floodGame(flood: Partial<FloodGroup>): GameState {
  const state = createState(1, { flood: { rafts: [], jets: [], ...flood } });
  state.player.x = 0;
  state.player.y = -300;
  return state;
}

/** The raft in the field now. */
const raftOf = (state: GameState) =>
  state.enemies.find((enemy): enemy is Raft => enemy.kind === "raft");

/** Runs the game until this time. */
const until = (state: GameState, seconds: number) =>
  runUntil(state, () => state.tick >= seconds * TICKS_PER_SECOND, 100);

describe("the flood", () => {
  test("its rafts and its jets come in the order of their times, for about a minute", () => {
    for (const list of [FLOOD.rafts, FLOOD.jets]) {
      const times = list.map(({ at }) => at);
      expect(times).toEqual([...times].sort((a, b) => a - b));
    }
    expect(floodLength(FLOOD)).toBeGreaterThan(55);
    expect(floodLength(FLOOD)).toBeLessThan(75);
    expect(floodLength({ rafts: [], jets: [] })).toBe(0);
  });

  test("leaves a way out of the water at each time: some height of the field is free", () => {
    const state = floodGame(FLOOD);
    const heights = Array.from({ length: 80 }, (_, index) => -420 + index * 10);
    for (state.tick = 0; state.tick < 62 * TICKS_PER_SECOND; state.tick += 6) {
      const jets = floodJets(state);
      const free = heights.filter((y) => jets.every((jet) => Math.abs(jet.y - y) > 60));
      expect(free.length).toBeGreaterThan(15);
    }
  });

  test("a jet warns first, then it shoots out of its wall and hurts, and then it collapses", () => {
    const state = floodGame({ jets: [{ at: 1, side: 1, y: -300 }] });
    expect(lessonHint(state)).toBe("flood");
    const { warnSeconds, shootSeconds, fadeSeconds, reach } = FLOOD.jet;
    const warned = until(state, 1 + warnSeconds - 0.05);
    expect(warned).toContainEqual({ type: "jet-crack", x: -FIELD.width / 2, y: -300 });
    expect(floodJets(state)[0]).toMatchObject({ reach: 0, power: 0 });
    expect(floodJets(state)[0]!.warning).toBeGreaterThan(0.9);
    const shot = until(state, 1 + warnSeconds + 0.6);
    expect(shot).toContainEqual({ type: "jet-burst", x: -FIELD.width / 2, y: -300 });
    expect(shot.filter((event) => event.type === "player-hit")).toHaveLength(1);
    expect(floodJets(state)[0]).toMatchObject({ reach, power: 1, warning: 1 });
    until(state, 1 + warnSeconds + shootSeconds - fadeSeconds / 2);
    const [jet] = floodJets(state);
    expect(jet!.power).toBeLessThan(1);
    expect(inJet(jet!, 0, -300, 10)).toBe(false);
    // The water is gone, and with no raft the level is won.
    expect(isFloodRunning(state)).toBe(true);
    until(state, 1 + warnSeconds + shootSeconds + 0.1);
    expect(floodJets(state)).toEqual([]);
    expect(state.over).toBe("won");
  });

  test("the far side of the field and the room over the water stay dry", () => {
    const state = floodGame({ jets: [{ at: 0, side: -1, y: 0 }] });
    until(state, FLOOD.jet.warnSeconds + 0.7);
    const [jet] = floodJets(state);
    expect(inJet(jet!, 700, 0, 15)).toBe(true);
    expect(inJet(jet!, -500, 0, 15)).toBe(false);
    expect(inJet(jet!, 700, FLOOD.jet.half + 20, 15)).toBe(false);
  });

  test("a raft drifts down, its ants warn and spit at Seven, and it leaves the field with its pollen", () => {
    const state = floodGame({ rafts: [{ at: 1, x: 200 }] });
    state.player.immortal = true;
    until(state, 0.9);
    expect(raftOf(state)).toBeUndefined();
    let warning = 0;
    const events = runUntil(
      state,
      () => {
        const raft = raftOf(state);
        if (raft !== undefined) warning = Math.max(warning, raftWarning(raft));
        return state.drops.length > 0;
      },
      10,
    );
    expect(events.some((event) => event.type === "enemy-spit")).toBe(true);
    expect(warning).toBeGreaterThan(0.9);
    const [drop] = state.drops;
    // It flies at Seven: down and to the left.
    expect(drop!.speedX).toBeLessThan(0);
    expect(drop!.speedY).toBeLessThan(0);
    expect(roundProgress(state)).toBeGreaterThan(0.2);
    runUntil(state, () => state.over !== null, 30);
    expect(state.over).toBe("won");
    expect(state.dropped).toBe(0);
    expect(roundProgress(state)).toBe(1);
  });

  test("a raft near Seven does not spit", () => {
    const state = floodGame({ rafts: [{ at: 0, x: 400 }] });
    state.player.immortal = true;
    state.player.y = 400;
    runUntil(state, () => state.over !== null, 30);
    expect(state.over).toBe("won");
    expect(state.drops).toEqual([]);
  });

  test("a jet takes a raft along, and a raft that Seven shoots falls apart into its pollen", () => {
    const state = floodGame({
      rafts: [{ at: 0, x: -200 }],
      jets: [{ at: 4.4, side: 1, y: 80 }],
    });
    state.player.immortal = true;
    until(state, 5);
    const before = raftOf(state)!.homeX;
    until(state, 7.5);
    expect(raftOf(state)!.homeX).toBeGreaterThan(before + 100);
    expect(raftOf(state)!.hitPoints).toBe(RAFT.hitPoints);
    // It has few hit points left: two stones are enough.
    raftOf(state)!.hitPoints = 10;
    for (let tick = 0; tick < 6 * TICKS_PER_SECOND && raftOf(state) !== undefined; tick++) {
      state.player.x = raftOf(state)!.x;
      step(state, { ...NO_INPUT, fire: true });
    }
    expect(state.dropped).toBe(FLOOD.raft.pollen);
    expect(state.over).toBe("won");
  });
});
