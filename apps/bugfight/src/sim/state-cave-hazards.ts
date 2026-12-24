import type { GuestBook } from "./greenhouse-hazards-state.ts";

// The state of the three hazard levels of the cave (chapter 8): the dripstone organ (`organ.ts`), the glowing curtain
// (`glow-curtain.ts`) and the echo (`echo-lake.ts`). Their things are no enemies. `Attacks` in `state.ts` holds them, at the
// names "organ", "glowCurtain" and "echoLake".

/** A pipe of the organ. */
export type OrganPipeState = {
  /** How full of air it is, from 0 to 1. A full pipe sounds when a stone hits it. */
  air: number;
  /** The ticks since its last tone, or null before the first one. */
  soundTicks: number | null;
  /** The hit points of the dripstone that sticks in its mouth. 0: it is free. */
  plug: number;
  /** The last tone of the pipe was in a chord already. */
  inChord: boolean;
};

/** A column of air over a pipe. `cannon`: it carries a plug. */
export type OrganBlow = { pipe: number; ticks: number; cannon: boolean; struck: number[] };

/** The wave of a chord. */
export type OrganWave = { x: number; ticks: number; struck: number[] };

/** A drop of water or a thin dripstone that falls from the roof onto a place. `pipe`: the pipe there, or null. */
export type OrganFall = {
  id: number;
  what: "drop" | "spike";
  x: number;
  y: number;
  pipe: number | null;
  ticks: number;
};

export type Organ = {
  /** The clock of the level, in ticks: it runs faster while the field is empty. */
  clock: number;
  pipes: OrganPipeState[];
  blows: OrganBlow[];
  waves: OrganWave[];
  falls: OrganFall[];
  nextDrop: number;
  nextSpike: number;
  book: GuestBook;
  /** The enemies that the air hit in the last moment, with the ticks since then. */
  struck: { id: number; ticks: number }[];
  /** The enemies that the organ blew away. */
  swept: number;
  /** The number of the crystals that shine, and the ticks since each one started. */
  crystals: number[];
  /** The ticks since all crystals shine, or null before. */
  fullTicks: number | null;
  /** The ticks since the last guest is gone, or null before. The number of the tones of the last piece so far. */
  endTicks: number | null;
  endTones: number;
  bitten: boolean;
};

/** A larva of a fungus gnat on its cord, and the threads that it holds: they reach `half` to each side of `x`. */
export type CurtainSpan = {
  id: number;
  /** The middle of its threads from the middle of the curtain, and how far they reach to each side. */
  x: number;
  half: number;
  hitPoints: number;
  /** The ticks since its threads fell, or null while they hang. */
  fallTicks: number | null;
  /** What hangs in its threads: a caught midge, a caught firefly, or nothing. */
  prey: "midge" | "firefly" | null;
  /** The hit points of the glue around it: a stone can free it too. */
  glue: number;
  /** The ticks since the last hit. */
  hitTicks: number;
  /** The enemies that its falling threads hit already. */
  struck: number[];
  /** The ticks since it started to swell for a drop of glue, or null. */
  swellTicks: number | null;
  /** The part of the gap that the threads from its neighbors closed again, from 0 to 1. */
  closed: number;
};

/** The big larva of a curtain: she creeps along the cord and spins the threads again. */
export type CurtainMother = {
  x: number;
  prevX: number;
  hitPoints: number;
  hitTicks: number;
  /** The span that she spins again now, and for how many ticks. */
  span: number | null;
  spinTicks: number;
};

export type GlowCurtain = {
  id: number;
  /** The height of its cord. Its threads trail behind it: up in the field. */
  y: number;
  prevY: number;
  speed: number;
  /** The ticks since it came, and the side to which it sways first. */
  ticks: number;
  side: 1 | -1;
  style: "still" | "sway" | "close";
  spans: CurtainSpan[];
  mother: CurtainMother | null;
  /** The ticks to its next drop of glue. */
  dripTicks: number;
};

export type GlowCurtains = {
  clock: number;
  curtains: GlowCurtain[];
  next: number;
  book: GuestBook;
  /** The midges that Seven set free. */
  freed: number;
  /** The part of a grain of pollen that is left over from the free midges. */
  carry: number;
  goalTicks: number | null;
  /** The ticks since the last big larva came. */
  motherTicks: number | null;
  endTicks: number | null;
  bitten: boolean;
  /** The ground: how far it went in all, and its speed (`Rush` in `render/background.ts`). */
  travelled: number;
  speed: number;
};

/** A rock or a crystal on the ground of the dark lake. */
export type EchoThing = {
  id: number;
  what: "rock" | "crystal";
  x: number;
  y: number;
  prevY: number;
  radius: number;
  /** The ticks since a stone or a ring made the crystal shine, or null. */
  litTicks: number | null;
  /** True after the first light: it paid its pollen. */
  paid: boolean;
};

/** A ring of light that runs outward. */
export type EchoRing = {
  x: number;
  y: number;
  ticks: number;
  reach: number;
  from: "stone" | "crystal";
};

/** The olm: it swims under the water along the line at the height `y`. `ticks` is negative while the water only ripples. */
export type EchoOlm = { id: number; from: 1 | -1; y: number; ticks: number; struck: number[] };

export type EchoLake = {
  clock: number;
  things: EchoThing[];
  nextRow: number;
  nextOlm: number;
  rings: EchoRing[];
  olms: EchoOlm[];
  book: GuestBook;
  /** The crystals that shone, each one counted once. */
  lit: number;
  /** The ticks since the first olm made its waves. */
  olmTicks: number | null;
  goalTicks: number | null;
  endTicks: number | null;
  bitten: boolean;
  travelled: number;
  speed: number;
};
