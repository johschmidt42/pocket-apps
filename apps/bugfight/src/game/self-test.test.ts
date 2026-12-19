import { describe, expect, it } from "vitest";
import { createSelfTest, type SelfTest, steadyDrawTime } from "./self-test.ts";

const DRAW = { done: 12, sent: 3 };

/** Gives the running step pictures with these gaps in turn, until it is over. Returns the time of the last one. */
function play(test: SelfTest, gaps: readonly number[], work: (picture: number) => number): number {
  let now = 1000;
  for (let picture = 0; !test.picture(now, work(picture)); picture++)
    now += gaps[picture % gaps.length] ?? 16;
  return now;
}

it("takes the middle time of some rounds, after pictures that only warm up the graphics chip", () => {
  const times = [99, 9, 30, 12];
  const pictures: number[] = [];
  const time = steadyDrawTime((count) => {
    pictures.push(count);
    return { done: times.shift() ?? 0, sent: 1 };
  });
  expect(time).toEqual({ done: 12, sent: 1 });
  expect(pictures).toEqual([40, 15, 15, 15]);
});

describe("the self-test", () => {
  it("measures the pictures of a step after a moment to settle", () => {
    const test = createSelfTest();
    expect(test.info()).toMatchObject({
      step: { name: "normal" },
      number: 1,
      steps: 12,
      lines: [],
    });
    // Each fourth gap is twice as long. The long work of the first pictures does not count.
    const end = play(test, [16, 16, 16, 32], (picture) =>
      picture < 10 ? 200 : picture % 2 ? 4 : 6,
    );
    expect(end).toBeGreaterThanOrEqual(1000 + 4800);
    test.end(DRAW);
    const [line] = test.info().lines;
    expect(line?.picturesPerSecond).toBeCloseTo(50, 0);
    expect(line?.late).toBe(50);
    expect(line).toMatchObject({ name: "normal", longest: 32, mostWork: 6, draw: DRAW });
    expect(line?.work).toBeCloseTo(5, 1);
    expect(test.info()).toMatchObject({ step: { name: "figuresApart" }, number: 2 });
  });

  it("is done after its last step, and has a line for each one", () => {
    const test = createSelfTest();
    const names: string[] = [];
    for (let { step } = test.info(); step !== null; { step } = test.info()) {
      names.push(step.name);
      play(test, [16], () => 4);
      test.end(DRAW);
    }
    expect(new Set(names).size).toBe(12);
    expect(test.info().lines.map((line) => line.name)).toEqual(names);
    expect(test.info().number).toBe(12);
    // No step is left: one more end changes nothing.
    test.end(DRAW);
    expect(test.info().lines).toHaveLength(12);
  });

  it("gives 0 for a step without pictures", () => {
    const test = createSelfTest();
    test.end(DRAW);
    expect(test.info().lines[0]).toMatchObject({
      picturesPerSecond: 0,
      late: 0,
      longest: 0,
      work: 0,
    });
  });
});
