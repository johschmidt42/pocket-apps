import { Color } from "three";
import { CUCKOO_WASP } from "../content/cuckoowasps.ts";
import { HARLEQUIN_DEATH_SECONDS } from "../models/harlequin.ts";
import type { SimEvent } from "../sim/events.ts";
import type { GameState } from "../sim/state.ts";
import { puffsIn, type Burst, type Particles } from "./particles.ts";
import { GLOW } from "./stage.ts";

/**
 * The effects of two guests of the picnic: the harlequin ladybugs (`sim/harlequins.ts`) with the smoke of their air show,
 * their muzzle flash and the smoke of one that was shot down, and the cuckoo wasps (`sim/cuckoowasps.ts`) with their
 * sparkles, the sparks of their balls and the splinters of their armor. `effects.ts` calls it.
 */

/** An event of one of the two kinds. */
export type GuestEvent = Extract<
  SimEvent,
  { type: `harlequin-${string}` } | { type: `cuckoo-${string}` }
>;

/** True for an event of one of the two kinds. */
export function isGuestEvent(event: SimEvent): event is GuestEvent {
  return event.type.startsWith("harlequin-") || event.type.startsWith("cuckoo-");
}

const glow = (hex: string) => new Color(hex).multiplyScalar(GLOW);

const ICE = [glow("#ffffff"), glow("#a9f4ff"), glow("#5fe0d0")];
const JEWELS = [
  new Color("#14a7a9"),
  new Color("#3fe0b4"),
  new Color("#d81e4c"),
  new Color("#ff6a3c"),
  new Color("#3a4bc4"),
];

/** The flash of a shot of a harlequin: pink, as the shot. */
const MUZZLE: Burst = {
  look: "spark",
  count: 7,
  colors: [glow("#ff2e88"), glow("#ffd0e4")],
  slowest: 120,
  fastest: 420,
  size: 3.5,
  seconds: 0.16,
};

/** The leader commands: a short white flash. */
const COMMAND: Burst = {
  look: "spark",
  count: 10,
  colors: [glow("#ffffff"), glow("#ffd9a8")],
  slowest: 160,
  fastest: 420,
  size: 3.5,
  seconds: 0.25,
};

/** A hit on a harlequin: some drops of the bitter yellow liquid from its knees. */
const BITTER_DROPS: Burst = {
  look: "chip",
  count: 4,
  colors: [new Color("#d8c81e"), new Color("#b7a512")],
  slowest: 80,
  fastest: 260,
  size: 4,
  seconds: 0.5,
  fall: 520,
};

/** A stone bounces off the ball: hard, bright sparks. */
const CLINK: Burst = {
  look: "spark",
  count: 9,
  colors: ICE,
  slowest: 260,
  fastest: 700,
  size: 3.5,
  seconds: 0.2,
};

/** The ball bounces off an edge. */
const BOUNCE: Burst = { ...CLINK, count: 12, fastest: 520, seconds: 0.26 };

/** The ball hits another enemy: a star and many sparks. The player sees that his push did something good. */
const STRIKE_STAR: Burst = {
  look: "star",
  count: 1,
  colors: [glow("#dffcff")],
  slowest: 0,
  fastest: 0,
  size: 46,
  seconds: 0.24,
};
const STRIKE_SPARKS: Burst = {
  look: "spark",
  count: 20,
  colors: ICE,
  slowest: 260,
  fastest: 860,
  size: 5,
  seconds: 0.32,
};

/** It curls up: a ring of small sparkles. */
const CURL: Burst = { ...CLINK, count: 8, slowest: 120, fastest: 320, seconds: 0.22 };

/** The ball pops open: pale puffs and stars. */
const OPEN: Burst = {
  look: "puff",
  count: 9,
  colors: [new Color("#eafcff"), new Color("#bfe6f2")],
  slowest: 60,
  fastest: 220,
  size: 9,
  seconds: 0.45,
};

/** The bursts and the shake (trauma) of each event. */
const EFFECTS: Record<GuestEvent["type"], { bursts: readonly Burst[]; trauma: number }> = {
  "harlequin-shot": { bursts: [MUZZLE], trauma: 0 },
  "harlequin-command": { bursts: [COMMAND], trauma: 0 },
  "cuckoo-fan": { bursts: [{ ...MUZZLE, count: 12 }], trauma: 0 },
  "cuckoo-curl": { bursts: [CURL], trauma: 0 },
  "cuckoo-clink": { bursts: [CLINK], trauma: 0 },
  "cuckoo-bounce": { bursts: [BOUNCE], trauma: 0.08 },
  "cuckoo-strike": { bursts: [STRIKE_STAR, STRIKE_SPARKS], trauma: 0.28 },
  "cuckoo-open": { bursts: [OPEN], trauma: 0 },
};

/** Starts the effects of an event of the two kinds. Returns its shake. */
export function guestEffects(event: GuestEvent, particles: Particles): number {
  const { bursts, trauma } = EFFECTS[event.type];
  for (const burst of bursts) particles.burst(event.x, event.y, burst);
  return trauma;
}

// The trails.

/** The smoke of the air show: each member draws a line of white or orange smoke behind it. */
const SHOW_SMOKE: Burst = {
  look: "puff",
  count: 1,
  colors: [new Color("#f7f3ea")],
  slowest: 2,
  fastest: 14,
  size: 7,
  seconds: 0.95,
};
const SHOW_ORANGE: Burst = { ...SHOW_SMOKE, colors: [new Color("#ff9a3c")] };
const SHOW_PER_SECOND = 46;

/** A cuckoo wasp sparkles as a jewel in the sun, and its ball leaves a trail of light. */
const SPARKLE: Burst = {
  look: "spark",
  count: 2,
  colors: [glow("#ffffff"), glow("#b9fff0"), glow("#ffd0d8")],
  slowest: 10,
  fastest: 60,
  size: 2.6,
  seconds: 0.4,
};
const SPARKLES_PER_SECOND = 5;
const BALL_TRAIL: Burst = {
  look: "dot",
  count: 1,
  colors: [new Color("#8ff0ff"), new Color("#4fc9c4"), new Color("#f08aa4")],
  slowest: 4,
  fastest: 26,
  size: 7,
  seconds: 0.3,
};
const BALL_TRAIL_PER_SECOND = 40;

/** The smoke of a harlequin that was shot down, for the time of its death: it falls as a plane. */
const DOWN_SMOKE: Burst = {
  look: "puff",
  count: 1,
  colors: [new Color("#4a4148"), new Color("#6b5f62"), new Color("#2f2930")],
  slowest: 10,
  fastest: 50,
  size: 8,
  seconds: 0.7,
  fall: -60,
};
const DOWN_PER_SECOND = 30;

/** The trails of the two kinds in this picture: the smoke of the show, the sparkles, and the smoke of the dead. */
export type GuestTrails = {
  /** Adds the trails for this time. `time` is the time of the game in seconds. */
  emit: (state: GameState, events: readonly SimEvent[], time: number, seconds: number) => void;
  reset: () => void;
};

export function createGuestTrails(particles: Particles): GuestTrails {
  /** The harlequins that die now: their place, and the seconds since their death. */
  let falling: { x: number; y: number; seconds: number }[] = [];
  return {
    emit(state, events, time, seconds) {
      for (const event of events) {
        if (event.type !== "enemy-died" && event.type !== "enemy-hit") continue;
        if (event.kind !== "harlequin" && event.kind !== "harlequinlead") continue;
        if (event.type === "enemy-died") {
          falling.push({ x: event.x, y: event.y, seconds: 0 });
          particles.burst(event.x, event.y, { ...BITTER_DROPS, count: 8 });
          continue;
        }
        const hit = state.enemies.find(({ id }) => id === event.id);
        if (hit !== undefined) particles.burst(hit.x, hit.y, BITTER_DROPS);
      }
      const down = puffsIn(time, seconds, DOWN_PER_SECOND);
      for (const one of falling) {
        one.seconds += seconds;
        if (down > 0) particles.burst(one.x, one.y, { ...DOWN_SMOKE, count: down });
      }
      falling = falling.filter((one) => one.seconds < HARLEQUIN_DEATH_SECONDS * 0.75);

      const smoke = puffsIn(time, seconds, SHOW_PER_SECOND);
      const trail = puffsIn(time, seconds, BALL_TRAIL_PER_SECOND);
      const sparkle = puffsIn(time, seconds, SPARKLES_PER_SECOND);
      for (const enemy of state.enemies) {
        if (enemy.kind === "harlequin" || enemy.kind === "harlequinlead") {
          if (enemy.state !== "showing" && enemy.state !== "joining") continue;
          // The smoke comes out at its back. The pairs take turns in white and orange.
          const color = Math.ceil(enemy.member / 2) % 2 === 0 ? SHOW_SMOKE : SHOW_ORANGE;
          for (let puff = 0; puff < smoke; puff++) {
            const back = 22 + (puff / Math.max(smoke, 1)) * 12;
            particles.burst(enemy.x - enemy.aimX * back, enemy.y - enemy.aimY * back, color);
          }
        } else if (enemy.kind === "cuckoowasp") {
          if (enemy.state === "balled") {
            // The trail starts behind the ball: the ball itself stays clear.
            const speed = Math.max(Math.hypot(enemy.speedX, enemy.speedY), 1);
            const x = enemy.x - (enemy.speedX / speed) * CUCKOO_WASP.ballRadius;
            const y = enemy.y - (enemy.speedY / speed) * CUCKOO_WASP.ballRadius;
            if (trail > 0) particles.burst(x, y, { ...BALL_TRAIL, count: trail });
          } else if (sparkle > 0 && enemy.state !== "waiting" && enemy.state !== "dizzy") {
            const turn = time * 9 + enemy.id * 2.1;
            particles.burst(enemy.x + Math.cos(turn) * 16, enemy.y + Math.sin(turn) * 16, SPARKLE);
          }
        }
      }
    },
    reset() {
      falling = [];
    },
  };
}

/** The splinters of a dead cuckoo wasp: pieces of blue green and ruby red metal that fly far. */
export const JEWEL_SPLINTERS: Burst = {
  look: "chip",
  count: 24,
  colors: JEWELS,
  slowest: 160,
  fastest: 640,
  size: 8,
  seconds: 0.75,
  fall: 420,
};
