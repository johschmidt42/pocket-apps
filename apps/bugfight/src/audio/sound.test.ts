import { describe, expect, it } from "vitest";
import { layerEnd, vary, type Noise, type Sound, type Tone } from "./sound.ts";

const SOUND: Sound = {
  layers: [
    {
      kind: "tone",
      wave: "sine",
      from: 400,
      to: 100,
      glide: 0.04,
      start: 0,
      attack: 0.01,
      decay: 0.1,
      gain: 0.5,
    },
    {
      kind: "noise",
      filter: "bandpass",
      from: 2000,
      to: 1000,
      q: 2,
      start: 0.05,
      attack: 0.01,
      decay: 0.2,
      gain: 0.4,
    },
  ],
  volume: 1,
  variation: { pitch: 0.1, length: 0.2, volume: 0.5 },
  gap: 0.2,
};

describe("a sound", () => {
  it("ends a layer after its start, its attack and its decay", () => {
    const [tone, noise] = SOUND.layers as [Tone, Noise];
    expect(layerEnd(tone)).toBeCloseTo(0.11);
    expect(layerEnd(noise)).toBeCloseTo(0.26);
  });

  it("stays the same with a random value in the middle", () => {
    expect(vary(SOUND, () => 0.5)).toEqual(SOUND);
  });

  it("changes all frequencies, all times and the volume, each with one factor", () => {
    // 1 is the top of each spread: pitch 1.1, length 1.2, volume 1.5.
    const top = vary(SOUND, () => 1);
    const [tone, noise] = top.layers as [Tone, Noise];
    expect(tone.from).toBeCloseTo(440);
    expect(tone.to).toBeCloseTo(110);
    expect(tone.start).toBe(0);
    expect(tone.gain).toBeCloseTo(0.75);
    expect(tone.glide).toBeCloseTo(0.048);
    expect(tone.decay).toBeCloseTo(0.12);
    expect(noise).toMatchObject({ kind: "noise", q: 2 });
    expect(noise.from).toBeCloseTo(2200);
    expect(noise.to).toBeCloseTo(1100);
    expect(noise.start).toBeCloseTo(0.06);
    // A layer without a glide keeps its glide over all of the layer.
    expect(noise).not.toHaveProperty("glide");
    // 0 is the bottom of each spread.
    const bottom = vary(SOUND, () => 0);
    const low = bottom.layers[0] as Tone;
    expect(low.from).toBeCloseTo(360);
    expect(low.to).toBeCloseTo(90);
    expect(low.gain).toBeCloseTo(0.25);
    // The rest of the sound stays.
    expect(bottom).toMatchObject({ volume: 1, gap: 0.2, variation: SOUND.variation });
  });

  it("plays a clip faster for a higher pitch", () => {
    const clip: Sound = {
      ...SOUND,
      layers: [
        { kind: "clip", data: "data:audio/mpeg;base64,AAAA", start: 0.1, gain: 0.8, rate: 1 },
      ],
    };
    const [layer] = vary(clip, () => 1).layers;
    expect(layer).toMatchObject({ kind: "clip", data: "data:audio/mpeg;base64,AAAA" });
    expect(layer!.kind === "clip" && layer!.rate).toBeCloseTo(1.1);
    expect(layer!.start).toBeCloseTo(0.12);
    expect(layer!.gain).toBeCloseTo(1.2);
  });

  it("picks one of the recordings of a clip at random", () => {
    const clip: Sound = {
      ...SOUND,
      variation: { pitch: 0, length: 0, volume: 0 },
      layers: [
        {
          kind: "clip",
          data: "first",
          start: 0,
          gain: 0.5,
          rate: 1,
          alternatives: [
            { data: "second", gain: 0.7 },
            { data: "third", gain: 0.9 },
          ],
        },
      ],
    };
    // Three random numbers set the factors, the fourth picks the recording: 0 the first, 0.99 the last.
    const picked = (value: number) => {
      const values = [0.5, 0.5, 0.5, value];
      const [layer] = vary(clip, () => values.shift()!).layers;
      return layer;
    };
    expect(picked(0)).toMatchObject({ data: "first", gain: 0.5 });
    expect(picked(0.5)).toMatchObject({ data: "second", gain: 0.7 });
    expect(picked(0.99)).toMatchObject({ data: "third", gain: 0.9 });
  });
});
