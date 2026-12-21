import { describe, expect, it, vi } from "vitest";
import { webAudioPlayer, withoutEffects, type SoundPlayer } from "./player.ts";
import type { Sound } from "./sound.ts";
import { fakeAudioContext } from "./testing.ts";

const SOUND: Sound = {
  layers: [
    {
      kind: "noise",
      filter: "lowpass",
      from: 2000,
      to: 500,
      q: 1,
      start: 0,
      attack: 0.01,
      decay: 0.1,
      gain: 0.5,
    },
  ],
  volume: 1,
  variation: { pitch: 0.1, length: 0.1, volume: 0.1 },
  gap: 0.25,
};

/** Gives the page a fake `AudioContext`: jsdom has none. `made` counts the contexts. */
function stubAudio() {
  const context = fakeAudioContext();
  const made = vi.fn(function () {
    return context;
  });
  vi.stubGlobal("AudioContext", made);
  return { context, made };
}

describe("the player of the browser", () => {
  it("makes its audio context only at the first sound, and keeps it", () => {
    const { context, made } = stubAudio();
    const player = webAudioPlayer(() => 0.5);
    expect(made).not.toHaveBeenCalled();
    player.play(SOUND, { times: 1, varied: false });
    player.play(SOUND, { times: 1, varied: false });
    expect(made).toHaveBeenCalledOnce();
    // The context may wait in the state "suspended": each play wakes it.
    expect(context.resumed).toBe(2);
  });

  it("plays a sound five times with its gap, the same each time without the variation", () => {
    const { context } = stubAudio();
    context.currentTime = 3;
    webAudioPlayer(() => 0.9).play(SOUND, { times: 5, varied: false });
    const starts = context.sources.map((source) => source.starts[0]!);
    [3.02, 3.27, 3.52, 3.77, 4.02].forEach((time, index) => {
      expect(starts[index]!.time).toBeCloseTo(time);
    });
    // Each noise starts at the same place.
    expect(new Set(starts.map((start) => start.offset)).size).toBe(1);
    // The first filter is the filter of the music in the mixer.
    const tops = context.filters.slice(1).map((filter) => filter.frequency.planned[0]!.value);
    expect(tops).toEqual([2000, 2000, 2000, 2000, 2000]);
  });

  it("changes each play a little with the variation", () => {
    const { context } = stubAudio();
    const values = [0, 1, 0.5];
    let index = 0;
    // The noise of the mixer takes the first values, then the plays take them in turn.
    const random = () => values[index++ % values.length]!;
    webAudioPlayer(random).play(SOUND, { times: 3, varied: true });
    const tops = new Set(
      context.filters.slice(1).map((filter) => filter.frequency.planned[0]!.value),
    );
    expect(tops.size).toBeGreaterThan(1);
  });

  it("plays a sound with a clip when its file is decoded, and at once after that", async () => {
    const { context } = stubAudio();
    const clip: Sound = {
      ...SOUND,
      layers: [
        {
          kind: "clip",
          data: "data:audio/mpeg;base64,AQID",
          start: 0,
          gain: 1,
          rate: 1,
        },
      ],
    };
    const player = webAudioPlayer(() => 0.5);
    player.play(clip, { times: 1, varied: false });
    expect(context.sources).toHaveLength(0);
    await vi.waitFor(() => {
      expect(context.sources).toHaveLength(1);
    });
    player.play(clip, { times: 1, varied: false });
    expect(context.sources).toHaveLength(2);
    expect(context.decoded).toHaveLength(1);
  });

  it("stays silent if the browser cannot decode the file of a clip", async () => {
    const { context } = stubAudio();
    context.decodeFails = true;
    const clip: Sound = {
      ...SOUND,
      layers: [
        {
          kind: "clip",
          data: "data:audio/mpeg;base64,AQID",
          start: 0,
          gain: 1,
          rate: 1,
        },
      ],
    };
    webAudioPlayer(() => 0.5).play(clip, { times: 1, varied: false });
    await vi.waitFor(() => {
      expect(context.decoded).toHaveLength(1);
    });
    expect(context.sources).toHaveLength(0);
  });

  it("keeps a lasting sound at its level, fades it to a new level, and makes no audio for silence", async () => {
    const { context, made } = stubAudio();
    const wings: Sound = {
      ...SOUND,
      layers: [{ kind: "clip", data: "data:audio/mpeg;base64,AQID", start: 0, gain: 1, rate: 1 }],
    };
    const player = webAudioPlayer(() => 0.5);
    // Silence of a sound that never played: no audio at all.
    player.sustain(wings, 0);
    expect(made).not.toHaveBeenCalled();

    // The first call decodes the file, a later call starts the loop.
    player.sustain(wings, 1);
    player.sustain(wings, 1);
    expect(context.decoded).toHaveLength(1);
    await vi.waitFor(() => {
      player.sustain(wings, 0.5);
      expect(context.sources).toHaveLength(1);
    });
    expect(context.sources[0]!.loop).toBe(true);
    const levelOf = () => context.gains.flatMap((gain) => gain.gain.planned).at(-1);
    expect(levelOf()).toMatchObject({ kind: "target", value: 0.5 });

    // The same level again plans nothing new. Another level fades to it.
    const planned = context.gains.flatMap((gain) => gain.gain.planned).length;
    player.sustain(wings, 0.5);
    expect(context.gains.flatMap((gain) => gain.gain.planned)).toHaveLength(planned);
    player.sustain(wings, 0);
    expect(levelOf()).toMatchObject({ kind: "target", value: 0 });
    expect(context.sources).toHaveLength(1);
  });

  it("makes a lasting sound faster while it plays, and slower again", async () => {
    const { context } = stubAudio();
    const music: Sound = {
      ...SOUND,
      layers: [{ kind: "clip", data: "data:audio/mpeg;base64,AQID", start: 0, gain: 1, rate: 2 }],
    };
    const player = webAudioPlayer(() => 0.5);
    await vi.waitFor(() => {
      player.sustain(music, 1);
      // Before the loop starts, there is nothing to change.
      if (context.sources.length === 0) player.setPace(music, 1.5);
      expect(context.sources).toHaveLength(1);
    });
    const speeds = () => context.sources[0]!.playbackRate.planned;
    player.setPace(music, 1);
    expect(speeds()).toHaveLength(0);
    player.setPace(music, 1.5);
    player.setPace(music, 1.5);
    expect(speeds()).toMatchObject([{ kind: "target", value: 3 }]);
    player.setPace(music, 1);
    expect(speeds().at(-1)).toMatchObject({ kind: "target", value: 2 });
  });

  it("keeps a lasting sound silent if the browser cannot decode its file", async () => {
    const { context } = stubAudio();
    context.decodeFails = true;
    const wings: Sound = {
      ...SOUND,
      layers: [{ kind: "clip", data: "data:audio/mpeg;base64,AQID", start: 0, gain: 1, rate: 1 }],
    };
    const player = webAudioPlayer(() => 0.5);
    player.sustain(wings, 1);
    await vi.waitFor(() => {
      expect(context.decoded).toHaveLength(1);
    });
    player.sustain(wings, 1);
    expect(context.sources).toHaveLength(0);
  });

  it("waits with a lasting sound for the first action of the user on the page", () => {
    const { made } = stubAudio();
    vi.stubGlobal("navigator", { userActivation: { hasBeenActive: false } });
    const player = webAudioPlayer(() => 0.5);
    const music: Sound = {
      ...SOUND,
      layers: [{ kind: "clip", data: "data:audio/mpeg;base64,AQID", start: 0, gain: 1, rate: 1 }],
    };
    player.sustain(music, 1, 0.8);
    expect(made).not.toHaveBeenCalled();
    vi.stubGlobal("navigator", { userActivation: { hasBeenActive: true } });
    player.sustain(music, 1, 0.8);
    expect(made).toHaveBeenCalledOnce();
  });

  it("sets the volume of the music and of the sounds, also before the first sound, and turns each one off", () => {
    const { context } = stubAudio();
    const player = webAudioPlayer(() => 0.5);
    player.setVolume({ music: 0.5, effects: 0.25, musicOn: true, effectsOn: true });
    player.play(SOUND, { times: 1, varied: false });
    const [, effects, music] = context.gains;
    expect(effects!.gain.planned.at(-1)).toMatchObject({ kind: "target", value: 0.25 });
    expect(music!.gain.planned.at(-1)).toMatchObject({ kind: "target", value: 0.5 });
    player.setVolume({ music: 0.5, effects: 0.25, musicOn: false, effectsOn: true });
    expect(effects!.gain.planned.at(-1)).toMatchObject({ kind: "target", value: 0.25 });
    expect(music!.gain.planned.at(-1)).toMatchObject({ kind: "target", value: 0 });
    player.setVolume({ music: 0.5, effects: 0.25, musicOn: true, effectsOn: false });
    expect(effects!.gain.planned.at(-1)).toMatchObject({ kind: "target", value: 0 });
    expect(music!.gain.planned.at(-1)).toMatchObject({ kind: "target", value: 0.5 });
  });

  it("dips the music under a big sound, and makes it dull and clear again", () => {
    const { context } = stubAudio();
    const player = webAudioPlayer(() => 0.5);
    // Before the first sound there is no mixer: nothing to do.
    player.duck(1);
    player.muffle(true);
    player.play(SOUND, { times: 1, varied: false });
    const [, , , ducker] = context.gains;
    const [muffler] = context.filters;
    player.duck(1.5);
    expect(ducker!.gain.planned.map(({ value }) => value)).toEqual([0.5, 1]);
    player.muffle(true);
    expect(muffler!.frequency.planned.at(-1)).toMatchObject({ kind: "target", value: 700 });
    // The same again plans nothing new.
    const planned = muffler!.frequency.planned.length;
    player.muffle(true);
    expect(muffler!.frequency.planned).toHaveLength(planned);
    player.muffle(false);
    expect(muffler!.frequency.planned.at(-1)).toMatchObject({ kind: "target", value: 20000 });
  });
});

describe("the player without short sounds (?effects=0)", () => {
  it("plays no short sound, and passes all else on", () => {
    const player: SoundPlayer = {
      play: vi.fn(),
      sustain: vi.fn(),
      setPace: vi.fn(),
      setVolume: vi.fn(),
      duck: vi.fn(),
      muffle: vi.fn(),
    };
    const quiet = withoutEffects(player);
    quiet.play(SOUND, { times: 1, varied: false });
    expect(player.play).not.toHaveBeenCalled();
    quiet.sustain(SOUND, 0.5);
    expect(player.sustain).toHaveBeenCalledWith(SOUND, 0.5);
  });
});
