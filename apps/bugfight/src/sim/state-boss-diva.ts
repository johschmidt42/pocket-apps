import type { BossParts, EnemyBase, FloorWay, Side } from "./state-enemy-base.ts";

// The state of the game (`sim/state.ts`): the boss `diva` and the old shells of her chorus.

/** A gap of a ring of sound: its angle as seen from the middle of the ring, and its half width, in radians. */
export type DivaGap = { angle: number; half: number };

/** A ring of sound of the Diva. An echo comes back from the edge: it gets smaller. */
export type DivaRing = {
  x: number;
  y: number;
  radius: number;
  echo: boolean;
  /** True for a ring that turns into an echo at the edge. */
  returns: boolean;
  gaps: DivaGap[];
};

/** A part of the Diva that a stone can hit. */
export type DivaPart = "body" | "right" | "left";

/** One of her two drums: its hit points. At 0, it is broken. */
export type DivaDrum = { hitPoints: number };

/**
 * The Diva: the first mini boss of chapter 7. See `DIVA` in `content/diva.ts` and `sim/diva.ts`. Her front (her head)
 * points along her aim: at rest, down the screen to Seven.
 */
export type Diva = EnemyBase &
  BossParts &
  FloorWay & {
    kind: "diva";
    /**
     * - "waiting": before her start.
     * - "entering": she sleeps in the closed bud, which comes with the ground. Nothing hurts her.
     * - "noticing": the bud opens. She climbs out, unfolds her wings, sees Seven and bows. Nothing hurts her.
     * - "roaring": she cries out. Nothing hurts her.
     * - "raging": her cry of rage at a new phase. In the last one, she rips off her shell. Nothing hurts her.
     * - "resting": she sits on her blossom and waits for her next attack.
     *
     * The aria:
     * - "singing": a ring of sound goes out at each beat.
     * - "faltering": a false note. She stops and coughs. Her weak moment.
     *
     * The high note:
     * - "breathing": she breathes in: her belly swells.
     * - "belting": she holds the note.
     * - "choking": hits broke the note. Her weak moment.
     *
     * The flight to another blossom:
     * - "lifting": she lifts off.
     * - "flying": she flies in an arc.
     * - "landing": she lands, and the blossom nods.
     *
     * - "calling": she calls the chorus.
     *
     * The dive tour (phase 3):
     * - "aiming": she looks at Seven, and her way shows.
     * - "diving": she dives through his place to the next blossom.
     * - "dizzy": the tour is over. Her weak moment.
     */
    state:
      | "waiting"
      | "entering"
      | "noticing"
      | "roaring"
      | "raging"
      | "resting"
      | "singing"
      | "faltering"
      | "breathing"
      | "belting"
      | "choking"
      | "lifting"
      | "flying"
      | "landing"
      | "calling"
      | "aiming"
      | "diving"
      | "dizzy";
    /** The direction of her head (a unit vector). */
    aimX: number;
    aimY: number;
    /** The number of the blossom on which she sits, or to which she flies. */
    blossom: number;
    /** The ticks to her next attack, and the number of her attacks in this phase. */
    attackTicks: number;
    attacks: number;
    /** The beats of this aria, or the dives of this tour, that came so far. */
    fired: number;
    /** The petal of the first gap of this aria, and the side to which the gap goes first. */
    petal: number;
    way: Side;
    rings: DivaRing[];
    drums: { right: DivaDrum; left: DivaDrum };
    /** The damage on her glowing drums in this aria, or on her body while she breathes in. */
    hurtNow: number;
    /** The angle of the petal that hangs in the air (its shelter), as seen from her, and the side to which it drifts. */
    shield: number;
    drift: Side;
    /** The point that bends her way in a flight or a dive (the middle point of a quadratic Bézier curve). */
    bendX: number;
    bendY: number;
    /** The part that the last stone hit (`divaDamage()` and `hurtDiva()` read it). */
    struck: DivaPart;
  };

/** An old shell of the chorus on its stalk. See `DIVA_CHOIR` in `content/diva.ts` and `sim/diva-choir.ts`. */
export type DivaChoir = EnemyBase & {
  kind: "divachoir";
  /**
   * - "waiting": before its start.
   * - "swaying": it comes in from the side on its stalk. It does not hurt yet.
   * - "sitting": it sits on its stalk and sings along.
   */
  state: "waiting" | "swaying" | "sitting";
  /** Its place in `DIVA_CHOIR.places`. */
  place: number;
  /** The radius of its ring now. 0: it does not sing. */
  ring: number;
};
