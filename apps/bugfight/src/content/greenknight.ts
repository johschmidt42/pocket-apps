import type { PhaseNumber } from "./enemies.ts";
import { ARRIVAL } from "./tuning.ts";

// The numbers of the Green Knight ("Der Grüne Ritter"), the boss at the end of chapter 7 (the sunflower field). He is a
// giant great green bush-cricket (Tettigonia viridissima, in German "Grünes Heupferd": the "hay horse"): horse and knight
// in one. His arena is the disc of the largest sunflower in the last light of the evening (the form "sunset"). His two
// antennae are longer than his body: they are his lances. The long blade at his tail is his sword. He wears five old plates
// of armor. He is honest: before each large attack he salutes with his lances. He is a jouster: heavy, open, and fast in a
// straight line. He cannot turn in a charge. See `sim/greenknight.ts` (his moves), `sim/greenknight-body.ts` (his body, his
// lances and his sword), `sim/greenknight-armor.ts` (his plates), `sim/greenknight-weapons.ts` (seeds, fences, cracks) and
// `sim/greenknight-court.ts` (his squires and his shield). All lengths are in field units, all times in seconds, all angles
// in radians.

/** The boss fight with the Green Knight: the height of his middle at his stand. */
export type GreenKnightGroup = {
  /** The height, in field units from the middle of the field (y up). */
  top: number;
};

/** His squires and his shield. They come only in the fight: their groups have none at the start. */
export type KnightCourtGroup = { count: number };

/** The five plates of his armor, from his head to his tail. */
export const KNIGHT_PLATES = ["helm", "collar", "right", "left", "croup"] as const;
export type KnightPlateName = (typeof KNIGHT_PLATES)[number];

/** One step of a joust: a ride along a lane through the whole field, or a leap out of the picture. */
export type KnightStep = "ride" | "leap";

/**
 * The attacks of the Green Knight:
 * - "joust": his lances sink to Seven, and a lane shows. Then he charges along the lane and out of the field. He comes back
 *   from the side where he left, for the next ride or tired.
 * - "leap": he crouches and leaps out of the picture. Only his shadow stays: it hunts Seven, stops, and he lands. The seeds
 *   of the disc fly up in a ring with gaps, and the disc stays cracked there.
 * - "sword": he leaps over Seven, turns his tail to him, and swings his sword in an arc. Stones on the blade throw it back.
 * - "song": he rubs his wings: fences of sound fly through the field, each with one gate.
 * - "squires": he calls his young.
 * - "shield": he throws his shield. It bounces off the edges of the field and comes back.
 * - "tourney": the last joust: rides and leaps in a row.
 */
export type KnightAttack = "joust" | "leap" | "sword" | "song" | "squires" | "shield" | "tourney";

/** One phase of the Green Knight. */
export type KnightPhase = {
  /** The phase starts when his hit points fall to this part of the full hit points (1 for the first phase). */
  from: number;
  /** His attacks, in this order, again and again. */
  attacks: readonly KnightAttack[];
  /** He stands and waits for this time before each salute. */
  guardSeconds: number;
  /** His salute before each large attack. */
  saluteSeconds: number;
  /** The steps of his joust and of his leap. */
  joust: readonly KnightStep[];
  leap: readonly KnightStep[];
  /** His lances sink and his lane follows Seven for this time: the warning of a ride. */
  levelSeconds: number;
  /** The speed of a ride. */
  rideSpeed: number;
  /** In a ride, his feet throw up a pair of seeds each `spurEvery` units. `null`: none. */
  spurEvery: number | null;
  /** His shadow hunts Seven for this time in a leap. */
  huntSeconds: number;
  /** The rings of seeds of a landing. */
  rings: number;
  /** The warning of a swing of his sword, and the number of its swings. */
  windSeconds: number;
  swings: number;
  /** The fences of his song: how many, one each `fenceSeconds`, and their speed. `crossed`: each second one comes from a side. */
  fences: number;
  fenceSeconds: number;
  fenceSpeed: number;
  crossed: boolean;
};

const PHASE_1: KnightPhase = {
  from: 1,
  attacks: ["joust", "leap", "joust", "sword"],
  guardSeconds: 0.7,
  saluteSeconds: 0.55,
  joust: ["ride"],
  leap: ["leap"],
  levelSeconds: 0.85,
  rideSpeed: 1750,
  spurEvery: null,
  huntSeconds: 1.3,
  rings: 1,
  windSeconds: 0.95,
  swings: 1,
  fences: 3,
  fenceSeconds: 0.95,
  fenceSpeed: 340,
  crossed: false,
};

export const GREEN_KNIGHT = {
  /** The circle of his middle. The whole animal is about 460 units long with his sword, and his lances are longer. */
  radius: 50,
  hitPoints: 26500,
  /** His figure reaches this far from his middle. */
  entryReach: 240,
  entrySeconds: ARRIVAL.seconds,
  /**
   * His entrance: the disc comes with the ground. After `shadowSeconds`, his long shadow falls over it from the evening sun
   * and gets smaller for `fallSeconds`: he lands. He folds his wings and turns his head to Seven (`noticeSeconds`), and he
   * salutes (`greetSeconds`). Then his cry. A new try after a death has the short times `again`.
   */
  entrance: {
    shadowSeconds: ARRIVAL.seconds - 0.4,
    fallSeconds: 1.7,
    noticeSeconds: 1.3,
    greetSeconds: 1.1,
    again: { shadowSeconds: 0, fallSeconds: 0.7, noticeSeconds: 0.4, greetSeconds: 0.45 },
  },
  roarSeconds: 1.9,
  rageSeconds: 1.7,
  /** In his cry he faces Seven: his mouth is this far under his middle. */
  mouthY: -150,
  /**
   * His body along his axis, from his middle: `along` to his head (negative: to his tail) and the radius of each circle. His
   * head is the first one.
   */
  body: [
    { along: 138, radius: 32 },
    { along: 78, radius: 42 },
    { along: 0, radius: 50 },
    { along: -76, radius: 42 },
    { along: -138, radius: 28 },
  ],
  /**
   * His plates: the place of each one on his body (`along` his axis, `across` to his left), and its hit points. A hit wears
   * the nearest plate.
   */
  plates: {
    helm: { along: 140, across: 0, hitPoints: 3000 },
    collar: { along: 78, across: 0, hitPoints: 2600 },
    right: { along: -20, across: -28, hitPoints: 2300 },
    left: { along: -20, across: 28, hitPoints: 2300 },
    croup: { along: -118, across: 0, hitPoints: 2000 },
  } satisfies Record<KnightPlateName, { along: number; across: number; hitPoints: number }>,
  /**
   * The part of the damage of a hit: on a plate, on his bare soft body, on his back in a ride (between the plates), while he
   * comes back tired, while he sings (his wings are up), in his weak moments (he fell, his sword bounced off, he kneels),
   * and high in the air. A hit on his sword counts for the parry, and only `sword` of it hurts him.
   */
  damage: {
    plate: 0.5,
    bare: 1.3,
    behind: 1.7,
    tired: 1.5,
    song: 1.4,
    weak: 1.9,
    air: 0.4,
    sword: 0.35,
  },
  /**
   * His stand: he paces between -`reach` and `reach` at `pace`, his body `slant` radians off Seven and his head to him. His
   * body turns `turn` radians in a second.
   */
  stand: { reach: 420, pace: 130, slant: 0.75, turn: 4.2 },
  /** His head turns at most `most` radians from his axis, `turn` in a second. */
  head: { most: 0.95, turn: 5 },
  /** A small leap to another place in the field takes `seconds`. */
  hop: { seconds: 0.55 },
  /**
   * His lances: they reach `length` beyond his head, and the last part of them is thin. In a ride they hurt as far as
   * `hurts` ahead, `apart` to each side of his axis.
   */
  lance: { length: 420, hurts: 200, apart: 50, radius: 20 },
  /**
   * His ride: the lane is fixed for the last `lockSeconds` of the warning; before, he turns to Seven at
   * `turn` radians in a second. It is `width` wide to each side. He rides on until
   * his middle is `beyond` out of the field, and waits there for `turnSeconds`. For the next ride his head stands at the edge.
   * At its end he comes in from a side at `backSpeed`, tired.
   */
  ride: {
    lockSeconds: 0.32,
    turn: 7,
    width: 72,
    beyond: 330,
    turnSeconds: 0.4,
    backSpeed: 430,
    spurSpeed: 240,
  },
  /**
   * A crack in the disc catches his foot, if it is less than `catch` from his lane: he turns over in the air for
   * `tumbleSeconds` and lies flat for `lieSeconds`. He lands between `lowest` and `highest`. A crack stays for
   * `seconds`, at most `most` at a time.
   */
  crack: {
    catch: 58,
    seconds: 15,
    most: 3,
    tumbleSeconds: 0.6,
    lieSeconds: 2.3,
    lowest: 60,
    highest: 215,
  },
  /**
   * His leap: he crouches for `crouchSeconds` and is out of the picture after `upSeconds`. His shadow flies to Seven at
   * `shadowSpeed`. It stops for `stopSeconds`: there he lands, `fallSeconds` before the end. The landing hurts in `radius`.
   * It throws up `seeds` in a ring with `gaps` gaps, each `gap` wide, at `seedSpeed`. The next ring comes after
   * `ringSeconds`. He gets up in `riseSeconds`.
   */
  leap: {
    crouchSeconds: 0.5,
    upSeconds: 0.38,
    shadowSpeed: 640,
    stopSeconds: 0.5,
    fallSeconds: 0.16,
    radius: 112,
    seeds: 30,
    gaps: 5,
    gap: 0.44,
    seedSpeed: 360,
    seedRadius: 11,
    ringSeconds: 0.4,
    riseSeconds: 0.7,
  },
  /**
   * His sword: the blade reaches from `from` to `to` behind his middle. He stands `over` Seven for a swing. The blade swings
   * `arc` to each side in `swingSeconds`. The arc is fixed for the last `lockSeconds` of the warning. `parry` points of
   * damage on the blade throw it back: he staggers up by `thrown` and is open for `reelSeconds`. Without a parry the blade
   * sticks in the disc for `stuckSeconds`. A second swing comes after `againSeconds`.
   */
  sword: {
    from: 165,
    to: 335,
    over: 270,
    arc: 1.25,
    swingSeconds: 0.32,
    lockSeconds: 0.25,
    againSeconds: 0.42,
    parry: 300,
    thrown: 190,
    reelSeconds: 2,
    stuckSeconds: 0.75,
    radius: 22,
  },
  /**
   * His song: he sings at the middle of the top. A fence is a row of shots, one each `apart` units, from edge to edge, with a
   * gate `gate` wide. The next gate is at most `shift` from the last one. The gate of a fence from the side is at the height
   * of Seven, between `low` and `high`.
   */
  song: {
    liftSeconds: 0.6,
    endSeconds: 1.2,
    apart: 48,
    gate: 190,
    shift: 330,
    low: -350,
    high: -90,
    radius: 10,
  },
  /** He calls his young for `callSeconds`: `count` squires, and never more than `most` in the field. */
  squires: { callSeconds: 0.8, count: 4, most: 4 },
  /**
   * His shield (phase 4): his breastplate, held `ahead` of his middle. Before he throws it, he aims for `aimSeconds`. When it
   * breaks, he reels as after a parry.
   */
  shield: { ahead: 200, aimSeconds: 0.7 },
  /** After his tourney he kneels for `kneelSeconds`: he has no breath left. */
  kneelSeconds: 2.4,
  /** At the start of these phases, one drop falls for sure. */
  helpPhases: [3, 5],
  phases: {
    1: PHASE_1,
    2: {
      ...PHASE_1,
      from: 0.8,
      attacks: ["song", "joust", "sword", "leap", "joust"],
      guardSeconds: 0.55,
      saluteSeconds: 0.5,
      joust: ["ride", "ride"],
      levelSeconds: 0.75,
      rideSpeed: 1850,
      spurEvery: 230,
      huntSeconds: 1.2,
      windSeconds: 0.88,
    },
    3: {
      ...PHASE_1,
      from: 0.6,
      attacks: ["squires", "joust", "sword", "leap", "song"],
      guardSeconds: 0.42,
      saluteSeconds: 0.46,
      joust: ["ride", "ride"],
      leap: ["leap", "leap"],
      levelSeconds: 0.68,
      rideSpeed: 1950,
      spurEvery: 200,
      huntSeconds: 1.1,
      rings: 2,
      windSeconds: 0.8,
      swings: 2,
      fences: 4,
      fenceSeconds: 0.9,
      fenceSpeed: 380,
    },
    4: {
      ...PHASE_1,
      from: 0.4,
      attacks: ["shield", "joust", "song", "sword", "leap"],
      guardSeconds: 0.36,
      saluteSeconds: 0.4,
      joust: ["ride", "ride", "ride"],
      leap: ["leap", "leap"],
      levelSeconds: 0.6,
      rideSpeed: 2050,
      spurEvery: 180,
      huntSeconds: 1,
      rings: 3,
      windSeconds: 0.74,
      swings: 2,
      fences: 5,
      fenceSeconds: 0.95,
      fenceSpeed: 370,
      crossed: true,
    },
    5: {
      ...PHASE_1,
      from: 0.2,
      attacks: ["tourney", "sword"],
      guardSeconds: 0.35,
      saluteSeconds: 0.36,
      joust: ["ride", "ride", "leap", "ride", "ride", "leap", "ride"],
      levelSeconds: 0.46,
      rideSpeed: 2350,
      spurEvery: 150,
      huntSeconds: 0.7,
      rings: 2,
      windSeconds: 0.68,
      swings: 3,
    },
  } satisfies Record<PhaseNumber, KnightPhase>,
  /** At his death, this many clumps of pollen. */
  lootClumps: 26,
};

/**
 * A squire: a young bush-cricket. It leaps in from a side and salutes, as its master does. Then it leaps at Seven, `far` at
 * most, in `hopSeconds`, and rests for `restSeconds`. High in its leap it does not hurt.
 */
export const KNIGHT_SQUIRE = {
  radius: 22,
  hitPoints: 150,
  far: 300,
  hopSeconds: 0.5,
  restSeconds: 0.75,
  saluteSeconds: 0.5,
};

/**
 * The shield of the knight. In the throw it flies at `speed`, bounces off the edges `bounces` times, a little to Seven each
 * time, and comes back. It stops each stone. It costs a spot in the throw only.
 */
export const KNIGHT_SHIELD = {
  radius: 64,
  hitPoints: 2600,
  speed: 820,
  bounces: 4,
  /** At each bounce it turns this part of the way to Seven. Nearer than `fair` it does not: Seven has the time to see it. */
  hunts: 0.75,
  fair: 420,
  backSpeed: 1000,
};

/** What the figure must know of him. */
export type KnightLook = {
  /** The turn of his head from his axis to Seven, in radians (more: to his left). */
  head: number;
  /** How high he is, from 0 (on the disc) to 1 (out of the picture). */
  air: number;
  /** The state of each plate: 0 whole, 1 and 2 cracked, 3 gone. */
  plates: Record<KnightPlateName, number>;
};

/** The width of the picture of his shield, in field units: a little more than its circle. */
export const KNIGHT_SHIELD_SIZE = 150;
