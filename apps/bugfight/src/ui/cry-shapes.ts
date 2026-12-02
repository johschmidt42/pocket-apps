import type { BossCry } from "../sim/boss-bar.ts";

/**
 * The picture of the cry of a boss, in field units around its mouth (y down, as in SVG), in the look of the roar of
 * the bosses in Silksong (the user's example): rings of sound grow out of the mouth one after the other. Each ring is a
 * soft, thick band of light of many blurred streaks that point outward, with sharp bright spikes that stand out of it.
 * The view makes the scene dark and nearly gray behind them. The time of the cry gives the whole picture: no timer and
 * no animation of the browser, so a pause stops it too.
 */

/** A streak or a spike: a long thin shape from the middle outward, as SVG points. */
export type CryShard = { id: number; points: string };
/** One ring: its radius, the width of its band, how strong it is (0 to 1), its blurred streaks and its sharp spikes. */
export type CryRing = {
  id: number;
  radius: number;
  band: number;
  opacity: number;
  streaks: CryShard[];
  spikes: CryShard[];
};
/** The whole picture at one moment. `strength` (0 to 1) fades the cry in at its start and out at its end. */
export type CryPicture = { strength: number; rings: CryRing[] };

/** A new ring comes in each `every` seconds. It lives for `seconds` and grows `reach` units in that time, fast at first. */
const RINGS = { every: 0.4, seconds: 1.3, reach: 1100 };
/** A ring starts at this radius: out of the body of the boss. Its band is `band` wide at first, then wider. */
const START = 100;
const BAND = { start: 34, grow: 90 };
/** The streaks of a band, and the spikes of a ring. The spikes flicker: they change their lengths this often. */
const STREAKS = 64;
const SPIKES = 18;
const FLICKERS_PER_SECOND = 12;
/** The cry fades in for this time at its start, and fades out for this time at its end. */
const FADE = { in: 0.1, out: 0.3 };

/** A fixed number from 0 to 1 for each seed: the same seed always gives the same number. */
function hash(seed: number): number {
  const value = Math.sin(seed * 12.9898) * 43758.5453;
  return value - Math.floor(value);
}

/** A point at this angle and distance from the mouth, as SVG text. */
function point(angle: number, distance: number): string {
  return `${(Math.cos(angle) * distance).toFixed(1)},${(Math.sin(angle) * distance).toFixed(1)}`;
}

/**
 * A long thin diamond along the direction `angle`: from `inner` to `outer`, widest at `middle`, where it is `half`
 * radians wide to each side.
 */
function shard(
  id: number,
  angle: number,
  along: { inner: number; middle: number; outer: number },
  half: number,
): CryShard {
  return {
    id,
    points: [
      point(angle, along.inner),
      point(angle - half, along.middle),
      point(angle, along.outer),
      point(angle + half, along.middle),
    ].join(" "),
  };
}

/** The ring `id` at its age `part` (0 to 1 of its life), in flicker `frame`. */
function ringOf(id: number, part: number, reach: number, frame: number): CryRing {
  const radius = START + reach * (1 - (1 - part) ** 1.6);
  const band = BAND.start + BAND.grow * part;
  // It comes fast, and fades in the second half of its life.
  const opacity = Math.min(part / 0.08, 1) * Math.min((1 - part) / 0.55, 1);
  const streaks = Array.from({ length: STREAKS }, (_, slot) => {
    const seed = id * 101.3 + slot * 7.7;
    const angle = ((slot + hash(seed)) / STREAKS) * Math.PI * 2;
    return shard(
      slot,
      angle,
      {
        inner: radius - band * (0.5 + 0.4 * hash(seed + 1)),
        middle: radius,
        outer: radius + band * (0.6 + 1.1 * hash(seed + 2)),
      },
      ((band * 0.3) / radius) * (0.5 + hash(seed + 3)),
    );
  });
  const spikes = Array.from({ length: SPIKES }, (_, slot) => {
    const seed = id * 53.1 + slot * 3.9;
    const angle = ((slot + hash(seed)) / SPIKES) * Math.PI * 2;
    const length = band * (1.2 + 2.8 * hash(seed + frame * 17.3));
    return shard(
      slot,
      angle,
      { inner: radius - band * 0.2, middle: radius + band * 0.25, outer: radius + length },
      (5 + 6 * hash(seed + 1)) / radius,
    );
  });
  return { id, radius, band, opacity, streaks, spikes };
}

/** The picture of the cry at its time now. */
export function cryPicture(cry: BossCry): CryPicture {
  const strength = Math.max(
    Math.min(cry.seconds / FADE.in, 1, (cry.length - cry.seconds) / FADE.out),
    0,
  );
  const frame = Math.floor(cry.seconds * FLICKERS_PER_SECOND);
  const living: CryRing[] = [];
  // No new ring starts at the end of the cry.
  for (let id = 0; id * RINGS.every < cry.length - FADE.out; id++) {
    const age = cry.seconds - id * RINGS.every;
    if (age < 0 || age >= RINGS.seconds) continue;
    living.push(ringOf(id, age / RINGS.seconds, RINGS.reach, frame));
  }
  return { strength, rings: living };
}
