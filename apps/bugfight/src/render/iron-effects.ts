import { Color } from "three";
import type { SimEvent } from "../sim/events.ts";
import type { Burst, Particles } from "./particles.ts";
import { GLOW } from "./stage.ts";

/**
 * The effects of the Iron Woodlouse (`sim/ironwoodlouse.ts`): dust that trickles from the vault when its weight lands,
 * sparks of iron on stone, flakes of rust, pieces of steel, boards of the crates, water of the well and steam. `effects.ts`
 * calls it for its events. The player feels its weight, but the shakes are short: no two big ones follow each other at once.
 */

/** An event of the Iron Woodlouse. */
export type IronEvent = Extract<SimEvent, { type: `iron-${string}` }>;

/** True for an event of the Iron Woodlouse. */
export function isIronEvent(event: SimEvent): event is IronEvent {
  return event.type.startsWith("iron-");
}

const glow = (hex: string) => new Color(hex).multiplyScalar(GLOW);

/** The dust of the vault and of the floor. */
const DUST: Burst = {
  look: "puff",
  count: 20,
  colors: [new Color("#8c8391"), new Color("#6e6675"), new Color("#a89fa6")],
  slowest: 40,
  fastest: 320,
  size: 14,
  seconds: 0.9,
};
/** Grains that fall from the joints of the vault, far around. */
const VAULT_DUST: Burst = {
  count: 34,
  colors: [new Color("#b8b0ba"), new Color("#8c8391")],
  slowest: 60,
  fastest: 900,
  size: 3.6,
  seconds: 1.1,
  fall: 240,
};
/** Iron on stone: hard sparks. */
const SPARKS: Burst = {
  look: "spark",
  count: 22,
  colors: [glow("#ffffff"), glow("#ffd9a0"), glow("#ff9a3c")],
  slowest: 240,
  fastest: 860,
  size: 4.6,
  seconds: 0.34,
};
/** Flakes of rust. */
const RUST: Burst = {
  look: "chip",
  count: 18,
  colors: [new Color("#c4672f"), new Color("#8c3a16"), new Color("#f0934a")],
  slowest: 80,
  fastest: 420,
  size: 6,
  seconds: 0.8,
  fall: 160,
};
/** Pieces of a plate of old steel. */
const STEEL: Burst = {
  look: "chip",
  count: 24,
  colors: [new Color("#7d97b4"), new Color("#b9d0e4"), new Color("#3c4a60")],
  slowest: 180,
  fastest: 700,
  size: 13,
  seconds: 1,
  fall: 320,
};
/** Boards and splinters of the crates. */
const BOARDS: Burst = {
  look: "chip",
  count: 46,
  colors: [new Color("#8a5a34"), new Color("#6b4226"), new Color("#b98a5a")],
  slowest: 160,
  fastest: 760,
  size: 14,
  seconds: 1.1,
  fall: 200,
};
/** Pieces of its old shell: thin and dull. */
const SHELL: Burst = {
  look: "chip",
  count: 18,
  colors: [new Color("#a3957f"), new Color("#7a6d5a"), new Color("#c4672f")],
  slowest: 120,
  fastest: 520,
  size: 10,
  seconds: 0.8,
  fall: 220,
};
/** Broken stone. */
const STONE: Burst = {
  look: "chip",
  count: 16,
  colors: [new Color("#8f95a8"), new Color("#5c6274"), new Color("#a0583f")],
  slowest: 120,
  fastest: 520,
  size: 9,
  seconds: 0.7,
  fall: 260,
};
/** The cold water of the well. */
const WATER: Burst = {
  count: 40,
  colors: [new Color("#8fe0ea"), new Color("#4fa3b4"), new Color("#e2fbff")],
  slowest: 160,
  fastest: 760,
  size: 7,
  seconds: 0.8,
  fall: 620,
};
/** Steam, as the hot iron cools down. */
const STEAM: Burst = {
  look: "puff",
  count: 26,
  colors: [new Color("#cfdde4"), new Color("#9fb4c0")],
  slowest: 30,
  fastest: 240,
  size: 18,
  seconds: 1.3,
};
/** Embers of the glowing iron. */
const EMBERS: Burst = {
  count: 24,
  colors: [glow("#ffc24a"), glow("#ff6a1a")],
  slowest: 80,
  fastest: 520,
  size: 4.4,
  seconds: 0.7,
};
/** Golden stars: a hit by one of its young pays. */
const STARS: Burst = {
  look: "star",
  count: 8,
  colors: [glow("#ffd23a"), glow("#fff0b0")],
  slowest: 160,
  fastest: 480,
  size: 9,
  seconds: 0.6,
};

const less = (burst: Burst, part: number): Burst => ({
  ...burst,
  count: Math.max(Math.round(burst.count * part), 1),
});

/** The bursts and the shake (trauma) of each event. The shake counts if it is more than the shake now. */
const EFFECTS: Record<IronEvent["type"], { bursts: readonly Burst[]; trauma: number }> = {
  "iron-rattle": { bursts: [less(DUST, 0.6), less(BOARDS, 0.12)], trauma: 0.12 },
  "iron-crates": { bursts: [BOARDS, DUST], trauma: 0.5 },
  "iron-turn": { bursts: [], trauma: 0 },
  "iron-curl": { bursts: [less(DUST, 0.4)], trauma: 0.12 },
  "iron-wind": { bursts: [SPARKS], trauma: 0 },
  "iron-roll": { bursts: [DUST, SPARKS], trauma: 0.25 },
  "iron-bounce": { bursts: [DUST, SPARKS, VAULT_DUST], trauma: 0.45 },
  "iron-dizzy": { bursts: [DUST], trauma: 0.2 },
  "iron-rear": { bursts: [], trauma: 0 },
  "iron-slam": { bursts: [{ ...DUST, count: 34, fastest: 460 }, VAULT_DUST], trauma: 0.55 },
  "iron-brick": { bursts: [STONE, less(DUST, 0.4)], trauma: 0.14 },
  "iron-shake": { bursts: [less(RUST, 0.6)], trauma: 0.1 },
  "iron-rust": { bursts: [less(RUST, 0.5)], trauma: 0.08 },
  "iron-disc": { bursts: [less(SPARKS, 0.6)], trauma: 0.1 },
  "iron-catch": { bursts: [less(SPARKS, 0.5)], trauma: 0.08 },
  "iron-wall": { bursts: [DUST, less(RUST, 0.6)], trauma: 0.2 },
  "iron-crack": { bursts: [less(STEEL, 0.4), less(SPARKS, 0.5)], trauma: 0.1 },
  "iron-break": { bursts: [STEEL, SPARKS, RUST], trauma: 0.4 },
  "iron-strain": { bursts: [less(RUST, 0.8)], trauma: 0.15 },
  "iron-moult": { bursts: [SHELL, DUST], trauma: 0.3 },
  "iron-shell": { bursts: [SHELL, less(DUST, 0.5)], trauma: 0.25 },
  "iron-leap": { bursts: [DUST], trauma: 0.2 },
  "iron-well": {
    bursts: [{ ...STONE, count: 40, fastest: 760, size: 14 }, WATER, DUST],
    trauma: 0.7,
  },
  "iron-call": { bursts: [less(WATER, 0.5)], trauma: 0.15 },
  "iron-young": { bursts: [SPARKS, STARS, less(STEEL, 0.4)], trauma: 0.25 },
  "iron-drink": { bursts: [less(WATER, 0.3)], trauma: 0 },
  "iron-mend": { bursts: [less(WATER, 0.5), less(STEEL, 0.2)], trauma: 0.1 },
  "iron-choke": { bursts: [WATER], trauma: 0.2 },
  "iron-dazzle": { bursts: [], trauma: 0 },
  "iron-heat": { bursts: [EMBERS], trauma: 0.1 },
  "iron-wheel": { bursts: [EMBERS, SPARKS], trauma: 0.35 },
  "iron-cool": { bursts: [STEAM], trauma: 0.2 },
};

/** Starts the effects of an event of the Iron Woodlouse. Returns its shake. */
export function ironEffects(event: IronEvent, particles: Particles): number {
  const { bursts, trauma } = EFFECTS[event.type];
  for (const burst of bursts) particles.burst(event.x, event.y, burst);
  return trauma;
}

/** At each stroke of its death, one plate bursts. `part`: how far its death is (0 to 1). Returns the shake. */
export function ironStroke(x: number, y: number, part: number, particles: Particles): number {
  particles.burst(x, y, less(STEEL, 0.8));
  particles.burst(x, y, SPARKS);
  particles.burst(x, y, less(RUST, 0.6));
  return 0.25 + 0.25 * part;
}

/** Its end: the last piece of the armor falls, in a cloud of dust. There is no ball of fire: the player must see who is in it. */
export function ironFallsApart(x: number, y: number, particles: Particles): void {
  particles.burst(x, y, { ...STEEL, count: 60, fastest: 900 });
  particles.burst(x, y, { ...RUST, count: 40, fastest: 700 });
  particles.burst(x, y, { ...DUST, count: 26, fastest: 520, seconds: 0.6 });
}
