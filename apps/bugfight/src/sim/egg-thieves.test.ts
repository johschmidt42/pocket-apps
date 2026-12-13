import { describe, expect, test } from "vitest";
import { EGG_THIEVES, THIEF, type EggThiefGroup } from "../content/egg-thieves.ts";
import { areEggsInDanger, eggsOf, thiefWarning } from "./egg-thieves.ts";
import { FIELD, TICKS_PER_SECOND } from "./field.ts";
import { NO_INPUT } from "./input.ts";
import { lessonHint } from "./lesson.ts";
import { roundProgress } from "./round.ts";
import { createState, type GameState, type Thief } from "./state.ts";
import { step } from "./step.ts";
import { runUntil } from "./testing.ts";

/** A game with these thieves. Seven waits in a corner at the top: no thief meets him. */
function eggGame(thieves: EggThiefGroup["thieves"] = [{ at: 0, x: 0 }]): GameState {
  const state = createState(1, { eggThieves: { thieves } });
  state.player.x = -740;
  state.player.y = 400;
  return state;
}

const thiefOf = (state: GameState) =>
  state.enemies.find((enemy): enemy is Thief => enemy.kind === "thief");

/** The number of eggs in this state. */
const count = (state: GameState, wanted: string) =>
  eggsOf(state).filter((egg) => egg.state === wanted).length;

/** Kills the thief with a stone. */
function shoot(state: GameState, thief: Thief) {
  thief.hitPoints = 1;
  const { x, y } = thief;
  state.seeds.push({
    ...{ x, y, prevX: x, prevY: y, speedX: 0, speedY: 100 },
    ...{ radius: 7, damage: 8, kind: "stone", pierce: 0, hit: [], finale: false },
  });
  step(state, NO_INPUT);
}

/** Runs the game for this time. */
function wait(state: GameState, seconds: number) {
  const end = state.tick + seconds * TICKS_PER_SECOND;
  runUntil(state, () => state.tick >= end, seconds + 1);
}

/** Runs until the first thief carries an egg. */
const untilStolen = (state: GameState) =>
  runUntil(state, () => thiefOf(state)?.state === "carrying", 15);

describe("the egg thieves", () => {
  test("come in the order of their times, and there are no eggs in other levels", () => {
    const times = EGG_THIEVES.thieves.map(({ at }) => at);
    expect(times).toEqual([...times].sort((a, b) => a - b));
    expect(eggsOf(createState(1))).toEqual([]);
    expect(areEggsInDanger(createState(1))).toBe(false);
  });

  test("one runs to an egg, takes it, and leaves the field with it", () => {
    const state = eggGame();
    step(state, NO_INPUT);
    expect(lessonHint(state)).toBe("eggs");
    const taken = untilStolen(state);
    expect(taken).toContainEqual(expect.objectContaining({ type: "egg-stolen" }));
    expect(count(state, "stolen")).toBe(1);
    expect(count(state, "home")).toBe(11);
    const events = runUntil(state, () => thiefOf(state) === undefined, 15);
    expect(events).toContainEqual(expect.objectContaining({ type: "egg-lost" }));
    expect(count(state, "lost")).toBe(1);
    expect(roundProgress(state)).toBeGreaterThan(0.5);
  });

  test("a shot one loses its egg, and Seven brings it back to a leaf", () => {
    const state = eggGame([
      { at: 0, x: 0 },
      { at: 60, x: 0 },
    ]);
    untilStolen(state);
    runUntil(state, () => thiefOf(state)!.y > 0, 15);
    shoot(state, thiefOf(state)!);
    const egg = eggsOf(state).find(({ state: now }) => now === "lying")!;
    expect(egg.y).toBeGreaterThan(0);
    // It lies there until Seven comes.
    wait(state, 1);
    expect(egg.state).toBe("lying");
    Object.assign(state.player, { x: egg.x, y: egg.y - 30 });
    expect(step(state, NO_INPUT)).toContainEqual(expect.objectContaining({ type: "egg-caught" }));
    // It hangs behind him.
    state.player.x += 300;
    step(state, NO_INPUT);
    expect(egg.state).toBe("carried");
    expect(Math.hypot(egg.x - state.player.x, egg.y - state.player.y)).toBeLessThan(80);
    Object.assign(state.player, { x: 430, y: -330 });
    const events = runUntil(state, () => egg.state === "home", 3);
    expect(events).toContainEqual(expect.objectContaining({ type: "egg-home" }));
    expect(egg).toMatchObject({ x: egg.homeX, y: egg.homeY });
  });

  test("an egg that falls at the top edge lies where Seven can reach it", () => {
    const state = eggGame([
      { at: 0, x: 0 },
      { at: 60, x: 0 },
    ]);
    untilStolen(state);
    runUntil(state, () => thiefOf(state)!.y > 450, 15);
    const thief = thiefOf(state)!;
    Object.assign(state.player, { x: thief.x, y: 422, immortal: true });
    shoot(state, thief);
    const events = runUntil(state, () => count(state, "carried") === 1, 1);
    expect(events).toContainEqual(expect.objectContaining({ type: "egg-caught" }));
  });

  test("each saved egg opens at the end, and its pollen flies to Seven", () => {
    const state = eggGame();
    untilStolen(state);
    shoot(state, thiefOf(state)!);
    // The egg on the ground goes home by itself: no thief is left.
    const events = runUntil(state, () => state.over !== null, 15);
    expect(state.over).toBe("won");
    expect(events.filter(({ type }) => type === "egg-open")).toHaveLength(12);
    expect(state.score).toBeGreaterThanOrEqual(12 * EGG_THIEVES.egg.pollen);
  });

  test("an egg that Seven still has at the end goes home too", () => {
    const state = eggGame();
    untilStolen(state);
    runUntil(state, () => thiefOf(state)!.y > 0, 15);
    const thief = thiefOf(state)!;
    Object.assign(state.player, { x: thief.x, y: thief.y + 60, immortal: true });
    shoot(state, thief);
    runUntil(state, () => state.over !== null, 15);
    expect(count(state, "open")).toBe(12);
  });

  test("it goes for another egg when Seven is faster, and squirts acid at him with a warning", () => {
    const state = eggGame();
    Object.assign(state.player, { x: 0, y: -200, immortal: true });
    let warning = 0;
    const events = runUntil(
      state,
      () => {
        const thief = thiefOf(state);
        if (thief !== undefined) warning = Math.max(warning, thiefWarning(thief));
        return thief?.state === "grabbing";
      },
      15,
    );
    expect(events).toContainEqual(expect.objectContaining({ type: "enemy-spit" }));
    expect(warning).toBeGreaterThan(0.9);
    const thief = thiefOf(state)!;
    expect(thiefWarning(thief)).toBe(0);
    eggsOf(state).find((egg) => egg.id === thief.egg)!.state = "lost";
    step(state, NO_INPUT);
    expect(thief.state).toBe("running");
  });

  test("without any egg, it hunts Seven, and then it runs away", () => {
    const state = eggGame();
    for (const egg of eggsOf(state)) egg.state = "lost";
    state.player.immortal = true;
    runUntil(state, () => thiefOf(state)?.state === "hunting", 2);
    const thief = thiefOf(state)!;
    const far = Math.hypot(thief.x - state.player.x, thief.y - state.player.y);
    wait(state, 2);
    expect(Math.hypot(thief.x - state.player.x, thief.y - state.player.y)).toBeLessThan(far);
    // An egg is free again: it goes for it.
    eggsOf(state)[0]!.state = "home";
    step(state, NO_INPUT);
    expect(thief.state).toBe("running");
    eggsOf(state)[0]!.state = "lost";
    runUntil(state, () => thief.state === "leaving", EGG_THIEVES.thief.huntSeconds + 1);
    runUntil(state, () => state.over !== null, 15);
    expect(state.over).toBe("won");
    expect(state.score).toBe(0);
    expect(thief.y).toBeGreaterThan(FIELD.height / 2 + THIEF.radius);
  });

  test("the hint is gone after some seconds", () => {
    const state = eggGame();
    runUntil(state, () => state.tick > (EGG_THIEVES.hintSeconds + 0.1) * TICKS_PER_SECOND, 10);
    expect(lessonHint(state)).toBeNull();
  });
});
