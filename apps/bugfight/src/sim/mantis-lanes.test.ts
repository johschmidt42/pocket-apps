import { describe, expect, it } from "vitest";
import { MANTIS as BOSS } from "../content/mantis.ts";
import {
  armCircles,
  armsHurt,
  bodyCircles,
  headOf,
  inLane,
  laneTo,
  lungeOf,
  mantisBodies,
  mantisLine,
  mantisTargets,
  strikeIn,
} from "./mantis-lanes.ts";
import { mantisAttack, mantisPhase } from "./mantis-testing.ts";
import { runUntil } from "./testing.ts";

describe("the body of the praying mantis", () => {
  it("is a row of circles along her axis, with her head in front", () => {
    const { boss } = mantisPhase(1);
    const circles = bodyCircles(boss);
    expect(circles).toHaveLength(BOSS.body.length);
    expect(circles[0]).toMatchObject(headOf(boss));
    // Folded, her arms are not a target.
    expect(armCircles(boss)).toEqual([]);
    expect(mantisTargets(boss)).toEqual(circles);
    expect(mantisBodies(boss)).toEqual(circles);
    expect(mantisLine(boss)).toBeNull();
    expect(strikeIn(boss)).toBeNull();
  });
});

describe("the lane of her strike", () => {
  it("goes from her head to Seven and a little beyond, as far as her reach", () => {
    const { boss } = mantisPhase(1);
    const head = headOf(boss);
    const near = laneTo(boss, { x: head.x, y: head.y - 50 });
    expect(near.length).toBeCloseTo(BOSS.strike.reach);
    expect(lungeOf(near)).toBe(0);
    const far = laneTo(boss, { x: head.x, y: head.y - 400 });
    expect(far.length).toBeCloseTo(400 + BOSS.strike.over);
    // Her middle stays over the lowest line: the lane ends there.
    const deep = laneTo(boss, { x: head.x, y: -2000 });
    expect(boss.y - lungeOf(deep)).toBeCloseTo(BOSS.strike.lowest);
    const same = laneTo(boss, head);
    expect([same.aimX, same.aimY]).toEqual([boss.aimX, boss.aimY]);
  });

  it("a circle is in it when it touches the band of her two arms", () => {
    const lane = { x: 0, y: 0, aimX: 0, aimY: -1, length: 300 };
    expect(inLane(lane, { x: 0, y: -150 }, 10)).toBe(true);
    expect(inLane(lane, { x: BOSS.strike.width + 9, y: -150 }, 10)).toBe(true);
    expect(inLane(lane, { x: BOSS.strike.width + 11, y: -150 }, 10)).toBe(false);
    expect(inLane(lane, { x: 0, y: -320 }, 10)).toBe(false);
    expect(inLane(lane, { x: 0, y: 20 }, 10)).toBe(false);
  });

  it("shows while she cocks, and her arms hurt only while they strike", () => {
    const { state, boss } = mantisAttack(1, "strike");
    expect(mantisLine(boss)).not.toBeNull();
    expect(strikeIn(boss)).toBeCloseTo(BOSS.phases[1].cockSeconds, 1);
    runUntil(state, () => boss.state === "striking");
    runUntil(state, () => boss.reach > 0.95);
    expect(armsHurt(boss)).toBe(true);
    expect(strikeIn(boss)).toBe(0);
    expect(armCircles(boss).length).toBeGreaterThan(2);
    expect(mantisBodies(boss).length).toBeGreaterThan(BOSS.body.length);
    runUntil(state, () => boss.state === "recovering");
    expect(armsHurt(boss)).toBe(false);
    expect(mantisTargets(boss).length).toBeGreaterThan(BOSS.body.length);
    expect(strikeIn(boss)).toBeNull();
  });
});
