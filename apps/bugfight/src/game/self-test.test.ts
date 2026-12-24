import { describe, expect, it } from "vitest";
import { CAMPAIGN_LEVELS } from "../content/campaign.ts";
import type { FrameLimit } from "../content/frame-limits.ts";
import {
  createSelfTest,
  FIGHTS,
  secondsOfTest,
  type SelfTest,
  type SelfTestSettings,
} from "./self-test.ts";

const FULL: SelfTestSettings = { limit: "60", resolution: "full", glow: true };

/** Gives the running step pictures with these gaps in turn, until it is over. Returns the time of the last one. */
function play(test: SelfTest, gaps: readonly number[], work: (picture: number) => number): number {
  let now = 1000;
  for (let picture = 0; !test.picture(now, work(picture)); picture++)
    now += gaps[picture % gaps.length] ?? 16;
  return now;
}

describe("the fights of the self-test", () => {
  const entries = FIGHTS.flatMap((fight) =>
    CAMPAIGN_LEVELS.filter(({ level }) => level.id === fight.level),
  );

  it("come from all parts of the campaign: waves, hazards and bosses", () => {
    expect(entries).toHaveLength(FIGHTS.length);
    expect(new Set(entries.map(({ part }) => part.id))).toEqual(
      new Set(CAMPAIGN_LEVELS.map(({ part }) => part.id)),
    );
    const kinds = new Set(entries.map(({ level }) => level.kind));
    for (const kind of ["waves", "hazard", "boss"] as const) expect(kinds).toContain(kind);
    expect(kinds).not.toContain("workshop");
  });

  it("are all different", () => {
    expect(new Set(FIGHTS.map(({ level }) => level)).size).toBe(FIGHTS.length);
  });

  it("take about 5 seconds each, and 10 seconds with the resolution Auto: it needs time to find its pixels", () => {
    const all = FIGHTS.map(({ level }) => level);
    expect(secondsOfTest(["queen", "flood"], "full")).toBeCloseTo(11, 0);
    expect(secondsOfTest(["queen", "flood"], "auto")).toBeCloseTo(21, 0);
    expect(secondsOfTest(all, "full")).toBeCloseTo(126.5, 0);
  });
});

describe("the self-test", () => {
  const levels = ["toolbox", "queen"] as const;

  it("measures the pictures of a fight after a moment to settle", () => {
    const test = createSelfTest(FULL, levels);
    expect(test.info()).toEqual({
      step: { level: "toolbox", seconds: 33 },
      number: 1,
      fights: 2,
      settings: FULL,
      lines: [],
    });
    // Each fourth gap is twice as long. The long work of the first pictures does not count.
    const end = play(test, [16, 16, 16, 32], (picture) =>
      picture < 10 ? 200 : picture % 2 ? 4 : 6,
    );
    expect(end).toBeGreaterThanOrEqual(1000 + 5200);
    test.end(0.9);
    expect(test.info()).toMatchObject({ step: { level: "queen" }, number: 2 });
    play(test, [16], () => 4);
    test.end(1);
    const [first, second] = test.info().lines;
    expect(first).toMatchObject({
      level: "toolbox",
      pixels: 0.9,
      late: 50,
      longest: 32,
      mostWork: 6,
    });
    expect(first?.picturesPerSecond).toBeCloseTo(50, 0);
    expect(first?.work).toBeCloseTo(5, 1);
    expect(second).toMatchObject({ level: "queen", pixels: 1, late: 0, work: 4, mostWork: 4 });
    expect(second?.picturesPerSecond).toBeCloseTo(62.5, 1);
  });

  it("settles longer with the resolution Auto, and starts the fight earlier for that", () => {
    const test = createSelfTest({ ...FULL, resolution: "auto" }, ["toolbox", "forest-edge"]);
    expect(test.info().step?.seconds).toBeCloseTo(33 - 4.8);
    expect(play(test, [16], () => 4)).toBeGreaterThanOrEqual(1000 + 10000);
    test.end(1);
    // This fight counts from its third second: it cannot start before its first one.
    expect(test.info().step).toEqual({ level: "forest-edge", seconds: 0 });
  });

  it("finds the frames without a picture at 60 and at the rate of the screen", () => {
    const late = (limit: FrameLimit, gaps: readonly number[]) => {
      const test = createSelfTest({ ...FULL, limit }, levels);
      play(test, gaps, () => 4);
      test.end(1);
      return test.info().lines[0]?.late;
    };
    const gaps = [8, 8, 8, 16];
    expect(late("60", gaps)).toBe(0);
    expect(late("screen", gaps)).toBeGreaterThan(50);
    // A screen of 60 Hz without a limit, and a device that shows 30 pictures per second on it.
    expect(late("screen", [16, 17])).toBe(0);
    expect(late("screen", [33, 34])).toBeGreaterThan(50);
  });

  it("is done after its last fight. All fights end with the first one again: it shows if the device got slower", () => {
    const test = createSelfTest(FULL);
    while (test.info().step !== null) test.end(1);
    const all = FIGHTS.map(({ level }) => level);
    expect(test.info().lines.map(({ level }) => level)).toEqual([...all, all[0]]);
    expect(test.info().number).toBe(FIGHTS.length + 1);
    // No fight is left: one more end changes nothing.
    test.end(1);
    expect(test.info().lines).toHaveLength(FIGHTS.length + 1);
  });

  it("plays only the chosen fights, in their own order", () => {
    const test = createSelfTest(FULL, ["roach-king", "flood"]);
    while (test.info().step !== null) test.end(1);
    expect(test.info().lines.map(({ level }) => level)).toEqual(["flood", "roach-king"]);
  });

  it("gives 0 for a fight without pictures", () => {
    const test = createSelfTest(FULL, levels);
    test.end(1);
    expect(test.info().lines[0]).toMatchObject({
      picturesPerSecond: 0,
      late: 0,
      longest: 0,
      work: 0,
    });
  });
});
