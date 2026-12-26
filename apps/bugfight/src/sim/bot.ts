import { lessonHint } from "./lesson.ts";
import { bodyOf, MORTAR, STINK } from "../content/enemies.ts";
import { CHESTNUT_ROCKET, SEED_SHOOTER, type WeaponName } from "../content/weapons.ts";
import { isArmored } from "./earwigs.ts";
import { botIgnores, botKeepOf, lineOf, simOf } from "./enemy-kinds.ts";
import { FIELD, SIDE_FIELD, TICK_SECONDS } from "./field.ts";
import type { Input } from "./input.ts";
import { dodgeWasps, leaveSwarm } from "./bot-wasps.ts";
import { fightCentipede } from "./bot-centipede.ts";
import { dodgeSwarms } from "./bot-flies.ts";
import { dancerZones } from "./bot-dancers.ts";
import { lightfolkZones } from "./bot-lightfolk.ts";
import { dodgeWave, swimmerZones } from "./bot-swimmers.ts";
import { fightCaddis } from "./bot-caddis.ts";
import { fightDeathwatch } from "./bot-deathwatch.ts";
import { dodgeRope, loopZones } from "./bot-longlegs.ts";
import { fightPests, pestZones } from "./bot-pests.ts";
import { isSinging, throughSongs } from "./bot-hunters.ts";
import { fightHoppers } from "./bot-hoppers.ts";
import { fightCaveJumpers } from "./bot-cave-jumpers.ts";
import { fightIvyGuests, huskToShoot } from "./bot-ivy-guests.ts";
import { fightAutumnFliers } from "./bot-autumn-fliers.ts";
import { fightHarvestman } from "./bot-harvestman.ts";
import { fightDragonfly } from "./bot-dragonfly.ts";
import { createTriggerRest } from "./bot-trigger.ts";
import { fightWalkingLeaf } from "./bot-walkingleaf.ts";
import { fightAtlasMoth } from "./bot-atlasmoth.ts";
import { fightCount } from "./bot-count.ts";
import { fightBlackBiker } from "./bot-blackbiker.ts";
import { fightWatchman } from "./bot-watchman.ts";
import { fightFogCrow } from "./bot-fogcrow.ts";
import { fightDiva } from "./bot-diva.ts";
import { fightDrillmaster } from "./bot-drillmaster.ts";
import { fightFlylord } from "./bot-flylord.ts";
import { fightRoachKing } from "./bot-roachking.ts";
import { fightStag } from "./bot-stag.ts";
import { createBottlePilot } from "./bot-bottles.ts";
import { fightCellar } from "./bot-cellar.ts";
import { isUnderHead, outOfBites, trapToShoot, trapToWait } from "./bot-flytraps.ts";
import { fightAutumn } from "./bot-autumn.ts";
import { fightBales } from "./bot-bales.ts";
import { fightCave } from "./bot-cave.ts";
import { fightGreenhouse } from "./bot-greenhouse.ts";
import { headToShoot } from "./bot-seedheads.ts";
import { cocoonToShoot, isUnderCocoon } from "./bot-hanging-cocoons.ts";
import { dodgeSpinners } from "./bot-spinners.ts";
import { pinwheelDrive, underSails } from "./bot-pinwheel.ts";
import { fightHarvester } from "./bot-harvester.ts";
import { fightWeather } from "./bot-weather.ts";
import { fightSwatter, kernelToShoot, meetX } from "./bot-swatter.ts";
import { playPearl } from "./bot-pearl.ts";
import { clearCoal } from "./bot-coal.ts";
import { fightWaspQueen } from "./bot-waspqueen.ts";
import { BOT_SPEED, cheapest, placesAround } from "./bot-places.ts";
import { createIronPilot } from "./bot-ironwoodlouse.ts";
import { createGreenKnightPilot } from "./bot-greenknight.ts";
import { createGreatWeaverPilot } from "./bot-greatweaver.ts";
import { createMantisPilot } from "./bot-mantis.ts";
import { createThornKingPilot } from "./bot-thornking.ts";
import { createMosquitoPilot } from "./bot-giantmosquito.ts";
import type { Drop, Enemy, GameState } from "./state.ts";
import { groupOf } from "../content/waves.ts";
import { isOneOf } from "@pocket-apps/core/one-of";
import { LOW_WAYS } from "./formations.ts";
import { FLOOD } from "../content/flood.ts";
import { EGG_THIEVES } from "../content/egg-thieves.ts";
import { eggsOf } from "./egg-thieves.ts";
import { floodJets } from "./flood.ts";
import { harmDistanceOf } from "./stink.ts";
import { blastOf, magazineOfPlayer } from "./upgrades.ts";
import { isBiting, isWebSpider } from "./weavers.ts";

/** The bot flies at this height with the "Kernspucker". Its stones reach each row from here. */
const HEIGHT = -140;
/** Its height in a level from the side: nearer to the enemies than its own edge, but with time to get out of the way. */
const SIDE_HEIGHT = SIDE_FIELD.bottom + 480;
/** It guards the eggs of the ladybugs at this height: under the thieves with an egg, and near the leaves. */
const EGG_HEIGHT = -270;
/** The bot never goes nearer to the bottom edge than this when it goes down out of the way of an enemy. */
const LOWEST = 50;
/** With the gas, the bot flies this far under the lowest enemy of its column: the gas has a short reach. */
const GAS_DISTANCE = 230;
/** Two enemies are in the same column if their x places differ by less than this. */
const COLUMN_WIDTH = 60;
/** The bot gets out of the way of a mosquito whose path passes nearer than this. */
const DODGE_DISTANCE = 90;
/** The bot moves this far to the side of the path of a mosquito, or away from a caterpillar that swells. */
const DODGE_STEP = 150;
/**
 * The path of a big body that comes in a straight line is this much wider than its body: the queen of the ants has
 * her seat and her carriers around her body.
 */
const BIG_PATH_MARGIN = 110;
/** A body with a radius over this is big: its path gets `BIG_PATH_MARGIN`. */
const BIG_BODY = 60;
/** The bot moves this far past the edge of the wide path of a big body. */
const BIG_PATH_STEP = 60;
/** The bot keeps this distance to the area of a stink cloud, and to the place where a stink bomb bursts. */
const STINK_MARGIN = 45;
/** In the stink, the bot looks for a way out in this many directions. */
const DIRECTIONS = 16;
/** The bot keeps this far to the side of the place where a weaver bites. */
const BITE_KEEP = 110;
/** In the stink, the bot keeps this far from the edges of the field, and this far from the body of an enemy. */
const EDGE_KEEP = 70;
const BODY_KEEP = 100;
/** The bot fires a chestnut rocket at a group of at least this many enemies, and then waits this time. */
const ROCKET_GROUP = 5;
const ROCKET_PAUSE_SECONDS = 6;
/** The bot shoots a ripe sunflower head when its fan would hit this many enemies. */
const FAN_CATCH = 4;
/** The bot opens a cocoon with a firefly when at least this many enemies are in the field. */
const COCOON_CROWD = 4;
/** The bot shoots a flytrap with this many enemies in its jaws, and in "Feeding Time" with this many. */
const TRAP_PREY = 2;
const FEED_PREY = 3;

/**
 * The weapon for a target. The kind of the target chooses (see `botWeapon` in `enemy-kinds.ts`): for example the gas
 * against the armor of an earwig, or the primary weapon against a beetle. Else the bot keeps its own weapon (the weapon
 * at the start).
 */
function weaponFor(target: Enemy | undefined, own: WeaponName, primary: WeaponName): WeaponName {
  if (target === undefined) return own;
  const choice = simOf(target.kind).botWeapon(target);
  switch (choice) {
    case "own":
      return own;
    case "primary":
      return primary;
    case "spray":
      return "spray";
    case "notLens":
      return own === "lens" ? "spray" : own;
  }
}

/**
 * A simple written player. The tests use it to check that a wave is possible,
 * and the address `?bot` lets it play in the browser.
 * It flies under the nearest enemy, sprays in bursts, and moves away from drops, from the path of a mosquito or
 * a beetle, from a caterpillar that swells, from the line of an earwig and from the stink clouds. It gets away from the
 * wasps (see `bot-wasps.ts`) and from the bite of an orb weaver. It changes the weapon for some kinds of enemies (see
 * `weaponFor()`). While an orb weaver lives, it is the target: the bot shoots a hole into the web under it.
 * With `rockets`, it fires its special weapon at a close group of enemies: a chestnut rocket, a handful of snowberries or
 * the pods of the touch-me-not. Without it, it never uses the special weapon: the play tests of each wave stay the same.
 */
export function createBot({ rockets = false }: { rockets?: boolean } = {}): (
  state: GameState,
) => Input {
  /** True while the bot waits for the tank. */
  let resting = false;
  /** The weapon at the start. The bot changes it only for some kinds of enemies (see `weaponFor()`). */
  let own: WeaponName | null = null;
  /** The ticks until the bot can fire the next rocket. */
  let rocketTicks = 0;
  const restsForDrawn = createTriggerRest();
  const throughBottles = createBottlePilot();
  const aroundMosquito = createMosquitoPilot();
  const aroundIron = createIronPilot();
  const aroundMantis = createMantisPilot();
  const aroundKnight = createGreenKnightPilot();
  const aroundWeaver = createGreatWeaverPilot();
  const aroundThorns = createThornKingPilot();
  return (state) => {
    const { player } = state;
    own ??= player.weapon;
    rocketTicks = Math.max(rocketTicks - 1, 0);
    const rocket =
      rockets &&
      rocketTicks === 0 &&
      player.special !== "silk" &&
      player.charges > 0 &&
      groupAhead(state) >= ROCKET_GROUP;
    if (rocket) rocketTicks = Math.round(ROCKET_PAUSE_SECONDS / TICK_SECONDS);
    if (player.gauges.spray.pressure < 0.12) resting = true;
    if (player.gauges.spray.pressure > 0.7) resting = false;

    // Some enemies are no target at times, for example an earwig that sweeps across the field: the bot only gets out
    // of their way (`botIgnores` in `enemy-kinds.ts`).
    const all = state.enemies.filter(
      (enemy) => enemy.state !== "waiting" && !botIgnores(enemy, state.field),
    );
    // The spiders in their webs first: their webs protect the others. The bot does not follow a spider that bites.
    const spiders = all.filter((enemy) => isWebSpider(enemy) && !isBiting(enemy));
    // A thief with an egg comes before the others.
    const robbers = all.filter((enemy) => enemy.kind === "thief" && enemy.state === "carrying");
    // A female of the fireflies is open only for a short time: she comes first then.
    const callers = all.filter((enemy) => enemy.kind === "glowworm");
    const balls = ballToPush(state, all);
    const kernels = kernelToShoot(state);
    // A cicada that sings comes first: hits stop its song.
    const singers = all.filter(isSinging);
    const targets =
      [spiders, robbers, callers, balls, kernels, singers].find((some) => some.length > 0) ?? all;
    // It guards the eggs of the ladybugs from a lower place.
    const height = eggsOf(state).length > 0 ? EGG_HEIGHT : usualHeight(state);
    let wantX = player.x;
    let wantY = height;
    let nearest = Infinity;
    let target: Enemy | undefined;
    for (const enemy of targets) {
      const x =
        enemy.kind === "kernel" ? meetX(enemy, player.y, SEED_SHOOTER.speed) : aimXOf(state, enemy);
      const distance = Math.abs(x - player.x);
      if (distance < nearest) {
        nearest = distance;
        wantX = x;
        target = enemy;
      }
      // An enemy on its way in comes near: go down, out of its way.
      if (Math.hypot(enemy.x - player.x, enemy.y - player.y) < 110)
        wantY = Math.max(height - 200, state.field.bottom + LOWEST);
    }
    const hint = lessonHint(state);
    // A lesson asks for the gas: the bot takes it. Without the gas (the campaign), it keeps its primary weapon.
    const wanted =
      hint === "gas" || hint === "spray" ? "spray" : weaponFor(target, own, player.primary);
    const weapon = wanted === "spray" && !player.hasGas ? player.primary : wanted;
    // A flytrap of the greenhouse with enemies in its jaws: under its head, and fire (`bot-flytraps.ts`).
    const trap = trapToShoot(state, state.wave.feeding === undefined ? TRAP_PREY : FEED_PREY);
    // In "Feeding Time", it waits under the trap nearest to the swarm, and holds its fire.
    const wait = trap === null ? trapToWait(state) : null;
    if (trap !== null) wantX = trap.x;
    else if (wait !== null) wantX = wait.x;
    // A ripe sunflower head whose fan of seeds would hit several enemies: under it, and fire (`bot-seedheads.ts`).
    const head = trap === null ? headToShoot(state, FAN_CATCH) : null;
    if (head !== null) wantX = head.x;
    // A cocoon of the cave with a firefly, when a crowd is in the field: under it, and fire (`bot-hanging-cocoons.ts`).
    const cocoon = trap === null && head === null ? cocoonToShoot(state, COCOON_CROWD) : null;
    if (cocoon !== null) wantX = cocoon.x;
    // A chestnut husk near a crowd: under it, and fire until it opens (`bot-ivy-guests.ts`).
    const husk = huskToShoot(state);
    if (husk !== null) wantX = husk.x;
    // The pinwheel: under the side of the sails that makes it faster (`bot-pinwheel.ts`).
    const drive = pinwheelDrive(state);
    if (drive !== null) ({ x: wantX, y: wantY } = drive);
    // In the bottle run, it fires all the time: the glasses in the way break.
    const aimed =
      (nearest < 50 && wait === null) ||
      state.wave.bottles !== undefined ||
      drive !== null ||
      (head !== null && isUnderHead(state, head)) ||
      (cocoon !== null && isUnderCocoon(state, cocoon)) ||
      (husk !== null && isUnderHead(state, husk)) ||
      (trap !== null && isUnderHead(state, trap));
    const targetX = wantX;
    if (weapon === "spray" && wantY === height) {
      const column = targets.filter((enemy) => Math.abs(enemy.x - wantX) < COLUMN_WIDTH);
      const lowest = Math.min(...column.map((enemy) => enemy.y));
      if (Number.isFinite(lowest)) wantY = lowest - GAS_DISTANCE;
    }

    // An egg on the ground, or the eggs that the bot brings home: it flies there, and it still fires at what is over it.
    const errand = eggErrand(state, robbers.length > 0);
    if (errand !== null) ({ x: wantX, y: wantY } = errand);

    // A drop that flies at the bot: go to the side of its path. A drop of an ant falls straight down: then the
    // bot only moves to the left or the right.
    for (const drop of state.drops) {
      const speed = Math.hypot(drop.speedX, drop.speedY);
      if (speed === 0) continue;
      const along = { x: drop.speedX / speed, y: drop.speedY / speed };
      const dx = player.x - drop.x;
      const dy = player.y - drop.y;
      const ahead = dx * along.x + dy * along.y;
      const across = dx * along.y - dy * along.x;
      if (ahead > -20 && ahead < 240 && Math.abs(across) < 50) {
        // The bot goes to its own side of the path. Right on the path, it goes to the right.
        const side = across > 0 ? 1 : -1;
        // The point of the path that is nearest to the bot, and from there 95 units to the side.
        const nearX = drop.x + along.x * ahead;
        const nearY = drop.y + along.y * ahead;
        wantX = nearX + along.y * side * 95;
        if (along.x !== 0) wantY = nearY - along.x * side * 95;
        // A drop that falls straight down: if another drop falls at that point, the bot goes to the other side, or
        // farther. (With many spitting ants, it went from one drop into the next.)
        else wantX = freeOfDrops(state, nearX, along.y * side) ?? wantX;
      }
    }

    // An enemy that blinks or attacks in a straight line (`inLine` in `enemy-kinds.ts`): go to the side of its path.
    // The nearest one on its path comes first. A big body (a boss that rams) has a wide path.
    let nearestAhead = Infinity;
    for (const enemy of state.enemies) {
      const line = lineOf(enemy);
      if (line === null) continue;
      const radius = bodyOf(enemy.kind).radius;
      const wide = radius > BIG_BODY ? radius + BIG_PATH_MARGIN : DODGE_DISTANCE;
      // The seat and the carriers of a big body are behind its middle too: the bot stays out of its path until they
      // passed it.
      const behind = radius > BIG_BODY ? wide : 0;
      const dx = player.x - line.x;
      const dy = player.y - line.y;
      const ahead = dx * line.aimX + dy * line.aimY;
      const across = dy * line.aimX - dx * line.aimY;
      if (ahead > -behind && ahead < nearestAhead && Math.abs(across) < wide) {
        nearestAhead = ahead;
        const away = across >= 0 ? 1 : -1;
        const step = Math.max(DODGE_STEP, wide + BIG_PATH_STEP);
        wantX = player.x - line.aimY * away * step;
        wantY = player.y + line.aimX * away * step;
      }
    }

    // The wasps: the bot keeps away from the swarm and the nest, and gets away from each wasp that hunts it.
    const fromSwarm = leaveSwarm(state, DODGE_STEP);
    if (fromSwarm !== undefined) ({ x: wantX, y: wantY } = fromSwarm);
    const fromWasps = dodgeWasps(state, { x: wantX, y: wantY }, DODGE_STEP);
    if (fromWasps !== undefined) ({ x: wantX, y: wantY } = fromWasps);

    // An enemy that the bot must keep away from now, for example a caterpillar that swells (`botKeep` in
    // `enemy-kinds.ts`): straight away from it.
    for (const enemy of state.enemies) {
      const keep = botKeepOf(enemy);
      if (keep === null) continue;
      const dx = player.x - enemy.x;
      const dy = player.y - enemy.y;
      const distance = Math.hypot(dx, dy);
      if (distance < keep) {
        const away = distance < 1 ? { x: 1, y: 0 } : { x: dx / distance, y: dy / distance };
        wantX = player.x + away.x * DODGE_STEP;
        wantY = player.y + away.y * DODGE_STEP;
      }
    }

    // The fruit flies: out of the arrow, the ring and the wave.
    const fromSwarms = dodgeSwarms(state, { x: wantX, y: wantY });
    if (fromSwarms !== undefined) ({ x: wantX, y: wantY } = fromSwarms);

    // The last water strider: into the gap of its wave.
    const throughWave = dodgeWave(state);
    if (throughWave !== undefined) ({ x: wantX, y: wantY } = throughWave);

    // The cellar spiders: through under their rope.
    const underRope = dodgeRope(state, { x: wantX, y: wantY });
    if (underRope !== undefined) ({ x: wantX, y: wantY } = underRope);

    // The stag beetle: out of the reach of his antlers, through the gaps of his waves, low under him.
    const fromStag = fightStag(state, { x: wantX, y: wantY });
    if (fromStag !== undefined) ({ x: wantX, y: wantY } = fromStag);

    // The wasp queen: the safest place, a hole in her wall of paper, and no shot at her parry.
    const fromWaspQueen = fightWaspQueen(state, {
      x: targetX,
      y: height,
    });
    if (fromWaspQueen !== undefined) ({ x: wantX, y: wantY } = fromWaspQueen);

    // The giant mosquito: off the marks of her needle, through the gaps of her whine, under the one with a mirror image.
    const fromMosquito = aroundMosquito(state, { x: targetX, y: height });
    if (fromMosquito !== undefined) ({ x: wantX, y: wantY } = fromMosquito);

    // The Iron Woodlouse: off the ways of its ball, its discs and its bricks, under the plate that it can hurt best.
    const fromIron = aroundIron(state);
    if (fromIron !== undefined) ({ x: wantX, y: wantY } = fromIron);

    // The praying mantis: out of the lane of her strike, off her body and her nymphs, under her in her weak moments.
    const fromMantis = aroundMantis(state);
    if (fromMantis !== undefined) ({ x: wantX, y: wantY } = fromMantis);

    // The Green Knight: out of his lane, his shadow and the arc of his sword, through the gates of his fences.
    const fromKnight = aroundKnight(state);
    if (fromKnight !== undefined) ({ x: wantX, y: wantY } = fromKnight);

    // The Great Weaver: off the threads that she plucked, out of her lane and her shadow, under her when she hangs in a hole.
    const fromWeaver = aroundWeaver(state);
    if (fromWeaver !== undefined) ({ x: wantX, y: wantY } = fromWeaver);
    // The Thorn King: under his nose, off the lane of his ball and his marks, behind the rake.
    const fromThorns = aroundThorns(state);
    if (fromThorns !== undefined) ({ x: wantX, y: wantY } = fromThorns);

    // The giant centipede: out of its ring, off its way and its body, under its head.
    const fromCentipede = fightCentipede(state);
    if (fromCentipede !== undefined) ({ x: wantX, y: wantY } = fromCentipede);

    // The harvestman: off the marks of its feet, out of the band of its sweep, under its body.
    const fromHarvestman = fightHarvestman(state);
    if (fromHarvestman !== undefined) ({ x: wantX, y: wantY } = fromHarvestman);
    // The fly swatter: out of its mark, and before it with the shadow to the flies.
    const fromSwatter = fightSwatter(state);
    if (fromSwatter !== undefined) ({ x: wantX, y: wantY } = fromSwatter);
    // The water pearl: under the pearl that falls first.
    const fromPearl = playPearl(state, BOT_SPEED);
    if (fromPearl !== undefined) ({ x: wantX, y: wantY } = fromPearl);
    // The coal chute: where no lump rolls, under the next one.
    const fromCoal = clearCoal(state, BOT_SPEED);
    if (fromCoal !== undefined) ({ x: wantX, y: wantY } = fromCoal);
    // The Lord of the Flies: out of his marks and off his ways.
    const fromFlylord = fightFlylord(state, { x: wantX, y: wantY });
    if (fromFlylord !== undefined) ({ x: wantX, y: wantY } = fromFlylord);
    // The Cockroach King: off the way of his antenna, his body and his steam, under his head or his belly, and at the switch.
    const fromRoach = fightRoachKing(state);
    if (fromRoach !== undefined) ({ x: wantX, y: wantY } = fromRoach);
    // The Master Builder: under a hole of its house, off its ways and its things.
    const fromCaddis = fightCaddis(state);
    if (fromCaddis !== undefined) ({ x: wantX, y: wantY } = fromCaddis);
    // The Deathwatch: under its head, between the hands of its clock, through the gaps of its strikes, off its pendulum.
    const fromDeathwatch = fightDeathwatch(state);
    if (fromDeathwatch !== undefined) ({ x: wantX, y: wantY } = fromDeathwatch);
    // The Emperor Dragonfly: off the line of its arm, out of the boiling water, off the line of its flight.
    const fromDragonfly = fightDragonfly(state, { x: wantX, y: wantY });
    if (fromDragonfly !== undefined) ({ x: wantX, y: wantY } = fromDragonfly);
    // The Walking Leaf: out of the reach of her landing, off her body, away from her nymphs, through her dry leaves.
    const fromWalkingLeaf = fightWalkingLeaf(state, { x: wantX, y: wantY });
    if (fromWalkingLeaf !== undefined) ({ x: wantX, y: wantY } = fromWalkingLeaf);
    // The Atlas Moth: off the marks of its snake heads, its shadow and its dive, and upwind in its gust.
    const fromAtlasMoth = fightAtlasMoth(state, { x: wantX, y: wantY });
    if (fromAtlasMoth !== undefined) ({ x: wantX, y: wantY } = fromAtlasMoth);
    // The Black Biker: off its roads and its line, out of its spray, behind the post in its ram, off its gang.
    const fromBiker = fightBlackBiker(state, { x: wantX, y: wantY });
    if (fromBiker !== undefined) ({ x: wantX, y: wantY } = fromBiker);
    // The Diva: it looks ahead, and flies through the gaps of her rings.
    const fromDiva = fightDiva(state, { x: wantX, y: wantY });
    if (fromDiva !== undefined) ({ x: wantX, y: wantY } = fromDiva);
    // The Blind Watchman: it makes a crystal ring while he listens, and keeps off his lane and his feelers.
    const fromWatchman = fightWatchman(state, { x: targetX, y: height });
    if (fromWatchman !== undefined) ({ x: wantX, y: wantY } = fromWatchman);
    // The Count: off the place of the echo, his curve, his lunges and the lanes of his family, and under a moth.
    const fromCount = fightCount(state, { x: wantX, y: wantY });
    if (fromCount !== undefined) ({ x: wantX, y: wantY } = fromCount);
    // The Fog Crow: off the marks of her beak and her shade, through her feathers, under her head or a shiny thing.
    const fromCrow = fightFogCrow(state, { x: wantX, y: height });
    if (fromCrow !== undefined) ({ x: wantX, y: wantY } = fromCrow);
    // The Drillmaster: it looks ahead, shoots into his open holes, and flies through the gaps of his trunks.
    const fromDrill = fightDrillmaster(state);
    if (fromDrill !== undefined) ({ x: wantX, y: wantY } = fromDrill);

    // An earwig that crawls along its edge to the bot: go away from the edge, to the field.
    // An earwig that snaps or sweeps: get out of its line, down if there is room. When it passes over the bot,
    // its wings are open, and the stones hit it.
    for (const enemy of state.enemies) {
      if (enemy.kind !== "earwig") continue;
      const onItsStem = Math.abs(player.x - enemy.x) < COLUMN_WIDTH + 20;
      if (enemy.state === "crawling" && onItsStem && Math.abs(player.y - enemy.y) < 250) {
        wantX = enemy.x - enemy.side * DODGE_STEP;
      }
      if (isArmored(enemy)) continue;
      const passed = (player.x - enemy.x) * enemy.aimX < -40;
      // The bot stays out of the line until the earwig passed. Else it flies back into it.
      if (passed || Math.abs(player.y - enemy.y) > DODGE_STEP + 30) continue;
      const roomBelow = enemy.y - DODGE_STEP > -FIELD.height / 2 + 60;
      wantY = enemy.y + (roomBelow ? -DODGE_STEP : DODGE_STEP);
    }

    // An orb weaver that raises its front legs, drops or bites: keep to the side of its target.
    for (const enemy of state.enemies) {
      if (!isBiting(enemy)) continue;
      const bottom = enemy.state === "biting" ? enemy : { x: enemy.targetX, y: enemy.targetY };
      if (Math.abs(player.x - bottom.x) >= BITE_KEEP || Math.abs(player.y - bottom.y) > 150)
        continue;
      // To the side that has more room.
      const side = bottom.x > 0 ? -1 : 1;
      wantX = bottom.x + side * (BITE_KEEP + 40);
      wantY = player.y;
    }

    // A lesson of the tutorial: the bot flies to its flowers and to its pollen, and fires until the magazine is empty.
    const goal = lessonGoal(state);
    if (goal !== null) {
      wantX = goal.x;
      wantY = goal.y;
    }
    const emptying = hint === "empty";

    // The frog and the thunderstorm of the pond: still while the frog looks, off the lines of the lightning.
    const fromWeather = fightWeather(state);
    if (fromWeather !== undefined) ({ x: wantX, y: wantY } = fromWeather);
    // The mousetraps and the candles of the cellar: under the right trap, and under the flames.
    const fromCellar = fightCellar(state);
    if (fromCellar !== undefined) ({ x: wantX, y: wantY } = fromCellar);
    // The pest control and the heat of the greenhouse: under the pests, out of the burning spots, under the drops that come down.
    const fromGreenhouse = fightGreenhouse(state, { x: wantX, y: wantY }, BOT_SPEED);
    if (fromGreenhouse !== undefined) ({ x: wantX, y: wantY } = fromGreenhouse);
    // The harvester: over its reel, off its thrown heads and its parts, under the clods and the fuses.
    const fromHarvester = fightHarvester(state, { x: targetX, y: height }, BOT_SPEED);
    if (fromHarvester !== undefined) ({ x: wantX, y: wantY } = fromHarvester);
    // The rolling bales: out of their lanes, and at the end of the next one.
    const fromBales = fightBales(state, { x: wantX, y: wantY }, BOT_SPEED);
    if (fromBales !== undefined) ({ x: wantX, y: wantY } = fromBales);
    // The hazards of the cave: under the pipe of the organ that sweeps the most enemies, and off the falling dripstones.
    const fromCave = fightCave(state, { x: wantX, y: wantY }, BOT_SPEED);
    if (fromCave !== undefined) ({ x: wantX, y: wantY } = fromCave);

    // The chestnuts, the kite and the frost of the autumn: off all that falls, whips and freezes, under the best target.
    const fromAutumn = fightAutumn(state, { x: targetX, y: height }, BOT_SPEED);
    if (fromAutumn !== undefined) ({ x: wantX, y: wantY } = fromAutumn);

    // The bottle run: along the best way between the things.
    const pilot = throughBottles(state);
    if (pilot !== undefined) ({ x: wantX, y: wantY } = pilot);

    // The fungus gnats: under their rows, out of the lanes of their columns.
    const fromPests = fightPests(state, { x: wantX, y: wantY });
    if (fromPests !== undefined) ({ x: wantX, y: wantY } = fromPests);
    // The cicadas: through the gaps of their rings.
    const fromSongs = throughSongs(state, { x: wantX, y: wantY }, BOT_SPEED);
    if (fromSongs !== undefined) ({ x: wantX, y: wantY } = fromSongs);
    // The whip spiders and the spitting spiders: out of the arcs, off the sticky ribbons.
    const fromSpinners = dodgeSpinners(state, { x: wantX, y: wantY });
    if (fromSpinners !== undefined) ({ x: wantX, y: wantY } = fromSpinners);
    // The locusts and the click beetles: through the lanes of the river, off the lines of the dives and the bodies.
    const fromHoppers = fightHoppers(state, { x: targetX, y: height }, BOT_SPEED);
    if (fromHoppers !== undefined) ({ x: wantX, y: wantY } = fromHoppers);
    // The guests of the cave: out of the arcs and the drops, under a spider that is out of its lid.
    const fromJumpers = fightCaveJumpers(state, { x: targetX, y: height }, BOT_SPEED);
    if (fromJumpers !== undefined) ({ x: wantX, y: wantY } = fromJumpers);
    // The ivy bees and the crane flies: off the way of the ball, the bees and the legs on the floor.
    const fromIvyGuests = fightIvyGuests(state, { x: targetX, y: height }, BOT_SPEED);
    if (fromIvyGuests !== undefined) ({ x: wantX, y: wantY } = fromIvyGuests);
    // The guests of the autumn garden: between the reeling drops, in the gap of a top, away from a star that bursts.
    const fromFliers = fightAutumnFliers(state, { x: targetX, y: height }, BOT_SPEED);
    if (fromFliers !== undefined) ({ x: wantX, y: wantY } = fromFliers);
    // A flytrap that warns: out of its bite.
    if (state.flytraps.length > 0)
      ({ x: wantX, y: wantY } = outOfBites(state, { x: wantX, y: wantY }));

    wantX = outOfRisingLanes(state, wantX);
    const away = awayFromStink(state, wantX, wantY);
    wantX = away.x;
    wantY = outOfJets(state, away.y);
    // The pinwheel: never up into its sails.
    ({ x: wantX, y: wantY } = underSails(state, { x: wantX, y: wantY }));

    const most = BOT_SPEED * TICK_SECONDS;
    const dx = wantX - player.x;
    const dy = wantY - player.y;
    const distance = Math.hypot(dx, dy);
    const part = distance > most ? most / distance : 1;
    // The drawn shot: it lets go until the next big stone is ready (`bot-trigger.ts`).
    const noFire = restsForDrawn(state, magazineOfPlayer("seeds", player).rounds)
      ? false
      : undefined;
    return {
      moveX: dx * part,
      moveY: dy * part,
      fire:
        noFire ??
        fromCellar?.fire ??
        fromGreenhouse?.fire ??
        fromHarvester?.fire ??
        fromBales?.fire ??
        fromCave?.fire ??
        fromAutumn?.fire ??
        fromPearl?.fire ??
        fromCoal?.fire ??
        fromRoach?.fire ??
        fromCaddis?.fire ??
        fromDeathwatch?.fire ??
        fromWaspQueen?.fire ??
        fromIron?.fire ??
        fromMantis?.fire ??
        fromHoppers?.fire ??
        fromJumpers?.fire ??
        fromIvyGuests?.fire ??
        fromFliers?.fire ??
        fromDiva?.fire ??
        fromWatchman?.fire ??
        fromDrill?.fire ??
        fromKnight?.fire ??
        fromWeaver?.fire ??
        fromThorns?.fire ??
        fromCrow?.fire ??
        ((aimed && !resting) || emptying),
      weapon: weapon === player.weapon ? null : weapon === "spray" ? "spray" : "primary",
      // In a lesson, the bot fires its special shot when the group floats at its places.
      special:
        rocket ||
        ((hint === "rocket" || hint === "silk") &&
          state.enemies.length > 0 &&
          state.enemies.every((enemy) => enemy.state === "floating")),
    };
  };
}

/**
 * The place to the side at which the bot shoots at an enemy. In a level from the side, its stones fly far: it aims in front
 * of a member of the lanes, which slides on without a turn.
 */
function aimXOf({ field, wave, player }: GameState, enemy: Enemy): number {
  if (field.view === "front") return enemy.x;
  const group = groupOf(wave, enemy.kind);
  if (group === undefined || !("motion" in group) || group.motion !== "lanes") return enemy.x;
  const speed = (enemy.x - enemy.prevX) / TICK_SECONDS;
  return enemy.x + (speed * Math.max(enemy.y - player.y, 0)) / SEED_SHOOTER.speed;
}

/** The height at which the bot flies when nothing is in its way. */
function usualHeight({ field }: GameState): number {
  return field.view === "side" ? SIDE_HEIGHT : HEIGHT;
}

/**
 * A place beside a drop that falls straight down at `x` where no other drop falls on the bot: first 95 units to the
 * side `side`, then to the other side, then twice as far. `null` if none is free.
 */
function freeOfDrops(state: GameState, x: number, side: number): number | null {
  const { player } = state;
  const falls = (drop: Drop, at: number) =>
    drop.speedX === 0 &&
    drop.speedY < 0 &&
    Math.abs(drop.x - at) < 50 &&
    drop.y - player.y > -20 &&
    drop.y - player.y < 240;
  return (
    [side * 95, -side * 95, side * 190, -side * 190]
      .map((offset) => x + offset)
      .find(
        (at) =>
          Math.abs(at) < state.field.right - EDGE_KEEP &&
          !state.drops.some((drop) => falls(drop, at)),
      ) ?? null
  );
}

/** The place that the bot wants in a lesson, or the heart of an end boss: the nearest one. Else null. */
function lessonGoal(state: GameState): { x: number; y: number } | null {
  const { player } = state;
  const hint = lessonHint(state);
  const places =
    hint === "fly"
      ? (state.lesson?.flowers ?? [])
      : hint === "collect"
        ? state.loot.filter((piece) => piece.kind === "pollen")
        : hint === "catchCharge" ||
            hint === "catchShield" ||
            hint === "catchSpot" ||
            hint === "catchRush" ||
            hint === "heart"
          ? state.loot.filter((piece) => piece.kind === "drop")
          : [];
  let nearest: { x: number; y: number } | null = null;
  for (const place of places) {
    if (
      nearest === null ||
      Math.hypot(place.x - player.x, place.y - player.y) <
        Math.hypot(nearest.x - player.x, nearest.y - player.y)
    )
      nearest = place;
  }
  return nearest;
}

/**
 * The number of enemies that a chestnut rocket would hit now: the rocket bursts at the first enemy over Seven in its
 * reach, and its burst hits the enemies near that one.
 */
function groupAhead(state: GameState): number {
  const { player } = state;
  // An enemy on its way in flies too fast: when the rocket arrives, the group is gone.
  const settled = (enemy: Enemy) => enemy.state !== "waiting" && enemy.state !== "entering";
  let first: Enemy | undefined;
  for (const enemy of state.enemies) {
    if (!settled(enemy) || enemy.y < player.y) continue;
    const inLine = Math.abs(enemy.x - player.x) < CHESTNUT_ROCKET.radius + 20;
    const inReach = enemy.y - player.y < CHESTNUT_ROCKET.reach;
    if (inLine && inReach && (first === undefined || enemy.y < first.y)) first = enemy;
  }
  if (first === undefined) return 0;
  const { x, y } = first;
  return state.enemies.filter(
    (enemy) =>
      settled(enemy) &&
      Math.hypot(enemy.x - x, enemy.y - y) <
        CHESTNUT_ROCKET.blastRadius * blastOf(player, "rocket").size,
  ).length;
}

/** An area that the bot keeps out of: a stink cloud, the place where a stink bomb bursts, or the shadow of a crumb. */
type Zone = { x: number; y: number; keep: number };

/** The stink clouds and the places of the bursts of the stink bombs, each with the distance that the bot keeps. */
function stinkZones(state: GameState): Zone[] {
  const growing = (age: number) => age * TICK_SECONDS < STINK.growSeconds;
  return [
    // The spouts and the leap of the water striders.
    ...swimmerZones(state).map(({ x, y, radius }) => ({ x, y, keep: radius })),
    // The dust of the meal moths, and the lanes of the silverfish.
    ...lightfolkZones(state).map(({ x, y, radius }) => ({ x, y, keep: radius })),
    // The lines of the damselflies after their wheel.
    ...dancerZones(state).map(({ x, y, radius }) => ({ x, y, keep: radius })),
    // The loops of the cellar spiders.
    ...loopZones(state).map(({ x, y, radius }) => ({ x, y, keep: radius })),
    // The pounce of a froghopper, and the smash of the potato beetles.
    ...pestZones(state).map(({ x, y, radius }) => ({ x, y, keep: radius })),
    // A young cloud still grows: the bot keeps away from its full size.
    ...state.clouds.map((cloud) => ({
      x: cloud.x,
      y: cloud.y,
      keep: harmDistanceOf(growing(cloud.age) ? cloud.size : cloud.radius, STINK_MARGIN),
    })),
    ...state.stinkBombs.map((bomb) => ({
      x: bomb.targetX,
      y: bomb.targetY,
      keep: harmDistanceOf(STINK.bomb.radius, STINK_MARGIN),
    })),
    // The ring of a bubble of a mortar beetle: there, it bursts into drops.
    ...state.shells.map((shell) => ({
      x: shell.targetX,
      y: shell.targetY,
      keep: MORTAR.markRadius + STINK_MARGIN,
    })),
    ...entryZones(state),
  ];
}

/** The bot looks this far ahead on the way of an enemy on its way in, in seconds, in these steps. */
const ENTRY_LOOK_AHEAD = [0, 0.08, 0.16];
/** The bot keeps this far from the body of an enemy on its way in. */
const ENTRY_MARGIN = 25;

/** The way in of the block of an enemy, if it goes low into the field (`LOW_WAYS`); else null. */
function lowWayOf(state: GameState, enemy: Enemy): (typeof LOW_WAYS)[number] | null {
  const group = groupOf(state.wave, enemy.kind);
  return group !== undefined && "entry" in group && isOneOf(LOW_WAYS, group.entry)
    ? group.entry
    : null;
}

/** The bot keeps this far to the side of the lane of an ant that rises from the bottom edge (the way "rise"). */
const RISE_KEEP = 45;

/**
 * The x that the bot wants, out of the lanes of the ants that rise under it or near it (the way "rise"): it goes to
 * the side, not up. (In a zone around the ant, the bot fled up in front of it, into the block.)
 */
function outOfRisingLanes(state: GameState, wantX: number): number {
  const { player } = state;
  let x = wantX;
  for (const enemy of state.enemies) {
    if (enemy.state !== "entering" || lowWayOf(state, enemy) !== "rise") continue;
    // An ant that rose past the bot is no danger.
    if (enemy.y > player.y + 60) continue;
    const keep = bodyOf(enemy.kind).radius + RISE_KEEP;
    if (Math.abs(x - enemy.x) >= keep) continue;
    const side = player.x >= enemy.x ? 1 : -1;
    const wanted = enemy.x + side * (keep + 10);
    x = Math.abs(wanted) < state.field.right - EDGE_KEEP ? wanted : enemy.x - side * (keep + 10);
  }
  return x;
}

/**
 * Where the bot flies for the eggs of the ladybugs: to the nearest egg on the ground, then to the nearest leaf with the
 * eggs that it has. Null if there is nothing to do; with a thief that gets away (`alarm`), only an egg nearby counts.
 */
function eggErrand(state: GameState, alarm: boolean): { x: number; y: number } | null {
  const { player } = state;
  const far = (place: { x: number; y: number }) =>
    Math.hypot(place.x - player.x, place.y - player.y);
  const nearest = <T extends { x: number; y: number }>(places: T[]) =>
    places.sort((a, b) => far(a) - far(b))[0];
  const eggs = eggsOf(state);
  const lying = nearest(eggs.filter((egg) => egg.state === "lying"));
  if (lying !== undefined && (!alarm || far(lying) < 260)) return lying;
  if (alarm || !eggs.some((egg) => egg.state === "carried")) return null;
  return nearest([...EGG_THIEVES.leaves]) ?? null;
}

/**
 * The ball rollers: the ball or the beetle without a ball that comes to the bot first, alone in a list. The bot pushes a
 * ball back until it ran over its beetles. An empty list in other levels.
 */
function ballToPush({ player, enemies }: GameState, targets: Enemy[]): Enemy[] {
  // A ball without beetles is no danger for long: it rolls out.
  const pushed = new Set(enemies.map((enemy) => (enemy.kind === "roller" ? enemy.ball : null)));
  const coming = targets
    .filter((enemy) =>
      enemy.kind === "rollball"
        ? pushed.has(enemy.id)
        : enemy.kind === "roller" && enemy.ball === null,
    )
    .filter((enemy) => enemy.y > player.y + 40)
    .map((enemy) => ({ enemy, far: enemy.y - player.y + 0.5 * Math.abs(enemy.x - player.x) }))
    .toSorted((one, other) => one.far - other.far);
  return coming.slice(0, 1).map(({ enemy }) => enemy);
}

/** The bot keeps this far from the middle of a jet of the flood. */
const JET_KEEP = FLOOD.jet.half + 55;

/**
 * The height that the bot wants, out of the jets of the flood that warn or shoot: the nearest free height on its own
 * side of each jet that shoots.
 */
function outOfJets(state: GameState, wantY: number): number {
  const jets = floodJets(state);
  const most = FIELD.height / 2 - EDGE_KEEP / 2;
  const free = (y: number) =>
    Math.abs(y) <= most &&
    jets.every(
      (jet) =>
        Math.abs(y - jet.y) >= JET_KEEP - 1 &&
        // It does not cross the water.
        (jet.power <= 0 || y > jet.y === state.player.y > jet.y),
    );
  if (jets.length === 0 || free(wantY)) return wantY;
  const places = jets.flatMap((jet) => [jet.y - JET_KEEP, jet.y + JET_KEEP]).filter(free);
  return places.sort((a, b) => Math.abs(a - wantY) - Math.abs(b - wantY))[0] ?? wantY;
}

/**
 * The places of the enemies on a way in that goes low into the field, now and soon (along their flight in the last
 * tick): some go along the bottom edge. (Without them, the bot flew into the chains of ants.)
 */
function entryZones(state: GameState): Zone[] {
  return state.enemies
    .filter((enemy) => {
      const way = enemy.state === "entering" ? lowWayOf(state, enemy) : null;
      // The ants that rise have their lanes (`outOfRisingLanes()`).
      return way !== null && way !== "rise";
    })
    .flatMap((enemy) => {
      const keep = bodyOf(enemy.kind).radius + ENTRY_MARGIN;
      const speedX = (enemy.x - enemy.prevX) / TICK_SECONDS;
      const speedY = (enemy.y - enemy.prevY) / TICK_SECONDS;
      return ENTRY_LOOK_AHEAD.map((seconds) => ({
        x: enemy.x + speedX * seconds,
        y: enemy.y + speedY * seconds,
        keep,
      }));
    });
}

/** A place in a zone moves to the edge of the zone. Two rounds: a place that leaves one zone can land in the next. */
function outOfZones(zones: Zone[], x: number, y: number): { x: number; y: number } {
  let pointX = x;
  let pointY = y;
  for (let round = 0; round < 2; round++) {
    for (const zone of zones) {
      const distance = Math.hypot(pointX - zone.x, pointY - zone.y);
      if (distance >= zone.keep || distance < 1) continue;
      pointX = zone.x + ((pointX - zone.x) / distance) * zone.keep;
      pointY = zone.y + ((pointY - zone.y) / distance) * zone.keep;
    }
  }
  return { x: pointX, y: pointY };
}

/**
 * The point that the bot wants, out of the stink. If the bot or the wanted point is in the stink, or the way
 * between them passes through it, the bot looks at the points around itself. It takes the point with the least
 * danger (stink, the edges of the field, the bodies of the enemies) that is nearest to the wanted point.
 */
function awayFromStink(state: GameState, wantX: number, wantY: number): { x: number; y: number } {
  const zones = stinkZones(state);
  if (zones.length === 0) return { x: wantX, y: wantY };
  const { player, field } = state;
  const danger = (x: number, y: number): number => {
    let sum = 0;
    for (const zone of zones) sum += Math.max(zone.keep - Math.hypot(x - zone.x, y - zone.y), 0);
    sum += Math.max(Math.abs(x) - (field.right - EDGE_KEEP), 0);
    sum += Math.max(y - (field.top - EDGE_KEEP), field.bottom + EDGE_KEEP - y, 0);
    for (const enemy of state.enemies) {
      if (enemy.state === "waiting") continue;
      sum += Math.max(BODY_KEEP - Math.hypot(x - enemy.x, y - enemy.y), 0);
    }
    return sum;
  };
  /** The danger at a point and on the way to it. */
  const dangerOfWay = (x: number, y: number): number =>
    danger(x, y) +
    danger((x + player.x) / 2, (y + player.y) / 2) +
    danger(x * 0.25 + player.x * 0.75, y * 0.25 + player.y * 0.75);
  if (dangerOfWay(wantX, wantY) === 0) return { x: wantX, y: wantY };

  const candidates = placesAround(player, DIRECTIONS, [DODGE_STEP / 2, DODGE_STEP, DODGE_STEP * 2]);
  return cheapest(
    outOfZones(zones, wantX, wantY),
    candidates,
    ({ x, y }) => dangerOfWay(x, y) * 1000 + Math.hypot(x - wantX, y - wantY),
  );
}
