import { isFriendShot, isSpared } from "./friend-shots.ts";
import { hitTomato, tomatoHurts } from "./potatobeetles.ts";
import { savedByScarab } from "./scarab.ts";
import { markSight, sightFactor } from "./sight.ts";
import { divaChoirStrikes } from "./diva-choir.ts";
import { divaStrikes } from "./diva-song.ts";
import { floodHurts } from "./flood.ts";
import { hazardOf } from "./hazards.ts";
import { tongueHurts } from "./frog.ts";
import { stormHurts } from "./storm.ts";
import { shedLegsHurt } from "./craneflies.ts";
import { candlesHurt } from "./candles.ts";
import { greenhouseHurts } from "./greenhouse-hazards.ts";
import { harvesterHurts, isFleeingReel } from "./harvester.ts";
import { chestnutsHurt } from "./chestnuts.ts";
import { kiteHurts } from "./kite.ts";
import { frostHurts } from "./frost.ts";
import { balesHurt } from "./bales.ts";
import { caveHurts } from "./cave-hazards.ts";
import { trapsHurt } from "./trap-hits.ts";
import { flytrapsHurt } from "./flytraps.ts";
import { pinwheelHurts } from "./pinwheel.ts";
import { swatterHurts } from "./swatter.ts";
import { pearlHurts } from "./pearl.ts";
import { isLessonRunning, splashFalls } from "./lesson.ts";
import { bodyOf, CATERPILLAR, WEAVER } from "../content/enemies.ts";
import {
  GAS_HITS_PER_SECOND,
  MUZZLE_Y,
  STAYING_BREAK_SECONDS,
  WAVE_BREAK_SECONDS,
} from "../content/tuning.ts";
import { BURNING_GLASS, DANDELION, lensOf, ofStep, SEED_SHOOTER } from "../content/weapons.ts";
import { isHeadless } from "./cockroaches.ts";
import { isWrapped } from "./cocoons.ts";
import { ticksOf } from "./enemy-helpers.ts";
import { isLootless, isReachable, isUnderWater, simOf, type HitBy } from "./enemy-kinds.ts";
import type { SimEvent } from "./events.ts";
import { FIELD, TICK_SECONDS, TICKS_PER_SECOND } from "./field.ts";
import { dropClumps, dropLoot } from "./loot.ts";
import { openGrains } from "./pollen-budget.ts";
import { isRushing, isShielded } from "./drops.ts";
import { makeSafe } from "./airbell.ts";
import { DROPS } from "../content/drops.ts";
import { TALISMAN } from "../content/talismans.ts";
import { hurtsBoss } from "./boss.ts";
import { PLAYER_HIT_RADIUS, type Enemy, type GameState, type Player, type Seed } from "./state.ts";
import { countStone, refundStones, splintersOf } from "./seeds.ts";
import { finaleBlast, ignite, splash } from "./core-effects.ts";
import { dustHurts } from "./moth-dust.ts";
import { striderWaterHurts } from "./strider-rings.ts";
import { whirlOff } from "./cellarspiders.ts";
import { catchInDrillHole } from "./drillmaster-wood.ts";
import { catchInFoam } from "./froghoppers.ts";
import { catchInPetal } from "./crabspiders.ts";
import { cicadaSongHurts } from "./cicadas.ts";
import { isCocoonSpiderling } from "./mothers.ts";
import { catchInGlue, glueHurts } from "./spitters.ts";
import { whipHurts } from "./whipspiders.ts";
import { silkHurts } from "./silk-loops.ts";
import { noteLinkedHit } from "./silk-links.ts";
import { stinkHurts } from "./stink.ts";
import { snapHurts } from "./stagbeetle.ts";
import { centipedeStrikes } from "./centipede.ts";
import { flylordStrikes } from "./flylord.ts";
import { strikesHurt } from "./deathwatch-clock.ts";
import { roachKingStrikes } from "./roachking.ts";
import { ringsHurt } from "./year-rings.ts";
import { cellsHurt } from "./comb-cells.ts";
import { catchInDrift } from "./drift-leaves.ts";
import { burnSkins, catchInSkin } from "./mayflies.ts";
import { mosquitoStrikes, needleStole } from "./giantmosquito.ts";
import { ironStrikes } from "./iron-things.ts";
import { greatWeaverStrikes } from "./greatweaver-strings.ts";
import { cutWeaverWeb } from "./greatweaver-web.ts";
import { burnLeaf, catchInLeaf, leafInBeam } from "./leafcutters.ts";
import { catchSeed, tearCell, webInBeam } from "./webs.ts";
import { onThing } from "./thing-damage.ts";

/** A touch of the body of an enemy counts only near its center: its legs and wings do not hurt. */
const BODY_PART = 0.8;

/** True if the two points are nearer than `distance`. */
export function touch(ax: number, ay: number, bx: number, by: number, distance: number): boolean {
  const dx = ax - bx;
  const dy = ay - by;
  return dx * dx + dy * dy < distance * distance;
}

/** The tooth of a stag beetle (a talisman): Seven hurts a boss (also through its parts) more, and each other enemy less. 1 without it. */
export function toothFactor(player: Player, enemy: Enemy): number {
  if (!player.talismans.includes("tooth")) return 1;
  return hurtsBoss(enemy.kind) ? TALISMAN.tooth.boss : TALISMAN.tooth.others;
}

/**
 * Takes hit points from an enemy. Returns true if the enemy is dead. The caller removes it from the state.
 * The kind of the enemy can add to it (see `EnemyKindSim`): the armor of a beetle takes the damage first, a hurt stink
 * bug can puff a cloud, and a dead caterpillar bursts.
 */
export function hurt(state: GameState, enemy: Enemy, damage: number, events: SimEvent[]): boolean {
  const sim = simOf(enemy.kind);
  // The toughness of the round: a hit takes a part of its damage, from the armor too.
  const taken =
    (damage * toothFactor(state.player, enemy)) /
    state.round.toughness /
    (state.round.tougher[enemy.kind] ?? 1);
  // A cover around the enemy catches the hit (the ring of leaves of the giant leafcutter): it does nothing, and the
  // enemy is not hit.
  const caught = sim.shield?.(state, enemy) ?? null;
  if (caught !== null) {
    events.push({ type: "ring-catch", x: caught.x, y: caught.y });
    return false;
  }
  if (sim.shell?.(enemy, taken, events, state) === true) return false;
  // A hit that stays in a shell does not go through the silk to the other cocoons.
  noteLinkedHit(state, enemy, damage);
  const before = enemy.hitPoints;
  enemy.hitPoints -= taken;
  sim.onHurt?.(state, enemy, before, events);
  if (enemy.hitPoints <= 0) {
    events.push({ type: "enemy-died", id: enemy.id, kind: enemy.kind, x: enemy.x, y: enemy.y });
    if (!isLootless(enemy)) dropLoot(state, enemy.x, enemy.y, events);
    sim.onDeath?.(state, enemy);
    return true;
  }
  events.push({ type: "enemy-hit", id: enemy.id, kind: enemy.kind });
  return false;
}

/** The damage of a hit of a weapon on an enemy: a cover or plates can take a part. */
export function damageOf(enemy: Enemy, by: HitBy, damage: number): number {
  return simOf(enemy.kind).damage?.(enemy, by, damage) ?? damage;
}

/**
 * The gas hurts the enemies. Gas is an area of damage: an enemy in a puff takes damage some times
 * per second, and more puffs on it do not hurt more. Some kinds are proof against the gas, for example a beetle with
 * plates.
 */
export function gasHits(state: GameState, events: SimEvent[]): void {
  const pause = Math.round(TICKS_PER_SECOND / GAS_HITS_PER_SECOND);
  let kept = 0;
  for (const enemy of state.enemies) {
    if (enemy.gasTicks > 0) enemy.gasTicks -= 1;
    const shielded = simOf(enemy.kind).gasProof?.(enemy) === true;
    if (isReachable(enemy) && enemy.gasTicks === 0 && !shielded) {
      // Once per enemy, not once per puff: there can be hundreds of puffs.
      const puff = state.puffs.find((candidate) =>
        touchesTarget(enemy, candidate.x, candidate.y, candidate.radius),
      );
      if (puff !== undefined) {
        enemy.gasTicks = pause;
        simOf(enemy.kind).push?.(enemy, puff, puff.damage, events);
        if (hurt(state, enemy, puff.damage, events)) continue;
      }
    }
    state.enemies[kept] = enemy;
    kept += 1;
  }
  state.enemies.length = kept;
}

/** The radius in which a weapon or a burst hits an enemy. An earwig with open fans is a larger target. */
export function targetRadiusOf(enemy: Enemy): number {
  return simOf(enemy.kind).targetRadius?.(enemy) ?? bodyOf(enemy.kind).radius;
}

/**
 * True if a circle touches an enemy where a weapon finds it: its body, or one of its other parts (`moreTargets`), for
 * example the long arm of the dragonfly larva.
 */
export function touchesTarget(enemy: Enemy, x: number, y: number, radius: number): boolean {
  if (touch(x, y, enemy.x, enemy.y, radius + targetRadiusOf(enemy))) return true;
  const more = simOf(enemy.kind).moreTargets?.(enemy) ?? [];
  return more.some((part) => touch(x, y, part.x, part.y, radius + part.radius));
}

/** The radius of the body of an enemy that hurts Seven. */
function bodyRadiusOf(enemy: Enemy): number {
  return simOf(enemy.kind).bodyRadius?.(enemy) ?? bodyOf(enemy.kind).radius;
}

/** A shot that flies until it touches an enemy: a stone or a seed of the "Pusteblume". */
type Shot = { x: number; y: number };

/** How the shots of one weapon hit. */
type ShotRules<T extends Shot> = {
  /** The radius of the shot. */
  radius: (shot: T) => number;
  /** Pushes the events of a hit on the enemy and returns the damage of the hit. */
  strike: (shot: T, enemy: Enemy) => number;
  /** True if something else catches a shot that touches no enemy: then the shot is gone too. */
  caught?: (shot: T) => boolean;
  /** True if the shot does not hit this enemy: it flies through it (a piercing stone that hit it already). */
  passes?: (shot: T, enemy: Enemy) => boolean;
  /** The shots that fly on after a hit: none (the default), the shot itself, or new shots (splinters). */
  flyOn?: (shot: T, enemy: Enemy) => T[];
  /** The shot killed the enemy. */
  killed?: (shot: T, enemy: Enemy) => void;
};

/**
 * Each shot hurts the first enemy that it touches. Then the shot is gone, unless `flyOn` lets it or new shots fly on.
 * A shot that touches no enemy stays in the list, unless `caught` stops it.
 */
function shotHits<T extends Shot>(
  state: GameState,
  shots: T[],
  rules: ShotRules<T>,
  events: SimEvent[],
): void {
  let kept = 0;
  const added: T[] = [];
  for (const shot of shots) {
    const index = state.enemies.findIndex(
      (enemy) =>
        isReachable(enemy) &&
        simOf(enemy.kind).flownOver?.(enemy, shot.x) !== true &&
        rules.passes?.(shot, enemy) !== true &&
        touchesTarget(enemy, shot.x, shot.y, rules.radius(shot)),
    );
    const enemy = state.enemies[index];
    if (enemy === undefined) {
      if (rules.caught?.(shot) === true) continue;
      shots[kept] = shot;
      kept += 1;
      continue;
    }
    if (hurt(state, enemy, rules.strike(shot, enemy), events)) {
      state.enemies.splice(index, 1);
      rules.killed?.(shot, enemy);
    }
    added.push(...(rules.flyOn?.(shot, enemy) ?? []));
  }
  shots.length = kept;
  shots.push(...added);
}

/**
 * A stone hurts the first enemy that it touches. Then the stone is gone. The closed wing covers of an earwig
 * take most of its force, with sparks. One stone kills an earwig with open wings. A web of an orb weaver catches a
 * stone: it sticks there and tears the web a little. A stone flies through a hole in the web.
 */
export function seedHits(state: GameState, events: SimEvent[]): void {
  whirlOff(state, events);
  shotHits(
    state,
    state.seeds,
    {
      radius: (seed) => seed.radius,
      strike: (seed, enemy) => {
        if (simOf(enemy.kind).sparks?.(enemy) === true) {
          events.push({ type: "armor-hit", kind: enemy.kind, x: seed.x, y: seed.y });
        }
        countStone(state, seed, enemy, events);
        simOf(enemy.kind).push?.(enemy, seed, onThing(state, seed.damage), events);
        const damage = damageOf(
          enemy,
          "stone",
          seed.damage * (isFriendShot(seed) ? 1 : sightFactor(state, enemy)),
        );
        // A stone that does no damage (on a shield, or on a boss that nothing hurts now) gives no mark. The sight is on the barrel of
        // Seven: the shots of the firefly know nothing of it.
        if (damage > 0 && !isFriendShot(seed)) markSight(state, enemy, events);
        return damage;
      },
      caught: (seed) =>
        catchSeed(state, seed, events) ||
        catchInLeaf(state, seed, events) ||
        catchInSkin(state, seed, events) ||
        catchInDrift(state, seed, events) ||
        catchInFoam(state, seed, events) ||
        hitTomato(state, seed, events) ||
        catchInPetal(state, seed, events) ||
        catchInGlue(state, seed, events) ||
        cutWeaverWeb(state, seed, events) ||
        catchInDrillHole(state, seed, events),
      passes: (seed, enemy) =>
        seed.hit.includes(enemy.id) || (isFriendShot(seed) && isSpared(enemy)),
      flyOn: (seed, enemy) => flyOn(state, seed, enemy, events),
      killed: (seed, enemy) => {
        refundStones(state, seed, enemy, events);
      },
    },
    events,
  );
}

/** The coating of a stone works on an enemy that it hit: chili sets a living one on fire, resin splashes. */
function coat(state: GameState, seed: Seed, enemy: Enemy, events: SimEvent[]): void {
  if (seed.coat === "resin") splash(state, seed, enemy, events);
  if (seed.coat !== "chili" || enemy.hitPoints <= 0) return;
  if (ignite(state, enemy)) events.push({ type: "seed-burn", x: seed.x, y: seed.y });
}

/**
 * A stone after its hit on an enemy: its coating works, then its kind: a piercing stone flies on through it, a splitting
 * stone bursts into splinters. Only the piercing stone and the splinters fly on.
 */
function flyOn(state: GameState, seed: Seed, enemy: Enemy, events: SimEvent[]): Seed[] {
  // A blast stone of the finale drum bursts at its first hit.
  if (seed.finale) {
    seed.finale = false;
    finaleBlast(state, seed, events);
  }
  // A stone goes on through some tiny enemies (the fruit flies), before its core works.
  if (seed.hit.length + 1 < simOf(enemy.kind).flimsy) {
    seed.hit.push(enemy.id);
    return [seed];
  }
  // A solid thing stops each stone.
  if (simOf(enemy.kind).solid?.(enemy) === true) return [];
  coat(state, seed, enemy, events);
  // The big stone of the drawn shot flies on through each enemy that it kills. Its kind works at the first one that stands.
  if (seed.drawn === true && enemy.hitPoints <= 0 && !hurtsBoss(enemy.kind)) {
    seed.hit.push(enemy.id);
    events.push({ type: "seed-pierce", x: seed.x, y: seed.y });
    return [seed];
  }
  // The kind of a small stone of the fan works as at the first step.
  const step = seed.side === true ? 1 : state.player.coreStep;
  switch (seed.kind) {
    case "piercer":
      // A boss stops the stone (the user, 2026-12-23): it does not hit what is behind the boss, or a second part of it.
      if (seed.pierce <= 0 || hurtsBoss(enemy.kind)) return [];
      seed.pierce -= 1;
      seed.damage *= ofStep(SEED_SHOOTER.pierceDamage, step);
      seed.hit.push(enemy.id);
      events.push({ type: "seed-pierce", x: seed.x, y: seed.y });
      return [seed];
    case "splitter":
      events.push({ type: "seed-split", x: seed.x, y: seed.y });
      return splintersOf(seed, enemy, step, state.enemies);
    case "stone":
    case "splinter":
      return [];
  }
}

/**
 * A seed of the "Pusteblume" hurts the first enemy that it touches. Then the seed is gone. A seed is soft: the closed
 * wing covers of an earwig and the plates of a beetle take most of it. A seed goes through the web of an orb weaver:
 * the fine fluff slips through the mesh, as the gas does.
 */
export function fluffHits(state: GameState, events: SimEvent[]): void {
  shotHits(
    state,
    state.fluffs,
    {
      radius: () => DANDELION.radius,
      strike: (fluff, enemy) => {
        events.push({ type: "fluff-hit", x: fluff.x, y: fluff.y });
        simOf(enemy.kind).push?.(enemy, fluff, onThing(state, fluff.damage), events);
        return damageOf(enemy, "fluff", fluff.damage);
      },
      caught: (fluff) =>
        catchInSkin(state, { ...fluff, radius: DANDELION.radius }, events) ||
        catchInDrift(state, { ...fluff, radius: DANDELION.radius }, events) ||
        catchInFoam(state, { ...fluff, radius: DANDELION.radius }, events) ||
        hitTomato(state, { ...fluff, radius: DANDELION.radius }, events) ||
        catchInPetal(state, { ...fluff, radius: DANDELION.radius }, events) ||
        catchInGlue(state, { ...fluff, radius: DANDELION.radius }, events) ||
        cutWeaverWeb(state, { ...fluff, radius: DANDELION.radius }, events) ||
        catchInDrillHole(state, fluff, events),
    },
    events,
  );
}

/** The beam of the "Brennglas" ends a little over the top of the field. */
const BEAM_TOP = FIELD.height / 2 + 40;

/**
 * The beam of the "Brennglas" in this tick. It goes straight up from the lens and stops at the first enemy whose
 * body touches its line. It burns this enemy some times per second. While it stays on the same enemy, the focus
 * grows and the beam burns more. A new target starts with no focus. The closed wing covers of an earwig take most
 * of the heat, as they take most of the force of a stone. The beam also stops at a web of an orb weaver and burns
 * through its threads: the focus works there too. A hole lets the beam through.
 */
export function beamHits(state: GameState, events: SimEvent[]): void {
  const { player } = state;
  if (!player.gauges.lens.active || state.over === "lost") {
    state.beam = null;
    return;
  }
  const lens = lensOf(player.level);
  const fromY = player.y + MUZZLE_Y;
  let index = -1;
  let toY = BEAM_TOP;
  state.enemies.forEach((enemy, candidate) => {
    const radius = targetRadiusOf(enemy);
    const inLine = Math.abs(enemy.x - player.x) < radius + lens.halfWidth;
    // The beam stops at the near edge of the body.
    const hitY = enemy.y - radius * 0.6;
    if (!isReachable(enemy) || !inLine || enemy.y + radius < fromY || hitY >= toY) return;
    index = candidate;
    toY = Math.max(hitY, fromY);
  });
  // A web nearer than the enemy stops the beam. A falling leaf nearer than both stops it too.
  const silk = webInBeam(state, player.x, fromY);
  const nearWeb = silk !== null && silk.y < toY ? silk : null;
  if (nearWeb !== null) toY = nearWeb.y;
  const nearLeaf = leafInBeam(state, player.x, lens.halfWidth, fromY);
  const leaf = nearLeaf !== null && nearLeaf.y < toY ? nearLeaf : null;
  if (leaf !== null) toY = leaf.y;
  burnSkins(state, { x: player.x, fromY, toY, halfWidth: lens.halfWidth }, events);
  const web = leaf === null ? nearWeb : null;
  const enemy = web === null && leaf === null ? state.enemies[index] : undefined;
  // A mirror shell (a rose chafer) stops the beam, but the beam glances off: no focus, no burn.
  const mirror = enemy !== undefined && simOf(enemy.kind).mirrorsBeam;
  const last = state.beam;
  const target = enemy?.id ?? null;
  const webCell = web === null ? null : { web: web.web.id, cell: web.cell };
  const same =
    last !== null &&
    last.target === target &&
    last.webCell?.web === webCell?.web &&
    last.webCell?.cell === webCell?.cell;
  const focus =
    (target === null && webCell === null) || !same || mirror
      ? 0
      : Math.min(last.focus + TICK_SECONDS / lens.focusSeconds, 1);
  const burnTicks = same ? last.burnTicks - 1 : 0;
  state.beam = {
    x: player.x,
    fromY,
    toY,
    halfWidth: lens.halfWidth,
    target,
    webCell,
    focus,
    burnTicks,
    mirror,
  };
  if ((enemy === undefined && web === null && leaf === null) || mirror || burnTicks > 0) return;

  state.beam.burnTicks = Math.round(TICKS_PER_SECOND / BURNING_GLASS.burnsPerSecond);
  const share = BURNING_GLASS.coolShare + (1 - BURNING_GLASS.coolShare) * focus;
  // In the rush of sugar, the glass burns hotter.
  const rush = isRushing(player) ? DROPS.rushFactor : 1;
  const burn = (lens.damage * share * rush) / BURNING_GLASS.burnsPerSecond;
  if (web !== null) {
    // Silk burns well.
    tearCell(web.web, web.cell, burn * WEAVER.beamBurn, { x: player.x, y: toY }, events);
    return;
  }
  if (leaf !== null) {
    burnLeaf(state, leaf.leaf, burn, events);
    return;
  }
  if (enemy === undefined) return;
  simOf(enemy.kind).push?.(enemy, { x: player.x, y: toY }, burn, events);
  if (hurt(state, enemy, damageOf(enemy, "beam", burn), events)) state.enemies.splice(index, 1);
}

/**
 * The bursts of the caterpillars. A caterpillar whose fuse is over bursts now (`fuseOver` and `onDeath` of its kind:
 * a caterpillar makes a burst, a caterpillar of the peacock butterfly shoots its spines). It drops nothing, because
 * no weapon killed it. Each burst hurts all enemies near it. A caterpillar in a burst starts a short fuse: a chain of
 * bursts, one after the other.
 */
export function blastHits(state: GameState, events: SimEvent[]): void {
  let kept = 0;
  for (const enemy of state.enemies) {
    const sim = simOf(enemy.kind);
    if (sim.fuseOver?.(enemy) === true) {
      events.push({ type: "enemy-died", id: enemy.id, kind: enemy.kind, x: enemy.x, y: enemy.y });
      sim.onDeath?.(state, enemy);
      continue;
    }
    state.enemies[kept] = enemy;
    kept += 1;
  }
  state.enemies.length = kept;

  for (const blast of state.blasts) {
    events.push({ type: "blast", x: blast.x, y: blast.y });
    let near = 0;
    for (const enemy of state.enemies) {
      // A burst also hurts an earwig with closed armor: the player can use it against the armor.
      const inBlast =
        isReachable(enemy) &&
        touch(blast.x, blast.y, enemy.x, enemy.y, CATERPILLAR.blastRadius + targetRadiusOf(enemy));
      const lightFuse = simOf(enemy.kind).lightFuse;
      if (inBlast && lightFuse !== null) {
        lightFuse(enemy);
      } else if (inBlast && hurt(state, enemy, CATERPILLAR.blastDamage, events)) {
        continue;
      }
      state.enemies[near] = enemy;
      near += 1;
    }
    state.enemies.length = near;
  }
}

/**
 * A level with waves gives all its pollen: the grains that no enemy could drop fall at its end from the middle (for
 * example when the last enemy burst by itself). In a hazard level, pollen that Seven did not shoot is lost.
 */
function dropRest(state: GameState): void {
  if (state.round.budget === null || hazardOf(state) !== null) return;
  dropClumps(state, 0, FIELD.height * 0.15, openGrains(state));
}

/** True for an enemy that does not hold the end of a wave: a cockroach without its head, or a spiderling out of a cocoon. */
const isBeaten = (enemy: Enemy): boolean => isHeadless(enemy) || isCocoonSpiderling(enemy);

/**
 * True for an enemy that holds the end of its wave. The spiderlings out of a cocoon of the cave flee when they are alone. A
 * ball without its beetles rolls out by itself: it does not hold the end of the level of the ball rollers. The bottles on the
 * table are no enemies. A cockroach without its head is beaten: it falls over soon.
 */
const isFighting = (enemy: Enemy): boolean =>
  enemy.kind !== "rollball" && enemy.kind !== "bottle" && !isBeaten(enemy);

/**
 * The last enemy of a wave is dead: the next wave of the round comes after a pause (see `nextWave()` in `round.ts`).
 * Enemies of the kinds that stay (`round.staying`) do not hold the next wave. After the last wave, the game is won.
 */
export function checkWon(state: GameState, events: SimEvent[]): void {
  const { round } = state;
  const holding =
    round.next.length > 0
      ? state.enemies.filter((enemy) => !round.staying.includes(enemy.kind))
      : state.enemies;
  if (holding.some(isFighting) || state.over !== null || round.breakTicks > 0) return;
  // A lesson waits for its steps: its waves come after them.
  if (isLessonRunning(state)) return;
  // A hazard level ends in its own way.
  if (hazardOf(state)?.running(state) === true) return;
  if (round.next.length > 0) {
    round.breakTicks = ticksOf(
      state.enemies.some((enemy) => !isBeaten(enemy)) ? STAYING_BREAK_SECONDS : WAVE_BREAK_SECONDS,
    );
    events.push({ type: "wave-done", number: round.number });
    return;
  }
  dropRest(state);
  state.over = "won";
  events.push({ type: "wave-cleared" });
}

/**
 * True in the pause after a wave when all its enemies are beaten: nothing hurts Seven then (the user, 2026-12-26), for example
 * a shot that still flies. After the last wave or the boss, the game is over (`over`), and nothing hurts him either. While an
 * enemy stays for the next wave (`round.staying`), the fight goes on.
 */
function isWaveBeaten(state: GameState): boolean {
  return state.round.breakTicks > 0 && !state.enemies.some(isFighting);
}

/**
 * A drop or the body of an enemy (for example the sting of a mosquito) hurts Seven: he loses one spot.
 * A burst costs him more spots. Too long a time in the stink clouds costs one spot. Without spots, the game is lost.
 */
export function playerHits(state: GameState, events: SimEvent[]): void {
  const { player } = state;
  if (state.over !== null) return;
  if (player.safeTicks > 0) {
    player.safeTicks -= 1;
    return;
  }
  if (player.immortal) return;
  if (isWaveBeaten(state)) {
    player.stink = 0;
    return;
  }
  // The shield of dew: no hit hurts Seven. A drop of an enemy that touches it bursts on it.
  if (isShielded(player)) {
    state.drops = state.drops.filter(
      (candidate) =>
        !touch(candidate.x, candidate.y, player.x, player.y, candidate.radius + PLAYER_HIT_RADIUS),
    );
    player.stink = 0;
    return;
  }

  const drop = state.drops.findIndex((candidate) =>
    touch(candidate.x, candidate.y, player.x, player.y, candidate.radius + PLAYER_HIT_RADIUS),
  );
  // A wrapped enemy cannot attack: its body in the silk does not hurt.
  const bodies = state.enemies.filter(
    (enemy) =>
      enemy.state !== "waiting" &&
      !isWrapped(state, enemy) &&
      !isUnderWater(enemy) &&
      !isFleeingReel(state, enemy) &&
      simOf(enemy.kind).harmless?.(enemy) !== true &&
      (touch(
        enemy.x,
        enemy.y,
        player.x,
        player.y,
        bodyRadiusOf(enemy) * BODY_PART + PLAYER_HIT_RADIUS,
      ) ||
        (simOf(enemy.kind).moreBodies?.(enemy) ?? []).some((part) =>
          touch(part.x, part.y, player.x, player.y, part.radius * BODY_PART + PLAYER_HIT_RADIUS),
        )),
  );
  const blast = state.blasts.some((candidate) =>
    touch(
      candidate.x,
      candidate.y,
      player.x,
      player.y,
      CATERPILLAR.blastRadius + PLAYER_HIT_RADIUS,
    ),
  );
  const stink = stinkHurts(state);
  const jet = floodHurts(state);
  // The stag beetle: a wave in the year rings, or his antlers that snap shut.
  const antlers = ringsHurt(state) || snapHurts(state);
  // The giant centipede: its claws clash in its ring, or it bursts out of the leaves.
  const claws = centipedeStrikes(state);
  // The Lord of the Flies: his belly flop lands, or one of his blobs of cream bursts.
  const belly = flylordStrikes(state);
  // The wasp queen: a cell of her board bursts under Seven.
  const cells = cellsHurt(state);
  // The water striders: a spout where two rings cross, or the wave of the last one.
  const spout = striderWaterHurts(state);
  // The cellar spiders: a loop of silk that closes around him, or the rope near the floor.
  const silk = silkHurts(state);
  // The volleyball of the potato beetles: a smashed tomato.
  const tomato = tomatoHurts(state);
  // The dust behind a line of meal moths.
  const dust = dustHurts(state);
  // The giant mosquito: a stab of her needle, a ring of her whine or one of her legs.
  const needle = mosquitoStrikes(state);
  // The Deathwatch: a ring of shock of its clock.
  const strikes = strikesHurt(state);
  // The Iron Woodlouse: a brick of the vault, or the burning track of its wheel.
  const iron = ironStrikes(state);
  // The Cockroach King: his antenna, his bones and potatoes, or the steam of his pipes.
  const whip = roachKingStrikes(state);
  // The Diva: a ring of her aria or her high note, or a ring of her chorus.
  const aria = divaStrikes(state) || divaChoirStrikes(state);
  // The Great Weaver: a thread of her web that strikes, or a pulse of a ring.
  const harp = greatWeaverStrikes(state);
  const bosses =
    antlers || claws || belly || cells || needle || strikes || iron || whip || aria || harp;
  // The hazard levels: the fly swatter, the tongue of the frog, the lightning between the cattails, and the last
  // water pearl that burst.
  const hazard =
    swatterHurts(state) || tongueHurts(state) || stormHurts(state) || pearlHurts(state);
  // An open mousetrap or the paw of the mouse, and the dark when no candle burns.
  const cellar = trapsHurt(state) || candlesHurt(state);
  // A flytrap that bites: Seven flew over it, or it is a hungry one of "Feeding Time".
  const plants = flytrapsHurt(state);
  // A fast sail of the pinwheel.
  const wheel = pinwheelHurts(state);
  // A burning spot of the sun, or a bale of straw.
  const greenhouse = greenhouseHurts(state) || plants || wheel || balesHurt(state);
  // The song of the cicadas: the line of a ring touches him.
  const cicadaSong = cicadaSongHurts(state);
  // The spiders of the cave: the whip of a whip spider, or a sticky ribbon of a spitting spider.
  const spinners = whipHurts(state) || glueHurts(state);
  // The reel, a thrown head, the wiper or the hot smoke of the harvester.
  const harvester = harvesterHurts(state);
  // The hazard levels of the cave: a dripstone that falls.
  const cave = caveHurts(state);
  // A leg that a crane fly threw off.
  const shedLeg = shedLegsHurt(state, PLAYER_HIT_RADIUS);
  // A nut that falls or rolls on him, or the giant husk.
  const chestnuts = chestnutsHurt(state);
  // The fast tail of the kite.
  const kite = kiteHurts(state);
  // The cold: Seven was over the ice for too long.
  const frost = frostHurts(state);
  const others =
    cicadaSong ||
    spinners ||
    shedLeg ||
    frost ||
    kite ||
    chestnuts ||
    harvester ||
    cave ||
    blast ||
    stink ||
    jet ||
    spout ||
    silk ||
    tomato ||
    dust ||
    bosses ||
    hazard ||
    cellar ||
    greenhouse;
  if (drop === -1 && bodies.length === 0 && !others) return;

  const hitBy = state.drops[drop];
  // The drop that hit Seven is gone.
  if (drop !== -1) state.drops.splice(drop, 1);
  makeSafe(player);
  player.stink = 0;
  // The nettle (a talisman) stings back at each hit, also at one that the acorn cap takes.
  player.nettleStings = player.talismans.includes("nettle");
  // The acorn cap (a talisman) takes the first hit of the level, and flies off: Seven loses nothing.
  if (player.acorn) {
    player.acorn = false;
    events.push({ type: "acorn-broken", x: player.x, y: player.y });
    return;
  }
  needleStole(state, hitBy);
  // The raindrop of the tutorial takes a spot on purpose, before the bubble with a spot.
  const taught = splashFalls(state);
  // A hit costs only spots. The fire power stays: the user does not want to lose a level.
  // A burst or the sting of some kinds (the hornet) costs more spots.
  // When several enemies touch him, the most costly sting counts.
  const sting = Math.max(1, ...bodies.map((body) => simOf(body.kind).stingSpots ?? 1));
  player.spots = Math.max(player.spots - (blast ? CATERPILLAR.blastSpots : sting), 0);
  events.push(taught ? { type: "player-hit", taught } : { type: "player-hit" });
  if (player.spots <= 0 && !savedByScarab(state, events)) {
    state.over = "lost";
    player.gauges.spray.active = false;
    events.push({ type: "player-died" });
  }
}
