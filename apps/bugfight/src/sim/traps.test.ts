import { describe, expect, test } from "vitest";
import { MOUSETRAPS } from "../content/mousetraps.ts";
import { FIELD } from "./field.ts";
import {
  countOf,
  laidTraps,
  runTraps,
  shootTrap,
  stillStretch,
  trapAt,
  trapGame,
} from "./trap-testing.ts";
import { cellPlace } from "./trap-ways.ts";
import { addTrap, fallSeconds, hopPart, isGone, pushTrap } from "./traps.ts";

const speedOf = ({ speedX, speedY }: { speedX: number; speedY: number }) =>
  Math.hypot(speedX, speedY);

describe("a mousetrap", () => {
  test("falls on the floor after its neighbours, and it lands with a clack", () => {
    const state = trapGame([stillStretch(["s6 .. .. s6"])]);
    runTraps(state, 0.3);
    expect(trapAt(state).phase).toBe("falling");
    const events = runTraps(state, 0.6);
    expect(countOf(events, "trap-lands")).toBe(2);
    expect(trapAt(state, 1)).toMatchObject({ phase: "lying", ...cellPlace({ column: 3, row: 0 }) });
    expect(fallSeconds("giant")).toBeGreaterThan(fallSeconds("single"));
  });

  test("snaps, throws its bait in the direction of its board, and flies off away from the stone", () => {
    const state = laidTraps([".. .. .. .. s6"]);
    const trap = trapAt(state);
    const { y } = trap;
    shootTrap(state, trap);
    const events = runTraps(state, 0.25);
    expect(countOf(events, "trap-snap")).toBe(1);
    expect(state.drops).toHaveLength(1);
    expect(state.drops[0]?.x).toBeGreaterThan(60);
    expect(trap.phase).toBe("flying");
    expect(trap.y).toBeGreaterThan(y + 60);
  });

  test("lies there at the end of its flight, and then it is gone", () => {
    const state = laidTraps([".. .. .. .. ..", ".. .. .. .. .. ..", ".. .. .. .. s6"]);
    const trap = trapAt(state);
    shootTrap(state, trap);
    runTraps(state, 0.3);
    Object.assign(trap, { speedX: 60, speedY: 0 });
    expect(countOf(runTraps(state, 0.4), "trap-lands")).toBe(1);
    expect(trap.phase).toBe("spent");
    runTraps(state, MOUSETRAPS.lieSeconds);
    expect(state.attacks.cricket.traps).toEqual([]);
    // Out of the field, it is gone at once.
    expect(isGone({ ...trap, phase: "lying", y: -FIELD.height })).toBe(true);
    expect(isGone({ ...trap, phase: "flying", y: FIELD.height })).toBe(true);
    expect(isGone({ ...trap, phase: "lying", y: FIELD.height })).toBe(false);
  });

  test("bounces off the side of the field", () => {
    const state = laidTraps([".. .. .. .. .. .. .. .. s8"]);
    const trap = trapAt(state);
    Object.assign(trap, { phase: "flying", speedX: 800, speedY: 0 });
    runTraps(state, 0.4);
    expect(trap.speedX).toBeLessThan(0);
    expect(trap.x).toBeLessThan(FIELD.width / 2);
  });

  test("each kind throws its own things: cheese, two nuts or three nuts", () => {
    const thrown = (word: string) => {
      const state = laidTraps([`.. .. .. .. ${word}`]);
      shootTrap(state, trapAt(state));
      runTraps(state, 0.2);
      return state.drops.map(({ look }) => look);
    };
    expect(thrown("s8")).toEqual(["cheese"]);
    expect(thrown("t8")).toEqual(["nut", "nut"]);
    expect(thrown("r8")).toEqual(["nut", "nut", "nut"]);
  });

  test("a bait that comes down is slower: the player can dodge it", () => {
    const speed = (word: string) => {
      const state = laidTraps([`.. .. .. .. ${word}`]);
      shootTrap(state, trapAt(state));
      runTraps(state, 0.12);
      return speedOf(state.drops[0] ?? { speedX: 0, speedY: 0 });
    };
    expect(speed("s2")).toBeCloseTo(MOUSETRAPS.thing.down);
    expect(speed("s6")).toBeCloseTo(MOUSETRAPS.thing.speed);
  });

  test("the lid of a jar spins and throws cheese all around, and then it flies off", () => {
    const state = laidTraps([".. .. .. ..", ".. .. .. .. l8"]);
    const lid = trapAt(state);
    shootTrap(state, lid);
    const { things, gap } = MOUSETRAPS.lid;
    const events = runTraps(state, 0.15 + things * gap);
    expect(countOf(events, "lid-turns")).toBe(things);
    expect(lid.phase).toBe("flying");
  });

  test("a stone pushes it in the air, up to its largest speed. A heavy one gets less", () => {
    const state = laidTraps(["s8 r8"]);
    const [single, rat] = [trapAt(state), trapAt(state, 1)];
    pushTrap(single, { x: 0, y: 1 });
    pushTrap(rat, { x: 0, y: 1 });
    expect(single.speedY).toBe(MOUSETRAPS.push.more);
    expect(rat.speedY).toBeLessThan(single.speedY);
    for (let time = 0; time < 9; time++) pushTrap(single, { x: 1, y: 0 });
    expect(speedOf(single)).toBeCloseTo(MOUSETRAPS.flight.most);
  });

  test("in the air, it sets off what it touches", () => {
    const state = laidTraps([".. .. s8 s8"]);
    const [left, right] = [trapAt(state), trapAt(state, 1)];
    Object.assign(left, { phase: "flying", speedX: 700, speedY: 0 });
    const events = runTraps(state, 0.3);
    expect(countOf(events, "trap-snap")).toBe(1);
    expect(right.phase).not.toBe("lying");
    expect(right.x).toBeGreaterThan(left.x);
  });

  test("in the air, it bounces off a jar", () => {
    const state = laidTraps([".. .. .. s8"]);
    const trap = trapAt(state);
    const { x, y } = trap;
    const jar = { id: 900, x: x + 130, y, prevX: x + 130, prevY: y };
    state.attacks.cricket.jars = [jar, { ...jar, id: 901, x: -900 }];
    Object.assign(trap, { phase: "flying", speedX: 700, speedY: 0 });
    expect(countOf(runTraps(state, 0.3), "jar-clink")).toBe(1);
    expect(trap.speedX).toBeLessThan(0);
  });
});

describe("a trap that wakes up", () => {
  const awake = () => laidTraps([".. .. .. .. .. .. S8"]);

  test("rattles, and then hops down the field and at Seven. Its board points to him", () => {
    const state = awake();
    const trap = trapAt(state);
    expect(trap.phase).toBe("rattling");
    expect(hopPart(trap)).toBe(1);
    const events = runTraps(state, 1);
    expect(countOf(events, "trap-hops")).toBeGreaterThan(0);
    expect(trap).toMatchObject({ phase: "hopping", toward: 1 });
    expect(trap.x).toBeLessThan(320);
    expect(trap.y).toBeLessThan(312);
    state.player.x = 700;
    runTraps(state, 0.7);
    expect(trap.toward).toBe(3);
    state.player.x = trap.x;
    runTraps(state, 0.7);
    expect(trap.toward).toBe(2);
  });

  test("hops straight down past Seven, and out of the field", () => {
    const state = awake();
    Object.assign(trapAt(state), { y: -390 });
    runTraps(state, 2);
    expect(state.attacks.cricket.traps).toEqual([]);
  });

  test("snaps together with the trap on which it lands", () => {
    const state = awake();
    const trap = trapAt(state);
    const { hop } = MOUSETRAPS;
    state.player.x = trap.x;
    addTrap(
      state,
      { kind: "single", toward: 8, awake: false },
      { x: trap.x, y: trap.y - hop.long },
      null,
    );
    const events = runTraps(state, MOUSETRAPS.wake.rattle + hop.seconds + 0.1);
    expect(countOf(events, "trap-snap")).toBe(2);
    expect(state.attacks.cricket.longest).toBe(2);
  });
});
