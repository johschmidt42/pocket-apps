import { describe, expect, it } from "vitest";
import { CAMPAIGN_LEVELS } from "../content/campaign.ts";
import type { FrameLimit } from "../content/frame-limits.ts";
import { createSelfTest, FIGHTS, secondsOfTest, type SelfTest } from "./self-test.ts";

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

  it("take about 11 seconds each, and all of them about three minutes", () => {
    expect(secondsOfTest(["queen"])).toBeCloseTo(11, 0);
    expect(secondsOfTest(["queen", "flood"])).toBeCloseTo(22, 0);
    expect(secondsOfTest(FIGHTS.map(({ level }) => level))).toBeCloseTo(165, 0);
  });
});

describe("the self-test", () => {
  const levels = ["toolbox", "queen"] as const;

  it("measures the pictures of a step after a moment to settle", () => {
    const test = createSelfTest("60", levels);
    expect(test.info()).toEqual({
      step: { level: "toolbox", seconds: 33, pixels: 1 },
      number: 1,
      fights: 2,
      limit: "60",
      lines: [],
    });
    // Each fourth gap is twice as long. The long work of the first pictures does not count.
    const end = play(test, [16, 16, 16, 32], (picture) =>
      picture < 10 ? 200 : picture % 2 ? 4 : 6,
    );
    expect(end).toBeGreaterThanOrEqual(1000 + 5200);
    test.end();
    // The same fight with fewer pixels comes next. Its line comes after it.
    expect(test.info()).toMatchObject({
      step: { level: "toolbox", pixels: 0.9 },
      number: 1,
      lines: [],
    });
    play(test, [16], () => 4);
    test.end();
    expect(test.info()).toMatchObject({ step: { level: "queen", pixels: 1 }, number: 2 });
    const [line] = test.info().lines;
    expect(line).toMatchObject({
      level: "toolbox",
      results: [
        { pixels: 1, late: 50, longest: 32, mostWork: 6 },
        { pixels: 0.9, late: 0, longest: 16, work: 4, mostWork: 4 },
      ],
    });
    expect(line?.results[0]?.picturesPerSecond).toBeCloseTo(50, 0);
    expect(line?.results[0]?.work).toBeCloseTo(5, 1);
    expect(line?.results[1]?.picturesPerSecond).toBeCloseTo(62.5, 1);
  });

  it("finds the frames without a picture at 60 and at the rate of the screen", () => {
    const late = (limit: FrameLimit, gaps: readonly number[]) => {
      const test = createSelfTest(limit, levels);
      for (let step = 0; step < 2; step++) {
        play(test, gaps, () => 4);
        test.end();
      }
      return test.info().lines[0]?.results[0]?.late;
    };
    const gaps = [8, 8, 8, 16];
    expect(late("60", gaps)).toBe(0);
    expect(late("screen", gaps)).toBeGreaterThan(50);
    // A screen of 60 Hz without a limit, and a device that shows 30 pictures per second on it.
    expect(late("screen", [16, 17])).toBe(0);
    expect(late("screen", [33, 34])).toBeGreaterThan(50);
  });

  it("is done after its last step. All fights end with the first one again: it shows if the device got slower", () => {
    const test = createSelfTest();
    while (test.info().step !== null) test.end();
    const all = FIGHTS.map(({ level }) => level);
    expect(test.info().lines.map(({ level }) => level)).toEqual([...all, all[0]]);
    expect(test.info().number).toBe(FIGHTS.length + 1);
    // No step is left: one more end changes nothing.
    test.end();
    expect(test.info().lines).toHaveLength(FIGHTS.length + 1);
  });

  it("plays only the chosen fights, in their own order", () => {
    const test = createSelfTest("60", ["roach-king", "flood"]);
    while (test.info().step !== null) test.end();
    expect(test.info().lines.map(({ level }) => level)).toEqual(["flood", "roach-king"]);
  });

  it("gives 0 for a step without pictures", () => {
    const test = createSelfTest("60", levels);
    test.end();
    test.end();
    expect(test.info().lines[0]?.results[0]).toMatchObject({
      picturesPerSecond: 0,
      late: 0,
      longest: 0,
      work: 0,
    });
  });
});
