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

/** How much higher a shot sounds at the full speed of the crank: three half tones. */
const HIGHER = 2 ** (3 / 12) - 1;

/** A shot with the crank (from 0 to 1 of its speed): higher and higher. Without it, the shot stays as it is. */
export function cranked(sound: Sound, crank: number): Sound {
  return crank <= 0 ? sound : atPitch(sound, 1 + HIGHER * crank);
}

/** The bass under a shot: its volume grows with the power, from silence at level 1. */
export function thumpOf(thump: Sound, power: number): Sound {
  return { ...thump, volume: thump.volume * power };
}
