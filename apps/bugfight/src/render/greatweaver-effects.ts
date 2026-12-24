import { Color } from "three";
import type { SimEvent } from "../sim/events.ts";
import type { Burst, Particles } from "./particles.ts";
import { GLOW } from "./stage.ts";

/**
 * The effects of the Great Weaver (`sim/greatweaver.ts`): torn silk, drops of dew that fly off a thread, dust out of the shaft,
 * and pink glue. `effects.ts` calls it for her events. The shakes are short.
 */

/** An event of the Great Weaver. */
export type GreatWeaverEvent = Extract<SimEvent, { type: `greatweaver-${string}` }>;

/** True for an event of the Great Weaver. */
export function isGreatWeaverEvent(event: SimEvent): event is GreatWeaverEvent {
  return event.type.startsWith("greatweaver-");
}

const glow = (hex: string) => new Color(hex).multiplyScalar(GLOW);

/** Rags of old gray silk. */
const RAGS: Burst = {
  look: "chip",
  count: 26,
  colors: [new Color("#8f9893"), new Color("#626b67"), new Color("#aeb5b0")],
  slowest: 60,
  fastest: 430,
  size: 7,
  seconds: 1.1,
  fall: 120,
};
/** Drops of dew: cold and pale green. */
const DEW: Burst = {
  look: "spark",
  count: 16,
  colors: [new Color("#cfe6d6"), new Color("#9fc4b0"), new Color("#6f9484")],
  slowest: 90,
  fastest: 480,
  size: 3.4,
  seconds: 0.55,
  fall: 260,
};
/** Stone dust out of the shaft. */
const DUST: Burst = {
  look: "puff",
  count: 20,
  colors: [new Color("#4c4a45"), new Color("#6b675f"), new Color("#35332f")],
  slowest: 40,
  fastest: 330,
  size: 15,
  seconds: 0.95,
};
/** Pink glue. */
const GLUE: Burst = {
  look: "spark",
  count: 18,
  colors: [glow("#ff5c93"), glow("#ff9dbd"), new Color("#d2285f")],
  slowest: 120,
  fastest: 520,
  size: 4,
  seconds: 0.4,
};

const less = (burst: Burst, part: number): Burst => ({
  ...burst,
  count: Math.max(Math.round(burst.count * part), 1),
});

/** Shows the effects of one of her events. Returns how much the camera shakes (0: not at all). */
export function greatWeaverEffects(event: GreatWeaverEvent, particles: Particles): number {
  const { x, y } = event;
  switch (event.type) {
    case "greatweaver-tear":
      particles.burst(x, y, RAGS);
      particles.burst(x, y, DEW);
      return 0.2;
    case "greatweaver-knot":
      particles.burst(x, y, less(RAGS, 0.16));
      particles.burst(x, y, less(DEW, 0.25));
      return 0;
    case "greatweaver-land":
      particles.burst(x, y, DUST);
      particles.burst(x, y, { ...DEW, count: 34, fastest: 760 });
      return 0.55;
    case "greatweaver-break":
      particles.burst(x, y, { ...RAGS, count: 40, fastest: 560 });
      particles.burst(x, y, DUST);
      return 0.5;
    case "greatweaver-rush":
    case "greatweaver-climb":
      particles.burst(x, y, less(DEW, 0.8));
      particles.burst(x, y, less(DUST, 0.4));
      return 0.15;
    case "greatweaver-rise":
      particles.burst(x, y, DUST);
      return 0.3;
    case "greatweaver-tremble":
      return 0.18;
    case "greatweaver-star":
      particles.burst(x, y, GLUE);
      return 0.12;
    case "greatweaver-string":
      particles.burst(x, y, less(GLUE, 0.5));
      return 0.08;
    case "greatweaver-answer":
    case "greatweaver-net":
      particles.burst(x, y, less(GLUE, 0.35));
      return 0;
    case "greatweaver-hatch":
      particles.burst(x, y, RAGS);
      return 0.12;
    case "greatweaver-mend":
      particles.burst(x, y, less(DEW, 0.7));
      return 0;
    case "greatweaver-pour":
      return 0.1;
    case "greatweaver-pluck":
    case "greatweaver-ring":
    case "greatweaver-throw":
    case "greatweaver-notice":
    case "greatweaver-brace":
    case "greatweaver-lock":
    case "greatweaver-crouch":
    case "greatweaver-stop":
    case "greatweaver-shake":
    case "greatweaver-spin":
    case "greatweaver-pant":
      return 0;
  }
}

/** The hit in the depth: grit flies up out of the shaft, dull and warm. */
const GRIT: Burst = {
  look: "chip",
  count: 40,
  colors: [new Color("#8a5f42"), new Color("#5d4a3c"), new Color("#3b332d")],
  slowest: 120,
  fastest: 760,
  size: 8,
  seconds: 1.3,
};

/** A thread tears each `each` seconds, from the first one after `from` seconds on. */
const SNAPS = { from: 0.12, each: 0.085 } as const;

/**
 * Her death, from `before` to `now` (seconds since it): her web tears spoke by spoke, with rags and dew at each one, and she
 * falls. At the end (`end`) dust and grit come up from the depth. Returns the shake of the screen.
 */
export function weaverDeath(
  boss: { x: number; y: number },
  before: number,
  now: number,
  end: number,
  particles: Particles,
): number {
  if (before < end && now >= end) {
    particles.burst(boss.x, boss.y, GRIT);
    particles.burst(boss.x, boss.y, { ...DUST, count: 60, fastest: 620, size: 24, seconds: 1.5 });
    particles.burst(boss.x, boss.y, { ...RAGS, count: 50, fastest: 700 });
    return 1;
  }
  const snap = Math.floor((now - SNAPS.from) / SNAPS.each);
  if (snap >= 0 && snap > Math.floor((before - SNAPS.from) / SNAPS.each) && now < end) {
    const angle = snap * 2.4;
    const far = 200 + ((snap * 137) % 300);
    const at = { x: boss.x + Math.cos(angle) * far, y: boss.y + Math.sin(angle) * far * 0.6 };
    particles.burst(at.x, at.y, less(RAGS, 0.5));
    particles.burst(at.x, at.y, less(DEW, 0.7));
  }
  return 0.25 + 0.3 * Math.min(now / end, 1);
}
