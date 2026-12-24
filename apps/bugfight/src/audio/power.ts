import { MAX_LEVEL } from "../content/tuning.ts";
import type { Layer, Sound } from "./sound.ts";

/** How much deeper a shot sounds at the full fire power: 18 % lower. */
const DEEPER = 0.18;

/** How much louder a shot sounds at the full fire power, in decibels. */
const LOUDER = 4;

/** The power of a level of the fire power: 0 at level 1, 1 at `MAX_LEVEL`. */
export function powerOf(level: number): number {
  return Math.min(Math.max((level - 1) / (MAX_LEVEL - 1), 0), 1);
}

/**
 * A shot at a higher fire power: deeper and louder. At power 0 the shot stays as it is. The bass under it is a sound
 * of its own ("powerThump", see `game-sounds.ts`).
 */
export function powered(sound: Sound, power: number): Sound {
  if (power <= 0) return sound;
  const factor = 1 - DEEPER * power;
  return atPitch({ ...sound, volume: sound.volume * 10 ** ((LOUDER * power) / 20) }, factor);
}

/** How much higher a shot sounds with a fully warm gun: two half tones. */
const WARMER = 2 ** (2 / 12) - 1;

/** A shot of the rapid fire: the warmer the gun (`pull` from 0 to 1), the higher it sounds. */
export function warmed(sound: Sound, pull: number): Sound {
  return pull <= 0 ? sound : atPitch(sound, 1 + WARMER * pull);
}

/** A sound that is `factor` times as high. */
function atPitch(sound: Sound, factor: number): Sound {
  return {
    ...sound,
    layers: sound.layers.map((layer): Layer =>
      layer.kind === "clip"
        ? { ...layer, rate: layer.rate * factor }
        : { ...layer, from: layer.from * factor, to: layer.to * factor },
    ),
  };
}

/** The bass under a shot: its volume grows with the power, from silence at level 1. */
export function thumpOf(thump: Sound, power: number): Sound {
  return { ...thump, volume: thump.volume * power };
}
