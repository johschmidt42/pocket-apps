import { describe, expect, test } from "vitest";
import { candleLength } from "../sim/candles.ts";
import { FIELD } from "../sim/field.ts";
import { CANDLES } from "./candles.ts";

const { moths, drafts, drops, chimes, gust, wheel } = CANDLES;

describe("the level of the candlelight", () => {
  test("is 60 to 85 seconds long, with its things in the order of their times", () => {
    expect(candleLength({ gust })).toBeGreaterThan(60);
    expect(candleLength({ gust })).toBeLessThan(85);
    for (const list of [moths, drafts, drops, chimes.map((at) => ({ at }))]) {
      const times = list.map(({ at }) => at);
      expect(times).toEqual(times.toSorted((one, other) => one - other));
    }
  });

  test("brings one new thing after the other: moths, drafts, drops, and the great gust", () => {
    const [moth] = moths;
    const [draft] = drafts;
    const [drop] = drops;
    expect(moth?.at).toBeLessThan(draft?.at ?? 0);
    expect(draft?.at).toBeLessThan(drop?.at ?? 0);
    expect(drops.at(-1)?.at).toBeGreaterThan(gust);
    expect(drafts.at(-1)?.at).toBeLessThan(gust);
  });

  test("the wheel with its candles is in the field, over the start of Seven", () => {
    expect(wheel.y + wheel.radius).toBeLessThan(FIELD.height / 2 - 40);
    expect(wheel.y - wheel.radius).toBeGreaterThan(-300 + CANDLES.drop.splash);
  });
});
