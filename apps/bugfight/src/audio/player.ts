import type { SoundVolume } from "../schema.ts";
import { random as seeded } from "../sim/random.ts";
import { vary, type Sound } from "./sound.ts";
import {
  busOf,
  createMixer,
  hasClips,
  loadClips,
  loopSound,
  type LoopSpeed,
  OPEN_MUSIC,
  playSound,
  type Mixer,
} from "./synth.ts";

/** The volume of all sounds together, from 0 to 1. */
const VOLUME = 0.35;

/** The time from the call to the first sound, in seconds. Then the browser has time to plan the nodes. */
const LEAD = 0.02;

/** How fast a lasting sound follows a new level: after this time, it has changed by about two thirds, in seconds. */
const FADE = 0.15;

/** How the game plays its sounds. Unit tests give a fake: jsdom has no Web Audio. */
export type SoundPlayer = {
  /**
   * Plays a sound `times` times, with `sound.gap` seconds between two plays. With `varied`, each play is a little
   * different (see `vary`). Call it first in a click: the browser starts the audio only after an action of the user.
   */
  play: (sound: Sound, options: { times: number; varied: boolean; pan?: number }) => void;
  /**
   * Keeps a lasting sound (its clips in a loop) at a level from 0 (silent) to 1 (its full volume). Call it in each
   * picture: a new level fades in, in about `fade` seconds (music fades slower than wings). A sound at level 0 that
   * never played makes no audio at all. Before the first action of the user on the page, nothing plays: the browser
   * would refuse the audio.
   */
  sustain: (sound: Sound, level: number, fade?: number) => void;
  /**
   * Plays a lasting sound `pace` times as fast as usual (and a little higher): it goes on at the same place and changes
   * its speed softly. Call it in each picture, after `sustain`. A sound that does not play stays as it is.
   */
  setPace: (sound: Sound, pace: number) => void;
  /** Sets the volume of the music and of the sounds, from 0 to 1. Muted, all is silent. */
  setVolume: (volume: SoundVolume) => void;
  /** Makes the music quieter for a moment, under a big sound: a dip of 6 dB for about `seconds`. */
  duck: (seconds: number) => void;
  /** Makes the music dull (a low-pass filter), for example when Seven has few spots, or clear again. */
  muffle: (dull: boolean) => void;
};

/** The level of the music in a dip under a big sound: about 6 dB quieter. */
const DUCKED = 0.5;

/** The frequency of the filter of the dull music, in hertz. */
const DULL_MUSIC = 700;

/** The volume of the music and of the sounds, and if the game is muted. */

/** The time in which a lasting sound gets to a new speed, in seconds. */
const PACE_FADE = 0.4;

/** The time in which a new volume fades in, in seconds. */
const VOLUME_FADE = 0.05;

/**
 * True after the first action of the user on the page (a click, a key). A browser without `userActivation` (jsdom, an
 * old browser) counts as active: there the first play waits for its click anyway.
 */
function activated(): boolean {
  return !("userActivation" in navigator) || navigator.userActivation.hasBeenActive;
}

/** The player of the browser. It makes its `AudioContext` at the first play, in the click of the user. */
/** `player` without its short sounds (`play`): for the test option `?effects=0`. The lasting sounds and the music stay. */
export function withoutEffects(player: SoundPlayer): SoundPlayer {
  return { ...player, play: () => undefined };
}

export function webAudioPlayer(random: () => number = Math.random): SoundPlayer {
  let mixer: Mixer | null = null;
  let context: AudioContext | null = null;
  /** The volume and the speed of each lasting sound that plays, its last level and its last pace. */
  const lasting = new Map<
    Sound,
    { gain: GainNode; level: number; speeds: LoopSpeed[]; pace: number }
  >();
  const loading = new Set<Sound>();
  let volume: SoundVolume = { music: 1, effects: 1, muted: false };
  let dull = false;

  /** Gives the volume to the two controls of the mixer. */
  function applyVolume(target: Mixer): void {
    const now = target.context.currentTime;
    target.input.gain.setTargetAtTime(volume.muted ? 0 : volume.effects, now, VOLUME_FADE);
    target.music.gain.setTargetAtTime(volume.muted ? 0 : volume.music, now, VOLUME_FADE);
  }

  function start(): { clock: AudioContext; ready: Mixer } {
    context ??= new AudioContext();
    if (mixer === null) {
      mixer = createMixer(context, VOLUME, random);
      applyVolume(mixer);
    }
    const ready = mixer;
    // A context can start in the state "suspended", for example after a long pause of the tab.
    void context.resume();
    return { clock: context, ready };
  }

  return {
    play(sound, { times, varied, pan }) {
      const { clock, ready } = start();
      function playNow(): void {
        const now = clock.currentTime + LEAD;
        for (let index = 0; index < times; index++) {
          const played = varied ? vary(sound, random) : sound;
          // Without variation, each play gets the same random numbers: the same noise and the same clicks.
          const fixed = { seed: 1 };
          playSound(
            ready,
            played,
            now + index * sound.gap,
            varied ? random : () => seeded(fixed),
            pan,
          );
        }
      }
      if (hasClips(ready, sound)) {
        playNow();
        return;
      }
      // The first play of a sound with a clip waits until its file is decoded. A file that the browser cannot decode
      // stays silent: the game goes on without the sound.
      loadClips(ready, sound).then(playNow, () => undefined);
    },
    sustain(sound, level, fade = FADE) {
      const playing = lasting.get(sound);
      if (playing?.level === level || (playing === undefined && level <= 0)) return;
      // The menu music asks before a click. Without an action of the user, the browser keeps the audio silent.
      if (playing === undefined && !activated()) return;
      const { clock, ready } = start();
      if (playing !== undefined) {
        playing.level = level;
        playing.gain.gain.setTargetAtTime(level, clock.currentTime, fade);
        return;
      }
      if (!hasClips(ready, sound)) {
        // The next call after the decoding starts the sound.
        if (loading.has(sound)) return;
        loading.add(sound);
        loadClips(ready, sound).then(
          () => loading.delete(sound),
          () => undefined,
        );
        return;
      }
      const gain = clock.createGain();
      gain.gain.value = 0;
      gain.connect(busOf(ready, sound));
      const speeds = loopSound(ready, sound, gain);
      gain.gain.setTargetAtTime(level, clock.currentTime, fade);
      lasting.set(sound, { gain, level, speeds, pace: 1 });
    },
    setPace(sound, pace) {
      const playing = lasting.get(sound);
      if (playing === undefined || playing.pace === pace) return;
      playing.pace = pace;
      const { clock } = start();
      for (const { control, rate } of playing.speeds)
        control.setTargetAtTime(rate * pace, clock.currentTime, PACE_FADE);
    },
    setVolume(next) {
      volume = next;
      if (mixer !== null) applyVolume(mixer);
    },
    duck(seconds) {
      if (mixer === null) return;
      const { ducker, context: clock } = mixer;
      const now = clock.currentTime;
      ducker.gain.cancelScheduledValues(now);
      ducker.gain.setTargetAtTime(DUCKED, now, 0.05);
      ducker.gain.setTargetAtTime(1, now + seconds, 0.4);
    },
    muffle(next) {
      if (next === dull || mixer === null) return;
      dull = next;
      mixer.muffler.frequency.setTargetAtTime(
        dull ? DULL_MUSIC : OPEN_MUSIC,
        mixer.context.currentTime,
        0.5,
      );
    },
  };
}
