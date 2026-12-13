import { layerEnd, type Clip, type Noise, type Sound, type Tone } from "./sound.ts";

/** The volume that counts as silence at the end of a layer. An exponential ramp cannot go to 0. */
const SILENCE = 0.0001;

/** The time after the end of a layer before its oscillator stops, in seconds. Then the ramp has surely ended. */
const TAIL = 0.02;

/** The frequency of the filter of the music when it is open: all the music passes. */
export const OPEN_MUSIC = 20000;

/** The shortest attack, in seconds. Without it, a layer starts with a click. */
const MIN_ATTACK = 0.001;

/**
 * The output of all sounds: one volume, then a compressor, so that many sounds at the same time do not clip. It also
 * holds one second of white and of brown noise for all noise layers, and the decoded clips.
 */
export type Mixer = {
  context: BaseAudioContext;
  /** The node that each sound connects to: the volume of the sounds (see `setVolume` of the player). */
  input: GainNode;
  /** The node that the music connects to: the volume of the music. */
  music: GainNode;
  /** The filter of the music: it makes the music dull when Seven has few spots (see `muffle` of the player). */
  muffler: BiquadFilterNode;
  /** The music gets quieter for a moment under a big sound (see `duck` of the player). */
  ducker: GainNode;
  white: AudioBuffer;
  brown: AudioBuffer;
  /** The decoded clips, by their data URL (see `loadClips`). */
  clips: Map<string, AudioBuffer>;
};

export function createMixer(
  context: BaseAudioContext,
  volume: number,
  random: () => number,
): Mixer {
  const gain = context.createGain();
  gain.gain.value = volume;
  const compressor = context.createDynamicsCompressor();
  compressor.threshold.value = -14;
  compressor.knee.value = 10;
  compressor.ratio.value = 4;
  compressor.attack.value = 0.001;
  compressor.release.value = 0.15;
  gain.connect(compressor);
  compressor.connect(context.destination);
  // Two volumes before the compressor: one for the sounds, one for the music.
  const effects = context.createGain();
  effects.connect(gain);
  // The music: its volume, then its filter, then the dip under big sounds.
  const music = context.createGain();
  const muffler = context.createBiquadFilter();
  muffler.type = "lowpass";
  muffler.frequency.value = OPEN_MUSIC;
  const ducker = context.createGain();
  music.connect(muffler);
  muffler.connect(ducker);
  ducker.connect(gain);

  const rate = context.sampleRate;
  const noise = context.createBuffer(1, rate, rate);
  const white = noise.getChannelData(0);
  // Brown noise: each sample is a little step from the last one. The steps lean back to 0, so the noise stays near 0.
  const brown = context.createBuffer(1, rate, rate);
  const deep = brown.getChannelData(0);
  let last = 0;
  for (let index = 0; index < white.length; index++) {
    const sample = random() * 2 - 1;
    white[index] = sample;
    last = (last + 0.02 * sample) / 1.02;
    deep[index] = last * 3.5;
  }
  return { context, input: effects, music, muffler, ducker, white: noise, brown, clips: new Map() };
}

/** The volume control that a sound connects to: the music or the sounds. */
export function busOf(mixer: Mixer, sound: Sound): GainNode {
  return sound.bus === "music" ? mixer.music : mixer.input;
}

/** True if the mixer has all clips of the sound, so that the sound can play at once. */
export function hasClips(mixer: Mixer, sound: Sound): boolean {
  return filesOf(sound).every((data) => mixer.clips.has(data));
}

/** The data URLs of all clips of a sound, with their alternatives. */
function filesOf(sound: Sound): string[] {
  return sound.layers.flatMap((layer) =>
    layer.kind === "clip"
      ? [layer.data, ...(layer.alternatives ?? []).map((alternative) => alternative.data)]
      : [],
  );
}

/**
 * Decodes the clips of a sound that the mixer does not have yet. A sound plays its clips only after this: decoding
 * takes a moment. The promise fails if the browser cannot decode a file.
 */
export async function loadClips(mixer: Mixer, sound: Sound): Promise<void> {
  const missing = filesOf(sound).filter((data) => !mixer.clips.has(data));
  await Promise.all(
    missing.map(async (data) => {
      mixer.clips.set(data, await mixer.context.decodeAudioData(bytesOf(data)));
    }),
  );
}

/** The bytes of a file from its data URL: the part after the comma is base64. */
function bytesOf(dataUrl: string): ArrayBuffer {
  const binary = atob(dataUrl.slice(dataUrl.indexOf(",") + 1));
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index++) bytes[index] = binary.charCodeAt(index);
  return bytes.buffer;
}

/**
 * Plays one sound at the time `at` on the clock of the context, in seconds. `random` chooses where each noise starts
 * in its second of noise. `pan` places the sound from the left (-1) to the right (1); without it, in the middle.
 */
export function playSound(
  mixer: Mixer,
  sound: Sound,
  at: number,
  random: () => number,
  pan?: number,
): void {
  const { context } = mixer;
  const volume = context.createGain();
  volume.gain.value = sound.volume;
  if (pan === undefined) {
    volume.connect(busOf(mixer, sound));
  } else {
    const panner = context.createStereoPanner();
    panner.pan.value = pan;
    volume.connect(panner);
    panner.connect(busOf(mixer, sound));
  }
  for (const layer of sound.layers) {
    switch (layer.kind) {
      case "tone":
        playTone(context, layer, at, envelopeOf(context, layer, at, volume));
        break;
      case "noise":
        playNoise(mixer, layer, at, envelopeOf(context, layer, at, volume), random);
        break;
      case "clip":
        playClip(mixer, layer, at, volume);
        break;
    }
  }
}

/** The speed control of a looping clip, and its usual speed. */
export type LoopSpeed = { control: AudioParam; rate: number };

/**
 * Plays the clips of a sound again and again, without an end, into `output`: a sound that lasts, as the wings of a
 * flying insect. Its tones and noises do not play. The caller sets the volume of `output` and keeps it. Returns the
 * speed control of each clip with its usual speed: the caller can make the sound faster while it plays.
 */
export function loopSound(mixer: Mixer, sound: Sound, output: AudioNode): LoopSpeed[] {
  const { context } = mixer;
  const volume = context.createGain();
  volume.gain.value = sound.volume;
  volume.connect(output);
  const speeds: LoopSpeed[] = [];
  for (const layer of sound.layers) {
    const buffer = layer.kind === "clip" ? mixer.clips.get(layer.data) : undefined;
    if (layer.kind !== "clip" || buffer === undefined) continue;
    const gain = context.createGain();
    gain.gain.value = layer.gain;
    gain.connect(volume);
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.playbackRate.value = layer.rate;
    speeds.push({ control: source.playbackRate, rate: layer.rate });
    source.connect(gain);
    if (layer.loop === undefined) {
      source.start(context.currentTime);
      continue;
    }
    source.loopStart = layer.loop.start;
    source.loopEnd = layer.loop.end;
    source.start(context.currentTime, layer.loop.start);
  }
  return speeds;
}

/** A clip plays as it is. Without its decoded file (see `loadClips`), it stays silent. */
function playClip(mixer: Mixer, clip: Clip, at: number, output: AudioNode): void {
  const buffer = mixer.clips.get(clip.data);
  if (buffer === undefined) return;
  const { context } = mixer;
  const gain = context.createGain();
  gain.gain.value = clip.gain;
  gain.connect(output);
  const source = context.createBufferSource();
  source.buffer = buffer;
  source.playbackRate.value = clip.rate;
  source.connect(gain);
  source.start(at + clip.start);
}

/** The volume of a layer over time: up in the attack, then down to silence in the decay. */
function envelopeOf(
  context: BaseAudioContext,
  layer: Tone | Noise,
  at: number,
  output: AudioNode,
): GainNode {
  const start = at + layer.start;
  const peak = start + Math.max(layer.attack, MIN_ATTACK);
  const end = Math.max(at + layerEnd(layer), peak + MIN_ATTACK);
  const envelope = context.createGain();
  envelope.gain.setValueAtTime(0, start);
  envelope.gain.linearRampToValueAtTime(layer.gain, peak);
  envelope.gain.exponentialRampToValueAtTime(SILENCE, end);
  envelope.connect(output);
  return envelope;
}

/** A glide of a frequency from `from` to `to`, over `glide` seconds or over all of the layer. */
function glide(param: AudioParam, layer: Tone | Noise, at: number): void {
  const start = at + layer.start;
  const time = layer.glide ?? layer.attack + layer.decay;
  param.setValueAtTime(layer.from, start);
  param.exponentialRampToValueAtTime(layer.to, start + Math.max(time, MIN_ATTACK));
}

function playTone(context: BaseAudioContext, tone: Tone, at: number, envelope: GainNode): void {
  const start = at + tone.start;
  const stop = at + layerEnd(tone) + TAIL;
  const oscillator = context.createOscillator();
  oscillator.type = tone.wave;
  glide(oscillator.frequency, tone, at);
  if (tone.vibrato !== undefined) {
    const lfo = context.createOscillator();
    lfo.frequency.value = tone.vibrato.rate;
    const depth = context.createGain();
    depth.gain.value = tone.vibrato.depth;
    lfo.connect(depth);
    depth.connect(oscillator.frequency);
    lfo.start(start);
    lfo.stop(stop);
  }
  oscillator.connect(envelope);
  oscillator.start(start);
  oscillator.stop(stop);
}

function playNoise(
  mixer: Mixer,
  noise: Noise,
  at: number,
  envelope: GainNode,
  random: () => number,
): void {
  const { context } = mixer;
  const buffer = noise.color === "brown" ? mixer.brown : mixer.white;
  const source = context.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  const filter = context.createBiquadFilter();
  filter.type = noise.filter;
  filter.Q.value = noise.q;
  glide(filter.frequency, noise, at);
  source.connect(filter);
  filter.connect(envelope);
  // The noise must not reach the end of the buffer: brown noise jumps there back to its start, and the jump clicks.
  const room = Math.max(0, buffer.duration - noise.attack - noise.decay - TAIL);
  source.start(at + noise.start, random() * room);
  source.stop(at + layerEnd(noise) + TAIL);
}
