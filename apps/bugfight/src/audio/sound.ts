/**
 * The sounds of the game are data. A sound has layers. Each layer is a tone or a noise that the code makes new each
 * time it plays (see `synth.ts`), with its own start, its own envelope and its own sweep, or a clip: a short
 * recording.
 */

/** The four wave forms of an oscillator in Web Audio. */
export type Wave = "sine" | "triangle" | "square" | "sawtooth";

/** The filters that shape a noise. */
export type NoiseFilter = "lowpass" | "bandpass" | "highpass";

/**
 * The color of a noise. White noise has all frequencies at the same strength: a hiss. Brown noise is strong in the
 * deep frequencies and soft in the high ones: a thump, a puff, a rumble. It sounds less like a machine.
 */
export type NoiseColor = "white" | "brown";

/** The times and the volume of one layer. All times are in seconds. */
type Envelope = {
  /** The time from the start of the sound to the start of the layer. */
  start: number;
  /** The time from silence to the full volume. */
  attack: number;
  /** The time from the full volume to silence. */
  decay: number;
  /** The full volume, from 0 to 1. */
  gain: number;
};

/** A tone: an oscillator that glides from one frequency to another. */
export type Tone = Envelope & {
  kind: "tone";
  wave: Wave;
  /** The frequency at the start and at the end of the glide, in hertz. */
  from: number;
  to: number;
  /** The time of the glide from `from` to `to`. Without it, the glide takes all of the layer. */
  glide?: number;
  /** A fast change of the frequency: `rate` times per second, by `depth` hertz up and down. */
  vibrato?: { rate: number; depth: number };
};

/** A noise: white or brown noise through a filter whose frequency glides from one value to another. */
export type Noise = Envelope & {
  kind: "noise";
  /** Without a color, the noise is white. */
  color?: NoiseColor;
  filter: NoiseFilter;
  /** The frequency of the filter at the start and at the end of the glide, in hertz. */
  from: number;
  to: number;
  /** The quality of the filter: a high value keeps only a narrow band. */
  q: number;
  /** The time of the glide from `from` to `to`. Without it, the glide takes all of the layer. */
  glide?: number;
};

/**
 * A clip: a short recording, an MP3 file from the folder `src/sounds/` of the app. The file is in the app file as a data
 * URL. The clip plays as it is, at `rate` times its speed. Load it with `loadClips` (see `synth.ts`) before it plays.
 */
export type Clip = {
  kind: "clip";
  /** The file as a data URL, from an import with "?inline": `import file from "../sounds/x.mp3?inline"`. */
  data: string;
  /** The time from the start of the sound to the start of the clip. */
  start: number;
  /** The volume, from 0 to 1. */
  gain: number;
  /** The speed: 1 is the speed of the file. A higher speed makes the clip higher and shorter. */
  rate: number;
  /**
   * Alternatives: other recordings of the same sound, each with its own volume. A play with variation picks one of all of them at
   * random, so that a sound that the player hears often is not always the same.
   */
  alternatives?: readonly { data: string; gain: number }[];
  /**
   * For a lasting sound (see `loopSound`): the part of the file that loops, in seconds. The file has a margin before
   * and after it, so that the short silence at the start and the end of an MP3 file does not get into the loop.
   * Without it, the whole file loops.
   */
  loop?: { start: number; end: number };
};

export type Layer = Tone | Noise | Clip;

/**
 * How much a sound changes from one play to the next, so that 20 shots do not sound like a machine. Each value is a
 * fraction: `pitch: 0.06` gives frequencies from 94 % to 106 %.
 */
export type Variation = {
  /** All frequencies of the sound, with the same factor. */
  pitch: number;
  /** All times of the sound, with the same factor. */
  length: number;
  /** The volume of the sound. */
  volume: number;
};

export type Sound = {
  layers: readonly Layer[];
  /**
   * The volume of the whole sound. It sets the loudness of the sound in the mix of the game, and
   * it gives the candidates in the sound lab the same loudness.
   */
  volume: number;
  variation: Variation;
  /** The time between two plays when the sound lab plays it five times, in seconds. */
  gap: number;
  /** The volume control that the sound follows: "music", or without a value the control of the sounds. */
  bus?: "music";
};

/** The end of a tone or a noise, in seconds after the start of the sound. */
export function layerEnd(layer: Tone | Noise): number {
  return layer.start + layer.attack + layer.decay;
}

/** A factor around 1, for example from 0.94 to 1.06 for a spread of 0.06. `random` gives a number from 0 to 1. */
function factor(spread: number, random: () => number): number {
  return 1 + (random() * 2 - 1) * spread;
}

/**
 * One play of a sound with its variation: all frequencies get one factor, all times another, and the volume a third.
 * The shape of the sound stays: its layers keep their order, and a glide down stays a glide down.
 */
export function vary(sound: Sound, random: () => number): Sound {
  const pitch = factor(sound.variation.pitch, random);
  const length = factor(sound.variation.length, random);
  const volume = factor(sound.variation.volume, random);
  return {
    ...sound,
    layers: sound.layers.map((layer): Layer => {
      // A clip changes its pitch with its speed. It can play one of its alternatives.
      if (layer.kind === "clip") {
        const { alternatives = [] } = layer;
        // 0 keeps the first recording, 1 and more pick one of the alternatives.
        const index =
          alternatives.length > 0 ? Math.floor(random() * (alternatives.length + 1)) : 0;
        const pick = alternatives[index - 1];
        return {
          ...layer,
          data: pick?.data ?? layer.data,
          start: layer.start * length,
          rate: layer.rate * pitch,
          gain: (pick?.gain ?? layer.gain) * volume,
        };
      }
      return {
        ...layer,
        from: layer.from * pitch,
        to: layer.to * pitch,
        start: layer.start * length,
        attack: layer.attack * length,
        decay: layer.decay * length,
        gain: layer.gain * volume,
        ...(layer.glide !== undefined && { glide: layer.glide * length }),
      };
    }),
  };
}
