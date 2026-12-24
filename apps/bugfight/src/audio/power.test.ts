import { describe, expect, it } from "vitest";
import { MAX_LEVEL } from "../content/tuning.ts";
import { powered, powerOf, thumpOf, warmed } from "./power.ts";
import type { Sound } from "./sound.ts";

const SHOT: Sound = {
  layers: [
    {
      kind: "tone",
      wave: "sine",
      from: 300,
      to: 500,
      start: 0,
      attack: 0.004,
      decay: 0.05,
      gain: 0.5,
    },
    { kind: "clip", data: "data:audio/mpeg;base64,AQID", start: 0, gain: 1, rate: 1 },
  ],
  volume: 2,
  variation: { pitch: 0, length: 0, volume: 0 },
  gap: 0.2,
};

describe("the fire power in the sound of a shot", () => {
  it("grows from 0 at level 1 to 1 at the top level", () => {
    expect(powerOf(1)).toBe(0);
    expect(powerOf(MAX_LEVEL)).toBe(1);
    expect(powerOf(0)).toBe(0);
    expect(powerOf(MAX_LEVEL + 3)).toBe(1);
  });

  it("makes a shot deeper and louder, and keeps it at level 1", () => {
    expect(powered(SHOT, 0)).toBe(SHOT);
    const full = powered(SHOT, 1);
    expect(full.volume).toBeCloseTo(2 * 10 ** (4 / 20));
    const [tone, clip] = full.layers;
    expect(tone).toMatchObject({ kind: "tone" });
    expect(tone!.kind === "tone" && tone!.from).toBeCloseTo(300 * 0.82);
    expect(clip!.kind === "clip" && clip!.rate).toBeCloseTo(0.82);
  });

  it("gives the bass the volume of the power", () => {
    expect(thumpOf(SHOT, 0.5).volume).toBe(1);
  });
});

it("a warm gun of the rapid fire sounds two half tones higher, and a cold one as it is", () => {
  expect(warmed(SHOT, 0)).toBe(SHOT);
  const [tone, clip] = warmed(SHOT, 1).layers;
  const factor = 2 ** (2 / 12);
  expect(tone).toMatchObject({ from: 300 * factor, to: 500 * factor });
  expect(clip).toMatchObject({ rate: factor });
  expect(warmed(SHOT, 1).volume).toBe(SHOT.volume);
});
