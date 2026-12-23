import type { EnemyBase } from "./state-enemy-base.ts";
import type { GapRing } from "./song-rings.ts";

// The state of the game (`sim/state.ts`): three hunters of the sunflower field (chapter 7). See `content/hunters.ts`.

/** The color of a petal: dull yellow, cream, or dull rose. */
export type PetalTint = 0 | 1 | 2;

/** A petal that drifts down over the field. It stops the stones until it curls. */
export type CrabPetal = {
  id: number;
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  /** The middle of its sway. */
  middleX: number;
  tint: PetalTint;
  /** The direction of its tip in radians (0 is to the right). It turns slowly to and fro around it. */
  turn: number;
  /** A number from 0 to 1 that never changes: its own sway. */
  phase: number;
  hitPoints: number;
  ticks: number;
  /** The ticks since a stone hit it: it shakes. */
  hitTicks: number;
  /** The ticks since it began to curl, or `null` while it is whole. */
  curlTicks: number | null;
};

/** A crab spider. See `CRAB_SPIDER` in `content/hunters.ts` and `sim/crabspiders.ts`. */
export type CrabSpider = EnemyBase & {
  kind: "crabspider";
  /**
   * - "waiting": out of the field, before its petal comes. - "riding": on its petal. - "rearing": the front legs open, the
   * warning of its leap. - "leaping": on its thread at Seven. - "snapping": at the end of its thread, it hangs open.
   * - "reeling": back up its thread, to a petal. - "exposed": its petal is gone. It hangs in the open, white and weak.
   * - "climbing": up its thread and out of the field. A new petal brings it back.
   */
  state:
    "waiting" | "riding" | "rearing" | "leaping" | "snapping" | "reeling" | "exposed" | "climbing";
  /** The id of its petal, or `null` without one. */
  petal: number | null;
  tint: PetalTint;
  /** The start of its thread. */
  anchorX: number;
  anchorY: number;
  /** The goal of its leap. */
  goalX: number;
  goalY: number;
  /** The ticks until it can leap again. */
  restTicks: number;
  /** How far it lost its color: 0 is the color of its petal, 1 is white. */
  pale: number;
  aimX: number;
  aimY: number;
};

/** A robber fly. See `ROBBER_FLY` in `content/hunters.ts` and `sim/robberflies.ts`. */
export type RobberFly = EnemyBase & {
  kind: "robberfly";
  /**
   * - "waiting": out of the field. - "flying": to its place at an edge. - "hovering": there. - "aiming": its line leads
   * Seven. - "locked": the line is fixed. - "striking": along the line. - "turning": slow and open after the strike.
   */
  state: "waiting" | "flying" | "hovering" | "aiming" | "locked" | "striking" | "turning";
  /** Its place at an edge: a number in the list of `perchOf()`. */
  perch: number;
  phase: number;
  /** The place that its line leads to: where Seven will be. */
  leadX: number;
  leadY: number;
  /** The end of its strike. */
  endX: number;
  endY: number;
  aimX: number;
  aimY: number;
};

/** The flight of Seven, as the robber flies read it: his last place and his smooth speed. */
export type Quarry = { x: number; y: number; speedX: number; speedY: number };

/** A cicada. See `CICADA` in `content/hunters.ts` and `sim/cicadas.ts`. */
export type Cicada = EnemyBase & {
  kind: "cicada";
  /**
   * - "waiting": out of the field. - "coming": in with its stalk. - "sitting": silent, until its beat comes. - "swelling":
   * the warning. - "singing": the rings. - "hushed": hits stopped its song. - "fleeing": in the air, to a new stalk.
   */
  state: "waiting" | "coming" | "sitting" | "swelling" | "singing" | "hushed" | "fleeing";
  /** Its number in the rhythm. */
  slot: number;
  /** Its place on its stalk. */
  homeX: number;
  homeY: number;
  /** The start of its flight. */
  fromX: number;
  fromY: number;
  /** The rings of this song that are out, the direction of the next gap, and the way in which it turns. */
  sung: number;
  gap: number;
  gapWay: 1 | -1;
  /** The damage that it took in this song. */
  hurt: number;
  /** True after it took off once. */
  fled: boolean;
  aimX: number;
  aimY: number;
};

/** A stalk that leans into the field from over the top edge. A cicada sits on it. */
export type CicadaStalk = {
  id: number;
  x: number;
  y: number;
  /** Where it starts over the top edge. */
  rootX: number;
  /** How far it is out of the field: 1 is out, 0 is at its place. */
  out: number;
  /** The id of its cicada. Without it, the stalk goes. */
  cicada: number;
};

/** The attacks of the crab spiders: the petals, the next id, and the ticks to the next leap and the next empty petal. */
export type CrabSpiderAttack = {
  petals: CrabPetal[];
  nextPetal: number;
  gapTicks: number;
  calmTicks: number;
  emptyTicks: number;
};

/** The attacks of the robber flies: the ticks to the next aim, and the flight of Seven. */
export type RobberFlyAttack = { ticks: number; quarry: Quarry | null };

/** The concert of the cicadas: the ticks to the next beat, whose turn it is, the rings and the stalks. */
export type CicadaAttack = {
  ticks: number;
  next: number;
  rings: GapRing[];
  nextRing: number;
  stalks: CicadaStalk[];
};
