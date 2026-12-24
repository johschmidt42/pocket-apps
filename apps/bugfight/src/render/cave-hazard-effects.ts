import { Color } from "three";
import type { SimEvent } from "../sim/events.ts";
import type { Burst, Particles } from "./particles.ts";
import { GLOW } from "./stage.ts";

/**
 * The effects of the hazard levels of the cave: the dust that the air blows out of a pipe of the organ, the splinters of a
 * thin dripstone, the splash of a drop. `effects.ts` calls it for their events. The views show the rest.
 */
const CAVE_EVENTS = [
  "organ-tone",
  "organ-chord",
  "organ-crystal",
  "organ-full",
  "organ-sweep",
  "organ-drop",
  "organ-spike-warns",
  "organ-spike-lands",
  "organ-plug-hit",
  "organ-ends",
  "curtain-comes",
  "curtain-hit",
  "curtain-falls",
  "curtain-catches",
  "curtain-freed",
  "curtain-burst",
  "curtain-spins",
  "curtain-mother-falls",
  "curtain-flings",
  "curtain-goal",
  "curtain-ends",
  "darklake-crystal",
  "darklake-rock",
  "darklake-ripples",
  "darklake-olm",
  "darklake-eats",
  "darklake-goal",
  "darklake-ends",
] as const;

export type CaveHazardEvent = Extract<SimEvent, { type: (typeof CAVE_EVENTS)[number] }>;

export function isCaveHazardEvent(event: SimEvent): event is CaveHazardEvent {
  return CAVE_EVENTS.some((type) => type === event.type);
}

/** Dull stone, pale mist and the cold green light of the cave. */
const STONE = ["#8d8672", "#6b6554", "#a9a189", "#55503f"].map((color) => new Color(color));
const MIST = ["#a9b8a4", "#8c9c88"].map((color) => new Color(color));
const WATER = ["#b9cfc0", "#8fae9f", "#d7e4d8"].map((color) => new Color(color));
const LIGHT = ["#9fd6a8", "#c6ecc0", "#7fbf98"].map((color) =>
  new Color(color).multiplyScalar(GLOW * 0.5),
);

const CHIPS: Burst = {
  ...{ look: "chip", count: 6, colors: STONE, slowest: 70, fastest: 300, size: 5, seconds: 0.5 },
};
const PUFF: Burst = {
  ...{ look: "puff", count: 6, colors: MIST, slowest: 40, fastest: 190, size: 15, seconds: 0.6 },
};
const SPLASH: Burst = {
  ...{ look: "dot", count: 9, colors: WATER, slowest: 60, fastest: 240, size: 4, seconds: 0.4 },
};
const SPARKS: Burst = {
  ...{ look: "spark", count: 10, colors: LIGHT, slowest: 90, fastest: 380, size: 5, seconds: 0.55 },
};
/** Drops of glue with a little light in them. */
const GLUE: Burst = {
  ...{ look: "dot", count: 10, colors: LIGHT, slowest: 50, fastest: 260, size: 4.5, seconds: 0.5 },
};

/** Starts the effects of an event of these levels. Returns its shake. */
export function caveHazardEffects(event: CaveHazardEvent, particles: Particles): number {
  const burst = (look: Burst) => {
    particles.burst(event.x, event.y, look);
  };
  switch (event.type) {
    case "organ-tone":
      burst(PUFF);
      if (!event.cannon) return 0.04;
      burst({ ...CHIPS, count: 14, fastest: 520 });
      return 0.2;
    case "organ-chord":
      burst(SPARKS);
      return 0.22;
    case "organ-sweep":
      if (event.killed) burst({ ...PUFF, count: 2, size: 10 });
      return 0;
    case "organ-drop":
      burst(SPLASH);
      return 0;
    case "organ-spike-lands":
      burst({ ...CHIPS, count: event.plugs ? 6 : 16, size: 7, fastest: 360 });
      burst({ ...PUFF, count: 5 });
      return event.plugs ? 0.06 : 0.14;
    case "organ-plug-hit":
      burst(CHIPS);
      return 0;
    case "organ-full":
    case "organ-ends":
      return 0.3;
    case "curtain-hit":
      burst({ ...GLUE, count: 4 });
      return 0;
    case "curtain-falls":
      // Drops of glue fly off over the whole width of the threads.
      for (const part of [-0.35, 0, 0.35])
        particles.burst(event.x + event.wide * part, event.y + 50, GLUE);
      return 0.06;
    case "curtain-catches":
      if (event.killed) burst({ ...GLUE, count: 6 });
      return 0;
    case "curtain-freed":
      burst(SPARKS);
      return 0;
    case "curtain-burst":
      burst({ ...SPARKS, count: 34, fastest: 760, size: 7, seconds: 0.7 });
      return 0.3;
    case "curtain-mother-falls":
      burst({ ...GLUE, count: 40, fastest: 520, size: 8, seconds: 0.8 });
      burst({ ...PUFF, count: 12, fastest: 300 });
      return 0.35;
    // The view shows the curtains, the threads that she spins, and the lights at the end. The drop shows itself.
    case "curtain-comes":
    case "curtain-spins":
    case "curtain-flings":
    case "curtain-goal":
    case "curtain-ends":
      return 0;
    case "darklake-crystal":
      burst({ ...SPARKS, count: 16, fastest: 460 });
      return 0.05;
    case "darklake-rock":
      burst({ ...CHIPS, count: 3 });
      return 0;
    case "darklake-olm":
      burst({ ...SPLASH, count: 26, fastest: 520, size: 7, seconds: 0.7 });
      return 0.14;
    case "darklake-eats":
      burst({ ...SPLASH, count: 16, fastest: 360, size: 6 });
      return 0.08;
    // The view shows the rings, the waves and the light that comes back. It also shows the light that flies to a crystal of
    // the organ, and the shade of a dripstone that falls.
    case "darklake-ripples":
    case "darklake-goal":
    case "darklake-ends":
    case "organ-crystal":
    case "organ-spike-warns":
      return 0;
  }
}
