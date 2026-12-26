import { burstBell } from "./airbell.ts";
import { burstWithBoss, clearInRage } from "./boss.ts";
import { stopAtNets } from "./caddis-nets.ts";
import { moveLesson, sceneInput } from "./lesson.ts";
import { nextWeapon } from "../content/weapons.ts";
import { moveDrops, moveEnemies } from "./enemies.ts";
import { moveSkins } from "./mayflies.ts";
import { woodlouseClashes } from "./woodlouse-balls.ts";
import { lampHits, moveLamps } from "./lamps.ts";
import { flytrapHits, moveFlytraps } from "./flytraps.ts";
import { feedingTime } from "./feeding.ts";
import { moveSeedheads, seedheadHits } from "./seedheads.ts";
import { cocoonHits, moveHangingCocoons } from "./hanging-cocoons.ts";
import { cutGlue } from "./spitters.ts";
import { huskHits, moveHusks } from "./husks.ts";
import { moveShedLegs } from "./craneflies.ts";
import { movePinwheel, pinwheelHits } from "./pinwheel.ts";
import { candleHits } from "./candles.ts";
import { greenhousePlay } from "./greenhouse-hazards.ts";
import { harvesterPlay } from "./harvester.ts";
import { balesPlay } from "./bales.ts";
import { caveHits, cavePlay } from "./cave-hazards.ts";
import { chestnutHits, chestnutsPlay } from "./chestnuts.ts";
import { kiteHits, kitePlay } from "./kite.ts";
import { frostHits, frostPlay } from "./frost.ts";
import { trapHits } from "./trap-hits.ts";
import { moveLeaves } from "./leafcutters.ts";
import { moveShells } from "./mortars.ts";
import type { SimEvent } from "./events.ts";
import { eggBurstHits } from "./egg-bursts.ts";
import { stonesInRiver } from "./locusts.ts";
import { springtailBumps } from "./springtail-bumps.ts";
import { autumnBumps } from "./autumn-bumps.ts";
import { blastHits, checkWon, playerHits } from "./hits.ts";
import type { Input } from "./input.ts";
import { moveLoot, moveShowers } from "./loot.ts";
import { moveBoosts } from "./drops.ts";
import { moveCompanion } from "./companion.ts";
import { circleMaple } from "./maple.ts";
import { stingBack } from "./nettle.ts";
import { movePods, podHits } from "./pods.ts";
import { moveDoll } from "./bark-doll.ts";
import { moveVortices } from "./air-vortex.ts";
import { moveSpin } from "./spring-spin.ts";
import { moveFoam } from "./cork-foam.ts";
import { shareLinkedHits } from "./silk-links.ts";
import { nextWave } from "./round.ts";
import { cuckooBalls } from "./cuckoo-balls.ts";
import { moveCocoons } from "./cocoons.ts";
import { clamp } from "./curves.ts";
import { burnEnemies, drySticky } from "./core-effects.ts";
import { fadeSights } from "./sight.ts";
import { takeSprayer } from "./poison.ts";
import { fireSpecial, moveSpecials, specialHits, switchSpecial } from "./specials.ts";
import { PLAYER_MARGIN, type GameState } from "./state.ts";
import { sideEntryFloor } from "./side-entry.ts";
import { moveStink } from "./stink.ts";
import { fireWeapons, moveShots, weaponHits } from "./weapon-kinds.ts";
import { swivelBarrel } from "./swivel.ts";

/** Calculates one tick. Changes `state` in place. Returns what happened in this tick. */
export function step(state: GameState, wanted: Input): SimEvent[] {
  // In a scene (the visit of the workshop), the scene moves Seven: the player controls nothing.
  const input = sceneInput(state) ?? wanted;
  const events: SimEvent[] = [];
  const { player } = state;
  // The bursts of the last tick are over.
  state.blasts.length = 0;
  state.specialBursts.length = 0;
  // A dead Seven does not move and does not use his weapon.
  const alive = state.over !== "lost";
  if (alive) {
    const { left, right, top, bottom } = state.field;
    const from = { x: player.x, y: player.y };
    player.x = clamp(player.x + input.moveX, left + PLAYER_MARGIN, right - PLAYER_MARGIN);
    player.y = clamp(
      player.y + input.moveY,
      sideEntryFloor(state) ?? bottom + PLAYER_MARGIN,
      top - PLAYER_MARGIN,
    );
    // A net of the Master Builder stops him, as the edge of the field does.
    stopAtNets(state, from);
    swivelBarrel(player, player.x - from.x);
    // Without the gas (in the campaign), Seven cannot change to it.
    if (player.hasGas) {
      if (input.weapon === "next") player.weapon = nextWeapon(player.weapon, player.primary);
      if (input.weapon === "spray") player.weapon = "spray";
    } else if (input.weapon === "next") {
      // Then the same input changes the special weapon, if he carries more than one.
      switchSpecial(player);
    }
    if (input.weapon === "primary") player.weapon = player.primary;
    takeSprayer(state);
  }
  moveLamps(state);
  feedingTime(state, events);
  moveFlytraps(state, events);
  moveSeedheads(state, events);
  moveHusks(state, events);
  moveShots(state, events);
  // The weapon that Seven does not use fills again in this time.
  fireWeapons(state, alive && input.fire, events);
  moveCompanion(state, events);
  moveSpecials(state);
  movePods(state);
  moveDoll(state, events);
  moveSpin(state, events);
  moveVortices(state, events);
  moveFoam(state, events);
  fireSpecial(state, alive && input.special && !player.onlyPrimary, events);
  moveCocoons(state, events);
  drySticky(state);
  fadeSights(state);
  moveEnemies(state, events);
  // The cocoons of the cave, and what came out of them: the spiderlings move here, after all other enemies.
  moveHangingCocoons(state, events);
  cuckooBalls(state, events);
  woodlouseClashes(state, events);
  moveDrops(state);
  moveShedLegs(state, events);
  moveLeaves(state);
  moveSkins(state, events);
  moveShells(state, events);
  moveStink(state, events);
  // A stone on the head of a flytrap sets it off, also with an enemy at the same place.
  flytrapHits(state, events);
  // A stone on a ripe sunflower head shakes it, and the seeds of the heads hit the enemies.
  seedheadHits(state, events);
  // A stone on a cocoon of the cave swings it, and some stones open it.
  cocoonHits(state, events);
  // The chestnuts knock the enemies. A stone on a husk cracks it, and a stone on a chestnut pushes it.
  huskHits(state, events);
  // A stone on a sail of the pinwheel pushes it, and a fast sail mows the enemies.
  pinwheelHits(state, events);
  // A stone on a thing of the hazard levels of the cave, for example on the mouth of a pipe of the organ.
  caveHits(state, events);
  // A stone knocks a nut aside in the air, and it pushes a chestnut on the ground.
  chestnutHits(state, events);
  // A stone on a half of the kite tilts it, and its tail whips the enemies.
  kiteHits(state, events);
  // A stone cracks the ice, and a frozen enemy bursts into shards.
  frostHits(state, events);
  weaponHits(state, events);
  burnEnemies(state, events);
  // A rocket can kill a caterpillar: its burst comes in the same tick.
  specialHits(state, events);
  // The bursts of the special weapons cut the ribbons of the spitting spiders.
  cutGlue(state, events);
  lampHits(state, events);
  trapHits(state, events);
  candleHits(state, events);
  podHits(state, events);
  blastHits(state, events);
  stonesInRiver(state);
  // The springtails in the air bump into each other and into the other enemies.
  springtailBumps(state, events);
  // The red admirals bump, the acorns bowl, and the stars of ice grow, burst and break.
  autumnBumps(state, events);
  // The egg clusters that Seven shot in the air burst among the flies.
  eggBurstHits(state, events);
  circleMaple(state, events);
  stingBack(state, events);
  shareLinkedHits(state, events);
  burstBell(state, events);
  // A dead boss takes all other enemies with it.
  burstWithBoss(state, events);
  // While a boss cries for its new phase, no enemy shot flies.
  clearInRage(state);
  moveLesson(state, events);
  greenhousePlay(state, events);
  movePinwheel(state, events);
  harvesterPlay(state, events);
  balesPlay(state, events);
  cavePlay(state, events);
  chestnutsPlay(state, events);
  kitePlay(state, events);
  frostPlay(state, events);
  checkWon(state, events);
  nextWave(state);
  moveShowers(state);
  moveLoot(state, events);
  moveBoosts(state.player, events);
  playerHits(state, events);
  state.tick += 1;
  return events;
}
