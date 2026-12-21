import type { Rail, SprayPattern } from "../content/poison.ts";

// The state of two hazard levels of the greenhouse: the poison of the gardener (`poison.ts`) and the midday heat
// (`heat.ts`). Their things are no enemies. `Attacks` in `state.ts` holds them, at the names "sprayer" and "sun".

/** The guests that came into the level (`guests.ts`): their ids and their shares of the pollen. */
export type GuestBook = {
  /** The number of the next wave of guests. */
  next: number;
  guests: { id: number; share: number }[];
  /** The part of a grain that is still open: the shares are not whole grains. */
  carry: number;
};

/** A cloud of poison. */
export type PoisonCloud = {
  id: number;
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  speedX: number;
  speedY: number;
  ticks: number;
  /** Its own turn and rhythm in the picture, from 0 to 1. */
  phase: number;
};

/** The sprayer in one hand of the gardener: its brass nozzle on a rail at an edge of the field. */
export type Nozzle = {
  hand: 0 | 1;
  rail: Rail;
  /** The place on its rail: the x on the top rail, the y on a side rail. */
  place: number;
  prevPlace: number;
  /** How far it is in the field, from 0 (out of it) to 1. */
  out: number;
  prevOut: number;
  /** The number of its next spray in the list of the level. */
  next: number;
  /**
   * - "moving": it goes to the place of its next spray. - "warning": it shakes and drips. - "spraying": the clouds come.
   * - "done": it has no spray left, and it goes out of the field.
   */
  phase: "moving" | "warning" | "spraying" | "done";
  ticks: number;
  /** The pattern of the spray now. */
  pattern: SprayPattern;
};

/** The level of the poison. */
export type PestControl = {
  nozzles: Nozzle[];
  clouds: PoisonCloud[];
  book: GuestBook;
  /** True in a tick in which a cloud hurts Seven. */
  bitten: boolean;
  /** The pests that the poison killed. */
  poisoned: number;
  /** The ticks since the last pest is gone and all sprays are over, or null before. */
  endTicks: number | null;
};

/** A drop of water on the glass of the roof. Its spot of light lies `HEAT.lift` under it. */
export type RoofDrop = {
  id: number;
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  /** The ticks since it formed. */
  ticks: number;
  hitPoints: number;
  /** It sticks until these ticks are over. Then it runs from `fromX`, `fromY` to `toX`, `toY` in `runTicks`. */
  stillTicks: number;
  runTicks: number;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  /** The heat of its spot, from 0 (it forms) to 3 (it burns). A step comes after its time (`HEAT.steps`). */
  heat: 0 | 1 | 2 | 3;
  heatTicks: number;
};

/** The level of the midday heat. */
export type MiddayHeat = {
  drops: RoofDrop[];
  nextDrop: number;
  book: GuestBook;
  /** The ticks that Seven is in a burning spot now. It goes back down when he is out. */
  scorchTicks: number;
  /** The enemies that a spot set on fire, and the ticks since then. */
  sunBurnt: { id: number; ticks: number }[];
  /** The ticks to the next burn of the spots. */
  burnTicks: number;
  /** True in a tick in which a spot burns Seven. */
  bitten: boolean;
  /** The enemies that died in the fire of the sun. */
  sunKills: number;
  /** The ticks since the last drop and the last guest are gone, or null before. */
  endTicks: number | null;
};
