import { describe, expect, it } from "vitest";
import { vary } from "../audio/sound.ts";
import { createMixer, playSound } from "../audio/synth.ts";
import { fakeAudioContext } from "../audio/testing.ts";
import { candidatesOf, isRecording, SOUND_NAMES, soundOf } from "./sounds.ts";

const ALL = SOUND_NAMES.flatMap((name) =>
  candidatesOf(name).map((candidate) => ({ name, candidate, sound: soundOf(name, candidate) })),
);

describe("the sounds of the sound lab", () => {
  it.each(ALL)("$name $candidate has layers that Web Audio can play", ({ sound }) => {
    expect(sound.layers.length).toBeGreaterThan(0);
    expect(sound.volume).toBeGreaterThan(0);
    expect(sound.gap).toBeGreaterThan(0);
    for (const layer of sound.layers) {
      expect(layer.gain).toBeGreaterThan(0);
      expect(layer.gain).toBeLessThanOrEqual(1);
      expect(layer.start).toBeGreaterThanOrEqual(0);
    }
    for (const clip of sound.layers.filter((layer) => layer.kind === "clip")) {
      expect(clip.data).toMatch(/^data:audio\/ogg;base64,/);
      expect(clip.rate).toBeGreaterThan(0);
    }
    for (const layer of sound.layers.filter((layer) => layer.kind !== "clip")) {
      // An exponential glide needs frequencies above 0.
      expect(layer.from).toBeGreaterThan(0);
      expect(layer.to).toBeGreaterThan(0);
      expect(layer.decay).toBeGreaterThan(0);
    }
    for (const spread of Object.values(sound.variation)) {
      // A spread of 1 or more could make a frequency or a time 0.
      expect(spread).toBeGreaterThanOrEqual(0);
      expect(spread).toBeLessThan(0.5);
    }
  });

  it("all play in the fake of Web Audio, also at the ends of their variation", () => {
    const context = fakeAudioContext();
    const mixer = createMixer(context as unknown as BaseAudioContext, 0.5, Math.random);
    for (const { sound } of ALL) {
      for (const random of [() => 0, () => 1]) {
        expect(() => {
          playSound(mixer, vary(sound, random), 0, random);
        }).not.toThrow();
      }
    }
  });

  it("gives a sound without a candidate its candidate A", () => {
    expect(candidatesOf("blast")).toEqual(["a"]);
    expect(candidatesOf("spit")).toEqual(["a", "b", "c", "d"]);
    // The other takes of most sounds are only in the sound library.
    expect(candidatesOf("queenRoar")).toEqual(["a"]);
    expect(candidatesOf("sevenWings")).toEqual(["a", "b"]);
    expect(soundOf("blast", "d")).toBe(soundOf("blast", "a"));
    // The shot from code is A, its recordings are B to D.
    expect(isRecording("spit", "a")).toBe(false);
    expect(isRecording("spit", "b")).toBe(true);
  });
});

describe("the cries of a boss", () => {
  it.each([
    ["caterpillarRage", "caterpillarRoar"],
    ["crackerRage", "crackerRoar"],
    ["queenRage", "queenRoar"],
    ["cutterRage", "cutterRoar"],
    ["bulletRage", "bulletCry"],
    ["stagRage", "stagRoar"],
  ] as const)("%s is a variation of its own roar %s: the same recordings, faster", (rage, roar) => {
    for (const candidate of ["a", "b", "c"] as const) {
      const own = soundOf(roar, candidate).layers[0];
      const cry = soundOf(rage, candidate).layers[0];
      expect(cry?.kind).toBe("clip");
      expect(cry?.kind === "clip" && cry.rate).toBe(1.12);
      expect(cry?.kind === "clip" && own?.kind === "clip" && cry.data === own.data).toBe(true);
    }
  });
});
