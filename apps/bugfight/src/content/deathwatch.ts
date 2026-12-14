import type { MiniBossPhase } from "./enemies.ts";
import { ARRIVAL } from "./tuning.ts";

// The numbers of the Deathwatch ("Die Totenuhr", Xestobium rufovillosum), the first mini boss of chapter 5 (the vaulted
// cellar). Real biology: this beetle lives for years in old oak. It knocks with its head on the wood to call a mate, 6 to
// 10 times in a second. In silent nights, people heard it in the beams and thought that it counts the hours to a death.
// Another beetle answers to the knocks, also to a pencil that taps. In danger it plays dead. See `sim/deathwatch.ts` (its
// moves), `sim/deathwatch-barrel.ts` (its barrel), `sim/deathwatch-clock.ts` (the hands and the strikes),
// `sim/deathwatch-flight.ts` (its flight) and `sim/deathwatch-parts.ts` (the things that a stone can hit). All lengths are in
// field units, all times in seconds, all angles in radians, and an hour is a twelfth of a turn (0 is up, 3 is to the right).

/** The boss fight with the Deathwatch: the height of the line on which it flies in its last phase. */
export type DeathwatchGroup = {
  /** The height of its line, in field units from the middle of the field (y up). */
  top: number;
};

/** The things of its fight (`DeathwatchPart`): the barrel comes with it. */
export type DeathwatchPartGroup = { count: number };

/**
 * The attacks of the Deathwatch.
 * - "knock": it knocks three times from the inside, then its head breaks through there and spits splinters.
 * - "cork": the barrel turns its bung to Seven. The cork shoots out, then the wine spouts out while the barrel turns.
 * - "listen": its feelers come out of the bung and listen. If Seven knocks on the barrel, it answers there, in love.
 *
 * In its flight:
 * - "ram": it hums, then it flies at Seven and gets stuck in the floor.
 * - "chime": it throws its splinters in four arms that turn as a clock, twelve times.
 * - "ride": it rides on the pendulum and kicks splinters off it. Then it is dizzy.
 *
 * On the clock it has no list of attacks: the hands follow `DEATHWATCH.clock.rounds`.
 */
export type DeathwatchAttack = "knock" | "cork" | "listen" | "ram" | "chime" | "ride";

export type DeathwatchPhase = {
  /** The phase starts when its hit points fall to this part of the full hit points (1 for the first phase). */
  from: number;
  /** Its attacks, in this order, again and again. No attack comes two times in a row. */
  attacks: readonly DeathwatchAttack[];
  /** Between two attacks it waits for this time. */
  pauseSeconds: number;
};

/** One move of the hands: they tremble for `wait`, then they jump in `jump` seconds by these hours. */
export type ClockMove = {
  long: number;
  short: number;
  wait: number;
  jump: number;
};

/** One round of the clock: the steps of the long hand, one for each beat. Then it strikes `strikes` times. */
export type ClockRound = {
  /**
   * The runs, one after the other: so many steps of the long hand, forwards (more than 0) or back (less than 0). At each
   * change of the direction, both hands tremble longer.
   */
  runs: readonly number[];
  strikes: number;
};

export const DEATHWATCH = {
  /** Its body in the flight and on the clock, and its head when it looks out of the barrel. */
  radius: 66,
  headRadius: 58,
  hitPoints: 12200,
  entrySeconds: ARRIVAL.seconds,
  /**
   * Its entrance: the barrel comes with the ground. Nothing moves. Then it knocks three times from the inside, its eyes
   * shine in the bung hole, and its head breaks through the staves. `again`: the short entrance of a new try.
   */
  entrance: {
    quietSeconds: 0.5,
    knockSeconds: 1.7,
    again: { quietSeconds: 0.2, knockSeconds: 0.9 },
  },
  roarSeconds: 1.7,
  rageSeconds: 1.6,
  mouthY: -62,
  /**
   * The part of the damage that it takes: through a stave of the barrel, through a hole in it, at its head, and while it is
   * in love. On the clock: at its hood, at its side, and at its back end. In the flight, and in its weak moments there.
   */
  damage: {
    stave: 0.45,
    hole: 0.8,
    head: 1.2,
    lovesick: 1.9,
    hood: 0.35,
    side: 0.9,
    back: 1.3,
    flight: 1,
    open: 1.8,
    dead: 2,
  },
  /**
   * The barrel: its place, half its length, its radius in the middle and at its ends. It has `rows` staves that the camera
   * sees, each in `columns` pieces with `stave` hit points. It turns slowly at `turnSpeed`, first to one side, then to the
   * other.
   */
  barrel: {
    x: 0,
    y: 120,
    half: 225,
    belly: 128,
    end: 100,
    rows: 7,
    columns: 3,
    stave: 210,
    turnSpeed: 0.13,
    swaySeconds: 13,
  },
  /**
   * Its knocks: three, one each `beatSeconds`, each one stronger. Then it strikes: its head is out after `outSeconds`, it
   * spits after `spitSeconds`, and stays out for `staySeconds`: its weak moment. `looks`: it knocks at so many places in one
   * attack. An answer to Seven comes faster.
   */
  knock: {
    beats: 3,
    beatSeconds: 0.44,
    answerSeconds: 0.2,
    outSeconds: 0.12,
    spitSeconds: 0.3,
    staySeconds: 1.45,
    backSeconds: 0.3,
    looks: 2,
  },
  /** Its fan of splinters: one for each of its looks in an attack, so many splinters, `apart` from each other. */
  fan: { splinters: [5, 7], apart: 0.23, speed: 360, radius: 12 },
  /**
   * Its feelers listen at the bung for `seconds`. `knocks` hits at one place of the barrel call it. In love, it stays out for
   * `loveSeconds` and spits nothing.
   */
  listen: { seconds: 1.8, knocks: 3, loveSeconds: 2.5 },
  /**
   * The cork: the barrel turns its bung to Seven in `turnSeconds`. The cork flies at `speed` and bounces off the edges and
   * the barrel `bounces` times. A stone pushes it up by `push`. Then the wine spouts out of two holes for `spoutSeconds`,
   * while the barrel turns `turns` times. One drop each `dropSeconds` out of each hole.
   */
  cork: {
    turnSeconds: 1.3,
    speed: 560,
    radius: 34,
    hitPoints: 240,
    bounces: 6,
    push: 22,
    spoutSeconds: 3.6,
    turns: 1.15,
    dropSeconds: 0.115,
    dropSpeed: 290,
    dropRadius: 11,
  },
  /**
   * After the first phase the barrel bursts (`burstSeconds`). Its lid falls on the floor as the face of a clock, and the two
   * hands drop on it.
   */
  clock: {
    x: 0,
    y: 30,
    /** The radius of the face, and the place of the twelve nails. */
    face: 300,
    nails: 258,
    burstSeconds: 2.6,
    /** A beat: the hand trembles, then it jumps. */
    step: { wait: 0.5, jump: 0.14 },
    /** Before the hands change their direction, and before they run to twelve, they tremble longer. */
    turn: { wait: 0.75, jump: 0.15 },
    race: { wait: 0.8, jump: 0.5 },
    /** The long hand and the short hand: their lengths, and half their width. */
    long: 425,
    short: 225,
    half: 19,
    /** The first hour of the hands. */
    start: { long: 1, short: 9 },
    /** It kicks a fan of splinters out of the wood each so many beats. */
    kick: { every: 3, splinters: 5, apart: 0.3, speed: 320, radius: 12 },
    rounds: [
      { runs: [8], strikes: 3 },
      { runs: [5, -4, 2], strikes: 4 },
      { runs: [3, -2, 5, -3], strikes: 5 },
    ] satisfies ClockRound[],
    /**
     * The strikes: one each `strikeSeconds`. Each one is a ring of shock that runs at `speed` to `end`, with `gaps` gaps of
     * the width `gap`. From strike to strike, the gaps move on by `shift` hours. After the last one it waits for
     * `afterSeconds`.
     */
    strikeSeconds: 0.82,
    afterSeconds: 1,
    ring: { speed: 350, start: 60, end: 960, half: 17, gaps: 3, gap: 165, shift: 1, openPart: 0.7 },
  },
  /** After the second phase it tears itself off the clock and flies up. The hands fall off, and the pendulum comes down. */
  tear: { pullSeconds: 1.1 },
  /**
   * The pendulum: it hangs from the vault and swings from side to side in `swingSeconds`, up to `widest`. At the end of each
   * swing, the chain runs out to the next length of the list: the lowest place of the disc changes. While the beetle plays
   * dead, it hangs high and swings only a little.
   */
  pendulum: {
    x: 0,
    y: 500,
    radius: 62,
    swingSeconds: 1.75,
    widest: 1.05,
    lengths: [640, 800, 560, 720, 860],
    quiet: { length: 330, widest: 0.5 },
    /** The chain runs out so fast, in units per second. */
    chainSpeed: 900,
  },
  /** In its flight it follows Seven on its line. It flies up to the height `start`. */
  hover: { speed: 300, side: 520, bob: 16, start: 185 },
  /**
   * The ram: it hums for `humSeconds` (its aim is fixed for the last `lockSeconds`), then it flies `beyond` past Seven. It
   * gets stuck in the floor for `stuckSeconds`: its weak moment.
   */
  ram: {
    humSeconds: 0.95,
    lockSeconds: 0.34,
    speed: 1250,
    beyond: 130,
    half: 60,
    sideEdge: 690,
    lowest: -340,
    stuckSeconds: 1.9,
    splinters: 9,
    splinterSpeed: 270,
    backSeconds: 0.9,
  },
  /** The chime: in `goSeconds` to the middle, then twelve times `arms` splinters, each time turned by `turn`. */
  chime: {
    goSeconds: 0.7,
    strikes: 12,
    everySeconds: 0.24,
    arms: 4,
    turn: 0.17,
    speed: 285,
    radius: 12,
    afterSeconds: 0.5,
  },
  /**
   * The ride: it flies to the disc in `boardSeconds`. It sits `sits` above the middle of the disc, rides for `swings` swings,
   * and kicks `splinters` splinters off it each `everySeconds`. Then it is dizzy for `dizzySeconds`.
   */
  ride: {
    boardSeconds: 0.6,
    sits: 108,
    swings: 2,
    everySeconds: 0.3,
    splinters: 3,
    apart: 0.7,
    speed: 250,
    radius: 12,
    offSeconds: 0.5,
    dizzySeconds: 1.7,
  },
  /**
   * It plays dead, one time, when it has this part of its life left. It falls on its back in `fallSeconds`: no shot hurts it
   * then. It lies still for `stillSeconds`. A shot that hits it now wakes it: it jumps up and throws a ring of splinters. If
   * Seven waits, its leg twitches, and it lies open for `openSeconds`.
   */
  dead: {
    from: 0.15,
    fallSeconds: 0.8,
    stillSeconds: 1.9,
    openSeconds: 3.4,
    wakeSeconds: 0.5,
    ring: 18,
    rings: 2,
    speed: 280,
    radius: 12,
  },
  phases: {
    1: { from: 1, attacks: ["knock", "cork", "listen"], pauseSeconds: 0.45 },
    2: { from: 0.72, attacks: [], pauseSeconds: 0 },
    3: { from: 0.42, attacks: ["ram", "ride", "chime"], pauseSeconds: 0.35 },
  } satisfies Record<MiniBossPhase, DeathwatchPhase>,
  /** At its death, this many clumps of pollen. */
  lootClumps: 14,
  /** At its end, a small wooden cuckoo comes out of the clock on a spring: it looks around and calls so many times. */
  cuckoo: { calls: 3, callSeconds: 0.62 },
};

/** The things of its fight never die by themselves, except the cork. */
export const DEATHWATCH_PART = { radius: 60, hitPoints: 1_000_000 };
