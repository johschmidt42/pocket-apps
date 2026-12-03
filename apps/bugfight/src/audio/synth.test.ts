import { describe, expect, it } from "vitest";
import type { Sound } from "./sound.ts";
import { createMixer, hasClips, loadClips, loopSound, playSound } from "./synth.ts";
import { fakeAudioContext, type FakeAudioContext } from "./testing.ts";

function mixerOf(context: FakeAudioContext, random: () => number = () => 0.75) {
  return createMixer(context as unknown as BaseAudioContext, 0.5, random);
}

const TONE: Sound = {
  layers: [
    {
      kind: "tone",
      wave: "square",
      from: 400,
      to: 100,
      glide: 0.04,
      start: 0.1,
      attack: 0.01,
      decay: 0.2,
      gain: 0.5,
    },
  ],
  volume: 2,
  variation: { pitch: 0, length: 0, volume: 0 },
  gap: 0.2,
};

describe("the mixer", () => {
  it("sends the sounds and the music through their volumes, one volume and a compressor to the speakers", () => {
    const context = fakeAudioContext();
    const mixer = mixerOf(context);
    const [volume, effects, music, ducker] = context.gains;
    expect(mixer.input).toBe(effects);
    expect(mixer.music).toBe(music);
    expect(effects!.outputs).toEqual([volume]);
    // The music goes through its filter and its dip.
    expect(music!.outputs).toEqual([mixer.muffler]);
    expect(mixer.muffler.type).toBe("lowpass");
    expect(context.filters[0]!.outputs).toEqual([ducker]);
    expect(ducker!.outputs).toEqual([volume]);
    expect(volume!.gain.value).toBe(0.5);
    expect(volume!.outputs).toEqual([context.compressor]);
    expect(context.compressor.outputs).toEqual([context.destination]);
    expect(context.compressor.threshold.value).toBe(-14);
  });

  it("holds one second of white noise, and of brown noise that stays near 0", () => {
    const context = fakeAudioContext({ sampleRate: 10 });
    const mixer = mixerOf(context);
    expect(mixer.white.duration).toBe(1);
    expect([...mixer.white.getChannelData(0)]).toEqual(Array.from({ length: 10 }, () => 0.5));
    const brown = [...mixer.brown.getChannelData(0)];
    expect(brown).toHaveLength(10);
    // Each sample takes a small step up from the last one.
    expect(brown.every((value, index) => index === 0 || value > brown[index - 1]!)).toBe(true);
    expect(Math.max(...brown)).toBeLessThan(1);
  });
});

describe("a sound", () => {
  it("plays a tone that glides, with its envelope, through the volume of the sound", () => {
    const context = fakeAudioContext();
    const mixer = mixerOf(context);
    playSound(mixer, TONE, 1, () => 0);
    const [, , , , volume, envelope] = context.gains;
    const [oscillator] = context.oscillators;
    expect(volume!.gain.value).toBe(2);
    expect(volume!.outputs).toEqual([mixer.input]);
    expect(envelope!.outputs).toEqual([volume]);
    expect(oscillator!.outputs).toEqual([envelope]);
    expect(oscillator!.type).toBe("square");
    expect(oscillator!.frequency.planned).toEqual([
      { kind: "set", value: 400, time: 1.1 },
      { kind: "exponential", value: 100, time: 1.1 + 0.04 },
    ]);
    // The tone starts at its start, and it stops a little after the end of its envelope.
    expect(oscillator!.starts).toEqual([{ time: 1.1, offset: 0 }]);
    expect(oscillator!.stops[0]).toBeCloseTo(1.33);
    const [silent, up, down] = envelope!.gain.planned;
    expect(silent).toEqual({ kind: "set", value: 0, time: 1.1 });
    expect(up).toEqual({ kind: "linear", value: 0.5, time: 1.1 + 0.01 });
    expect(down!.kind).toBe("exponential");
    expect(down!.time).toBeCloseTo(1.31);
  });

  it("gives a tone with a vibrato a second oscillator that moves its frequency", () => {
    const context = fakeAudioContext();
    const layer = { ...TONE.layers[0]!, vibrato: { rate: 20, depth: 50 } };
    playSound(mixerOf(context), { ...TONE, layers: [layer] }, 0, () => 0);
    const [oscillator, lfo] = context.oscillators;
    const depth = context.gains.at(-1);
    expect(lfo!.frequency.value).toBe(20);
    expect(depth!.gain.value).toBe(50);
    expect(lfo!.outputs).toEqual([depth]);
    expect(depth!.outputs).toEqual([oscillator!.frequency]);
    expect(lfo!.stops).toEqual(oscillator!.stops);
  });

  it("plays a noise through a filter that glides over all of the layer, from a random place in the noise", () => {
    const context = fakeAudioContext();
    const mixer = mixerOf(context);
    const sound: Sound = {
      ...TONE,
      layers: [
        {
          kind: "noise",
          filter: "highpass",
          from: 3000,
          to: 6000,
          q: 0.7,
          start: 0,
          attack: 0.02,
          decay: 0.08,
          gain: 0.3,
        },
      ],
    };
    playSound(mixer, sound, 2, () => 0.25);
    const [source] = context.sources;
    // The first filter is the filter of the music in the mixer.
    const [, filter] = context.filters;
    const envelope = context.gains.at(-1);
    expect(source!.buffer).toBe(mixer.white);
    expect(source!.loop).toBe(true);
    expect(source!.outputs).toEqual([filter]);
    expect(filter!.outputs).toEqual([envelope]);
    expect(filter!.type).toBe("highpass");
    expect(filter!.Q.value).toBe(0.7);
    expect(filter!.frequency.planned[1]!.time).toBeCloseTo(2.1);
    // The noise starts at a quarter of the room before the end of the buffer: 1 s - 0.1 s - 0.02 s.
    expect(source!.starts[0]!.time).toBe(2);
    expect(source!.starts[0]!.offset).toBeCloseTo(0.22);
  });

  it("starts a noise early enough that it does not reach the end of its buffer", () => {
    const context = fakeAudioContext();
    const mixer = mixerOf(context);
    const layer = {
      kind: "noise",
      color: "brown",
      filter: "lowpass",
      from: 400,
      to: 100,
      q: 0.7,
      start: 0,
      attack: 0.01,
      decay: 0.6,
      gain: 0.5,
    } as const;
    playSound(mixer, { ...TONE, layers: [layer] }, 0, () => 0.999);
    const [source] = context.sources;
    const { offset } = source!.starts[0]!;
    expect(offset + layer.attack + layer.decay).toBeLessThan(mixer.brown.duration);
  });

  it("plays a brown noise from the brown buffer", () => {
    const context = fakeAudioContext();
    const mixer = mixerOf(context);
    const sound: Sound = {
      ...TONE,
      layers: [
        {
          kind: "noise",
          color: "brown",
          filter: "lowpass",
          from: 400,
          to: 200,
          q: 0.7,
          start: 0,
          attack: 0.001,
          decay: 0.03,
          gain: 0.5,
        },
      ],
    };
    playSound(mixer, sound, 0, () => 0);
    expect(context.sources[0]!.buffer).toBe(mixer.brown);
  });

  it("gives a layer without an attack a very short one, so that it does not click", () => {
    const context = fakeAudioContext();
    const layer = { ...TONE.layers[0]!, start: 0, attack: 0, decay: 0, glide: 0 };
    playSound(mixerOf(context), { ...TONE, layers: [layer] }, 0, () => 0);
    const envelope = context.gains.at(-1);
    const times = envelope!.gain.planned.map((planned) => planned.time);
    expect(times).toEqual([0, 0.001, 0.002]);
    expect(context.oscillators[0]!.frequency.planned[1]!.time).toBe(0.001);
  });
});

/** A sound of one clip. The data URL holds the bytes 1, 2 and 3. */
const CLIP: Sound = {
  layers: [
    {
      kind: "clip",
      data: "data:audio/mpeg;base64,AQID",
      start: 0.1,
      gain: 0.6,
      rate: 1.2,
    },
  ],
  volume: 1,
  variation: { pitch: 0, length: 0, volume: 0 },
  gap: 1,
};

describe("a clip", () => {
  it("decodes its file once, then plays it at its speed and its volume", async () => {
    const context = fakeAudioContext();
    const mixer = mixerOf(context);
    expect(hasClips(mixer, CLIP)).toBe(false);
    // Without the decoded file, the clip stays silent.
    playSound(mixer, CLIP, 0, () => 0);
    expect(context.sources).toHaveLength(0);

    await loadClips(mixer, CLIP);
    await loadClips(mixer, CLIP);
    expect(context.decoded).toEqual([new Uint8Array([1, 2, 3])]);
    expect(hasClips(mixer, CLIP)).toBe(true);
    // A sound without clips needs nothing.
    expect(hasClips(mixer, TONE)).toBe(true);

    playSound(mixer, CLIP, 2, () => 0);
    const [source] = context.sources;
    const gain = context.gains.at(-1);
    expect(source!.buffer).toBe(mixer.clips.get("data:audio/mpeg;base64,AQID"));
    expect(source!.playbackRate.value).toBe(1.2);
    expect(source!.outputs).toEqual([gain]);
    expect(gain!.gain.value).toBe(0.6);
    expect(source!.starts).toEqual([{ time: 2.1, offset: 0 }]);
  });

  it("fails to load a file that the browser cannot decode", async () => {
    const context = fakeAudioContext();
    context.decodeFails = true;
    const mixer = mixerOf(context);
    await expect(loadClips(mixer, CLIP)).rejects.toThrow("The file is not audio.");
    expect(hasClips(mixer, CLIP)).toBe(false);
  });
});

describe("a lasting sound", () => {
  it("loops its decoded clips into its output, with the volume of the sound", async () => {
    const context = fakeAudioContext();
    const mixer = mixerOf(context);
    const sound: Sound = {
      ...CLIP,
      volume: 0.8,
      layers: [
        CLIP.layers[0]!,
        // A tone does not loop, and a clip without its file stays silent.
        TONE.layers[0]!,
        { kind: "clip", data: "data:audio/mpeg;base64,BAUG", start: 0, gain: 1, rate: 1 },
      ],
    };
    await loadClips(mixer, { ...CLIP });
    const output = context.createGain();
    loopSound(mixer, sound, output as unknown as AudioNode);
    expect(context.oscillators).toHaveLength(0);
    const [source] = context.sources;
    expect(context.sources).toHaveLength(1);
    expect(source!.loop).toBe(true);
    expect(source!.playbackRate.value).toBe(1.2);
    const soundVolume = context.gains.find((gain) => gain.outputs.includes(output));
    expect(soundVolume!.gain.value).toBe(0.8);
  });

  it("loads the other recordings of a clip too", async () => {
    const context = fakeAudioContext();
    const mixer = mixerOf(context);
    const sound: Sound = {
      ...CLIP,
      layers: [
        {
          kind: "clip",
          data: "data:audio/mpeg;base64,AQID",
          start: 0,
          gain: 1,
          rate: 1,
          alternatives: [{ data: "data:audio/mpeg;base64,BAUG", gain: 1 }],
        },
      ],
    };
    expect(hasClips(mixer, sound)).toBe(false);
    await loadClips(mixer, sound);
    expect(context.decoded).toEqual([new Uint8Array([1, 2, 3]), new Uint8Array([4, 5, 6])]);
    expect(hasClips(mixer, sound)).toBe(true);
  });

  it("loops only the part of a loop file between its margins", async () => {
    const context = fakeAudioContext();
    const mixer = mixerOf(context);
    const sound: Sound = {
      ...CLIP,
      layers: [
        {
          kind: "clip",
          data: "data:audio/mpeg;base64,AQID",
          start: 0,
          gain: 1,
          rate: 1,
          loop: { start: 0.2, end: 1.7 },
        },
      ],
    };
    await loadClips(mixer, sound);
    loopSound(mixer, sound, context.createGain() as unknown as AudioNode);
    const [source] = context.sources;
    expect(source!.loopStart).toBe(0.2);
    expect(source!.loopEnd).toBe(1.7);
    expect(source!.starts).toEqual([{ time: 0, offset: 0.2 }]);
  });
});

describe("the music", () => {
  it("goes through the volume of the music, not of the sounds", () => {
    const context = fakeAudioContext();
    const mixer = mixerOf(context);
    playSound(mixer, { ...TONE, bus: "music" }, 0, () => 0);
    const volume = context.gains.at(-2);
    expect(volume!.outputs).toEqual([mixer.music]);
  });
});

describe("the place of a sound", () => {
  it("puts a sound to the left or the right with a stereo panner", () => {
    const context = fakeAudioContext();
    const mixer = mixerOf(context);
    playSound(mixer, TONE, 0, () => 0, -0.5);
    const [panner] = context.panners;
    expect(panner!.pan.value).toBe(-0.5);
    expect(panner!.outputs).toEqual([mixer.input]);
  });
});
