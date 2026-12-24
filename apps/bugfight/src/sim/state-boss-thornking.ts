import type { PhaseNumber } from "../content/enemies.ts";
import type { ThornAttack } from "../content/thornking.ts";
import type { BossParts, EnemyBase, FloorWay, Side } from "./state-enemy-base.ts";

// The state of the game (`sim/state.ts`): the boss `thornking`.

/** A chestnut husk in the air: from where it flies, where it falls, and its time. After its fall it stays for two ticks. */
export type ThornHusk = {
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  /** The ticks since its throw, and the ticks of its whole flight. */
  ticks: number;
  all: number;
};

/** The rake at the edge of the arena: the place of its teeth. Its handle points to the edge of its side. */
export type ThornRake = {
  x: number;
  y: number;
  side: Side;
  /** - "lying": its teeth wait. - "swinging": its handle hits him. - "flying": it flies to the other side. */
  state: "lying" | "swinging" | "flying";
  ticks: number;
};

/** The lane of his ball: where his middle starts, and its direction. */
export type ThornLane = { x: number; y: number; aimX: number; aimY: number };

/** What the last hit found. */
export type ThornPart = "nose" | "face" | "back" | "leaves" | "fin" | "belly" | "husk";

/** The Thorn King: the boss of chapter 9. See `THORN_KING` in `content/thornking.ts` and `sim/thornking.ts`. */
export type ThornKing = EnemyBase &
  BossParts<PhaseNumber> &
  FloorWay & {
    kind: "thornking";
    /**
     * - "waiting": before his start.
     * - "entering": the heap comes with the ground, and it snores. Nothing hurts him.
     * - "noticing": the heap lifts, and one eye opens. Nothing hurts him.
     * - "roaring": his first cry. Nothing hurts him.
     * - "raging": his cry of rage at the start of each next phase. Nothing hurts him.
     * - "guarding": he waits at his place, or he paces.
     * - "crawling": he goes to another place: under the leaves, or on his short legs.
     * - "sniffing": his snout is out and sniffs: his nose is ticklish.
     * - "sneezing": he sneezes fans of leaves at Seven.
     * - "dazed": he sneezed into his own leaves, or his crown was hit: a weak moment.
     * - "heaving": he throws husks up.
     * - "shivering": his spines tremble: a wave comes.
     * - "rippling": the wave goes over his back.
     * - "curling": he rolls up, and his lane shows: the warning.
     * - "rolling": he rolls along his lane.
     * - "bouncing": he is at an edge, and the next lane shows.
     * - "tumbling": the handle of the rake hit him: he turns over.
     * - "flipped": he lies on his back: a weak moment.
     * - "uncurling": he opens again after his ball.
     * - "sinking": he digs into the heap.
     * - "hunting": only his crown sticks out of the leaves, and it hunts Seven.
     * - "homing": he goes back to his place under the leaves.
     * - "breaching": he breaks out of the heap: a ring of leaves.
     * - "flinging": his paws throw bows of leaves.
     * - "panting": he is out of breath: a weak moment.
     */
    state:
      | "waiting"
      | "entering"
      | "noticing"
      | "roaring"
      | "raging"
      | "guarding"
      | "crawling"
      | "sniffing"
      | "sneezing"
      | "dazed"
      | "heaving"
      | "shivering"
      | "rippling"
      | "curling"
      | "rolling"
      | "bouncing"
      | "tumbling"
      | "flipped"
      | "uncurling"
      | "sinking"
      | "hunting"
      | "homing"
      | "breaching"
      | "flinging"
      | "panting";
    /** The number of his attacks in this phase, and the attack that comes after his way to a place. */
    attacks: number;
    next: ThornAttack | null;
    /** The direction of his body (a unit vector): his head is there. */
    aimX: number;
    aimY: number;
    /** The turn of his head from his axis (radians, more: to his left): it follows Seven. */
    head: number;
    /** See `ThornLook`: his snout, his spines, his ball, his back, his depth and the leaves over him, each from 0 to 1. */
    snout: number;
    quills: number;
    curl: number;
    belly: number;
    dug: number;
    cover: number;
    /** The way that his ball rolled, in radians. */
    roll: number;
    /** The damage on his nose in this sniff, or on his crown in this hunt. */
    tickle: number;
    /** The shots, the fans, the husks or the steps of this attack so far. */
    fired: number;
    /** The lane of his ball while it shows and while he rolls, and the bounces still to come. */
    lane: ThornLane | null;
    bounces: number;
    /** The way since the last leaves of his furrow. */
    wake: number;
    /** The side of his last bow of leaves, and the side of the wind. */
    side: Side;
    windSide: Side;
    /** The ticks to the next leaf of the storm, and to the next change of the wind. */
    stormTicks: number;
    windTicks: number;
    husks: ThornHusk[];
    rake: ThornRake;
    /** The part that the last hit found, and true if raised spines threw it back. */
    hitPart: ThornPart;
    hitRaised: boolean;
  };
