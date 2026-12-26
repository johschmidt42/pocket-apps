// The state of two hazard levels of the greenhouse: the pest control (`poison.ts`) and the midday heat
// (`heat.ts`). Their things are no enemies. `Attacks` in `state.ts` holds them, at the names "sprayer" and "sun".

/** The guests that came into the level (`guests.ts`): their ids and their shares of the pollen. */
export type GuestBook = {
  /** The number of the next wave of guests. */
  next: number;
  guests: { id: number; share: number }[];
  /** The part of a grain that is still open: the shares are not whole grains. */
  carry: number;
};

/** A small cloud of gas at the place of a pest that burst, or the large one of a can. Only a picture after its burst. */
export type PoisonCloud = { id: number; x: number; y: number; ticks: number; large: boolean };

/** A sick pest: it bursts after `burstTicks`. */
export type SickPest = { id: number; ticks: number; burstTicks: number };

/** A can of gas that floats down and swings around `homeX`. */
export type GasCan = {
  id: number;
  homeX: number;
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  ticks: number;
  /** The ticks to its burst, or null while nothing set it off. */
  fuse: number | null;
};

/** The level of the poison. */
export type PestControl = {
  /** The clock of the level in seconds: it runs faster while no pest lives. */
  clock: number;
  book: GuestBook;
  nextCan: number;
  cans: GasCan[];
  sick: SickPest[];
  clouds: PoisonCloud[];
  /** The pests of the chain now, and the ticks since its last sick pest. */
  chain: number;
  chainPause: number;
  /** The last long chain, and the ticks that its words still show. */
  lastChain: number;
  wordTicks: number;
  /** The pests that burst. */
  poisoned: number;
  /** The ticks since the last pest is gone, or null before. */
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
