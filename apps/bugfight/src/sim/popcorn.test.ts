import { describe, expect, test } from "vitest";
import {
  POPCORN,
  POPCORN_POLLEN,
  type KernelStart,
  type PopcornGroup,
} from "../content/popcorn.ts";
import { kernelToShoot, meetX } from "./bot-swatter.ts";
import { TICKS_PER_SECOND } from "./field.ts";
import { NO_INPUT } from "./input.ts";
import { lessonHint } from "./lesson.ts";
import {
  burstReach,
  isPopcornPopping,
  kernelHeight,
  muffinsOf,
  panShake,
  popBurstsOf,
  popcornLength,
  popcornPart,
} from "./popcorn.ts";
import { createState, type GameState, type Kernel } from "./state.ts";
import { step } from "./step.ts";
import { runUntil } from "./testing.ts";

const ONE: KernelStart = { at: 0.1, size: "small", to: 1, beside: 0, fly: 3 };

/** A game with these kernels. Seven waits at the right, where no kernel lands. */
function popGame(group: Partial<PopcornGroup>): GameState {
  const state = createState(1, { popcorn: { kernels: [], rattles: [], ...group } });
  state.round.budget = POPCORN_POLLEN;
  state.player.x = 760;
  state.player.y = 100;
  return state;
}
const run = (state: GameState, seconds: number) => {
  const end = state.tick + seconds * TICKS_PER_SECOND;
  return runUntil(state, () => state.tick >= end, seconds + 1);
};
const kernelsOf = (state: GameState) =>
  state.enemies.filter((enemy): enemy is Kernel => enemy.kind === "kernel");
/** A stone meets the kernel. */
function shoot(state: GameState, { x, y }: Kernel) {
  state.seeds.push({
    ...{ x, y, prevX: x, prevY: y - 5, speedX: 0, speedY: 1700 },
    ...{ radius: 7, damage: 12, kind: "stone", pierce: 0, hit: [], finale: false },
  });
}
function firstOf(state: GameState): Kernel {
  const [kernel] = kernelsOf(state);
  if (kernel === undefined) throw new Error("No kernel.");
  return kernel;
}

describe("the popcorn", () => {
  test("comes in five rounds, in a level of about a minute", () => {
    const times = POPCORN.kernels.map(({ at }) => at);
    expect(times).toEqual([...times].sort((a, b) => a - b));
    expect(POPCORN.rattles).toHaveLength(5);
    expect(popcornLength(POPCORN)).toBeGreaterThan(55);
    expect(popcornLength(POPCORN)).toBeLessThan(76);
    // Half of the pollen is in the muffins.
    expect(POPCORN_POLLEN).toBe(2 * POPCORN.muffins.length * POPCORN.pollen.muffin);
  });

  test("jumps out of the pan: no weapon reaches a kernel until it is down over the cloth", () => {
    const state = popGame({ kernels: [ONE], rattles: [0.05] });
    expect(lessonHint(state)).toBe("popcorn");
    run(state, 0.3);
    expect(panShake(state)).toBeGreaterThan(0);
    const kernel = firstOf(state);
    expect(kernelHeight(kernel)).toBeGreaterThan(0);
    expect(kernelToShoot(state)).toEqual([]);
    shoot(state, kernel);
    run(state, 0.05);
    expect(kernelsOf(state)).toHaveLength(1);
    run(state, 1);
    expect(kernelHeight(firstOf(state))).toBe(0);
    expect(kernelToShoot(state)).toHaveLength(1);
    expect(meetX(firstOf(state), -300, 1700)).toBeLessThan(0);
    shoot(state, firstOf(state));
    run(state, 0.05);
    expect(kernelsOf(state)).toHaveLength(0);
    expect(popBurstsOf(state)).toHaveLength(1);
  });

  test("burns a muffin where a kernel lands, and the next kernel takes another muffin", () => {
    const state = popGame({ kernels: [ONE, { ...ONE, at: 3.5 }] });
    run(state, 3.3);
    expect(muffinsOf(state)).toEqual(["fresh", "burnt", "fresh", "fresh", "fresh"]);
    run(state, 0.5);
    expect(firstOf(state).muffin).not.toBe(1);
  });

  test("pops the kernels near a burst: each further one of the chain gives a grain", () => {
    const kernels = [-45, 0, 45, -20, 20, 40].map((beside, index) => ({
      ...ONE,
      at: 0.1 + index * 0.02,
      beside,
    }));
    const state = popGame({ kernels });
    run(state, 2);
    expect(kernelsOf(state)).toHaveLength(6);
    shoot(state, firstOf(state));
    const events = run(state, 0.8);
    const numbers = events.flatMap((event) => (event.type === "kernel-pop" ? [event.number] : []));
    expect(numbers).toEqual([1, 2, 3, 4, 5, 6]);
    expect(events.some(({ type }) => type === "big-chain")).toBe(true);
    expect(lessonHint(state)).toBe("chain");
    expect(state.dropped).toBe(5);
    expect(burstReach({ size: "small", ticks: 999 })).toBe(POPCORN.sizes.small.burst);
  });

  test("splits a kernel with seams into three in the air", () => {
    const state = popGame({ kernels: [{ ...ONE, to: 2, size: "split" }] });
    const events = run(state, 1.8);
    expect(events.some(({ type }) => type === "kernel-split")).toBe(true);
    const pieces = kernelsOf(state);
    expect(pieces.map(({ muffin }) => muffin).toSorted()).toEqual([1, 2, 3]);
    expect(pieces.every((piece) => kernelHeight(piece) === 0)).toBe(true);
  });

  test("lets the giant kernel pop everything", () => {
    const state = popGame({
      kernels: [
        { ...ONE, size: "giant", to: 2 },
        { ...ONE, to: 0 },
        { ...ONE, to: 4 },
      ],
    });
    run(state, 1.6);
    const giant = kernelsOf(state).find(({ size }) => size === "giant");
    if (giant === undefined) throw new Error("No giant kernel.");
    giant.hitPoints = 1;
    shoot(state, giant);
    run(state, 1.2);
    expect(kernelsOf(state)).toHaveLength(0);
    expect(muffinsOf(state).every((muffin) => muffin === "fresh")).toBe(true);
  });

  test("costs Seven a spot, and pops on him", () => {
    const state = popGame({ kernels: [ONE] });
    run(state, 2);
    const { x, y } = firstOf(state);
    const spots = state.player.spots;
    state.player.x = x;
    state.player.y = y;
    run(state, 0.1);
    expect(state.player.spots).toBe(spots - 1);
    expect(kernelsOf(state)).toHaveLength(0);
  });

  test("ends when the fresh muffins gave their pollen, also with a burnt one", () => {
    const state = popGame({ kernels: [ONE, { ...ONE, to: "seven" }] });
    state.player.x = 700;
    const events = runUntil(state, () => state.over !== null, 12);
    expect(state.over).toBe("won");
    expect(events.filter(({ type }) => type === "muffin-saved")).toHaveLength(4);
    expect(events.some(({ type }) => type === "kernel-out")).toBe(true);
    expect(state.dropped).toBe(4 * POPCORN.pollen.muffin);
    expect(popcornPart(state)).toBe(1);
  });

  test("is in no other level", () => {
    const state = createState(1);
    step(state, NO_INPUT);
    expect(muffinsOf(state)).toEqual([]);
    expect(popBurstsOf(state)).toEqual([]);
    expect(isPopcornPopping(state)).toBe(false);
    expect(panShake(state)).toBe(0);
    expect(popcornPart(state)).toBe(0);
  });
});
