import type { Point } from "./enemy-helpers.ts";
import type { BossParts, EnemyBase, FloorWay } from "./state-enemy-base.ts";

// The state of the game (`sim/state.ts`): the boss `roachking` and its things.

/** A fish bone of the Cockroach King in its loop (`roachking-things.ts`): its start, the place that it flies through, and its side. */
export type RoachBone = {
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  /** 1 or -1: the side to which its loop goes. */
  side: number;
  ticks: number;
};

/** A moldy potato of the Cockroach King: one hop after the other. */
export type RoachPotato = {
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  /** The hops that it made, and the ticks of the hop now. */
  hops: number;
  ticks: number;
};

/** A valve of the pipes of the boiler room that hisses or blows: its number in `ROACH_STEAM.valves`. */
export type SteamJet = { valve: number; ticks: number };

/**
 * The Cockroach King: the second mini boss of chapter 5. See `ROACH_KING` in `content/roachking.ts` and `sim/roachking.ts`. In
 * phase 2 this is his body: his head is an enemy of its own (`RoachKingHead`).
 */
export type RoachKing = EnemyBase &
  BossParts &
  FloorWay & {
    kind: "roachking";
    /**
     * - "waiting": over the field, before his start.
     * - "entering": he sleeps on the warm floor under his cloak. A servant switches the light off. Nothing hurts him.
     * - "noticing": he wakes up and sees Seven. Nothing hurts him.
     * - "rising": he gets up to his line. Nothing hurts him.
     * - "roaring": he cries out. Nothing hurts him.
     * - "raging": his cry of rage at the start of phase 2 (his head comes off) and of phase 3 (it comes back, the wrong way
     *   round). Nothing hurts him.
     * - "strutting": he walks up and down. The body without a head stands.
     * - "winding": he lifts an antenna.
     * - "whipping": it sweeps over the field.
     * - "tangled": his antennas are in a knot: his weak moment.
     * - "rummaging": he looks for something under his cloak.
     * - "throwing": he throws bones or potatoes.
     * - "commanding": he points: his court comes.
     * - "stamping": he stamps on the pipes: the valves hiss.
     * - "cowering": the light is on: he covers his eyes. He does nothing.
     * - "pawing": the body waits for the order of the head, and turns to its way.
     * - "charging": it runs, and bounces off the edges.
     * - "dizzy": it ran against the boiler: its weak moment.
     * - "idling": the head curses: the body scratches itself.
     * - "spreading": he spreads his wings.
     * - "fluttering": he flies in staggering curves.
     * - "upended": he crashed and lies on his back: his weak moment.
     * - "returning": he walks back to his line.
     */
    state:
      | "waiting"
      | "entering"
      | "noticing"
      | "rising"
      | "roaring"
      | "raging"
      | "strutting"
      | "winding"
      | "whipping"
      | "tangled"
      | "rummaging"
      | "throwing"
      | "commanding"
      | "stamping"
      | "cowering"
      | "pawing"
      | "charging"
      | "dizzy"
      | "idling"
      | "spreading"
      | "fluttering"
      | "upended"
      | "returning";
    /** The direction of the front of his body (a unit vector). In phase 3 he walks backwards: his back part is at Seven. */
    aimX: number;
    aimY: number;
    /** The ticks to his next attack, and the attacks of this phase so far. */
    attackTicks: number;
    count: number;
    /** The sweeps, bones, potatoes or calls of this attack so far. */
    fired: number;
    /** What he throws now. */
    gift: "bone" | "potato";
    /** The side of the antenna that sweeps: 1 is the right half of the field, -1 the left one. */
    side: 1 | -1;
    /** The corners of the run of the body or of his flight, and the next one of them. */
    path: Point[];
    leg: number;
    /** True when the order of the head is wrong: the body runs against the boiler. */
    wrong: boolean;
    /** True when his head is off his body. */
    beheaded: boolean;
    /** True after a wrong order: the next one is right in any case. */
    wary: boolean;
    /** The ticks to the next valve that blows by itself (phase 3). */
    hotTicks: number;
    /** The ticks until the next servant comes to the cord, while the light is on. */
    servantTicks: number;
    /** The dents that he made in his boiler. */
    dents: number;
    bones: RoachBone[];
    potatoes: RoachPotato[];
    jets: SteamJet[];
  };

/** The head of the Cockroach King. See `ROACH_KING_HEAD` and `sim/roachkinghead.ts`. */
export type RoachKingHead = EnemyBase & {
  kind: "roachkinghead";
  /**
   * - "waiting": it sits on his body: it is no target of its own. - "popping": it flies off his neck. - "standing": on its
   *   antennas, as on stilts. - "hopping": to a new place. - "pointing": it shows the body where to run. - "confused": too much
   *   fire: it points at the boiler. - "blinded": the light is on: it covers its eyes. - "cursing": it curses at Seven.
   * - "returning": it flies back to his neck.
   */
  state:
    | "waiting"
    | "popping"
    | "standing"
    | "hopping"
    | "pointing"
    | "confused"
    | "blinded"
    | "cursing"
    | "returning";
  /** Where it looks (a unit vector). */
  aimX: number;
  aimY: number;
  /** Its hop now: from a place to the next one. */
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  /** The place that it shows to the body. */
  markX: number;
  markY: number;
  /** The ticks that the last hit still counts as fire, and its confusion so far, in ticks of fire. */
  fireTicks: number;
  confusion: number;
  /** The volleys of its curses so far. */
  fired: number;
};
