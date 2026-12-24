import { Color } from "three";
import type { SimEvent } from "../sim/events.ts";
import type { Burst, Particles } from "./particles.ts";

/**
 * The effects of the ivy bees and the crane flies (`sim/ivybees.ts`, `sim/craneflies.ts`): tufts of fur, bits of legs, dust and
 * pink specks. `group-effects.ts` calls it for their events. The legs on the floor are in `ivy-guests-view.ts`.
 */

const IVY_GUEST_EVENTS = [
  "ivyball-bounce",
  "ivyball-peel",
  "ivyball-burst",
  "ivybee-shoot",
  "cranefly-leg",
  "cranefly-spread",
  "cranefly-shake",
  "cranefly-dart",
  "cranefly-kick",
] as const;

/** An event of the two kinds. */
export type IvyGuestEvent = Extract<SimEvent, { type: (typeof IVY_GUEST_EVENTS)[number] }>;

/** True for an event of the two kinds. */
export function isIvyGuestEvent(event: SimEvent): event is IvyGuestEvent {
  return IVY_GUEST_EVENTS.some((type) => type === event.type);
}

/** Tufts of brown fur. */
const FUR: Burst = {
  look: "chip",
  count: 5,
  colors: [new Color("#8d5f38"), new Color("#b98a58"), new Color("#4a352a")],
  slowest: 70,
  fastest: 260,
  size: 4.6,
  seconds: 0.5,
};
const DUST: Burst = {
  look: "puff",
  count: 6,
  colors: [new Color("#8d7a62"), new Color("#a8977c"), new Color("#6b5c4a")],
  slowest: 30,
  fastest: 170,
  size: 10,
  seconds: 0.5,
};
const PINK: Burst = {
  look: "dot",
  count: 5,
  colors: [new Color("#ff9ab8"), new Color("#ffc2a8")],
  slowest: 50,
  fastest: 160,
  size: 3.4,
  seconds: 0.35,
};
/** The dry snap of a leg. */
const SNAP: Burst = {
  look: "chip",
  count: 5,
  colors: [new Color("#c4ad84"), new Color("#6a5442")],
  slowest: 90,
  fastest: 280,
  size: 3.6,
  seconds: 0.4,
};

/** Starts the effects of an event of the two kinds. Returns its shake. */
export function ivyGuestEffects(event: IvyGuestEvent, particles: Particles): number {
  const burst = (look: Burst) => {
    particles.burst(event.x, event.y, look);
  };
  switch (event.type) {
    case "ivyball-bounce":
      burst(DUST);
      burst(FUR);
      return 0.12;
    case "ivyball-peel":
      burst({ ...FUR, count: 3 + event.bees });
      return 0.02;
    case "ivyball-burst":
      burst({ ...FUR, count: 26, fastest: 620, seconds: 0.8 });
      burst({ ...DUST, count: 14, fastest: 330, size: 15 });
      burst({ ...PINK, count: 12, fastest: 300 });
      return 0.4;
    case "ivybee-shoot":
      burst({ ...PINK, count: 3 });
      return 0;
    case "cranefly-leg":
      burst(SNAP);
      return 0.03;
    case "cranefly-spread":
      return 0;
    case "cranefly-shake":
      burst(PINK);
      return 0;
    case "cranefly-dart":
      burst({ ...DUST, count: 4 });
      return 0;
    case "cranefly-kick":
      burst({ ...DUST, count: 3, size: 7, fastest: 90 });
      burst({ ...PINK, count: 3 });
      return 0;
  }
}
