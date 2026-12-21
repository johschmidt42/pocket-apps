import { blastEnemies, blastThings, clearShots } from "./blast-circle.ts";
import { isWebSpider } from "./weavers.ts";
import { MUZZLE_Y } from "../content/tuning.ts";
import {
  ANT_LION,
  BARK_DOLL,
  CHAMPAGNE_CORK,
  CHESTNUT_ROCKET,
  SILK_BOMB,
  SNOWBERRIES,
  SPECIAL,
  TOUCH_ME_NOT,
  WATERING_CAN,
  type SpecialWeapon,
} from "../content/weapons.ts";
import { placeDoll } from "./bark-doll.ts";
import { openFunnel } from "./ant-lion.ts";
import { startWave } from "./watering-can.ts";
import { wrap } from "./cocoons.ts";
import { corkBurst, flyCork, newCork } from "./cork.ts";
import { ticksOf } from "./enemy-helpers.ts";
import { burstTypeOf, type SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS } from "./field.ts";
import { isReachable, simOf } from "./enemy-kinds.ts";
import { targetRadiusOf, touch, touchesTarget } from "./hits.ts";
import { openPods } from "./pods.ts";
import type { GameState, Player, SpecialBurst, SpecialShot } from "./state.ts";
import { blastOf, fullCharges } from "./upgrades.ts";

/**
 * The special weapons: the chestnut rocket, the silk bomb, the snowberries, the touch-me-not, the champagne cork and the
 * bark doll. Seven fires one charge per
 * press. He has only a few charges: `player.charges`. Each new game fills them; the step "rocket" of a lesson fills them too (`refillCharges()`).
 *
 * The parts that are different for each special weapon are in the record `SPECIAL_SIMS` at the end of this file. The
 * fire, the flight and the hits of all special weapons use it.
 */

/**
 * The sim of one special weapon. Each field is required: the author of a new special weapon decides each one. `null`
 * means that the weapon has nothing special there.
 */
export type SpecialSim = {
  /** The speed at the start, in field units per second. */
  speed: number;
  /**
   * The shots of one press: the angle of each from straight up, in radians, and the way to its end. `null` for one shot
   * straight up.
   */
  fan: readonly { angle: number; reach: number }[] | null;
  /** The speed after one more tick of the flight. `null` for a shot with a fixed speed. */
  speedUp: ((speedY: number) => number) | null;
  /** The radius of the shot: it bursts when it touches the body of an enemy. */
  radius: number;
  /** True if the shot is at the end of its way. A shot also bursts when it leaves the field at the top. */
  isAtEnd: (shot: SpecialShot) => boolean;
  /**
   * The burst: its effect on the enemies, on their shots and on the field. `specialHits()` sends the event of the
   * burst before it (`burstTypeOf()`).
   */
  burst: (state: GameState, burst: SpecialBurst, events: SimEvent[]) => void;
};

/** The flight of a silk bomb and of the big pod of a touch-me-not takes this number of ticks. */
export const SILK_TICKS = ticksOf(SILK_BOMB.seconds);
export const POD_TICKS = ticksOf(TOUCH_ME_NOT.seconds);
/** The bark doll flies up just over Seven in this number of ticks. */
export const DOLL_TICKS = ticksOf(BARK_DOLL.seconds);
/** PROTOTYPE: the flight of the watering can and of the clump of sand of the ant lion. */
export const CAN_TICKS = ticksOf(WATERING_CAN.seconds);
export const SAND_TICKS = ticksOf(ANT_LION.seconds);
/** A shot that leaves the field at the top bursts there. */
const TOP = FIELD.height / 2 + 30;

/** Gives Seven all charges again: the debug panel, and the step "rocket" of a lesson (`sim/lesson.ts`). */
export function refillCharges({ player }: GameState): void {
  const charges = fullCharges(player);
  player.charges = charges;
  player.spareSpecials = player.spareSpecials.map(({ kind }) => ({ kind, charges }));
}

/** Seven takes this special weapon in his hand, with all charges: the steps "rocket" and "silk" of a lesson. */
export function takeSpecial(state: GameState, kind: SpecialWeapon): void {
  const { player } = state;
  if (player.special !== kind) {
    const others = player.spareSpecials.filter((spare) => spare.kind !== kind);
    player.spareSpecials = [...others, { kind: player.special, charges: player.charges }];
    player.special = kind;
  }
  refillCharges(state);
}

/** Seven takes the next special weapon that he carries. Each one keeps its charges. With one alone, nothing changes. */
export function switchSpecial(player: Player): void {
  const [next, ...others] = player.spareSpecials;
  if (next === undefined) return;
  player.spareSpecials = [...others, { kind: player.special, charges: player.charges }];
  player.special = next.kind;
  player.charges = next.charges;
}

/**
 * The special weapon for one tick. `wanted` is true in the tick of a press. A press with no charge left fires
 * nothing: the cockpit shows the empty click. After a shot, the next one waits a moment.
 */
export function fireSpecial(state: GameState, wanted: boolean, events: SimEvent[]): void {
  const { player } = state;
  if (player.specialTicks > 0) player.specialTicks -= 1;
  if (!wanted || player.specialTicks > 0) return;
  if (player.charges <= 0) {
    events.push({ type: "special-empty" });
    return;
  }
  player.charges -= 1;
  player.specialTicks = ticksOf(SPECIAL.pauseSeconds);
  const x = player.x;
  const y = player.y + MUZZLE_Y;
  const kind = player.special;
  const { speed, fan } = SPECIAL_SIMS[kind];
  const hurt: number[] = [];
  const shot = { kind, x, y, prevX: x, prevY: y, startY: y, speedY: speed, age: 0 };
  if (kind === "cork") state.specials.push({ ...shot, cork: newCork() });
  else if (fan === null) state.specials.push(shot);
  for (const { angle, reach } of fan ?? []) {
    state.specials.push({
      ...shot,
      speedY: Math.cos(angle) * speed,
      handful: { speedX: Math.sin(angle) * speed, life: ticksOf(reach / speed), hurt },
    });
  }
  events.push({ type: "special-fired", kind, x, y });
}

/** Moves each special shot for one tick. The rocket gets faster. The others fly with a fixed speed. */
export function moveSpecials(state: GameState): void {
  for (const shot of state.specials) {
    shot.prevX = shot.x;
    shot.prevY = shot.y;
    shot.age += 1;
    const { speedUp } = SPECIAL_SIMS[shot.kind];
    if (speedUp !== null) shot.speedY = speedUp(shot.speedY);
    shot.x += (shot.handful?.speedX ?? shot.cork?.speedX ?? 0) * TICK_SECONDS;
    shot.y += shot.speedY * TICK_SECONDS;
  }
}

/** True if the shot is at the end of its way, or over the top of the field. */
function isAtEnd(shot: SpecialShot): boolean {
  return shot.y > TOP || SPECIAL_SIMS[shot.kind].isAtEnd(shot);
}

/**
 * The special shots burst: at the first enemy that they touch, or at the end of their way. A rocket hurts all
 * enemies in a big circle, a snowberry in a small one. A silk bomb wraps them. All destroy the enemy shots in their
 * circle. The pod of a touch-me-not opens into mines. A champagne cork bounces on and bursts at its end. Call it before
 * `blastHits()`: a caterpillar that a rocket kills bursts in the same tick.
 */
export function specialHits(state: GameState, events: SimEvent[]): void {
  let kept = 0;
  for (const shot of state.specials) {
    const { radius } = SPECIAL_SIMS[shot.kind];
    const ends =
      shot.cork === undefined
        ? isAtEnd(shot) ||
          state.enemies.some(
            (enemy) => isReachable(enemy) && touchesTarget(enemy, shot.x, shot.y, radius),
          )
        : !flyCork(state, shot, shot.cork, events);
    if (ends) {
      state.specialBursts.push({
        kind: shot.kind,
        x: shot.x,
        y: Math.min(shot.y, TOP),
        ...blastOf(state.player, shot.kind),
        ...(shot.handful === undefined ? {} : { hurt: shot.handful.hurt }),
      });
      continue;
    }
    state.specials[kept] = shot;
    kept += 1;
  }
  state.specials.length = kept;

  for (const burst of state.specialBursts) {
    events.push({ type: burstTypeOf(burst.kind), x: burst.x, y: burst.y, size: burst.size });
    SPECIAL_SIMS[burst.kind].burst(state, burst, events);
  }
}

/**
 * The burst of a chestnut rocket. It hurts each enemy in its circle: much in the middle, less at the edge. It is a
 * blast: it hurts an earwig with armor fully, and it breaks the plates of a beetle. It destroys the enemy shots in
 * its circle, blows the stink clouds away, tears each cell of a web in its circle open, and tears the falling leaves in
 * its circle.
 */
function rocketBurst(state: GameState, burst: SpecialBurst, events: SimEvent[]): void {
  const circle = { x: burst.x, y: burst.y, radius: CHESTNUT_ROCKET.blastRadius * burst.size };
  const { centerDamage, edgeDamage } = CHESTNUT_ROCKET;
  const damageAt = (part: number): number =>
    (centerDamage - (centerDamage - edgeDamage) * part) * burst.power;
  state.rocketKills += blastEnemies(state, circle, damageAt, events);
  blastThings(state, circle, events);
}

/**
 * The pop of a snowberry: a small blast with the same damage in its whole circle. All berries of one handful share the
 * list `burst.hurt`: an enemy in two pops takes the damage one time.
 */
function berryBurst(state: GameState, burst: SpecialBurst, events: SimEvent[]): void {
  const circle = { x: burst.x, y: burst.y, radius: SNOWBERRIES.blastRadius * burst.size };
  blastEnemies(state, circle, () => SNOWBERRIES.damage * burst.power, events, burst.hurt);
  blastThings(state, circle, events);
}

/** The net of a silk bomb. It wraps each enemy in its circle in a cocoon, and catches the enemy shots in it. */
function silkBurst(state: GameState, burst: SpecialBurst): void {
  const radius = SILK_BOMB.netRadius * burst.size;
  for (const enemy of state.enemies) {
    const inNet =
      isReachable(enemy) &&
      touch(burst.x, burst.y, enemy.x, enemy.y, radius + targetRadiusOf(enemy));
    // A spider in its web climbs out of the silk at once: silk is its own stuff (the user's wish).
    const proof = isWebSpider(enemy) || simOf(enemy.kind).silkProof?.(enemy) === true;
    if (inNet && !proof) wrap(state, enemy, burst.power);
  }
  clearShots(state, { x: burst.x, y: burst.y, radius });
}

/**
 * The sim of each special weapon, in one record. A new special weapon needs its entry here. The compiler shows a
 * missing entry and each missing field.
 */
const SPECIAL_SIMS: Record<SpecialWeapon, SpecialSim> = {
  // The rocket flies straight up and gets faster, until its top speed. It bursts at the end of its reach.
  rocket: {
    speed: CHESTNUT_ROCKET.speed,
    fan: null,
    speedUp: (speedY) =>
      Math.min(speedY + CHESTNUT_ROCKET.thrust * TICK_SECONDS, CHESTNUT_ROCKET.topSpeed),
    radius: CHESTNUT_ROCKET.radius,
    isAtEnd: (shot) => shot.y - shot.startY >= CHESTNUT_ROCKET.reach,
    burst: rocketBurst,
  },
  // The silk bomb flies forward with a fixed speed. It bursts at the end of its arc, after a fixed time.
  silk: {
    speed: SILK_BOMB.reach / SILK_BOMB.seconds,
    fan: null,
    speedUp: null,
    radius: SILK_BOMB.radius,
    isAtEnd: (shot) => shot.age >= SILK_TICKS,
    burst: silkBurst,
  },
  // A handful of snowberries flies out in a fan. Each berry pops at the end of its own way.
  berries: {
    speed: SNOWBERRIES.speed,
    fan: SNOWBERRIES.fan,
    speedUp: null,
    radius: SNOWBERRIES.radius,
    isAtEnd: ({ age, handful }) => age >= (handful?.life ?? 0),
    burst: berryBurst,
  },
  // The big pod of the touch-me-not flies forward as the silk bomb does. It opens into the ripe pods (`sim/pods.ts`).
  balsam: {
    speed: TOUCH_ME_NOT.reach / TOUCH_ME_NOT.seconds,
    fan: null,
    speedUp: null,
    radius: TOUCH_ME_NOT.radius,
    isAtEnd: (shot) => shot.age >= POD_TICKS,
    burst: openPods,
  },
  // The cork flies with a fixed speed and bounces (`flyCork()` in `sim/cork.ts` says when it ends).
  cork: {
    speed: CHAMPAGNE_CORK.speed,
    fan: null,
    speedUp: null,
    radius: CHAMPAGNE_CORK.radius,
    isAtEnd: () => false,
    burst: corkBurst,
  },
  // The bark doll flies a short way up and lands just above Seven: a decoy (`sim/bark-doll.ts`).
  doll: {
    speed: BARK_DOLL.reach / BARK_DOLL.seconds,
    fan: null,
    speedUp: null,
    radius: BARK_DOLL.radius,
    isAtEnd: (shot) => shot.age >= DOLL_TICKS,
    burst: placeDoll,
  },
  // PROTOTYPE: the watering can tips over just above Seven. A wave of water runs up the field (`sim/watering-can.ts`).
  can: {
    speed: WATERING_CAN.reach / WATERING_CAN.seconds,
    fan: null,
    speedUp: null,
    radius: WATERING_CAN.radius,
    isAtEnd: (shot) => shot.age >= CAN_TICKS,
    burst: startWave,
  },
  // PROTOTYPE: a clump of sand flies forward as the silk bomb does. It opens a funnel of the ant lion (`sim/ant-lion.ts`).
  funnel: {
    speed: ANT_LION.reach / ANT_LION.seconds,
    fan: null,
    speedUp: null,
    radius: ANT_LION.radius,
    isAtEnd: (shot) => shot.age >= SAND_TICKS,
    burst: openFunnel,
  },
};
