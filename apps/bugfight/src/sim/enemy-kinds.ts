import { MIDGE, WATER_NUT } from "../content/frog.ts";
import { CLEG } from "../content/storm.ts";
import { CRICKET } from "../content/mousetraps.ts";
import { HAWKMOTH } from "../content/candles.ts";
import { WALKING_LEAF } from "../content/walkingleaf.ts";
import { isOneOf } from "@pocket-apps/core/one-of";
import type { Circle } from "./enemy-helpers.ts";
import {
  BEARER,
  BEETLE,
  CATERPILLAR,
  GUARD,
  HORNET,
  TRAPJAW,
  BLOCK_KINDS,
  type EnemyKindName,
} from "../content/enemies.ts";
import { IVY_BEE } from "../content/ivy-guests.ts";
import {
  addGuards,
  firstGuardAttack,
  guardDamage,
  isGuardHarmless,
  isBall,
  moveGuard,
  startGuardAttacks,
} from "./guards.ts";
import type { GroupOf } from "../content/waves.ts";
import { addAnts, moveAnt } from "./ants.ts";
import { addAphids, aphidDied, moveAphid } from "./aphids.ts";
import { addRaindrops, firstLightning, moveRaindrop, rainFalls, raindropDied } from "./rain.ts";
import { addClods, caveinFalls, clodDied, clodBody, clodRadius, moveClod } from "./cavein.ts";
import type { Field } from "./field.ts";
import { addFireAnts, alarmNeighbors, moveFireAnt } from "./fireants.ts";
import { addWoodAnts, firstWoodAntAttack, moveWoodAnt, startWoodAntAttacks } from "./woodants.ts";
import { addArmyAnts, isOutOfField, moveArmyAnt } from "./armyants.ts";
import {
  addTrapjaws,
  firstTrapjawAttack,
  moveTrapjaw,
  shockOf,
  startTrapjawAttacks,
} from "./trapjaws.ts";
import {
  addKamikazes,
  burstRing,
  firstKamikazeAttack,
  kamikazeBursts,
  moveKamikaze,
  startKamikazeAttacks,
} from "./kamikazes.ts";
import { addLeafcutters, moveLeafcutter } from "./leafcutters.ts";
import { addCarpenters, isDiving, moveCarpenter, wakeCarpenter } from "./carpenters.ts";
import {
  addChafers,
  disturbChafer,
  firstChaferAttack,
  moveChafer,
  startChaferAttacks,
} from "./chafers.ts";
import {
  addBeetles,
  beetleDamage,
  breakArmor,
  firstBeetleAttack,
  hasPlates,
  moveBeetle,
  startBeetleAttacks,
} from "./beetles.ts";
import {
  addBombardiers,
  firstBombardierAttack,
  moveBombardier,
  startBombardierAttacks,
} from "./bombardiers.ts";
import { addCaterpillars, fuseIsOver, lightChain, moveCaterpillar } from "./caterpillars.ts";
import { addPeacocks, shootSpines } from "./peacocks.ts";
import {
  addAnopheles,
  firstAnophelesAttack,
  moveAnopheles,
  startAnophelesAttacks,
} from "./anopheles.ts";
import {
  addGlowworms,
  firstGlowwormCall,
  GLOWWORM_KEEP,
  moveGlowworm,
  startGlowwormCalls,
  isBud,
} from "./glowworms.ts";
import { addFireflies, moveFirefly, startFireflyVolley, stumble } from "./fireflies.ts";
import { addProcessionaries, moveProcessionary, passTheHead } from "./processionaries.ts";
import {
  addEarwigs,
  earwigDamage,
  earwigTargetRadius,
  firstEarwigAttack,
  isArmored,
  isOpenEarwig,
  moveEarwig,
  startEarwigAttacks,
} from "./earwigs.ts";
import { ticksOf, type Heading, type Point } from "./enemy-helpers.ts";
import { awayInBlock } from "./motions.ts";
import type { SimEvent } from "./events.ts";
import {
  addCuckooWasps,
  cuckooLine,
  curlCuckoo,
  firstCuckooAttack,
  isCuckooBall,
  isCuckooHarmless,
  moveCuckooWasp,
  pushCuckoo,
  startCuckooAttacks,
} from "./cuckoowasps.ts";
import {
  addHarlequinLeads,
  addHarlequins,
  firstHarlequinAttack,
  harlequinDied,
  harlequinLeadDied,
  harlequinLine,
  moveHarlequin,
  startHarlequinAttacks,
} from "./harlequins.ts";
import { COCKROACH } from "../content/crawlers.ts";
import { CUCKOO_WASP } from "../content/cuckoowasps.ts";
import { addHornets, firstHornetAttack, moveHornet, startHornetAttacks } from "./hornets.ts";
import {
  addMosquitoes,
  firstMosquitoAttack,
  moveMosquito,
  startMosquitoAttacks,
} from "./mosquitoes.ts";
import type { Attacks, Enemy, GameState } from "./state.ts";
import { stinkOfHurtBug } from "./stink.ts";
import {
  addStinkbugs,
  firstStinkbugAttack,
  moveStinkbug,
  startStinkbugAttacks,
} from "./stinkbugs.ts";
import {
  addNests,
  addWasps,
  enrageWasps,
  firstWaspAttack,
  moveNest,
  moveWasp,
  startWaspAttacks,
} from "./wasps.ts";
import { addWeavers, firstWeaverAttack, moveWeaver, startWeaverAttacks } from "./weavers.ts";
import {
  addMothers,
  hatch,
  isRipe,
  moveEggsac,
  moveMother,
  moveSpiderling,
  releaseSac,
} from "./mothers.ts";
import {
  addBigCaterpillar,
  bigCaterpillarDied,
  caterpillarDamage,
  hurtBigCaterpillar,
  isCaterpillarUntouchable,
  moveBigCaterpillar,
} from "./bigcaterpillar.ts";
import {
  addAntQueen,
  antQueenDied,
  botIgnoresQueen,
  hurtAntQueen,
  isQueenHarmless,
  isQueenUntouchable,
  moveAntQueen,
  queenDamage,
  queenKeep,
  queenLine,
  queenSeat,
} from "./antqueen.ts";
import { addSoldiers, moveSoldier, soldierLine } from "./soldiers.ts";
import { addBearers, isBearerGone, moveBearer } from "./bearers.ts";
import {
  addHoverflies,
  firstHoverflyAttack,
  isShadowing,
  moveHoverfly,
  startHoverflyAttacks,
} from "./hoverflies.ts";
import { addMortars, firstMortarAttack, moveMortar, startMortarAttacks } from "./mortars.ts";
import { addArgiopes, firstArgiopeAttack, moveArgiope, startArgiopeAttacks } from "./argiopes.ts";
import { dropWeb } from "./webs.ts";
import {
  addSwarmers,
  firstNuptialAttack,
  moveSwarmer,
  nuptialFlies,
  swarmerDied,
} from "./nuptial.ts";
import { THIEF } from "../content/egg-thieves.ts";
import { RAFT } from "../content/flood.ts";
import { ROLLER } from "../content/rollers.ts";
import { CHASER } from "../content/bottles.ts";
import {
  addBottles,
  bottleEnds,
  bottleRadius,
  bottlesRush,
  chaserDied,
  clink,
  firstBottleRun,
  glassHurt,
  isSolid,
  isThick,
  moveBottle,
  moveChaser,
} from "./bottles.ts";
import {
  addRollers,
  firstRollAttack,
  isBallComing,
  isSpent,
  moveBall,
  moveRoller,
  pushBall,
  rollBodyOf,
  rollerDied,
  rollersRoll,
} from "./rollers.ts";
import { addThieves, firstThiefAttack, moveThief, thiefDied, thievesCome } from "./egg-thieves.ts";
import {
  addPuffballs,
  firstPuffAttack,
  movePuffball,
  puffballDied,
  puffballsFly,
  puffBodyOf,
} from "./puffballs.ts";
import { FRUIT_FLY } from "../content/flies.ts";
import { STRIDER } from "../content/swimmers.ts";
import {
  addCockroaches,
  endRun,
  firstCockroachAttack,
  isHeadless,
  isRunOver,
  moveCockroach,
  popHead,
  roachDamage,
  roachLine,
  startCockroachAttacks,
} from "./cockroaches.ts";
import {
  addWoodlice,
  firstWoodlouseAttack,
  moveWoodlouse,
  pushWoodlouse,
  startWoodlouseAttacks,
  woodlouseLine,
} from "./woodlice.ts";
import {
  addDamselflies,
  damselflyDamage,
  dartLine,
  firstWheel,
  moveDamselfly,
  startWheels,
} from "./damselflies.ts";
import {
  addMayflies,
  depthOfMayfly,
  firstMayflies,
  isMoulting,
  isTired,
  fallLine,
  moult,
  moveMayfly,
  moveSwarmOfMayflies,
} from "./mayflies.ts";
import {
  addHouseflies,
  firstHouseflyAttack,
  isCharging,
  isLeaving,
  moveHousefly,
  startHouseflyAttacks,
} from "./houseflies.ts";
import { addFruitflies, moveFruitfly } from "./fruitflies.ts";
import { moveSwarms } from "./fly-swarms.ts";
import {
  addGreenbottles,
  firstCarpet,
  greenbottleDamage,
  moveGreenbottle,
} from "./greenbottles.ts";
import {
  addDivingbeetles,
  beetleHit,
  firstBeetleLeap,
  isBreathing,
  isCovered,
  moveDivingbeetle,
  startBeetleLeaps,
} from "./divingbeetles.ts";
import {
  addWaterscorpions,
  clawsOf,
  firstScorpionStrike,
  isAsleep,
  moveScorpionPond,
  moveWaterscorpion,
  scorpionHit,
  strikePart,
  strikeWarning,
  wakeScorpion,
} from "./waterscorpions.ts";
import { DIVING_BEETLE, WATER_SCORPION } from "../content/ambush.ts";
import {
  addCellarSpiders,
  firstSilk,
  isWhirling,
  moveCellarSpider,
  spiderDamage,
  startleSpider,
  startSilk,
  touchSpider,
} from "./cellarspiders.ts";
import {
  addMillipedes,
  firstMillipedes,
  hurtMillipede,
  isBroken,
  isFlownOver,
  millipedeDamage,
  millipedeDied,
  moveMillipede,
} from "./millipedes.ts";
import { clusterLine, eggclusterDied, isOnGround, moveEggcluster } from "./egg-clusters.ts";
import { moveDanceMidge } from "./dance-midges.ts";
import { addPearls, firstPearlAttack, movePearl, pearlsPlay, pushPearl } from "./pearl.ts";
import { isAdrift, isBreakable, movePlant, plantBroke, plantShapeOf } from "./pearl-plants.ts";
import { MEAL_MOTH } from "../content/lightfolk.ts";
import { addMealmoths, lineOfMoth, moveMealmoth } from "./mealmoths.ts";
import {
  addFungusgnats,
  firstGnatAttack,
  isInSoil,
  lineOfGnat,
  moveFungusgnat,
  startGnatAttacks,
} from "./fungusgnats.ts";
import {
  addWhiteflies,
  firstWhiteflyAttack,
  lineOfWhitefly,
  moveClouds,
  moveWhitefly,
  splitCloud,
  whiteflyDamage,
} from "./whiteflies.ts";
import {
  addFroghoppers,
  firstFroghopperAttack,
  isOverSeven,
  lineOfHopper,
  moveFroghopper,
  startFroghopperAttacks,
} from "./froghoppers.ts";
import { FROGHOPPER } from "../content/pests.ts";
import {
  addCrabSpiders,
  crabSpiderDamage,
  firstCrabSpiderAttack,
  lineOfCrabSpider,
  moveCrabSpider,
  startCrabSpiderAttacks,
} from "./crabspiders.ts";
import {
  addRobberFlies,
  firstRobberFlyAttack,
  lineOfRobberFly,
  moveRobberFly,
  robberFlyDamage,
  startRobberFlyAttacks,
} from "./robberflies.ts";
import {
  addCicadas,
  cicadaDied,
  firstCicadaAttack,
  hushCicada,
  moveCicada,
  startCicadaAttacks,
} from "./cicadas.ts";
import { firstMothAttack, flareMoon, moveFlocks } from "./moth-flocks.ts";
import { firstShoals, moveShoals } from "./shoals.ts";
import {
  addHerders,
  addMealybugs,
  dropBug,
  firstHoneydew,
  herderLine,
  herderWings,
  isDown,
  moveHerder,
  moveMealybug,
  startMealybugAttacks,
  waxTakes,
} from "./mealybugs.ts";
import {
  addOwlButterflies,
  firstOwlAttack,
  isOpen,
  moveOwlButterfly,
  owlDamage,
  owlTargetRadius,
  startOwlAttacks,
} from "./owlbutterflies.ts";
import {
  addClickBeetles,
  clickBeetleDamage,
  firstClickBeetleAttack,
  hurtClickBeetle,
  isClickBeetleHigh,
  isShielded,
  lineOfClickBeetle,
  moveClickBeetle,
  pushClickBeetle,
  startClickBeetleAttacks,
} from "./clickbeetles.ts";
import {
  addWhipSpiders,
  firstWhipSpiderAttack,
  moveWhipSpider,
  startWhipSpiderAttacks,
  whipSpiderDamage,
} from "./whipspiders.ts";
import { addSpitters, firstSpitterAttack, moveSpitter, startSpitterAttacks } from "./spitters.ts";
import { addLocusts, firstLocustAttack, moveLocust, moveLocustFlocks } from "./locusts.ts";
import {
  addSpringtails,
  firstSpringtailAttack,
  hurtSpringtail,
  isSpringtailHigh,
  moveSpringtail,
  startSpringtailAttacks,
} from "./springtails.ts";
import {
  addCaveCrickets,
  caveCricketDamage,
  firstCaveCricketAttack,
  moveCaveCricket,
  startCaveCricketAttacks,
} from "./cavecrickets.ts";
import {
  addTrapdoors,
  firstTrapdoorAttack,
  isInBurrow,
  lineOfTrapdoor,
  moveTrapdoor,
  startTrapdoorAttacks,
  trapdoorDamage,
} from "./trapdoors.ts";
import {
  addIvyBees,
  firstIvyBeeAttack,
  hurtIvyBee,
  moveIvyBee,
  pushIvyBall,
  startIvyBeeAttacks,
} from "./ivybees.ts";
import {
  addCraneFlies,
  firstCraneFlyAttack,
  hurtCraneFly,
  legTargets,
  moveCraneFly,
  startCraneFlyAttacks,
  strikeCraneFly,
  throwOffLeg,
} from "./craneflies.ts";
import {
  addAdmirals,
  admiralDamage,
  firstAdmiralAttack,
  moveAdmiral,
  popAdmiral,
  startAdmiralAttacks,
} from "./admirals.ts";
import {
  acornTargets,
  acornWeevilDamage,
  addAcornWeevils,
  firstAcornWeevilAttack,
  heightOfWeevil,
  hitAcorn,
  isOnAcorn,
  lineOfAcorn,
  moveAcornWeevil,
  pushAcorn,
  startAcornWeevilAttacks,
} from "./acornweevils.ts";
import {
  addWinterMothFemales,
  addWinterMoths,
  firstWinterMothAttack,
  moveWinterMoth,
  moveWinterMothFemale,
  startCalls,
} from "./wintermoths.ts";
import {
  addSilverfish,
  backOfSilverfish,
  isSilverfishOut,
  moveSilverfish,
  scalesFly,
} from "./silverfish.ts";
import {
  addWhirligigs,
  depthOfWhirligig,
  frightenWhirl,
  lineOfWhirligig,
  moveWhirligig,
} from "./whirligigs.ts";
import { firstWhirls, moveWhirls } from "./whirls.ts";
import {
  addStriders,
  firstConcert,
  landingOf,
  moveStrider,
  startConcerts,
  striderDied,
} from "./striders.ts";
import {
  addLumps,
  coalFalls,
  firstCoalAttack,
  isRock,
  lumpBodyOf,
  lumpDied,
  lumpHurt,
  moveLump,
  pushLump,
} from "./coal.ts";
import {
  addKernels,
  firstPopcornAttack,
  kernelBodyOf,
  kernelDied,
  kernelsFly,
  moveKernel,
  kernelHeight,
} from "./popcorn.ts";
import {
  addFlies,
  firstSwatterAttack,
  lazyFlyDied,
  moveLazyFly,
  swatterSwings,
} from "./swatter.ts";
import {
  addMidges,
  bumpNut,
  firstFrogAttack,
  frogLooks,
  midgeDied,
  moveMidge,
  moveNut,
} from "./frog.ts";
import {
  addNothing,
  bendCattail,
  cattailUnder,
  clegDied,
  firstStormAttack,
  moveCattail,
  moveCleg,
  stormRages,
} from "./storm.ts";
import { moveCricket } from "./crickets.ts";
import { firstTrapFloor, trapsPlay } from "./mousetraps.ts";
import { candlesPlay, firstChandelier, hawkmothDied, moveHawkmoth } from "./candles.ts";
import { firstPestControl } from "./poison.ts";
import { firstHarvester } from "./harvester.ts";
import { firstOrgan } from "./organ.ts";
import { firstGlowCurtains } from "./glow-curtain.ts";
import { firstEchoLake } from "./echo-lake.ts";
import { firstMiddayHeat } from "./heat.ts";
import { firstBaleStorm } from "./bales.ts";
import { addRafts, firstFloodAttack, floodFlows, moveRaft, raftDied } from "./flood.ts";
import { addHoneypots, firstHoneyAttack, honeyFlies, honeypotDied, moveHoneypot } from "./honey.ts";
import {
  addSeedCracker,
  hurtSeedCracker,
  isSeedCrackerHarmless,
  isSeedCrackerUntouchable,
  leapLine,
  moveSeedCracker,
  seedCrackerDamage,
  seedCrackerDied,
} from "./seedcracker.ts";
import { addBigSeeds, bigSeedDied, moveBigSeed, seedsLeave } from "./bigseeds.ts";
import {
  addGiantCutter,
  cutterDamage,
  cutterKeep,
  cutterTargetRadius,
  isCutterShielded,
  ringCatch,
  giantCutterDied,
  hurtGiantCutter,
  isCutterUntouchable,
  moveGiantCutter,
  whirlPieces,
} from "./giantcutter.ts";
import { addLeafBlades, bladeLine, bladesLeave, moveLeafBlade } from "./leafblades.ts";
import {
  addBulletAnt,
  bulletAntDamage,
  bulletAntDied,
  bulletAntKeep,
  bulletAntParts,
  hurtBulletAnt,
  isBulletAntUntouchable,
  moveBulletAnt,
  sprintLine,
} from "./bulletant.ts";
import { BULLET_ANT } from "../content/minibosses.ts";
import {
  addCentipede,
  botIgnoresCentipede,
  centipedeDamage,
  centipedeDied,
  centipedeKeep,
  hurtCentipede,
  isCentipedeHarmless,
  isCentipedeHidden,
  isCentipedeUntouchable,
  moveCentipede,
} from "./centipede.ts";
import { addCentipedeSegments, breakSegments, moveCentipedeSegment } from "./centipede-body.ts";
import {
  addHarvestman,
  botIgnoresHarvestman,
  harvestmanDamage,
  harvestmanDied,
  harvestmanReach,
  hurtHarvestman,
  isHarvestmanCalm,
  isHarvestmanHarmless,
  isHarvestmanHidden,
  moveHarvestman,
} from "./harvestman.ts";
import {
  addHarvestmanFeet,
  clearFeet,
  footDamage,
  footReach,
  hurtFoot,
  isFootHarmless,
  isFootHidden,
  moveHarvestmanFoot,
} from "./harvestman-feet.ts";
import {
  addFlylord,
  botIgnoresFlylord,
  flylordDamage,
  flylordDied,
  flylordKeep,
  flylordLine,
  flylordParts,
  flylordRadius,
  hurtFlylord,
  isFlylordHarmless,
  isFlylordUntouchable,
  moveFlylord,
} from "./flylord.ts";
import {
  addDragonfly,
  botIgnoresDragonfly,
  dragonflyDied,
  dragonflyKeep,
  hurtDragonfly,
  moveDragonfly,
} from "./dragonfly.ts";
import {
  dragonflyDamage,
  dragonflyParts,
  dragonflyReach,
  dragonflyTarget,
  dragonflyTargets,
  dragonflyUnder,
  isDragonflyHarmless,
  isDragonflyUntouchable,
} from "./dragonfly-body.ts";
import {
  addAtlasMoth,
  atlasMothDied,
  atlasMothKeep,
  botIgnoresAtlasMoth,
  hurtAtlasMoth,
  moveAtlasMoth,
} from "./atlasmoth.ts";
import {
  atlasMothDamage,
  atlasMothParts,
  atlasMothTargets,
  isAtlasMothUntouchable,
  markHit,
} from "./atlasmoth-body.ts";
import { addDiva, botIgnoresDiva, divaDied, divaKeep, hurtDiva, moveDiva } from "./diva.ts";
import { divaDamage, divaMarkHit, divaParts, divaTargets, isDivaUntouchable } from "./diva-body.ts";
import { addDivaChoir, moveDivaChoir } from "./diva-choir.ts";
import { addCount, botIgnoresCount, countDied, countKeep, hurtCount, moveCount } from "./count.ts";
import {
  countDamage,
  countMarkHit,
  countParts,
  countTargets,
  isCountAway,
  isCountHarmless,
  isCountUntouchable,
  isCountWrapped,
} from "./count-body.ts";
import {
  addNoCountGuests,
  countBatsLeave,
  countMothDied,
  countMothsLeave,
  moveCountBat,
  moveCountMoth,
} from "./count-guests.ts";
import {
  addDrillmaster,
  botIgnoresDrillmaster,
  drillmasterDied,
  drillmasterKeep,
  hurtDrillmaster,
  moveDrillmaster,
} from "./drillmaster.ts";
import {
  drillCircles,
  drillDamage,
  drillReach,
  isDrillHarmless,
  isDrillHidden,
  isDrillUntouchable,
} from "./drillmaster-body.ts";
import {
  addNoDrillThings,
  drillThingsLeave,
  logCircles,
  logRadius,
  moveDrillGrub,
  moveDrillLog,
} from "./drillmaster-things.ts";
import {
  addBlackBiker,
  blackBikerDied,
  blackBikerKeep,
  botIgnoresBlackBiker,
  hurtBlackBiker,
  moveBlackBiker,
} from "./blackbiker.ts";
import {
  bikerDamage,
  bikerParts,
  bikerSparks,
  bikerTargets,
  isBikerHarmless,
  isBikerInside,
  isBikerUntouchable,
  markBikerHit,
} from "./blackbiker-body.ts";
import {
  addWatchman,
  botIgnoresWatchman,
  hurtWatchman,
  moveWatchman,
  watchmanDied,
  watchmanKeep,
} from "./watchman.ts";
import {
  isWatchmanHarmless,
  isWatchmanUntouchable,
  watchmanDamage,
  watchmanParts,
  watchmanSparks,
  watchmanTargets,
} from "./watchman-body.ts";
import {
  addWatchCrystals,
  chimeCrystal,
  isCrystalGone,
  moveWatchCrystal,
} from "./watch-crystals.ts";
import { addNoBikerBees, bikerBeeLine, bikerBeesLeave, moveBikerBee } from "./blackbiker-gang.ts";
import { addBikerPosts, moveBikerPost, postCircles } from "./blackbiker-post.ts";
import { addFogCrow, botIgnoresFogCrow, fogCrowDied, hurtFogCrow, moveFogCrow } from "./fogcrow.ts";
import {
  crowBodies,
  crowBodyRadius,
  crowDamage,
  crowPartAt,
  crowTargets,
  isCrowAway,
  isCrowHarmless,
  isCrowUntouchable,
} from "./fogcrow-body.ts";
import {
  addCrowThings,
  crowThingsLeave,
  isThingAway,
  isThingCalm,
  moveCrowThing,
  shoveThing,
} from "./fogcrow-things.ts";
import {
  addRoachKing,
  botIgnoresRoachKing,
  hurtRoachKing,
  isRoachKingHarmless,
  isRoachKingUntouchable,
  moveRoachKing,
  roachKingDamage,
  roachKingDied,
  roachKingKeep,
  roachKingParts,
} from "./roachking.ts";
import {
  addRoachKingHead,
  hurtRoachHead,
  isHeadAway,
  moveRoachKingHead,
  roachHeadDamage,
  tendHead,
} from "./roachkinghead.ts";
import { isCourtHarmless } from "./roachking-court.ts";
import { addCourtiers, courtierLine, courtiersLeave, moveCourtier } from "./courtiers.ts";
import { addPupae, movePupa, pupaeHatch } from "./pupae.ts";
import {
  addStagBeetle,
  botIgnoresStag,
  hurtStagBeetle,
  isStagArmored,
  isStagUntouchable,
  moveStagBeetle,
  stagBeetleDied,
  stagDamage,
  stagKeep,
  stagLine,
  stagParts,
} from "./stagbeetle.ts";
import {
  addWaspQueen,
  botIgnoresWaspQueen,
  guardDied,
  hurtWaspQueen,
  isParrying,
  isWaspHarmless,
  isWaspUntouchable,
  isUnderCap,
  moveWaspQueen,
  waspQueenDamage,
  waspQueenDied,
  waspQueenKeep,
  waspQueenLine,
  waspQueenParts,
} from "./waspqueen.ts";
import {
  addGiantMosquito,
  giantMosquitoDamage,
  giantMosquitoDied,
  giantMosquitoKeep,
  giantMosquitoParts,
  giantMosquitoTarget,
  hurtGiantMosquito,
  isMosquitoHarmless,
  isMosquitoUntouchable,
  isOnlyImage,
  moveGiantMosquito,
} from "./giantmosquito.ts";
import {
  addNoBrood,
  doubleDied,
  doublesLeave,
  hatchlingsLeave,
  moveDouble,
  moveHatchling,
  moveEggRaft,
  moveWriggler,
  raftsHatch,
  wrigglersHatch,
  wrigglerUnder,
} from "./mosquito-brood.ts";
import { addPaperWalls, movePaper, papersLeave } from "./paper-walls.ts";
import { addWaspGuards, guardLine, moveWaspGuard } from "./wasp-guard.ts";
import {
  hitIron,
  ironDamage,
  ironParts,
  ironRadius,
  ironSparks,
  isIronBall,
  isIronOpen,
  isIronUntouchable,
  platesLeft,
  wearPlate,
} from "./iron-armor.ts";
import {
  addIronParts,
  ironPartDied,
  ironPartRadius,
  moveIronPart,
  partsLeave,
} from "./iron-parts.ts";
import {
  addIronWoodlouse,
  hurtIronWoodlouse,
  ironWoodlouseDied,
  moveIronWoodlouse,
} from "./ironwoodlouse.ts";
import {
  addMantis,
  hurtMantis,
  isMantisHarmless,
  isMantisUntouchable,
  mantisDamage,
  mantisDied,
  mantisSparks,
  moveMantis,
} from "./mantis.ts";
import { mantisBodies, mantisLine, mantisTargets } from "./mantis-lanes.ts";
import {
  addGreenKnight,
  greenKnightDied,
  hurtGreenKnight,
  moveGreenKnight,
  shieldBroke,
  shieldGoes,
} from "./greenknight.ts";
import {
  greenKnightDamage,
  greenKnightSparks,
  hitKnight,
  wearKnight,
} from "./greenknight-armor.ts";
import {
  greenKnightBodies,
  greenKnightLine,
  greenKnightTargets,
  isKnightAloft,
  isKnightHarmless,
  isKnightUntouchable,
} from "./greenknight-body.ts";
import {
  addNoKnightCourt,
  isShieldHarmless,
  isShieldStowed,
  isSquireHarmless,
  moveShield,
  moveSquire,
} from "./greenknight-court.ts";
import {
  addGreatWeaver,
  greatWeaverDied,
  hurtGreatWeaver,
  moveGreatWeaver,
} from "./greatweaver.ts";
import {
  greatWeaverBodies,
  greatWeaverDamage,
  greatWeaverLine,
  isWeaverAloft,
  isWeaverHarmless,
  isWeaverUntouchable,
  weaverBody,
} from "./greatweaver-body.ts";
import {
  addNoWeaverPrey,
  cocoonsBurst,
  isNetHarmless,
  isYoungHarmless,
  moveCocoon,
  moveNet,
  moveWeaverling,
  netsGo,
  youngLeave,
} from "./greatweaver-prey.ts";
import { addNoMantisBrood, moveNymph, moveOotheca, nymphsLeave } from "./mantis-brood.ts";
import {
  addThornKing,
  hitThornKing,
  hurtThornKing,
  moveThornKing,
  thornKingDamage,
  thornKingDied,
  thornKingSparks,
} from "./thornking.ts";
import {
  isThornHarmless,
  isThornUntouchable,
  thornKingBodies,
  thornKingLine,
  thornKingRadius,
  thornKingTargets,
} from "./thornking-body.ts";
import {
  addStagBranches,
  branchEnds,
  branchesLeave,
  branchLine,
  moveStagBranch,
} from "./stagbranches.ts";

import {
  addCaddis,
  caddisDamage,
  caddisDied,
  caddisRadius,
  hurtCaddis,
  isCaddisHarmless,
  isCaddisMirror,
  isCaddisUntouchable,
  moveCaddis,
} from "./caddis.ts";
import { isNaked } from "./caddis-house.ts";
import {
  addCaddisParts,
  clearCaddis,
  hurtPart,
  moveCaddisPart,
  partDamage,
  partTarget,
  partTube,
} from "./caddis-parts.ts";
import {
  addCaddisThings,
  isThingHarmless,
  moveCaddisThing,
  thingRadius,
  thingsLeave,
} from "./caddis-things.ts";
import { addCaddisNets, moveCaddisNet, netsLeave } from "./caddis-nets.ts";
import {
  addDeathwatch,
  deathwatchDamage,
  deathwatchDied,
  deathwatchRadius,
  hurtDeathwatch,
  isDeathwatchHarmless,
  isDeathwatchUntouchable,
  isInBarrel,
  isOnHood,
  moveDeathwatch,
} from "./deathwatch.ts";
import {
  addDeathwatchParts,
  hurtPart as hurtDeathwatchPart,
  moveDeathwatchPart,
  partCircles,
  partDamage as deathwatchPartDamage,
  partRadius,
  partsLeave as deathwatchPartsLeave,
  partSparks,
  strikePart as hitDeathwatchPart,
} from "./deathwatch-parts.ts";
import {
  addWalkingLeaf,
  botSkipsLeaf,
  hurtWalkingLeaf,
  isLeafHarmless,
  isLeafUntouchable,
  moveWalkingLeaf,
  walkingLeafDamage,
  walkingLeafDied,
  walkingLeafRadius,
} from "./walkingleaf.ts";
import {
  addFallenLeaves,
  addNoNymphs,
  leafRadius,
  leavesGo,
  moveFallenLeaf,
  moveLeafNymph,
  nymphRadius,
  leafNymphsLeave,
} from "./walkingleaf-brood.ts";

/**
 * The sim logic of each kind of enemy, in one record. Each kind has its own file with its start, its moves and its
 * attacks: `ants.ts`, `fireants.ts`, `leafcutters.ts`, `mosquitoes.ts`, `anopheles.ts`, `fireflies.ts`, `glowworms.ts`,
 * `caterpillars.ts`, `peacocks.ts`, `earwigs.ts`, `beetles.ts`, `bombardiers.ts`, `mortars.ts`, `stinkbugs.ts`, `wasps.ts` (the wasps
 * and their nests), `weavers.ts` (the orb weavers; their webs are in `webs.ts`), `argiopes.ts` and `mothers.ts`. The
 * record connects them to the parts of the sim that all enemies share: `enemies.ts` (the start and the moves),
 * `hits.ts` and `bot.ts`.
 *
 * A new kind of enemy needs: its numbers and the type of its group in a wave in `content/enemies.ts` (also its name in
 * `ENEMY_KINDS`), its group in `Wave` and in `GROUP_OF` in `content/waves.ts`, its own file, its type in the union
 * `Enemy` in `state.ts` and its entry here (it starts with `...PLAIN`). If it attacks in turns, also its field in
 * `Attacks` in `state.ts` and in `firstAttacks()`. The compiler shows each missing part.
 */

/** The enemies of one kind. */
export type EnemyOf<K extends EnemyKindName> = Extract<Enemy, { kind: K }>;

/**
 * A weapon whose hit can depend on the kind: a cherry stone, a seed of the "Pusteblume", the beam of the "Brennglas",
 * or the burst of a chestnut rocket (a blast).
 */
export type HitBy = "stone" | "fluff" | "beam" | "blast";

/**
 * The weapon that the bot takes against a kind: its own weapon (the weapon at the start), its primary weapon, the gas,
 * or its own weapon unless that is the burning glass (then the gas).
 */
export type BotWeapon = "own" | "primary" | "spray" | "notLens";

/**
 * The sim logic of one kind of enemy. Each field is required. `null` means that the kind has nothing special there: the
 * entries of the record start with `PLAIN` and set only their own fields.
 */
export type EnemyKindSim<K extends EnemyKindName> = {
  /**
   * Adds the enemies of the group of the kind to the end of the list. All wait out of the field. `createEnemies()` calls
   * it only for a kind that has a group in the wave. The `field` has other edges in a level from the side.
   */
  add: (group: GroupOf<K>, enemies: Enemy[], field: Field) => void;
  /**
   * Moves one enemy of the kind for one tick. `group` is the group of the kind in the wave. A wrapped enemy does not
   * move: `moveEnemies()` skips it.
   */
  move: (state: GameState, enemy: EnemyOf<K>, group: GroupOf<K>, events: SimEvent[]) => void;
  /**
   * Counts down to the next attack of the kind (its field in `state.attacks`) and starts the attack when it is time.
   * `free` are the enemies of the kind that are not wrapped, in the order of the list. `null` for a kind that does not
   * attack in turns. `moveEnemies()` calls it only for a kind that has a group in the wave.
   */
  startAttacks:
    ((state: GameState, free: EnemyOf<K>[], group: GroupOf<K>, events: SimEvent[]) => void) | null;
  /**
   * True while the enemy is out of reach, for example under the leaves: shots fly over it, and no weapon finds it
   * (`isReachable()`). `null`: every weapon reaches it.
   */
  hidden: ((enemy: EnemyOf<K>) => boolean) | null;
  /**
   * How deep the enemy is under the water of the pond now, from 0 (on the surface, or over it) to 1 (deep). Over
   * `UNDER_WATER`, no weapon reaches it and its body does not hurt: the player sees a dark shade in the water. `null`: the
   * kind does not dive. The sim sends `water-splash` when it breaks the surface.
   */
  under: ((enemy: EnemyOf<K>) => number) | null;
  /**
   * A cover around the enemy that catches each hit now, for example the ring of leaves of the giant leafcutter: the
   * place where it catches the hit (at its side to Seven), or null while there is none. A caught hit does nothing: no
   * damage, no hit of the enemy. `null`: the kind has no such cover.
   */
  shield: ((state: GameState, enemy: EnemyOf<K>) => Point | null) | null;
  /**
   * A hit of a weapon at the place `from` moves the enemy: a ball of the ball rollers rolls away from it. It comes just
   * before the damage. `null`: a hit does not move it.
   */
  push:
    | ((
        enemy: EnemyOf<K>,
        // A stone also tells its way: a lump of coal breaks across it.
        from: Point & { speedX?: number; speedY?: number },
        damage: number,
        events: SimEvent[],
      ) => void)
    | null;
  /**
   * True while the enemy stops each stone: no stone pierces it, and none bursts, burns or sticks on it. `null`: never.
   */
  solid: ((enemy: EnemyOf<K>) => boolean) | null;
  /**
   * The most enemies of this kind that one stone takes: it flies on through each one, as through thin air, until it took
   * this many. 0: a stone stops at its first hit, as usual.
   */
  flimsy: number;
  /**
   * True if a shot at this x flies over the enemy now, for example over the outer turns of a millipede that is rolled up.
   * `null`: each shot that touches it hits it.
   */
  flownOver: ((enemy: EnemyOf<K>, x: number) => boolean) | null;
  /** A shell that takes a hit before the body. Returns true if it took the hit: then the body is not hurt. */
  shell:
    ((enemy: EnemyOf<K>, damage: number, events: SimEvent[], state: GameState) => boolean) | null;
  /** Comes after each hit on the body, also after the last one. `before` is the hit points before the hit. */
  onHurt:
    ((state: GameState, enemy: EnemyOf<K>, before: number, events: SimEvent[]) => void) | null;
  /** Comes when a hit kills the enemy, after its loot. */
  onDeath: ((state: GameState, enemy: EnemyOf<K>) => void) | null;
  /**
   * True when the fuse of the enemy is over: it bursts in this tick, without a weapon. `blastHits()` removes it, with no
   * loot, and calls its `onDeath`.
   */
  fuseOver: ((enemy: EnemyOf<K>) => boolean) | null;
  /** A burst of a caterpillar reaches the enemy: its fuse burns for a short time (a chain). `null`: it is hurt. */
  lightFuse: ((enemy: EnemyOf<K>) => void) | null;
  /** True while the gas cannot hurt the enemy. */
  gasProof: ((enemy: EnemyOf<K>) => boolean) | null;
  /** True while the net of a silk bomb cannot wrap the enemy, for example a boss in its cry. `null`: it can. */
  silkProof: ((enemy: EnemyOf<K>) => boolean) | null;
  /** True for a kind that stands or hangs at a fixed place: the air vortex hurts it, but does not pull it away. */
  rooted: boolean;
  /** True while the body of the enemy does not hurt Seven, for example in the entrance of a boss. `null`: it hurts. */
  harmless: ((enemy: EnemyOf<K>) => boolean) | null;
  /**
   * True if the enemy drops no loot when it dies: the spiderlings come again and again out of the egg sacs, and the
   * player must not farm them for pollen and drops. A boss drops its own shower of pollen (`onDeath`) and no drop.
   */
  lootless: boolean;
  /**
   * More parts of its body that hurt Seven, besides the circle of its radius: for example the seat of the queen of the
   * ants. `null`: none.
   */
  moreBodies: ((enemy: EnemyOf<K>) => Circle[]) | null;
  /** The radius of the body that hurts Seven, for a kind with bodies of different sizes. `null`: the one of the kind. */
  bodyRadius: ((enemy: EnemyOf<K>) => number) | null;
  /** The radius in which a weapon or a burst hits the enemy. `null`: the radius of its body. */
  targetRadius: ((enemy: EnemyOf<K>) => number) | null;
  /**
   * More parts of its body where a stone, a puff or a rocket hits the enemy, besides the circle of `targetRadius`: for
   * example the long arm of the dragonfly larva. `null`: none.
   */
  moreTargets: ((enemy: EnemyOf<K>) => Circle[]) | null;
  /** The damage of a hit of a weapon on the enemy. `null`: the full damage. */
  damage: ((enemy: EnemyOf<K>, by: HitBy, damage: number) => number) | null;
  /** True while a cover takes the force of a stone: the stone makes sparks. */
  sparks: ((enemy: EnemyOf<K>) => boolean) | null;
  /** The spots that a touch of its body (or its sting) costs Seven. `null`: one spot. */
  stingSpots: number | null;
  /** True if its shell is a mirror: the beam of the burning glass glances off it and does no harm. */
  mirrorsBeam: boolean;
  /**
   * The line of its attack while it attacks in a straight line (it blinks before the attack, dives, rams or drops): its
   * place and its fixed direction. `null` at other times. The bot gets out of the line, and the view turns the figure at
   * once to the line.
   */
  inLine: ((enemy: EnemyOf<K>) => Heading | null) | null;
  /** True while the bot does not take the enemy as its target: it only gets out of its way. */
  botIgnores: ((enemy: EnemyOf<K>) => boolean) | null;
  /** The distance that the bot keeps from the enemy now: nearer, it flies straight away. `null`: no distance now. */
  botKeep: ((enemy: EnemyOf<K>) => number | null) | null;
  /** The weapon that the bot takes when the enemy is its target. */
  botWeapon: (enemy: EnemyOf<K>) => BotWeapon;
};

/**
 * The fields of a kind that has nothing special there. Each entry of the record starts with it and sets the fields that
 * its kind needs. `add`, `move` and `botWeapon` have no default: each kind decides them.
 */
const PLAIN = {
  startAttacks: null,
  hidden: null,
  under: null,
  shield: null,
  push: null,
  solid: null,
  flimsy: 0,
  flownOver: null,
  shell: null,
  onHurt: null,
  onDeath: null,
  fuseOver: null,
  lightFuse: null,
  gasProof: null,
  silkProof: null,
  rooted: false,
  harmless: null,
  lootless: false,
  moreBodies: null,
  bodyRadius: null,
  targetRadius: null,
  moreTargets: null,
  damage: null,
  sparks: null,
  stingSpots: null,
  mirrorsBeam: false,
  inLine: null,
  botIgnores: null,
  botKeep: null,
};

/** A water strider in its leap is over Seven for this time. */
const LEAP_HIGH_TICKS = ticksOf(STRIDER.leap.flightSeconds * 0.75);
/** The bot keeps this distance from a house fly that flies away after its attack. */
const HOUSEFLY_KEEP = 115;
/** The bot keeps this much more than the radius of a ball of a guard ant from it. */
const GUARD_KEEP = 140;

/** The bot keeps this much more than the radius of the ball of a cuckoo wasp from it. */
const CUCKOO_KEEP = 110;
/** The bot keeps this distance from a harlequin ladybug that dives or staggers. */
const HARLEQUIN_KEEP = 100;

/** The bot keeps this distance to the circle of the burst of a caterpillar. */
const BLAST_MARGIN = 40;
/** The bot keeps this distance to a beetle that is stuck or climbs back. */
const BEETLE_DISTANCE = 150;
/** The bot keeps this distance from a spiderling: they come in a swarm. */
const SPIDERLING_DISTANCE = 70;
/** The bot keeps this distance to each caterpillar of a chain of processionary caterpillars. */
const CHAIN_DISTANCE = 110;
/** The bot keeps this distance to a caterpillar of the peacock butterfly: the gaps of its rings grow with it. */
const PEACOCK_DISTANCE = 280;

const ENEMY_SIMS: { [K in EnemyKindName]: EnemyKindSim<K> } = {
  ant: {
    ...PLAIN,
    add: addAnts,
    move: moveAnt,
    botWeapon: () => "own",
  },
  // The carpenter ant reuses the block of the flying ants (see `carpenters.ts`).
  carpenter: {
    ...PLAIN,
    // In its rage, it still turns to Seven: only its dive is a line.
    inLine: (carpenter) => (carpenter.state === "diving" ? carpenter : null),
    // The bot does not follow a carpenter ant out of its place. One that comes back from the top edge is high up: the
    // gas would lead the bot into the block.
    botIgnores: (carpenter) => isDiving(carpenter) || carpenter.state === "returning",
    add: addCarpenters,
    move: moveCarpenter,
    // A hit wakes it: it dives at Seven.
    onHurt: (state, carpenter) => {
      wakeCarpenter(state, carpenter);
    },
    botWeapon: () => "own",
  },
  // The fire ant reuses the block of the flying ants (see `fireants.ts`).
  fireant: {
    ...PLAIN,
    add: addFireAnts,
    move: moveFireAnt,
    // Its death makes its neighbors angry.
    onDeath: alarmNeighbors,
    botWeapon: () => "own",
  },
  // The wood ant flies in a block, and sprays a fan in turns (see `woodants.ts`).
  woodant: {
    ...PLAIN,
    add: addWoodAnts,
    move: moveWoodAnt,
    startAttacks: startWoodAntAttacks,
    botWeapon: () => "own",
  },
  // The army ant flies in long columns through the field (see `armyants.ts`). Out of the field, between two laps, the
  // bot does not aim at it.
  armyant: {
    ...PLAIN,
    add: addArmyAnts,
    move: (state, ant) => {
      moveArmyAnt(state, ant);
    },
    botIgnores: isOutOfField,
    botWeapon: () => "own",
  },
  // The kamikaze ant flies in a block, and dives at Seven in turns. Each death is a burst in a ring of drops (see
  // `kamikazes.ts`).
  kamikaze: {
    ...PLAIN,
    add: addKamikazes,
    move: (state, ant, block, events) => {
      moveKamikaze(state, ant, block, events);
    },
    startAttacks: startKamikazeAttacks,
    onDeath: burstRing,
    fuseOver: kamikazeBursts,
    // No line for its dive: its way bends after Seven, and it bursts near him. A step to the side does not help. The
    // bot shoots it instead, so that it bursts far from him. (With the line, the bot lost 3.2 to 4.4 spots in a game,
    // not 0.6 to 1.3.)
    botWeapon: () => "own",
  },
  // The hover fly flies in a block, and shadows Seven in turns (see `hoverflies.ts`).
  hoverfly: {
    ...PLAIN,
    add: addHoverflies,
    move: moveHoverfly,
    startAttacks: startHoverflyAttacks,
    // It stands still over the place where its string falls: the bot leaves that line. It does not flee before: the
    // hover fly would follow it.
    inLine: (fly) => (fly.state === "shooting" ? fly : null),
    // The bot does not hunt a shadow: it keeps its distance to him, and the two flew from edge to edge for ever.
    botIgnores: (fly) => isShadowing(fly) && fly.state !== "shooting",
    botWeapon: () => "own",
  },
  // The trap-jaw ant floats in a row, and in turns jumps near Seven and snaps: its ring of shock hurts him (see
  // `trapjaws.ts`).
  trapjaw: {
    ...PLAIN,
    add: addTrapjaws,
    move: moveTrapjaw,
    startAttacks: startTrapjawAttacks,
    moreBodies: (ant) => {
      const shock = shockOf(ant);
      return shock === null ? [] : [shock];
    },
    // The bot keeps away from a trap-jaw ant that braces itself or snaps near it.
    botKeep: (ant) =>
      ant.state === "bracing" || ant.state === "snapping" ? TRAPJAW.shockRadius + 40 : null,
    botWeapon: () => "own",
  },
  // The leafcutter ant reuses the block of the flying ants (see `leafcutters.ts`).
  leafcutter: {
    ...PLAIN,
    add: addLeafcutters,
    // It cuts leaves that fall as a curtain (`state.leaves`).
    move: moveLeafcutter,
    botWeapon: () => "own",
  },
  mosquito: {
    ...PLAIN,
    // It blinks, then it dives at Seven in a straight line.
    inLine: (mosquito) =>
      mosquito.state === "warning" || mosquito.state === "diving" ? mosquito : null,
    add: addMosquitoes,
    move: moveMosquito,
    startAttacks: startMosquitoAttacks,
    botWeapon: () => "own",
  },
  // The malaria mosquito flies in squads as the mosquito does (see `anopheles.ts`).
  anopheles: {
    ...PLAIN,
    // It blinks, then it dives in a straight line, blinks again and dives in a new straight line.
    inLine: (mosquito) =>
      mosquito.state === "warning" ||
      mosquito.state === "diving" ||
      mosquito.state === "kinking" ||
      mosquito.state === "plunging"
        ? mosquito
        : null,
    add: addAnopheles,
    move: moveAnopheles,
    startAttacks: startAnophelesAttacks,
    botWeapon: () => "own",
  },
  // The fireflies blink in rhythms that drift together, and spit a volley when all are in the rhythm (see
  // `fireflies.ts`).
  firefly: {
    ...PLAIN,
    add: addFireflies,
    move: moveFirefly,
    startAttacks: startFireflyVolley,
    // A hit throws it out of the rhythm of the swarm.
    onHurt: (_state, firefly) => {
      stumble(firefly);
    },
    // A firefly that a female lured flies low, near the bot: the bot keeps away from it.
    botKeep: (firefly) => (firefly.pull > 0.3 ? GLOWWORM_KEEP : null),
    botWeapon: () => "own",
  },
  // The female of the firefly sits on its blade of grass and lures the males (see `glowworms.ts`).
  glowworm: {
    ...PLAIN,
    add: addGlowworms,
    move: moveGlowworm,
    startAttacks: startGlowwormCalls,
    // The leaves of her bud catch each hit. She is open only for her call.
    shell: isBud,
    sparks: isBud,
    gasProof: isBud,
    botIgnores: isBud,
    botWeapon: () => "own",
  },
  caterpillar: {
    ...PLAIN,
    add: addCaterpillars,
    move: moveCaterpillar,
    // The bot keeps out of the burst of a caterpillar that swells.
    botKeep: (caterpillar) =>
      caterpillar.state === "fusing" ? CATERPILLAR.blastRadius + BLAST_MARGIN : null,
    // A dead caterpillar bursts: `blastHits()` makes the burst in the same tick.
    onDeath: (state, caterpillar) => {
      state.blasts.push({ x: caterpillar.x, y: caterpillar.y });
    },
    fuseOver: fuseIsOver,
    lightFuse: lightChain,
    botWeapon: () => "own",
  },
  // The caterpillar of the peacock butterfly drifts and swells as the caterpillar does (see `peacocks.ts`).
  peacock: {
    ...PLAIN,
    add: addPeacocks,
    move: moveCaterpillar,
    // Dead by a weapon or by its fuse: it shoots its spines.
    onDeath: shootSpines,
    fuseOver: fuseIsOver,
    lightFuse: lightChain,
    // The bot keeps away from it: far away, the gaps in the ring of spines are wide.
    botKeep: (peacock) => (peacock.state === "waiting" ? null : PEACOCK_DISTANCE),
    botWeapon: () => "own",
  },
  // The chains of processionary caterpillars: the head moves the chain (see `processionaries.ts`).
  processionary: {
    ...PLAIN,
    add: addProcessionaries,
    move: moveProcessionary,
    // When the head dies, the next caterpillar is the new head.
    onDeath: passTheHead,
    // A touch costs a spot: the bot keeps away from the chain and shoots it from below.
    botKeep: (caterpillar) => (caterpillar.state === "waiting" ? null : CHAIN_DISTANCE),
    botWeapon: () => "own",
  },
  earwig: {
    ...PLAIN,
    // The bot does not follow an earwig that sweeps across the field with open wings: it gets out of its line.
    botIgnores: isOpenEarwig,
    add: addEarwigs,
    move: moveEarwig,
    startAttacks: startEarwigAttacks,
    targetRadius: earwigTargetRadius,
    damage: earwigDamage,
    sparks: isArmored,
    // The closed wing covers take most of the force of a stone or the heat of the lens: the bot takes the gas.
    botWeapon: (earwig) => (isArmored(earwig) ? "spray" : "own"),
  },
  beetle: {
    ...PLAIN,
    // It blinks, then it rams in a straight line.
    inLine: (beetle) => (beetle.state === "warning" || beetle.state === "ramming" ? beetle : null),
    // An angry beetle thrusts too fast to dodge: while it attacks, the bot keeps out of the reach of its thrusts. The
    // bot also keeps away from a beetle that is stuck or climbs back, and shoots it from a distance.
    botKeep: (beetle) => {
      const attacks = beetle.state === "warning" || beetle.state === "ramming";
      if (attacks && !hasPlates(beetle)) return BEETLE.thrustReach + 80;
      return beetle.state === "stuck" || beetle.state === "climbing" ? BEETLE_DISTANCE : null;
    },
    add: addBeetles,
    move: moveBeetle,
    startAttacks: startBeetleAttacks,
    shell: breakArmor,
    // The gas cannot crack the plates of a beetle.
    gasProof: hasPlates,
    damage: beetleDamage,
    // With armor, the gas cannot crack it. Without armor, the bot keeps away from its thrusts, out of the reach of the
    // gas. Both times, the bot takes its primary weapon.
    botWeapon: () => "primary",
  },
  // The rose chafer floats in a row as the beetles do, and comes back from the top edge as the carpenter ant does
  // (see `chafers.ts`).
  chafer: {
    ...PLAIN,
    // It blinks, then it drops straight down.
    inLine: (chafer) => (chafer.state === "warning" || chafer.state === "dropping" ? chafer : null),
    add: addChafers,
    move: moveChafer,
    startAttacks: startChaferAttacks,
    // A hit disturbs it: it drops on Seven.
    onHurt: (state, chafer) => {
      disturbChafer(state, chafer);
    },
    mirrorsBeam: true,
    botWeapon: () => "notLens",
  },
  // The guard ant floats in a row as the rose chafer does. Its attack is the armored ball (see `guards.ts`).
  guard: {
    ...PLAIN,
    add: addGuards,
    move: moveGuard,
    startAttacks: startGuardAttacks,
    // Its armor takes most of a hit, with sparks. As a ball, nothing hurts it; dazed, its armor is open.
    damage: (guard, _by, damage) => guardDamage(guard, damage),
    sparks: (guard) => guard.state !== "dazed",
    gasProof: isBall,
    silkProof: isBall,
    // Dazed, it floats limp: its body does not hurt Seven, also not at the start of its way back. Else a guard that was
    // dazed on Seven would hurt him at once, with no warning.
    harmless: isGuardHarmless,
    // The bot does not aim at a ball: it keeps away from it.
    botIgnores: isBall,
    botKeep: (guard) => (isBall(guard) ? GUARD.ballRadius + GUARD_KEEP : null),
    botWeapon: () => "own",
  },
  bombardier: {
    ...PLAIN,
    add: addBombardiers,
    move: moveBombardier,
    startAttacks: startBombardierAttacks,
    // A bombardier floats high and shoots far: the short gas does not reach it.
    botWeapon: () => "primary",
  },
  // The mortar beetle floats and aims as the bombardier does (see `mortars.ts`). It lobs a hot bubble.
  mortar: {
    ...PLAIN,
    add: addMortars,
    move: moveMortar,
    startAttacks: startMortarAttacks,
    // It floats high, as the bombardier: the short gas does not reach it.
    botWeapon: () => "primary",
  },
  stinkbug: {
    ...PLAIN,
    add: addStinkbugs,
    move: moveStinkbug,
    startAttacks: startStinkbugAttacks,
    // A hurt stink bug can puff a cloud.
    onHurt: stinkOfHurtBug,
    // A stink bug does not care about the citronella: its own stink is stronger (the user's wish).
    gasProof: () => true,
    // A stink bug flies high, and under it, its puffs of stink come down.
    botWeapon: () => "primary",
  },
  nest: {
    ...PLAIN,
    add: addNests,
    move: moveNest,
    // The wasps start the attacks of the wasps that come out of the nest.
    startAttacks: null,
    // A broken nest makes its wasps angry.
    onDeath: (state, nest) => {
      enrageWasps(state, nest.id);
    },
    // A nest has many hit points: the gas is weak against one hard enemy.
    botWeapon: () => "primary",
  },
  wasp: {
    ...PLAIN,
    add: addWasps,
    move: moveWasp,
    startAttacks: startWaspAttacks,
    botWeapon: () => "own",
  },
  // The hornet flies as a wasp does, with the flight of `wasps.ts` (see `hornets.ts`).
  hornet: {
    ...PLAIN,
    add: addHornets,
    move: moveHornet,
    startAttacks: startHornetAttacks,
    stingSpots: HORNET.stingSpots,
    // A hornet is one tough target: the bot takes its primary weapon, as against a beetle.
    botWeapon: () => "primary",
  },
  // The leader of a squad of harlequin ladybugs. He shares the moves of the others (see `harlequins.ts`).
  harlequinlead: {
    ...PLAIN,
    add: addHarlequinLeads,
    move: moveHarlequin,
    inLine: harlequinLine,
    // Without him, the squad is disordered for a while.
    onDeath: harlequinLeadDied,
    botKeep: (lead) => (lead.state === "diving" ? HARLEQUIN_KEEP : null),
    botWeapon: () => "primary",
  },
  harlequin: {
    ...PLAIN,
    add: addHarlequins,
    move: moveHarlequin,
    startAttacks: startHarlequinAttacks,
    inLine: harlequinLine,
    // Its wing mate gets furious.
    onDeath: harlequinDied,
    // The bot keeps out of the way of a dive and of one that staggers. It does not chase one in its loop.
    botKeep: (pilot) =>
      pilot.state === "diving" || pilot.state === "confused" ? HARLEQUIN_KEEP : null,
    botIgnores: (pilot) => pilot.state === "looping" || pilot.state === "showing",
    botWeapon: () => "primary",
  },
  // A hit rolls the cuckoo wasp up into a ball that bounces (see `cuckoowasps.ts` and `cuckoo-balls.ts`).
  cuckoowasp: {
    ...PLAIN,
    add: addCuckooWasps,
    move: moveCuckooWasp,
    startAttacks: startCuckooAttacks,
    inLine: cuckooLine,
    push: pushCuckoo,
    // As a ball, nothing gets through its armor. A stone bounces off with sparks and pushes it.
    solid: isCuckooBall,
    shell: isCuckooBall,
    sparks: isCuckooBall,
    gasProof: isCuckooBall,
    silkProof: isCuckooBall,
    onHurt: (_state, wasp, before, events) => {
      curlCuckoo(wasp, before, events);
    },
    harmless: isCuckooHarmless,
    // The bot does not aim at a ball: it keeps away from it.
    botIgnores: isCuckooBall,
    botKeep: (wasp) => (isCuckooBall(wasp) ? CUCKOO_WASP.ballRadius + CUCKOO_KEEP : null),
    botWeapon: () => "primary",
  },
  // The house fly jumps aside from a stone, and then hangs without breath (see `houseflies.ts`).
  housefly: {
    ...PLAIN,
    add: addHouseflies,
    move: moveHousefly,
    startAttacks: startHouseflyAttacks,
    // It buzzes, then it dashes through the place of Seven in a straight line.
    inLine: (fly) => (isCharging(fly) ? fly : null),
    // After its attack, it flies up at the side of the bot: the bot does not fly into it.
    botKeep: (fly) => (isLeaving(fly) ? HOUSEFLY_KEEP : null),
    botWeapon: () => "own",
  },
  // The fruit flies of a cloud (see `fruitflies.ts`). The cloud itself moves in `startAttacks` (see `fly-swarms.ts`).
  // The bot gets out of its shapes with `bot-flies.ts`.
  fruitfly: {
    ...PLAIN,
    add: addFruitflies,
    move: moveFruitfly,
    startAttacks: moveSwarms,
    flimsy: FRUIT_FLY.stoneFlies,
    targetRadius: () => FRUIT_FLY.targetRadius,
    botWeapon: () => "own",
  },
  // The greenbottle flies bomb runs in a line (see `greenbottles.ts`).
  greenbottle: {
    ...PLAIN,
    add: addGreenbottles,
    move: moveGreenbottle,
    // Its open bomb bay is its weak spot.
    damage: (fly, _by, damage) => greenbottleDamage(fly, damage),
    // Over the edge, between two runs, the bot does not aim at it.
    botIgnores: (fly) => fly.state === "turning",
    // It flies high, as a bombardier: the short gas does not reach it.
    botWeapon: () => "primary",
  },
  // The egg clusters come out of the greenbottles during the game (see `egg-clusters.ts`).
  eggcluster: {
    ...PLAIN,
    add: () => undefined,
    move: moveEggcluster,
    fuseOver: isOnGround,
    onDeath: eggclusterDied,
    lootless: true,
    inLine: clusterLine,
    // Low, the bot only gets out from under it.
    botIgnores: (cluster) => clusterLine(cluster) !== null,
    botWeapon: () => "own",
  },
  // The diving beetle hunts as a shade under the water, leaps out of it, and must breathe (see `divingbeetles.ts`).
  divingbeetle: {
    ...PLAIN,
    add: addDivingbeetles,
    move: moveDivingbeetle,
    startAttacks: startBeetleLeaps,
    under: (beetle) => beetle.depth,
    damage: (beetle, _by, damage) => beetleHit(beetle, damage),
    onHurt: (_state, beetle) => {
      beetle.hurtTicks = ticksOf(DIVING_BEETLE.hurtSeconds);
    },
    sparks: (beetle) => isCovered(beetle),
    // On the surface, it is slow: its body hurts only in the air.
    harmless: (beetle) => beetle.state !== "leaping" && beetle.state !== "plunging",
    // The bot leaves the place of the bubbles, and does not fly into the leap.
    botKeep: (beetle) =>
      beetle.state === "bubbling"
        ? DIVING_BEETLE.circle + 20
        : beetle.state === "leaping"
          ? DIVING_BEETLE.radius + 70
          : null,
    botIgnores: (beetle) => beetle.depth > 0.4 && !isBreathing(beetle),
    botWeapon: () => "own",
  },
  // The water scorpion drifts as a dead leaf and strikes with its front legs (see `waterscorpions.ts`).
  waterscorpion: {
    ...PLAIN,
    add: addWaterscorpions,
    move: moveWaterscorpion,
    startAttacks: moveScorpionPond,
    damage: (scorpion, _by, damage) => scorpionHit(scorpion, damage),
    onHurt: (_state, scorpion, _before, events) => {
      wakeScorpion(scorpion, events);
    },
    // A leaf on the water does not hurt: only its strike does, and the body of an awake one.
    harmless: isAsleep,
    moreBodies: clawsOf,
    botKeep: (scorpion) =>
      strikeWarning(scorpion) > 0 || strikePart(scorpion) > 0 ? WATER_SCORPION.reach + 45 : null,
    // The bot does not shoot down the field: it waits until a leaf comes back.
    botIgnores: (scorpion) => isAsleep(scorpion) && (scorpion.y < -110 || scorpion.y > 440),
    botWeapon: () => "own",
  },
  // The woodlice (see `woodlice.ts`): a hit rolls them up. What their balls do to the others is in `woodlouse-balls.ts`.
  woodlouse: {
    ...PLAIN,
    add: addWoodlice,
    move: moveWoodlouse,
    startAttacks: startWoodlouseAttacks,
    push: pushWoodlouse,
    inLine: woodlouseLine,
    botWeapon: () => "own",
  },
  // The cockroaches (see `cockroaches.ts`): at their end, the head pops off, and the body runs on for a moment.
  cockroach: {
    ...PLAIN,
    add: addCockroaches,
    move: moveCockroach,
    startAttacks: startCockroachAttacks,
    damage: (roach, _by, damage) => roachDamage(roach, damage),
    shell: (roach, damage, events, state) => popHead(state, roach, damage, events),
    onDeath: endRun,
    fuseOver: isRunOver,
    harmless: (roach) => roach.state === "squeezing" || isCourtHarmless(roach),
    inLine: roachLine,
    // The body without a head is beaten already: the bot only keeps away from it.
    botIgnores: isHeadless,
    botKeep: (roach) => (isHeadless(roach) ? COCKROACH.radius + 70 : null),
    botWeapon: () => "own",
  },
  // The meal moths around the lamps (see `mealmoths.ts`). Their flocks move in `startAttacks` (see `moth-flocks.ts`). The bot
  // gets out of their line and their dust (`bot-lightfolk.ts`).
  mealmoth: {
    ...PLAIN,
    add: addMealmoths,
    move: moveMealmoth,
    startAttacks: moveFlocks,
    targetRadius: () => MEAL_MOTH.targetRadius,
    // The leader with the moon in its eyes is tougher, and a hit makes its light flare up.
    damage: (moth, _by, damage) => (moth.moon ? damage * MEAL_MOTH.moon.damage : damage),
    onHurt: flareMoon,
    // Dazzled by a flare, it attacks nobody.
    harmless: (moth) => moth.state === "lured",
    inLine: lineOfMoth,
    botWeapon: () => "own",
  },
  // The silverfish on the joints of the floor (see `silverfish.ts`). Their shoals move in `startAttacks` (see `shoals.ts`).
  silverfish: {
    ...PLAIN,
    add: addSilverfish,
    move: moveSilverfish,
    startAttacks: moveShoals,
    onHurt: (_state, fish, _before, events) => {
      scalesFly(fish, events);
    },
    moreBodies: backOfSilverfish,
    moreTargets: backOfSilverfish,
    botIgnores: isSilverfishOut,
    botWeapon: () => "own",
  },
  // The fungus gnats (see `fungusgnats.ts`): they rise in columns out of the soil, and dive from their places at the top.
  fungusgnat: {
    ...PLAIN,
    add: addFungusgnats,
    move: moveFungusgnat,
    startAttacks: startGnatAttacks,
    // In the soil, also under the crumbs of the warning, no weapon reaches it, and it does not hurt.
    hidden: isInSoil,
    harmless: isInSoil,
    inLine: lineOfGnat,
    // The bot gets out of a column and a dive, and shoots at the gnats at their places.
    botIgnores: (gnat) => isInSoil(gnat) || gnat.state === "rising" || gnat.state === "diving",
    botWeapon: () => "own",
  },
  // The whiteflies in their clouds (see `whiteflies.ts`). The clouds move in `startAttacks`. A dead fly breaks its cloud.
  whitefly: {
    ...PLAIN,
    add: addWhiteflies,
    move: (state, fly) => {
      moveWhitefly(state, fly);
    },
    startAttacks: moveClouds,
    damage: whiteflyDamage,
    onHurt: (state, fly, _before, events) => {
      splitCloud(state, fly, events);
    },
    inLine: lineOfWhitefly,
    botWeapon: () => "own",
  },
  // The froghoppers (see `froghoppers.ts`): each leap leaves a ball of foam that stops the stones.
  froghopper: {
    ...PLAIN,
    add: addFroghoppers,
    move: moveFroghopper,
    startAttacks: startFroghopperAttacks,
    // High in its leap, it is over Seven.
    harmless: isOverSeven,
    inLine: lineOfHopper,
    // In the air it is too fast for the bot: it waits for the landing. After a pounce, it keeps away from it.
    botIgnores: (hopper) => hopper.state === "leaping",
    botKeep: (hopper) =>
      hopper.pounce && hopper.state === "landing" ? FROGHOPPER.radius + 80 : null,
    botWeapon: () => "own",
  },
  // The whirligig beetles in their whirls (see `whirligigs.ts`). The whirls move in `startAttacks` (see `whirls.ts`).
  whirligig: {
    ...PLAIN,
    add: addWhirligigs,
    move: moveWhirligig,
    startAttacks: moveWhirls,
    under: depthOfWhirligig,
    // A hit frightens the ones around it: they dive.
    onHurt: (state, beetle, _before, events) => {
      frightenWhirl(state, beetle, events);
    },
    // Its whirl throws it: it skips over the water in a straight line.
    inLine: lineOfWhirligig,
    botIgnores: (beetle) => beetle.state === "diving" || beetle.state === "skipping",
    botWeapon: () => "own",
  },
  // The water striders (see `striders.ts`). Their rings and spouts are in `strider-rings.ts`.
  strider: {
    ...PLAIN,
    add: addStriders,
    move: moveStrider,
    startAttacks: startConcerts,
    // Without it, its ring breaks.
    onDeath: striderDied,
    // High in its leap, it is over Seven: only its landing hurts. The bot leaves the mark of the landing.
    harmless: (strider) => strider.state === "leaping" && strider.stateTicks < LEAP_HIGH_TICKS,
    botKeep: (strider) => (strider.state === "landed" ? STRIDER.leap.reach + 50 : null),
    botIgnores: (strider) => landingOf(strider) !== null,
    botWeapon: () => "primary",
  },
  // The damselflies (see `damselflies.ts`): two steps aside, then they are out of breath.
  damselfly: {
    ...PLAIN,
    add: addDamselflies,
    move: moveDamselfly,
    startAttacks: startWheels,
    damage: (fly, _by, damage) => damselflyDamage(fly, damage),
    inLine: dartLine,
    botIgnores: (fly) => fly.state === "darting" || fly.state === "returning",
    botWeapon: () => "primary",
  },
  // The mayflies in their columns (see `mayflies.ts`). Their skins are in `state.attacks.mayfly`.
  mayfly: {
    ...PLAIN,
    add: addMayflies,
    move: moveMayfly,
    startAttacks: moveSwarmOfMayflies,
    hidden: isMoulting,
    under: depthOfMayfly,
    harmless: isTired,
    // The first hit takes only its skin.
    shell: (fly, _damage, events, state) => moult(state, fly, events),
    // It falls straight down at its mark. The bot leaves the line only just before.
    inLine: fallLine,
    botWeapon: () => "primary",
  },
  // The cellar spiders (see `cellarspiders.ts`). Their loops and their rope are in `silk-loops.ts`.
  cellarspider: {
    ...PLAIN,
    add: addCellarSpiders,
    move: moveCellarSpider,
    startAttacks: startSilk,
    push: touchSpider,
    // A stone makes it whirl. A burst and a fire do not.
    onHurt: (state, spider, _before, events) => {
      startleSpider(state, spider, events);
    },
    damage: spiderDamage,
    // High up on its thread, it is over Seven.
    harmless: (spider) => spider.state === "lowering",
    // The bot aims at it again before the whirl ends: it waits for its breath, and does not fly to the next one.
    botIgnores: isWhirling,
    botWeapon: () => "primary",
  },
  // The millipedes (see `millipedes.ts`): each segment is an enemy, and the head moves them all.
  millipede: {
    ...PLAIN,
    add: addMillipedes,
    move: moveMillipede,
    onHurt: hurtMillipede,
    onDeath: millipedeDied,
    fuseOver: isBroken,
    flownOver: isFlownOver,
    harmless: (segment) => segment.state === "bursting",
    damage: millipedeDamage,
    botIgnores: (segment) => segment.state === "bursting",
    botWeapon: () => "primary",
  },
  weaver: {
    ...PLAIN,
    add: addWeavers,
    move: moveWeaver,
    startAttacks: startWeaverAttacks,
    // A dead weaver leaves its web: the web tears loose.
    onDeath: (state, weaver) => {
      dropWeb(state, weaver.id);
    },
    // A weaver sits behind its web: the stones and the beam open a hole in the web. The gas reaches it only from near,
    // where it bites.
    botWeapon: () => "primary",
  },
  // The wasp spider lives as the orb weaver does (see `argiopes.ts`). Its web has a band that stones bounce off.
  argiope: {
    ...PLAIN,
    add: addArgiopes,
    move: moveArgiope,
    startAttacks: startArgiopeAttacks,
    // A dead spider leaves its web: the web tears loose.
    onDeath: (state, spider) => {
      dropWeb(state, spider.id);
    },
    // Its band sends the stones back: the bot takes the gas, which goes through the web and reaches it from near.
    botWeapon: () => "notLens",
  },
  // The spider mother swings on her thread and carries her egg sac (see `mothers.ts`).
  mother: {
    ...PLAIN,
    add: addMothers,
    move: moveMother,
    // Her egg sac falls.
    onDeath: releaseSac,
    botWeapon: () => "primary",
  },
  // The egg sac comes with its mother during the game. It bursts when it is ripe.
  eggsac: {
    ...PLAIN,
    add: () => undefined,
    move: moveEggsac,
    fuseOver: isRipe,
    // Shot before it is ripe, it lets no spiderling out. Ripe, it bursts into the brood.
    onDeath: (state, sac) => {
      if (isRipe(sac)) hatch(state, sac);
    },
    botWeapon: () => "primary",
  },
  // The spiderlings come out of a ripe egg sac during the game.
  spiderling: {
    ...PLAIN,
    add: () => undefined,
    // A spiderling out of a cocoon of the cave has no group in the wave: `hanging-cocoons.ts` moves it.
    move: (state, spiderling) => {
      if (spiderling.loose !== true) moveSpiderling(state, spiderling);
    },
    lootless: true,
    // A swarm of weak spiderlings: the bot keeps away from each one and shoots it.
    botKeep: (spiderling) => (spiderling.state === "crawling" ? SPIDERLING_DISTANCE : null),
    botWeapon: () => "own",
  },
  // The boss of the tutorial (see `bigcaterpillar.ts`). Nothing hurts it in its entrance. Its head up is its weak spot.
  bigcaterpillar: {
    ...PLAIN,
    add: addBigCaterpillar,
    move: moveBigCaterpillar,
    damage: (boss, _by, damage) => caterpillarDamage(boss, damage),
    gasProof: isCaterpillarUntouchable,
    // The silk would stop its cry: nothing touches it in its entrance and its cries.
    silkProof: isCaterpillarUntouchable,
    // In its entrance and its cries, nothing hurts Seven: also its body does not.
    harmless: isCaterpillarUntouchable,
    onHurt: (state, boss, before, events) => {
      hurtBigCaterpillar(state, boss, before, events);
    },
    onDeath: bigCaterpillarDied,
    lootless: true,
    botIgnores: isCaterpillarUntouchable,
    botWeapon: () => "own",
  },
  // The mini boss of chapter 1 (see `seedcracker.ts`). Nothing hurts it in its entrance and its cries. Its head down
  // (when it squeezes a seed) and its daze after its leap are its weak spot. In the air of its leap, it is over Seven.
  seedcracker: {
    ...PLAIN,
    add: addSeedCracker,
    move: moveSeedCracker,
    damage: (boss, _by, damage) => seedCrackerDamage(boss, damage),
    gasProof: isSeedCrackerUntouchable,
    silkProof: isSeedCrackerUntouchable,
    harmless: isSeedCrackerHarmless,
    // Its leap goes in a straight line to the mark: the bot gets out of it.
    inLine: leapLine,
    onHurt: (_state, boss, before, events) => {
      hurtSeedCracker(boss, before, events);
    },
    onDeath: seedCrackerDied,
    lootless: true,
    // The bot does not aim at it while nothing hurts it, and in the air of its leap.
    botIgnores: isSeedCrackerHarmless,
    botWeapon: () => "own",
  },
  // A big seed of the seed cracker (see `bigseeds.ts`): it bounces through the field. Its kind removes the seeds that
  // left the field. It drops its own pollen.
  bigseed: {
    ...PLAIN,
    add: addBigSeeds,
    move: moveBigSeed,
    startAttacks: (state) => {
      seedsLeave(state);
    },
    onDeath: bigSeedDied,
    lootless: true,
    botWeapon: () => "own",
  },
  // The boss of chapter 1 (see `antqueen.ts`). Nothing hurts her in her entrance. The open skin of her back part is
  // her weak spot.
  // A prototype of a mini boss (see `giantcutter.ts`). Nothing hurts her in her entrance and her cries. While she whets
  // her jaws after a throw, and while she is dizzy after her whirl, she is open. The pieces of her whirl hurt Seven.
  giantcutter: {
    ...PLAIN,
    add: addGiantCutter,
    move: moveGiantCutter,
    damage: (boss, _by, damage) => cutterDamage(boss, damage),
    // In her whirl, her ring catches each shot, the beam and the bursts at its edge, and it blows the gas and the net
    // of a silk bomb away: nothing hurts her.
    targetRadius: cutterTargetRadius,
    shield: ringCatch,
    gasProof: isCutterShielded,
    silkProof: isCutterShielded,
    harmless: isCutterUntouchable,
    moreBodies: whirlPieces,
    onHurt: (_state, boss, before, events) => {
      hurtGiantCutter(boss, before, events);
    },
    onDeath: giantCutterDied,
    lootless: true,
    botIgnores: isCutterShielded,
    // The bot keeps out of the ring of her whirl.
    botKeep: cutterKeep,
    botWeapon: () => "own",
  },
  // A leaf blade of the giant leafcutter (see `leafblades.ts`): it flies on an arc. Its kind removes the blades that left
  // the field. The bot gets out of its way and does not aim at it; two stones tear it.
  leafblade: {
    ...PLAIN,
    add: addLeafBlades,
    move: (_state, blade) => {
      moveLeafBlade(blade);
    },
    startAttacks: (state) => {
      bladesLeave(state);
    },
    inLine: bladeLine,
    lootless: true,
    botIgnores: () => true,
    botWeapon: () => "own",
  },
  // A prototype of a mini boss (see `bulletant.ts`). Nothing hurts her in her entrance and her cries. She pants after
  // her sprints: her weak spot. Her sting hurts more than other bodies.
  bulletant: {
    ...PLAIN,
    add: addBulletAnt,
    move: moveBulletAnt,
    damage: (boss, _by, damage) => bulletAntDamage(boss, damage),
    gasProof: isBulletAntUntouchable,
    silkProof: isBulletAntUntouchable,
    harmless: isBulletAntUntouchable,
    stingSpots: BULLET_ANT.stingSpots,
    // Her head and her sting reach out of the circle of her body.
    moreBodies: bulletAntParts,
    // Her sprint goes in a straight line: the bot gets out of it.
    inLine: sprintLine,
    onHurt: (_state, boss, before, events) => {
      hurtBulletAnt(boss, before, events);
    },
    onDeath: bulletAntDied,
    lootless: true,
    botIgnores: isBulletAntUntouchable,
    // The bot keeps away from her body: she flies fast, and her sting costs two spots. Also while she pants.
    botKeep: bulletAntKeep,
    botWeapon: () => "own",
  },
  antqueen: {
    ...PLAIN,
    add: addAntQueen,
    move: moveAntQueen,
    damage: (queen, _by, damage) => queenDamage(queen, damage),
    gasProof: isQueenUntouchable,
    silkProof: isQueenUntouchable,
    harmless: isQueenHarmless,
    // Her seat, the cap of an acorn, hurts Seven too.
    moreBodies: queenSeat,
    // She rams through the field in a straight line.
    inLine: queenLine,
    onHurt: (_state, queen, before, events) => {
      hurtAntQueen(queen, before, events);
    },
    onDeath: antQueenDied,
    lootless: true,
    botIgnores: botIgnoresQueen,
    botKeep: queenKeep,
    botWeapon: () => "own",
  },
  // The boss of chapter 2 (see `stagbeetle.ts`). Nothing hurts him in his entrance and his cries. In phase 2, his closed
  // armor makes sparks. The waves of his stamps and the snap of his antlers have their own checks in `hits.ts`.
  stagbeetle: {
    ...PLAIN,
    add: addStagBeetle,
    move: moveStagBeetle,
    damage: (boss, _by, damage) => stagDamage(boss, damage),
    sparks: isStagArmored,
    gasProof: (boss) => isStagUntouchable(boss) || isStagArmored(boss),
    silkProof: isStagUntouchable,
    harmless: isStagUntouchable,
    // His antlers and his back part reach out of the circle of his body.
    moreBodies: stagParts,
    // His charge goes along a lane: the bot gets out of it.
    inLine: stagLine,
    onHurt: (state, boss, before, events) => {
      hurtStagBeetle(state, boss, before, events);
    },
    onDeath: stagBeetleDied,
    lootless: true,
    botIgnores: botIgnoresStag,
    botKeep: stagKeep,
    botWeapon: () => "own",
  },
  // The boss of chapter 5 (see `ironwoodlouse.ts` and `iron-armor.ts`). Nothing hurts it in its entrance, in its cries and
  // high in the air. The plate that a hit finds decides how much goes through. Its bricks and its flames have their own check
  // in `hits.ts`.
  ironwoodlouse: {
    ...PLAIN,
    add: addIronWoodlouse,
    move: moveIronWoodlouse,
    push: hitIron,
    shell: (boss, _damage, events, state) => {
      // Each hit wears the plate. It never takes the hit away from the body.
      wearPlate(state, boss, events);
      return false;
    },
    damage: (boss, _by, damage) => ironDamage(boss, damage),
    sparks: ironSparks,
    gasProof: (boss) => isIronUntouchable(boss) || (!isIronOpen(boss) && platesLeft(boss) > 4),
    silkProof: (boss) => isIronUntouchable(boss) || isIronBall(boss) || boss.state === "pushing",
    harmless: isIronUntouchable,
    moreBodies: ironParts,
    moreTargets: ironParts,
    bodyRadius: ironRadius,
    targetRadius: ironRadius,
    onHurt: (state, boss, before, events) => {
      hurtIronWoodlouse(state, boss, before, events);
    },
    onDeath: ironWoodlouseDied,
    lootless: true,
    botIgnores: isIronUntouchable,
    botWeapon: () => "own",
  },
  // The boss of chapter 6 (see `mantis.ts`). Nothing hurts her in her entrance and her cries. While she prays on her stem,
  // her folded forelegs cover her: the stones make sparks. Her arms hurt Seven while they strike.
  mantis: {
    ...PLAIN,
    add: addMantis,
    move: moveMantis,
    damage: (boss, _by, damage) => mantisDamage(boss, damage),
    sparks: mantisSparks,
    gasProof: isMantisUntouchable,
    silkProof: isMantisUntouchable,
    harmless: isMantisHarmless,
    moreBodies: mantisBodies,
    moreTargets: mantisTargets,
    inLine: mantisLine,
    onHurt: (state, boss, before, events) => {
      hurtMantis(state, boss, before, events);
    },
    onDeath: mantisDied,
    lootless: true,
    botIgnores: isMantisUntouchable,
    botWeapon: () => "own",
  },
  // The egg case of the praying mantis (see `mantis-brood.ts`): a target on her stem. It does not hurt. It drops nothing.
  ootheca: {
    ...PLAIN,
    add: addNoMantisBrood,
    move: (state, ootheca, _group, events) => {
      moveOotheca(state, ootheca, events);
    },
    harmless: () => true,
    lootless: true,
    botWeapon: () => "own",
  },
  // Her nymphs: they hop at Seven. One that touched him, or that left the field, is gone. They drop nothing.
  mantisnymph: {
    ...PLAIN,
    add: addNoMantisBrood,
    move: (state, nymph) => {
      moveNymph(state, nymph);
    },
    startAttacks: (state, nymphs) => {
      nymphsLeave(state, nymphs);
    },
    lootless: true,
    botWeapon: () => "own",
  },
  // The boss of chapter 7 (see `greenknight.ts` and `greenknight-armor.ts`). Nothing hurts him in his entrance, in his cries
  // and high over the field. A hit wears the nearest plate of his armor.
  greenknight: {
    ...PLAIN,
    add: addGreenKnight,
    move: moveGreenKnight,
    hidden: isKnightAloft,
    push: (boss, seed, damage) => {
      hitKnight(boss, seed, damage);
    },
    damage: (boss, _by, damage) => greenKnightDamage(boss, damage),
    sparks: greenKnightSparks,
    shell: (boss, _taken, events) => {
      wearKnight(boss, events);
      return false;
    },
    gasProof: isKnightUntouchable,
    silkProof: isKnightUntouchable,
    harmless: isKnightHarmless,
    moreBodies: greenKnightBodies,
    moreTargets: greenKnightTargets,
    inLine: greenKnightLine,
    onHurt: (state, boss, before, events) => {
      hurtGreenKnight(state, boss, before, events);
    },
    onDeath: greenKnightDied,
    lootless: true,
    botIgnores: isKnightUntouchable,
    botWeapon: () => "own",
  },
  // His squires (see `greenknight-court.ts`): they salute, and then they leap at Seven.
  knightsquire: {
    ...PLAIN,
    add: addNoKnightCourt,
    move: (state, squire, _group, events) => {
      moveSquire(state, squire, events);
    },
    harmless: isSquireHarmless,
    lootless: true,
    botWeapon: () => "own",
  },
  // His shield (see `greenknight-court.ts`): it stops the stones in front of him, and it hurts Seven only in its throw.
  knightshield: {
    ...PLAIN,
    rooted: true,
    add: addNoKnightCourt,
    move: (state, shield, _group, events) => {
      moveShield(state, shield, events);
    },
    startAttacks: (state) => {
      shieldGoes(state);
    },
    hidden: isShieldStowed,
    solid: () => true,
    gasProof: () => true,
    silkProof: () => true,
    harmless: isShieldHarmless,
    onHurt: (state, shield, _before, events) => {
      if (shield.hitPoints <= 0) shieldBroke(state, shield, events);
    },
    lootless: true,
    botWeapon: () => "own",
  },
  // The end boss of chapter 9 (see `thornking.ts` and `thornking-body.ts`). Nothing hurts him in his entrance and his cries.
  // Raised spines throw the stones back, and a hit on his nose tickles him.
  thornking: {
    ...PLAIN,
    add: addThornKing,
    move: moveThornKing,
    push: (boss, from, damage, events) => {
      hitThornKing(boss, from, damage, events);
    },
    damage: (boss, _by, damage) => thornKingDamage(boss, damage),
    sparks: thornKingSparks,
    gasProof: isThornUntouchable,
    silkProof: isThornUntouchable,
    harmless: isThornHarmless,
    bodyRadius: () => 0,
    targetRadius: thornKingRadius,
    moreBodies: thornKingBodies,
    moreTargets: thornKingTargets,
    inLine: thornKingLine,
    onHurt: (state, boss, before, events) => {
      hurtThornKing(state, boss, before, events);
    },
    onDeath: thornKingDied,
    lootless: true,
    botIgnores: isThornUntouchable,
    botWeapon: () => "own",
  },
  // The boss of chapter 3 (see `waspqueen.ts`). Nothing hurts her in her entrance and her cries. In her parry, each hit
  // comes back. The cells of her board have their own check in `hits.ts`.
  waspqueen: {
    ...PLAIN,
    add: addWaspQueen,
    move: moveWaspQueen,
    hidden: isUnderCap,
    damage: (boss, _by, damage) => waspQueenDamage(boss, damage),
    sparks: isParrying,
    gasProof: (boss) => isWaspUntouchable(boss) || isParrying(boss),
    silkProof: (boss) => isWaspUntouchable(boss) || isParrying(boss),
    harmless: isWaspHarmless,
    moreBodies: waspQueenParts,
    // Her lunge goes along a lane: the bot gets out of it.
    inLine: waspQueenLine,
    onHurt: (state, boss, before, events) => {
      hurtWaspQueen(state, boss, before, events);
    },
    onDeath: waspQueenDied,
    lootless: true,
    botIgnores: botIgnoresWaspQueen,
    botKeep: waspQueenKeep,
    botWeapon: () => "own",
  },
  // The hexagons of her walls of paper (see `paper-walls.ts`). They catch the shots. They drop nothing.
  paperwall: {
    ...PLAIN,
    add: addPaperWalls,
    move: (_state, wall) => {
      movePaper(wall);
    },
    startAttacks: (state, _free, _group, events) => {
      papersLeave(state, events);
    },
    lootless: true,
    // The bot looks for its hole itself (`bot-waspqueen.ts`).
    botIgnores: () => true,
    botWeapon: () => "own",
  },
  // Her guard (see `wasp-guard.ts`): it flies in formation around her. It drops nothing.
  waspguard: {
    ...PLAIN,
    add: addWaspGuards,
    move: (state, guard, _group, events) => {
      moveWaspGuard(state, guard, events);
    },
    inLine: guardLine,
    onDeath: (state, guard) => {
      guardDied(state, guard.id);
    },
    lootless: true,
    botIgnores: (guard) => guard.state === "hatching" || guard.state === "thrusting",
    botWeapon: () => "own",
  },
  // The boss of chapter 4 (see `giantmosquito.ts`). In her entrance only her mirror image is there. Her needle, her whine
  // and her legs have their own check in `hits.ts`.
  giantmosquito: {
    ...PLAIN,
    add: addGiantMosquito,
    move: moveGiantMosquito,
    hidden: isOnlyImage,
    damage: (boss, _by, damage) => giantMosquitoDamage(boss, damage),
    targetRadius: giantMosquitoTarget,
    gasProof: isMosquitoUntouchable,
    silkProof: isMosquitoUntouchable,
    harmless: isMosquitoHarmless,
    moreBodies: giantMosquitoParts,
    onHurt: (state, boss, before, events) => {
      hurtGiantMosquito(state, boss, before, events);
    },
    onDeath: giantMosquitoDied,
    lootless: true,
    botIgnores: isMosquitoUntouchable,
    botKeep: giantMosquitoKeep,
    botWeapon: () => "own",
  },
  // Her doubles in the mist (see `mosquito-brood.ts`): they burst into midges. They drop nothing.
  mosquitodouble: {
    ...PLAIN,
    add: addNoBrood,
    move: (state, double) => {
      moveDouble(state, double);
    },
    startAttacks: (state, doubles) => {
      doublesLeave(state, doubles);
    },
    hidden: (double) => double.state === "fading",
    harmless: (double) => double.state === "fading",
    onDeath: doubleDied,
    lootless: true,
    // The bot sees the mirror image: it shoots the real one.
    botIgnores: () => true,
    botWeapon: () => "own",
  },
  // Her rafts of eggs. They swim: they do not hurt. The larvae jerk out of them.
  eggraft: {
    ...PLAIN,
    add: addNoBrood,
    move: (_state, raft, _group, events) => {
      moveEggRaft(raft, events);
    },
    startAttacks: (state, rafts, _group, events) => {
      raftsHatch(state, rafts, events);
    },
    harmless: () => true,
    lootless: true,
    botWeapon: () => "own",
  },
  // Her larvae: under the water while they jerk, at the surface while they hang. They do not hurt.
  wriggler: {
    ...PLAIN,
    add: addNoBrood,
    move: (_state, larva, _group, events) => {
      moveWriggler(larva, events);
    },
    startAttacks: (state, larvae, _group, events) => {
      wrigglersHatch(state, larvae, events);
    },
    under: wrigglerUnder,
    harmless: () => true,
    lootless: true,
    botWeapon: () => "own",
  },
  // The young mosquitoes out of her larvae: they sting along a line.
  hatchling: {
    ...PLAIN,
    add: addNoBrood,
    move: (state, young, _group, events) => {
      moveHatchling(state, young, events);
    },
    startAttacks: (state, young) => {
      hatchlingsLeave(state, young);
    },
    inLine: (young) => (young.state === "warning" || young.state === "stinging" ? young : null),
    lootless: true,
    botWeapon: () => "own",
  },
  // The flying plates and the old shell of the Iron Woodlouse (see `iron-parts.ts`). They catch the shots. They drop nothing.
  ironpart: {
    ...PLAIN,
    add: addIronParts,
    move: (state, part) => {
      moveIronPart(state, part);
    },
    startAttacks: (state, _free, _group, events) => {
      partsLeave(state, events);
    },
    // An old shell lies on the floor: Seven flies over it.
    harmless: (part) => part.state === "lying",
    targetRadius: ironPartRadius,
    onDeath: ironPartDied,
    lootless: true,
    botIgnores: () => true,
    botWeapon: () => "own",
  },
  // The pieces of bark that the stag beetle throws (see `stagbranches.ts`). They catch the shots. They drop nothing.
  stagbranch: {
    ...PLAIN,
    add: addStagBranches,
    move: (_state, branch) => {
      moveStagBranch(branch);
    },
    startAttacks: (state) => {
      branchesLeave(state);
    },
    moreBodies: branchEnds,
    inLine: branchLine,
    lootless: true,
    botIgnores: () => true,
    botWeapon: () => "own",
  },
  // The second mini boss of chapter 2 (see `centipede.ts`): its head. Nothing hurts it in its entrance and its cries. Under
  // the leaves, no weapon finds it. Its claws and its burst have their own check in `hits.ts`.
  centipede: {
    ...PLAIN,
    add: addCentipede,
    move: moveCentipede,
    hidden: isCentipedeHidden,
    damage: (boss, _by, damage) => centipedeDamage(boss, damage),
    gasProof: isCentipedeUntouchable,
    silkProof: (boss) => isCentipedeUntouchable(boss) || isCentipedeHidden(boss),
    harmless: isCentipedeHarmless,
    onHurt: (state, boss, before, events) => {
      hurtCentipede(state, boss, before, events);
    },
    onDeath: centipedeDied,
    lootless: true,
    botIgnores: botIgnoresCentipede,
    botKeep: centipedeKeep,
    botWeapon: () => "own",
  },
  // The segments of its body (see `centipede-body.ts`): their backs are armor. They follow the head.
  centipedesegment: {
    ...PLAIN,
    add: addCentipedeSegments,
    move: (state, segment, _group, events) => {
      moveCentipedeSegment(state, segment, events);
    },
    startAttacks: (state, segments, _group, events) => {
      breakSegments(state, segments, events);
    },
    // Its back takes each hit, with sparks.
    shell: () => true,
    sparks: () => true,
    solid: () => true,
    gasProof: () => true,
    silkProof: () => true,
    harmless: (segment) => segment.state === "calm",
    lootless: true,
    botIgnores: () => true,
    botWeapon: () => "own",
  },
  // The second mini boss of chapter 3 (see `harvestman.ts`): its body, high over the field. It hurts Seven only when it
  // drops.
  harvestman: {
    ...PLAIN,
    add: addHarvestman,
    move: moveHarvestman,
    hidden: isHarvestmanHidden,
    damage: (boss, _by, damage) => harvestmanDamage(boss, damage),
    gasProof: isHarvestmanCalm,
    silkProof: isHarvestmanCalm,
    harmless: isHarvestmanHarmless,
    bodyRadius: harvestmanReach,
    onHurt: hurtHarvestman,
    onDeath: harvestmanDied,
    lootless: true,
    botIgnores: botIgnoresHarvestman,
    botWeapon: () => "own",
  },
  // Its feet (see `harvestman-feet.ts`): a hit counts for its life. A lost leg twitches on the ground.
  harvestmanfoot: {
    ...PLAIN,
    rooted: true,
    add: addHarvestmanFeet,
    move: (state, foot) => {
      moveHarvestmanFoot(state, foot);
    },
    startAttacks: (state, feet, _group, events) => {
      clearFeet(state, feet, events);
    },
    hidden: isFootHidden,
    damage: (foot, _by, damage) => footDamage(foot, damage),
    sparks: (foot) => foot.state === "calm",
    onHurt: hurtFoot,
    gasProof: (foot) => foot.state === "calm",
    silkProof: () => true,
    harmless: isFootHarmless,
    bodyRadius: footReach,
    moreBodies: (foot) => foot.line.map((part) => ({ ...part, radius: part.radius / 0.8 })),
    lootless: true,
    botIgnores: () => true,
    botWeapon: () => "own",
  },
  // The first mini boss of chapter 3 (see `flylord.ts`). Nothing hurts him in his entrance and his cries. His body grows
  // and shrinks with his fat. His belly flop and his blobs of cream have their own check in `hits.ts`.
  flylord: {
    ...PLAIN,
    add: addFlylord,
    move: moveFlylord,
    damage: (boss, _by, damage) => flylordDamage(boss, damage),
    gasProof: isFlylordUntouchable,
    silkProof: isFlylordUntouchable,
    harmless: isFlylordHarmless,
    bodyRadius: flylordRadius,
    targetRadius: flylordRadius,
    moreBodies: flylordParts,
    inLine: flylordLine,
    onHurt: (state, boss, before, events) => {
      hurtFlylord(state, boss, before, events);
    },
    onDeath: flylordDied,
    lootless: true,
    botIgnores: botIgnoresFlylord,
    botKeep: flylordKeep,
    botWeapon: () => "own",
  },
  // The second mini boss of chapter 5 (see `roachking.ts`): the king, and in phase 2 his body without a head. His antennas, his
  // things and his steam have their own check in `hits.ts`.
  roachking: {
    ...PLAIN,
    add: addRoachKing,
    move: moveRoachKing,
    damage: (boss, _by, damage) => roachKingDamage(boss, damage),
    gasProof: isRoachKingUntouchable,
    silkProof: isRoachKingUntouchable,
    harmless: isRoachKingHarmless,
    moreBodies: roachKingParts,
    onHurt: hurtRoachKing,
    onDeath: roachKingDied,
    lootless: true,
    botIgnores: botIgnoresRoachKing,
    botKeep: roachKingKeep,
    botWeapon: () => "own",
  },
  // His head (see `roachkinghead.ts`): in phase 2 it is off, and a target with the same life.
  roachkinghead: {
    ...PLAIN,
    rooted: true,
    add: addRoachKingHead,
    move: (state, head, _group, events) => {
      moveRoachKingHead(state, head, events);
    },
    startAttacks: (state) => {
      tendHead(state);
    },
    hidden: isHeadAway,
    damage: (head, _by, damage) => roachHeadDamage(head, damage),
    onHurt: hurtRoachHead,
    gasProof: isHeadAway,
    silkProof: () => true,
    harmless: isHeadAway,
    lootless: true,
    botIgnores: () => true,
    botWeapon: () => "own",
  },
  // The first mini boss of chapter 4 (see `dragonfly.ts`). It changes its body: first the larva in the water, then the
  // dragonfly. Nothing hurts it in its entrance, its cries and its hatching. Its arm and its long abdomen are targets too.
  dragonfly: {
    ...PLAIN,
    add: addDragonfly,
    move: moveDragonfly,
    damage: (boss, _by, damage) => dragonflyDamage(boss, damage),
    under: dragonflyUnder,
    gasProof: isDragonflyUntouchable,
    silkProof: isDragonflyUntouchable,
    harmless: isDragonflyHarmless,
    bodyRadius: dragonflyReach,
    targetRadius: dragonflyTarget,
    moreBodies: dragonflyParts,
    moreTargets: dragonflyTargets,
    onHurt: (state, boss, before, events) => {
      hurtDragonfly(state, boss, before, events);
    },
    onDeath: dragonflyDied,
    lootless: true,
    botIgnores: botIgnoresDragonfly,
    botKeep: dragonflyKeep,
    botWeapon: () => "own",
  },
  // The second mini boss of chapter 6 (see `atlasmoth.ts`). Its body is its weak spot: its wide wings take less damage
  // (`markHit()` tells where a hit was). A snake head that strikes hurts Seven too.
  atlasmoth: {
    ...PLAIN,
    add: addAtlasMoth,
    move: moveAtlasMoth,
    push: (boss, from) => {
      markHit(boss, from);
    },
    damage: (boss, _by, damage) => atlasMothDamage(boss, damage),
    gasProof: isAtlasMothUntouchable,
    silkProof: isAtlasMothUntouchable,
    harmless: isAtlasMothUntouchable,
    moreBodies: atlasMothParts,
    moreTargets: atlasMothTargets,
    onHurt: hurtAtlasMoth,
    onDeath: atlasMothDied,
    lootless: true,
    botIgnores: botIgnoresAtlasMoth,
    botKeep: atlasMothKeep,
    botWeapon: () => "own",
  },
  // The second mini boss of chapter 8 (see `count.ts`). In his closed cape, stones bounce off. Out of the field and at the
  // roof, nothing reaches him.
  count: {
    ...PLAIN,
    add: addCount,
    move: moveCount,
    hidden: isCountAway,
    push: (boss, from) => {
      countMarkHit(boss, from);
    },
    damage: (boss, _by, damage) => countDamage(boss, damage),
    sparks: isCountWrapped,
    gasProof: isCountUntouchable,
    silkProof: isCountUntouchable,
    harmless: isCountHarmless,
    moreBodies: countParts,
    moreTargets: countTargets,
    onHurt: hurtCount,
    onDeath: countDied,
    lootless: true,
    botIgnores: botIgnoresCount,
    botKeep: countKeep,
    botWeapon: () => "own",
  },
  // The herald moth does no harm. Its death leaves a cloud of dust that the Count hears (see `count-sound.ts`).
  countmoth: {
    ...PLAIN,
    add: addNoCountGuests,
    move: (_state, moth) => {
      moveCountMoth(moth);
    },
    startAttacks: (state) => {
      countMothsLeave(state);
    },
    harmless: () => true,
    onDeath: countMothDied,
    lootless: true,
    botIgnores: () => true,
    botWeapon: () => "own",
  },
  countbat: {
    ...PLAIN,
    add: addNoCountGuests,
    move: (_state, bat) => {
      moveCountBat(bat);
    },
    startAttacks: (state) => {
      countBatsLeave(state);
    },
    lootless: true,
    botIgnores: () => true,
    botWeapon: () => "own",
  },
  // The second mini boss of chapter 7 (see `blackbiker.ts`). While it races, its forehead takes most of a hit (sparks), and
  // a hit on its side in a curve makes it slip. In the wood of its post, nothing reaches it.
  blackbiker: {
    ...PLAIN,
    add: addBlackBiker,
    move: moveBlackBiker,
    push: (boss, from) => {
      markBikerHit(boss, from);
    },
    sparks: bikerSparks,
    damage: (boss, _by, damage) => bikerDamage(boss, damage),
    hidden: isBikerInside,
    gasProof: isBikerUntouchable,
    silkProof: isBikerUntouchable,
    harmless: isBikerHarmless,
    moreBodies: bikerParts,
    moreTargets: bikerTargets,
    onHurt: hurtBlackBiker,
    onDeath: blackBikerDied,
    lootless: true,
    botIgnores: botIgnoresBlackBiker,
    botKeep: blackBikerKeep,
    botWeapon: () => "own",
  },
  // The post of the old fence (see `blackbiker-post.ts`): solid wood that stops each stone, and hurts nobody.
  bikerpost: {
    ...PLAIN,
    rooted: true,
    add: addBikerPosts,
    move: (state, post) => {
      moveBikerPost(state, post);
    },
    solid: () => true,
    hidden: (post) => post.state !== "lying",
    harmless: () => true,
    moreTargets: postCircles,
    lootless: true,
    silkProof: () => true,
    botIgnores: (post) => !post.occupied,
    botWeapon: () => "own",
  },
  // A small bee of its gang (see `blackbiker-gang.ts`).
  bikerbee: {
    ...PLAIN,
    add: addNoBikerBees,
    move: (state, bee, _group, events) => {
      moveBikerBee(state, bee, events);
    },
    startAttacks: (state) => {
      bikerBeesLeave(state);
    },
    inLine: bikerBeeLine,
    lootless: true,
    botWeapon: () => "own",
  },
  // The first mini boss of chapter 8 (see `watchman.ts`). While he runs, his hard head takes a part of a hit (sparks).
  watchman: {
    ...PLAIN,
    add: addWatchman,
    move: (state, boss, _group, events) => {
      moveWatchman(state, boss, events);
    },
    sparks: watchmanSparks,
    damage: (boss, _by, damage) => watchmanDamage(boss, damage),
    gasProof: isWatchmanUntouchable,
    silkProof: isWatchmanUntouchable,
    harmless: isWatchmanHarmless,
    moreBodies: watchmanParts,
    moreTargets: watchmanTargets,
    onHurt: hurtWatchman,
    onDeath: watchmanDied,
    lootless: true,
    botIgnores: botIgnoresWatchman,
    botKeep: watchmanKeep,
    botWeapon: () => "own",
  },
  // A crystal of his hall (see `watch-crystals.ts`): it stops each stone and rings. No weapon breaks it, and it hurts nobody.
  watchcrystal: {
    ...PLAIN,
    rooted: true,
    add: addWatchCrystals,
    move: (state, crystal, _group, events) => {
      moveWatchCrystal(state, crystal, events);
    },
    push: (crystal, _from, damage) => {
      chimeCrystal(crystal, damage);
    },
    damage: () => 0,
    solid: () => true,
    hidden: isCrystalGone,
    harmless: () => true,
    lootless: true,
    silkProof: () => true,
    botIgnores: () => true,
    botWeapon: () => "own",
  },
  // The first mini boss of chapter 7 (see `diva.ts`). Her drums glow on each beat of her song: then they take the most damage.
  diva: {
    ...PLAIN,
    add: addDiva,
    move: moveDiva,
    push: (boss, from) => {
      divaMarkHit(boss, from);
    },
    damage: (boss, _by, damage) => divaDamage(boss, damage),
    gasProof: isDivaUntouchable,
    silkProof: isDivaUntouchable,
    harmless: isDivaUntouchable,
    moreBodies: divaParts,
    moreTargets: divaTargets,
    onHurt: hurtDiva,
    onDeath: divaDied,
    lootless: true,
    botIgnores: botIgnoresDiva,
    botKeep: divaKeep,
    botWeapon: () => "own",
  },
  // The old shells of her chorus (see `diva-choir.ts`): they hang at the sides. They drop nothing.
  divachoir: {
    ...PLAIN,
    rooted: true,
    add: addDivaChoir,
    move: (_state, shell) => {
      moveDivaChoir(shell);
    },
    lootless: true,
    // The bot stays under the Diva.
    botIgnores: () => true,
    botWeapon: () => "own",
  },
  // His courtiers (see `courtiers.ts`): they catch shots while he eats. They drop nothing.
  courtier: {
    ...PLAIN,
    add: addCourtiers,
    move: (state, courtier) => {
      moveCourtier(state, courtier);
    },
    startAttacks: (state) => {
      courtiersLeave(state);
    },
    inLine: courtierLine,
    lootless: true,
    // The bot stays under the king: its shots hit them too.
    botIgnores: () => true,
    botWeapon: () => "own",
  },
  // His pupae (see `pupae.ts`): they hatch if nobody breaks them. They drop nothing.
  pupa: {
    ...PLAIN,
    add: addPupae,
    move: (_state, pupa) => {
      movePupa(pupa);
    },
    startAttacks: (state, pupae, _group, events) => {
      pupaeHatch(state, pupae, events);
    },
    lootless: true,
    botWeapon: () => "own",
  },
  // The second mini boss of chapter 4 (see `caddis.ts`): its head. While it has a house, only its hard head shows: it loses
  // its life through the holes of its house (`caddispart`). A bottle cap takes the hits for it.
  caddis: {
    ...PLAIN,
    add: addCaddis,
    move: moveCaddis,
    damage: (boss, _by, damage) => caddisDamage(boss, damage),
    sparks: (boss) => !isNaked(boss) || boss.hat !== null,
    gasProof: (boss) => isCaddisUntouchable(boss) || isCaddisMirror(boss),
    silkProof: (boss) => isCaddisUntouchable(boss) || isCaddisMirror(boss),
    harmless: isCaddisHarmless,
    bodyRadius: caddisRadius,
    targetRadius: caddisRadius,
    onHurt: hurtCaddis,
    onDeath: caddisDied,
    lootless: true,
    botIgnores: () => true,
    botWeapon: () => "own",
  },
  // The columns of its house (see `caddis-parts.ts`): the piece to Seven takes the shots. In a hole, its soft body is hurt.
  caddispart: {
    ...PLAIN,
    add: addCaddisParts,
    move: (state, part) => {
      moveCaddisPart(state, part);
    },
    startAttacks: (state, _parts, _group, events) => {
      clearCaddis(state, events);
    },
    hidden: (part) => part.state === "hidden",
    damage: partDamage,
    sparks: (part) => part.state === "calm",
    onHurt: hurtPart,
    gasProof: (part) => part.state === "calm",
    silkProof: () => true,
    harmless: (part) => part.harmless,
    targetRadius: partTarget,
    moreBodies: partTube,
    lootless: true,
    botIgnores: () => true,
    botWeapon: () => "own",
  },
  // All that lies in the water and flies in its fight (see `caddis-things.ts`). The loose pieces hurt nobody.
  caddisthing: {
    ...PLAIN,
    add: addCaddisThings,
    move: (state, thing, _group, events) => {
      moveCaddisThing(state, thing, events);
    },
    startAttacks: (state, things, _group, events) => {
      thingsLeave(state, things, events);
    },
    hidden: (thing) => thing.state === "flying",
    silkProof: () => true,
    harmless: isThingHarmless,
    bodyRadius: thingRadius,
    targetRadius: thingRadius,
    lootless: true,
    botIgnores: () => true,
    botWeapon: () => "own",
  },
  // A piece of its net (see `caddis-nets.ts`): it stops the stones and the flight of Seven. It hurts nobody.
  caddisnet: {
    ...PLAIN,
    rooted: true,
    add: addCaddisNets,
    move: (_state, net) => {
      moveCaddisNet(net);
    },
    startAttacks: (state, nets) => {
      netsLeave(state, nets);
    },
    hidden: (net) => net.state === "spinning",
    solid: () => true,
    silkProof: () => true,
    harmless: () => true,
    lootless: true,
    botIgnores: () => true,
    botWeapon: () => "own",
  },
  // The first mini boss of chapter 5 (see `deathwatch.ts`): a beetle in a barrel, then on a clock, then with a pendulum.
  deathwatch: {
    ...PLAIN,
    add: addDeathwatch,
    move: moveDeathwatch,
    hidden: isInBarrel,
    damage: (boss, _by, damage) => deathwatchDamage(boss, damage),
    sparks: isOnHood,
    gasProof: isDeathwatchUntouchable,
    silkProof: (boss) => isDeathwatchUntouchable(boss) || boss.barrel !== null,
    harmless: isDeathwatchHarmless,
    bodyRadius: deathwatchRadius,
    targetRadius: deathwatchRadius,
    onHurt: hurtDeathwatch,
    onDeath: deathwatchDied,
    lootless: true,
    botIgnores: () => true,
    botWeapon: () => "own",
  },
  // Its barrel, the hands of its clock, its cork and its pendulum (see `deathwatch-parts.ts`).
  deathwatchpart: {
    ...PLAIN,
    rooted: true,
    add: addDeathwatchParts,
    move: (state, part, _group, events) => {
      moveDeathwatchPart(state, part, events);
    },
    startAttacks: (state, _parts, _group, events) => {
      deathwatchPartsLeave(state, events);
    },
    push: hitDeathwatchPart,
    solid: () => true,
    damage: (part, _by, damage) => deathwatchPartDamage(part, damage),
    sparks: partSparks,
    onHurt: hurtDeathwatchPart,
    gasProof: (part) => part.role !== "barrel",
    silkProof: () => true,
    harmless: (part) => part.state !== "there",
    bodyRadius: partRadius,
    targetRadius: partRadius,
    moreBodies: partCircles,
    moreTargets: partCircles,
    lootless: true,
    botIgnores: () => true,
    botWeapon: () => "own",
  },
  // The soldiers of the queen (see `soldiers.ts`). They dive at Seven in a straight line.
  soldier: {
    ...PLAIN,
    add: addSoldiers,
    move: (state, soldier, _group, events) => {
      moveSoldier(state, soldier, events);
    },
    inLine: soldierLine,
    botWeapon: () => "own",
  },
  // The carriers of the queen (see `bearers.ts`). They follow her. Their bodies do not hurt Seven. When she dies, they
  // fly away: out of the field, they are gone.
  bearer: {
    ...PLAIN,
    add: addBearers,
    move: moveBearer,
    // Its body hurts Seven, as any enemy, but not while nothing hurts the queen.
    harmless: (bearer) => bearer.harmless || bearer.state === "fleeing",
    // In her entrance and her cries, nothing hurts her carriers either: else they would fall before she fights. Else
    // their armor takes most of the force of a hit, with sparks.
    damage: (bearer, _by, damage) => (bearer.shielded ? 0 : damage * BEARER.armor),
    sparks: () => true,
    gasProof: (bearer) => bearer.shielded,
    silkProof: (bearer) => bearer.shielded,
    fuseOver: isBearerGone,
    // The bot aims at the queen, not at her carriers: their armor would take its stones. It hits them on the way.
    botIgnores: () => true,
    botWeapon: () => "own",
  },
  // The aphids of the first lesson (see `aphids.ts`): they do nothing, and their bodies do not hurt Seven.
  aphid: {
    ...PLAIN,
    add: addAphids,
    move: moveAphid,
    onDeath: aphidDied,
    harmless: () => true,
    // In the step "spray" of a lesson, only the gas hurts it: a stone or a rocket glances off, with sparks.
    damage: (aphid, _by, damage) => (aphid.gasOnly ? 0 : damage),
    sparks: (aphid) => aphid.gasOnly,
    botWeapon: () => "own",
  },
  // The big drops of a shower of rain (see `rain.ts`). The rain itself is the attack of the kind: each tick, new drops
  // can fall. A drop always drops pollen, and no capsule.
  raindrop: {
    ...PLAIN,
    add: addRaindrops,
    move: moveRaindrop,
    startAttacks: rainFalls,
    onDeath: raindropDied,
    lootless: true,
    // It falls straight down. High up, the bot shoots it; in the lower half of the field, the bot gets out from under
    // it.
    inLine: (drop) => (drop.y < 0 ? { x: drop.x, y: drop.y, aimX: 0, aimY: -1 } : null),
    botWeapon: () => "own",
  },
  // A rock of the crumbling roof (see `cavein.ts`). Its kind brings the crumbling roof: the rocks come in its
  // `startAttacks`. It falls through the field and hits the other enemies too.
  clod: {
    ...PLAIN,
    add: addClods,
    move: moveClod,
    startAttacks: caveinFalls,
    onDeath: clodDied,
    // Each rock has its own size: its body is in `moreBodies`.
    moreBodies: clodBody,
    lootless: true,
    targetRadius: clodRadius,
    // The bot leaves the way of a rock.
    botKeep: (clod) => clodRadius(clod) + 95,
    botWeapon: () => "own",
  },
  // A winged male of the nuptial flight (see `nuptial.ts`). Its kind brings the swarms: they start in its
  // `startAttacks`. It does not attack, but its body hurts Seven. It drops its own pollen, and no drop.
  drone: {
    ...PLAIN,
    add: addSwarmers,
    move: moveSwarmer,
    startAttacks: nuptialFlies,
    onDeath: swarmerDied,
    lootless: true,
    botWeapon: () => "own",
  },
  // A young queen of the nuptial flight: at the end of a chain, larger and tougher, with more pollen.
  princess: {
    ...PLAIN,
    add: addSwarmers,
    move: moveSwarmer,
    onDeath: swarmerDied,
    lootless: true,
    botWeapon: () => "own",
  },
  // A honeypot ant of the honey chamber (see `honey.ts`). Its kind brings the passes: they start in its `startAttacks`.
  // In the field, it lays drops of honey; its body hurts Seven. It takes many stones, and it drops its own pollen.
  honeypot: {
    ...PLAIN,
    add: addHoneypots,
    move: moveHoneypot,
    startAttacks: honeyFlies,
    onDeath: honeypotDied,
    lootless: true,
    botWeapon: () => "own",
  },
  // A living raft of fire ants of the flood (see `flood.ts`). Its kind brings the flood: the rafts and the jets of water.
  raft: {
    ...PLAIN,
    add: addRafts,
    move: moveRaft,
    startAttacks: floodFlows,
    onDeath: raftDied,
    lootless: true,
    // The bot aims at a raft, but it does not touch it.
    botKeep: () => RAFT.radius + 60,
    botWeapon: () => "own",
  },
  // A puffball in the wind (see `puffballs.ts`). Its kind brings the whole level: the big ones, the gusts and the pieces.
  puffball: {
    ...PLAIN,
    add: addPuffballs,
    move: movePuffball,
    startAttacks: puffballsFly,
    onDeath: puffballDied,
    lootless: true,
    // Each size has its own body: the body of the kind is the one of the big size.
    bodyRadius: (ball) => puffBodyOf(ball.size).radius,
    targetRadius: (ball) => puffBodyOf(ball.size).radius,
    botKeep: (ball) => puffBodyOf(ball.size).radius + 55,
    botWeapon: () => "own",
  },
  // A golden ground beetle that steals eggs (see `egg-thieves.ts`). Its kind brings the whole level: the thieves and the
  // eggs.
  thief: {
    ...PLAIN,
    add: addThieves,
    move: moveThief,
    startAttacks: thievesCome,
    onDeath: thiefDied,
    lootless: true,
    botKeep: () => THIEF.radius + 50,
    botWeapon: () => "own",
  },
  // A beetle that rolls a ball (see `rollers.ts`). Its kind brings the whole level: the balls, their pushes and their
  // knocks.
  roller: {
    ...PLAIN,
    add: addRollers,
    move: moveRoller,
    startAttacks: rollersRoll,
    onDeath: rollerDied,
    lootless: true,
    botKeep: () => ROLLER.radius + 55,
    botWeapon: () => "own",
  },
  // A ball of earth and leaves: no weapon breaks it, each hit pushes it.
  rollball: {
    ...PLAIN,
    add: addRollers,
    move: moveBall,
    push: pushBall,
    solid: () => true,
    // Earth does not mind a stone: no hit counts, and no web of silk holds it.
    shell: () => true,
    silkProof: () => true,
    harmless: isSpent,
    lootless: true,
    targetRadius: (ball) => rollBodyOf(ball.size).radius,
    bodyRadius: (ball) => rollBodyOf(ball.size).radius,
    botIgnores: (ball) => !isBallComing(ball),
    botKeep: (ball) => (isBallComing(ball) ? rollBodyOf(ball.size).radius + 65 : null),
    botWeapon: () => "own",
  },
  // A thing on the table in the bottle run (see `bottles.ts`). Its kind brings the whole level: the run, the things, the
  // grains and the wasps. No weapon breaks a thick one; a thin glass breaks. The bot finds its way in `bot-bottles.ts`.
  bottle: {
    ...PLAIN,
    add: addBottles,
    move: moveBottle,
    startAttacks: bottlesRush,
    hidden: (bottle) => !isSolid(bottle),
    push: clink,
    solid: () => true,
    shell: isThick,
    onHurt: glassHurt,
    silkProof: () => true,
    harmless: (bottle) => !isSolid(bottle),
    lootless: true,
    moreBodies: bottleEnds,
    targetRadius: bottleRadius,
    bodyRadius: bottleRadius,
    botIgnores: () => true,
    botWeapon: () => "own",
  },
  // A wasp that chases Seven in the bottle run.
  chaser: {
    ...PLAIN,
    add: addBottles,
    move: (state, chaser, _group, events) => {
      moveChaser(state, chaser, events);
    },
    onDeath: chaserDied,
    lootless: true,
    hidden: (chaser) => chaser.state === "coming",
    harmless: (chaser) => chaser.state === "coming",
    botKeep: () => CHASER.radius + 45,
    botWeapon: () => "own",
  },
  // A lazy fly of the picnic (see `swatter.ts`). Its kind brings the whole level: the flies and the strokes of the fly
  // swatter. It does Seven no harm: only the swatter does.
  lazyfly: {
    ...PLAIN,
    add: addFlies,
    move: moveLazyFly,
    startAttacks: swatterSwings,
    onDeath: lazyFlyDied,
    harmless: () => true,
    lootless: true,
    botWeapon: () => "own",
  },
  // A hot kernel of corn (see `popcorn.ts`). Its kind brings the whole level: the kernels, their bursts and the muffins.
  kernel: {
    ...PLAIN,
    add: addKernels,
    move: moveKernel,
    startAttacks: kernelsFly,
    onDeath: kernelDied,
    hidden: (kernel) => kernelHeight(kernel) > 0,
    // A web of silk does not hold a glowing kernel: it must land.
    silkProof: () => true,
    lootless: true,
    bodyRadius: (kernel) => kernelBodyOf(kernel.size).radius,
    targetRadius: (kernel) => kernelBodyOf(kernel.size).target,
    botKeep: (kernel) => kernelBodyOf(kernel.size).radius + 50,
    botWeapon: () => "own",
  },
  // A lump out of the coal chute (see `coal.ts`). Its kind brings the whole level: the loads, the bursts and the fossils.
  lump: {
    ...PLAIN,
    add: addLumps,
    move: moveLump,
    startAttacks: coalFalls,
    push: pushLump,
    // A new piece is out of reach for a moment: one stone breaks one lump.
    hidden: (lump) => lump.freshTicks > 0,
    harmless: (lump) => lump.freshTicks > 0,
    // The rock and the hard anthracite stop each stone, with sparks. Nothing breaks the rock.
    solid: (lump) => isRock(lump) || lump.stuff === "anthracite",
    sparks: (lump) => isRock(lump) || lump.stuff === "anthracite",
    shell: isRock,
    gasProof: isRock,
    onHurt: lumpHurt,
    onDeath: lumpDied,
    fuseOver: (lump) => lump.stuff === "briquette" && lump.fuseTicks <= 0,
    lootless: true,
    // It hurts Seven only well inside its drawn outline: its flat sides are nearer to its middle than its corners.
    bodyRadius: (lump) => lumpBodyOf(lump).radius * 0.86,
    targetRadius: (lump) => lumpBodyOf(lump).radius * 1.04,
    botIgnores: isRock,
    botWeapon: () => "own",
  },
  // The water pearl (see `pearl.ts`). Its kind brings the whole level. No weapon hurts it: a stone pushes it.
  pearl: {
    ...PLAIN,
    add: addPearls,
    move: (_state, pearl) => {
      movePearl(pearl);
    },
    startAttacks: pearlsPlay,
    hidden: (pearl) => pearl.state === "rolling",
    push: pushPearl,
    solid: () => true,
    damage: () => 0,
    gasProof: () => true,
    silkProof: () => true,
    harmless: () => true,
    lootless: true,
    botIgnores: () => true,
    botWeapon: () => "own",
  },
  // A water plant or a snail in the level of the water pearl (see `pearl-plants.ts`). It does Seven no harm. A stone breaks
  // it slowly; it makes only sparks on a pad and on the closed heart of the lily.
  pondtile: {
    ...PLAIN,
    rooted: true,
    add: addPearls,
    move: (state, tile, _group, events) => {
      movePlant(state, tile, events);
    },
    onHurt: (_state, tile) => {
      tile.hitTicks = 0;
    },
    onDeath: plantBroke,
    hidden: isAdrift,
    solid: (tile) => !isBreakable(tile),
    sparks: (tile) => !isBreakable(tile),
    damage: (tile, _by, damage) => (isBreakable(tile) ? damage : 0),
    gasProof: (tile) => !isBreakable(tile),
    silkProof: () => true,
    harmless: () => true,
    lootless: true,
    targetRadius: (tile) => plantShapeOf(tile.plant).target,
    botIgnores: () => true,
    botWeapon: () => "own",
  },
  // A dancing midge (see `dance-midges.ts`): it pushes the pearl aside, and then it sinks down to Seven.
  dancemidge: {
    ...PLAIN,
    add: addPearls,
    move: moveDanceMidge,
    lootless: true,
    botIgnores: () => true,
    botWeapon: () => "own",
  },
  // A midge in a swarm (see `frog.ts`). Its kind brings the whole level: the frogs, the swarms, the caltrops, the bait.
  midge: {
    ...PLAIN,
    add: addMidges,
    move: moveMidge,
    startAttacks: frogLooks,
    onDeath: midgeDied,
    lootless: true,
    botKeep: () => MIDGE.radius + 32,
    botWeapon: () => "own",
  },
  // A water caltrop that drifts over the pond: no weapon breaks it, each stone pushes it back.
  waternut: {
    ...PLAIN,
    add: addMidges,
    move: moveNut,
    push: bumpNut,
    solid: () => true,
    shell: () => true,
    silkProof: () => true,
    lootless: true,
    botIgnores: () => true,
    botKeep: () => WATER_NUT.radius + 45,
    botWeapon: () => "own",
  },
  // A cattail (see `storm.ts`). Its kind brings the whole level: the cattails, the clegs, the gusts, the lightnings.
  cattail: {
    ...PLAIN,
    rooted: true,
    add: addNothing,
    move: moveCattail,
    startAttacks: stormRages,
    under: cattailUnder,
    onHurt: (_state, rod) => {
      bendCattail(rod);
    },
    harmless: () => true,
    lootless: true,
    silkProof: () => true,
    botIgnores: () => true,
    botWeapon: () => "own",
  },
  // A cleg: it hunts Seven, and the lightning takes it.
  cleg: {
    ...PLAIN,
    add: addNothing,
    move: (state, cleg) => {
      moveCleg(state, cleg);
    },
    onDeath: clegDied,
    lootless: true,
    harmless: (cleg) => cleg.state === "fleeing",
    botKeep: () => CLEG.radius + 50,
    botWeapon: () => "own",
  },
  // A house cricket (see `crickets.ts`). Its kind brings the whole level of the mousetraps.
  cricket: {
    ...PLAIN,
    add: addNothing,
    move: (state, one, _group, events) => {
      moveCricket(state, one, events);
    },
    startAttacks: trapsPlay,
    lootless: true,
    botKeep: () => CRICKET.radius + 55,
    botWeapon: () => "own",
  },
  // A death's-head hawkmoth. Its kind brings the whole level of the candles (see `candles.ts`).
  hawkmoth: {
    ...PLAIN,
    add: addNothing,
    move: (state, moth) => {
      moveHawkmoth(state, moth);
    },
    startAttacks: candlesPlay,
    onDeath: hawkmothDied,
    lootless: true,
    botKeep: () => HAWKMOTH.radius + 45,
    botWeapon: () => "own",
  },
  // The first mini boss of chapter 6 (see `walkingleaf.ts`). Nothing hurts her in her entrance and her cries. While she
  // hides among the leaves, her body does not hurt, and a hit finds her. Startled, and flat after her glide, she is open.
  walkingleaf: {
    ...PLAIN,
    add: addWalkingLeaf,
    move: moveWalkingLeaf,
    damage: (boss, _by, damage) => walkingLeafDamage(boss, damage),
    gasProof: isLeafUntouchable,
    silkProof: isLeafUntouchable,
    harmless: isLeafHarmless,
    bodyRadius: walkingLeafRadius,
    targetRadius: () => WALKING_LEAF.radius,
    onHurt: hurtWalkingLeaf,
    onDeath: walkingLeafDied,
    lootless: true,
    botIgnores: botSkipsLeaf,
    botWeapon: () => "own",
  },
  // A fallen leaf of the orchids (see `walkingleaf-brood.ts`): she hides among them. It never hurts Seven, and three
  // stones tear it. The bot does not aim at it: it knows where she hides.
  fallenleaf: {
    ...PLAIN,
    add: addFallenLeaves,
    move: (state, leaf) => {
      moveFallenLeaf(state, leaf);
    },
    startAttacks: (state) => {
      leavesGo(state);
    },
    hidden: (leaf) => leaf.state === "away",
    harmless: () => true,
    gasProof: (leaf) => leaf.state === "away",
    targetRadius: leafRadius,
    lootless: true,
    botIgnores: () => true,
    botWeapon: () => "own",
  },
  // An egg of the Walking Leaf, and the nymph that hatches from it (see `walkingleaf-brood.ts`). The egg flies over
  // Seven and lies on the floor: it does not hurt. The nymph runs at Seven.
  leafnymph: {
    ...PLAIN,
    add: addNoNymphs,
    move: (state, nymph, _group, events) => {
      moveLeafNymph(state, nymph, events);
    },
    startAttacks: (state) => {
      leafNymphsLeave(state);
    },
    hidden: (nymph) => nymph.state === "flying",
    harmless: (nymph) => nymph.state !== "running",
    bodyRadius: nymphRadius,
    targetRadius: nymphRadius,
    lootless: true,
    botIgnores: (nymph) => nymph.state === "flying",
    botWeapon: () => "own",
  },
  // The mealybug flies in a block, under the ant that carries it (see `mealybugs.ts`). Its wax takes the first hits.
  // Without its ant, it falls to the floor: nothing reaches it there, and it hurts nobody.
  mealybug: {
    ...PLAIN,
    add: addMealybugs,
    move: moveMealybug,
    startAttacks: startMealybugAttacks,
    shell: (bug, damage, events, state) => waxTakes(state, bug, damage, events),
    hidden: isDown,
    harmless: isDown,
    gasProof: isDown,
    silkProof: isDown,
    botIgnores: isDown,
    botWeapon: () => "own",
  },
  // The ant of a mealybug: one for each bug of the block. Its wings stick out at the sides of the wool. Its death lets the bug fall.
  herder: {
    ...PLAIN,
    add: addHerders,
    move: moveHerder,
    moreTargets: herderWings,
    onDeath: dropBug,
    inLine: herderLine,
    botWeapon: () => "own",
  },
  // The owl butterfly on its loops (see `owlbutterflies.ts`): closed, its wings take half of each hit; open, it shoots
  // fans and takes double.
  owlbutterfly: {
    ...PLAIN,
    add: addOwlButterflies,
    move: moveOwlButterfly,
    startAttacks: startOwlAttacks,
    damage: (owl, _by, damage) => owlDamage(owl, damage),
    targetRadius: owlTargetRadius,
    onHurt: (_state, owl, _before, events) => {
      events.push({ type: "owl-hit", x: owl.x, y: owl.y, open: isOpen(owl) });
    },
    botWeapon: () => "own",
  },
  // The crab spider on its petal (see `crabspiders.ts`). The petals move in `startAttacks`, and they stop the stones
  // (`catchInPetal()` in `hits.ts`). Without its petal, it takes double.
  crabspider: {
    ...PLAIN,
    add: addCrabSpiders,
    move: moveCrabSpider,
    startAttacks: startCrabSpiderAttacks,
    damage: (crab, _by, damage) => crabSpiderDamage(crab, damage),
    // In the open, it is weak and it does not bite.
    harmless: (crab) => crab.state === "exposed" || crab.state === "climbing",
    inLine: lineOfCrabSpider,
    // On its thread, it is too fast: the bot gets out of its way and waits for the snap.
    botIgnores: (crab) => crab.state === "leaping" || crab.state === "reeling",
    botWeapon: () => "own",
  },
  // The robber fly at its edge (see `robberflies.ts`): its aim leads Seven. After its strike, it is slow and takes more.
  robberfly: {
    ...PLAIN,
    add: addRobberFlies,
    move: moveRobberFly,
    startAttacks: startRobberFlyAttacks,
    damage: (fly, _by, damage) => robberFlyDamage(fly, damage),
    harmless: (fly) => fly.state === "turning",
    inLine: lineOfRobberFly,
    botIgnores: (fly) => fly.state === "striking",
    botWeapon: () => "own",
  },
  // The cicada on its stalk (see `cicadas.ts`). Its rings are in `state.attacks.cicada`. The bot looks for their gaps
  // (`bot-hunters.ts`).
  cicada: {
    ...PLAIN,
    rooted: true,
    add: addCicadas,
    move: moveCicada,
    startAttacks: startCicadaAttacks,
    onHurt: hushCicada,
    onDeath: cicadaDied,
    botWeapon: () => "own",
  },
  // The whip spider on its slab (see `whipspiders.ts`). Its whip is no body: `playerHits()` asks for it. The bot gets out
  // of its arc (`bot-spinners.ts`).
  whipspider: {
    ...PLAIN,
    rooted: true,
    add: addWhipSpiders,
    move: moveWhipSpider,
    startAttacks: startWhipSpiderAttacks,
    damage: (spider, _by, damage) => whipSpiderDamage(spider, damage),
    botWeapon: () => "own",
  },
  // The spitting spider on its rope (see `spitters.ts`). Its ribbons stop the stones (`catchInGlue()` in `hits.ts`).
  spitter: {
    ...PLAIN,
    rooted: true,
    add: addSpitters,
    move: moveSpitter,
    startAttacks: startSpitterAttacks,
    botWeapon: () => "own",
  },
  // The locusts fly in a river over the whole field (see `locusts.ts`). The flock moves as one body: its move is in its attacks.
  locust: {
    ...PLAIN,
    add: addLocusts,
    move: (state, locust, _group, events) => {
      moveLocust(state, locust, events);
    },
    startAttacks: moveLocustFlocks,
    botWeapon: () => "own",
  },
  // The click beetle dives with its hard back in front (see `clickbeetles.ts`): the stones bounce off, until it lies on
  // its back.
  clickbeetle: {
    ...PLAIN,
    add: addClickBeetles,
    move: moveClickBeetle,
    startAttacks: startClickBeetleAttacks,
    push: (beetle, _from, damage) => {
      pushClickBeetle(beetle, damage);
    },
    solid: isShielded,
    sparks: isShielded,
    damage: clickBeetleDamage,
    onHurt: (_state, beetle) => {
      hurtClickBeetle(beetle);
    },
    gasProof: isShielded,
    harmless: isClickBeetleHigh,
    inLine: lineOfClickBeetle,
    botWeapon: () => "own",
  },
  // The first mini boss of chapter 9 (see `drillmaster.ts`). Under the bark, only a stone in an open hole stops him
  // (`catchInDrillHole()` in `hits.ts`).
  drillmaster: {
    ...PLAIN,
    add: addDrillmaster,
    move: moveDrillmaster,
    damage: (boss, _by, damage) => drillDamage(boss, damage),
    hidden: isDrillHidden,
    gasProof: isDrillUntouchable,
    silkProof: isDrillUntouchable,
    harmless: isDrillHarmless,
    bodyRadius: drillReach,
    moreBodies: drillCircles,
    moreTargets: drillCircles,
    onHurt: hurtDrillmaster,
    onDeath: drillmasterDied,
    lootless: true,
    botIgnores: botIgnoresDrillmaster,
    botKeep: drillmasterKeep,
    botWeapon: () => "own",
  },
  // A grub in one of his holes (see `drillmaster-things.ts`).
  drillgrub: {
    ...PLAIN,
    rooted: true,
    add: addNoDrillThings,
    move: (state, grub, _group, events) => {
      moveDrillGrub(state, grub, events);
    },
    startAttacks: drillThingsLeave,
    lootless: true,
    botWeapon: () => "own",
  },
  // A log that rolls: a core of fresh wood or a piece of a trunk. Each one stops a stone.
  drilllog: {
    ...PLAIN,
    rooted: true,
    add: addNoDrillThings,
    move: (_state, log, _group, events) => {
      moveDrillLog(log, events);
    },
    startAttacks: drillThingsLeave,
    solid: () => true,
    harmless: (log) => log.state === "rocking",
    bodyRadius: logRadius,
    targetRadius: logRadius,
    moreBodies: logCircles,
    moreTargets: logCircles,
    lootless: true,
    silkProof: () => true,
    botIgnores: (log) => log.piece !== "core",
    botWeapon: () => "own",
  },
  // The springtail in its crowd (see `springtails.ts`): a hit starts a chain of flips. Their bumps are in
  // `springtail-bumps.ts`.
  springtail: {
    ...PLAIN,
    add: addSpringtails,
    move: moveSpringtail,
    startAttacks: startSpringtailAttacks,
    onHurt: hurtSpringtail,
    harmless: isSpringtailHigh,
    botWeapon: () => "own",
  },
  // The cave cricket on its wall (see `cavecrickets.ts`). It clings to the rock: the vortex does not pull it off.
  cavecricket: {
    ...PLAIN,
    rooted: true,
    add: addCaveCrickets,
    move: moveCaveCricket,
    startAttacks: startCaveCricketAttacks,
    damage: (cricket, _by, damage) => caveCricketDamage(cricket, damage),
    botWeapon: () => "own",
  },
  // The trapdoor spider in its burrow (see `trapdoors.ts`): closed, nothing reaches it. Dazed, it does not hurt.
  trapdoor: {
    ...PLAIN,
    rooted: true,
    add: addTrapdoors,
    move: moveTrapdoor,
    startAttacks: startTrapdoorAttacks,
    hidden: isInBurrow,
    damage: (spider, _by, damage) => trapdoorDamage(spider, damage),
    harmless: (spider) => isInBurrow(spider) || spider.state === "dazed",
    inLine: lineOfTrapdoor,
    botWeapon: () => "own",
  },
  // The boss of chapter 8 (see `greatweaver.ts`). Nothing hurts her in her entrance, in her cries and near the camera. In a
  // hole of her web, each hit counts more than two times.
  greatweaver: {
    ...PLAIN,
    add: addGreatWeaver,
    move: moveGreatWeaver,
    hidden: isWeaverAloft,
    damage: (boss, _by, damage) => greatWeaverDamage(boss, damage),
    sparks: isWeaverUntouchable,
    gasProof: isWeaverUntouchable,
    silkProof: isWeaverUntouchable,
    harmless: isWeaverHarmless,
    moreBodies: greatWeaverBodies,
    moreTargets: weaverBody,
    inLine: greatWeaverLine,
    onHurt: (state, boss, before, events) => {
      hurtGreatWeaver(state, boss, before, events);
    },
    onDeath: greatWeaverDied,
    lootless: true,
    botIgnores: isWeaverUntouchable,
    botWeapon: () => "own",
  },
  // Her nets (see `greatweaver-prey.ts`): they hang on the web, hurt, and stop the stones.
  weavernet: {
    ...PLAIN,
    rooted: true,
    add: addNoWeaverPrey,
    move: (_state, net, _group, events) => {
      moveNet(net, events);
    },
    startAttacks: (state) => {
      netsGo(state);
    },
    hidden: isNetHarmless,
    silkProof: () => true,
    harmless: isNetHarmless,
    lootless: true,
    botWeapon: () => "own",
  },
  // Her cocoons: they tremble more and more, then her young come out.
  weavercocoon: {
    ...PLAIN,
    rooted: true,
    add: addNoWeaverPrey,
    move: (_state, cocoon) => {
      moveCocoon(cocoon);
    },
    startAttacks: (state, _free, _group, events) => {
      cocoonsBurst(state, events);
    },
    hidden: (cocoon) => cocoon.state === "flying",
    silkProof: () => true,
    harmless: (cocoon) => cocoon.state === "flying",
    lootless: true,
    botWeapon: () => "own",
  },
  // Her young: they run over the web in patterns, or they hunt Seven for a while.
  weaverling: {
    ...PLAIN,
    add: addNoWeaverPrey,
    move: (state, young) => {
      moveWeaverling(state, young);
    },
    startAttacks: (state) => {
      youngLeave(state);
    },
    hidden: isYoungHarmless,
    harmless: isYoungHarmless,
    lootless: true,
    botWeapon: () => "own",
  },
  // The second mini boss of chapter 9 (see `fogcrow.ts`). High over the field, only her shade shows, and no weapon reaches her.
  fogcrow: {
    ...PLAIN,
    add: addFogCrow,
    move: moveFogCrow,
    push: (boss, from) => {
      boss.struck = crowPartAt(boss, from);
    },
    sparks: isCrowUntouchable,
    damage: (boss, _by, damage) => crowDamage(boss, damage),
    hidden: isCrowAway,
    gasProof: isCrowUntouchable,
    silkProof: isCrowUntouchable,
    harmless: isCrowHarmless,
    bodyRadius: crowBodyRadius,
    moreBodies: crowBodies,
    moreTargets: crowTargets,
    onHurt: hurtFogCrow,
    onDeath: fogCrowDied,
    lootless: true,
    botIgnores: botIgnoresFogCrow,
    botWeapon: () => "own",
  },
  // A shiny thing of the Fog Crow (see `fogcrow-things.ts`): it stops each stone, and a stone shoves it.
  crowthing: {
    ...PLAIN,
    add: addCrowThings,
    move: (state, thing, _group, events) => {
      moveCrowThing(state, thing, events);
    },
    startAttacks: (state) => {
      crowThingsLeave(state);
    },
    push: shoveThing,
    solid: () => true,
    hidden: isThingAway,
    damage: () => 0,
    silkProof: () => true,
    harmless: isThingCalm,
    lootless: true,
    botIgnores: () => true,
    botWeapon: () => "own",
  },
  // The ivy bees (see `ivybees.ts`): the female in the middle of the ball takes the hits for the whole ball.
  ivybee: {
    ...PLAIN,
    add: addIvyBees,
    move: moveIvyBee,
    startAttacks: startIvyBeeAttacks,
    hidden: (bee) => bee.state === "clinging",
    push: pushIvyBall,
    onHurt: hurtIvyBee,
    harmless: (bee) => bee.state === "clinging",
    bodyRadius: (bee) => (bee.core ? bee.size : IVY_BEE.radius),
    targetRadius: (bee) => (bee.core ? bee.size : IVY_BEE.radius),
    silkProof: (bee) => bee.core,
    botWeapon: () => "own",
  },
  // The crane fly (see `craneflies.ts`): a stone takes a leg, or it finds the body and kills at once.
  cranefly: {
    ...PLAIN,
    add: addCraneFlies,
    move: moveCraneFly,
    startAttacks: startCraneFlyAttacks,
    push: strikeCraneFly,
    shell: (fly, _damage, events, state) => throwOffLeg(state, fly, events),
    onHurt: (_state, fly) => {
      hurtCraneFly(fly);
    },
    moreTargets: legTargets,
    botWeapon: () => "own",
  },
  // The red admiral reels (see `admirals.ts`): a stone lets the air out of one that is blown up. Their bumps are in
  // `autumn-bumps.ts`.
  admiral: {
    ...PLAIN,
    add: addAdmirals,
    move: moveAdmiral,
    startAttacks: startAdmiralAttacks,
    push: (admiral, from, _damage, events) => {
      popAdmiral(admiral, from, events);
    },
    damage: (admiral, _by, damage) => admiralDamage(admiral, damage),
    botWeapon: () => "own",
  },
  // The acorn weevil (see `acornweevils.ts`): a top around its snout. The acorn under some of them takes the hits and rolls.
  // High in its flight, it is over Seven.
  acornweevil: {
    ...PLAIN,
    add: addAcornWeevils,
    move: moveAcornWeevil,
    startAttacks: startAcornWeevilAttacks,
    push: pushAcorn,
    shell: hitAcorn,
    solid: isOnAcorn,
    moreTargets: acornTargets,
    moreBodies: acornTargets,
    sparks: (weevil) => weevil.state === "spinning",
    damage: (weevil, _by, damage) => acornWeevilDamage(weevil, damage),
    harmless: (weevil) => weevil.state === "fallen" || heightOfWeevil(weevil) > 0.6,
    inLine: lineOfAcorn,
    botWeapon: () => "own",
  },
  // The winter moth (see `wintermoths.ts`). Its stars of ice are in `ice-stars.ts`.
  wintermoth: {
    ...PLAIN,
    add: addWinterMoths,
    move: moveWinterMoth,
    botWeapon: () => "own",
  },
  // The female walks. She calls, and a male carries her.
  wintermothfemale: {
    ...PLAIN,
    add: addWinterMothFemales,
    move: (state, female) => {
      moveWinterMothFemale(state, female);
    },
    startAttacks: startCalls,
    botWeapon: () => "own",
  },
};

/** The line of the attack of an enemy that attacks in a straight line now (see `inLine`), else `null`. */
export function lineOf(enemy: Enemy): Heading | null {
  return simOf(enemy.kind).inLine?.(enemy) ?? null;
}

/** The distance that the bot keeps from an enemy now (see `botKeep`), or `null`. */
export function botKeepOf(enemy: Enemy): number | null {
  return simOf(enemy.kind).botKeep?.(enemy) ?? null;
}

/**
 * True while the bot does not take the enemy as its target (see `botIgnores`). It also ignores each member of a block
 * that waits out of the field (a block that flies by), or under the water (the way in "surface").
 */
export function botIgnores(enemy: Enemy, field?: Field): boolean {
  if (isOneOf(BLOCK_KINDS, enemy.kind) && (awayInBlock(enemy, field) || isUnderWater(enemy)))
    return true;
  return simOf(enemy.kind).botIgnores?.(enemy) === true;
}

/** The sim logic of a kind of enemy. */
export function simOf<K extends EnemyKindName>(kind: K): EnemyKindSim<K> {
  return ENEMY_SIMS[kind];
}

/** Deeper than this (see `under`), an enemy is out of reach in the water. */
const UNDER_WATER = 0.4;

/** How deep the enemy is under the water now, from 0 to 1 (see `under`). */
export function underOf(enemy: Enemy): number {
  return simOf(enemy.kind).under?.(enemy) ?? enemy.sunk ?? 0;
}

/** True if the enemy is so deep in the water that no weapon reaches it and its body does not hurt. */
export function isUnderWater(enemy: Enemy): boolean {
  return underOf(enemy) > UNDER_WATER;
}

/** True if a weapon can reach the enemy: it is in the field, and not out of reach (`hidden`, `under`). */
export function isReachable(enemy: Enemy): boolean {
  return (
    enemy.state !== "waiting" && simOf(enemy.kind).hidden?.(enemy) !== true && !isUnderWater(enemy)
  );
}

/**
 * True if the enemy drops nothing at its death: its whole kind, a firefly that a female called, a fruit fly without
 * pollen, or a guest of a hazard level.
 */
export function isLootless(enemy: Enemy): boolean {
  // A guest of a hazard level gets its pollen from the hazard (`guests.ts`).
  if (enemy.guest === true) return true;
  if (enemy.kind === "fruitfly") return !enemy.loaded;
  // A cockroach drops its loot when its head pops off.
  if (isHeadless(enemy)) return true;
  if (enemy.kind === "cockroach" && enemy.duty !== null) return true;
  return simOf(enemy.kind).lootless || (enemy.kind === "firefly" && enemy.called);
}

/** The attacks of all kinds at the start of a wave. */
export function firstAttacks(): Attacks {
  return {
    mosquito: firstMosquitoAttack(),
    mortar: firstMortarAttack(),
    anopheles: firstAnophelesAttack(),
    glowworm: firstGlowwormCall(),
    earwig: firstEarwigAttack(),
    beetle: firstBeetleAttack(),
    bombardier: firstBombardierAttack(),
    chafer: firstChaferAttack(),
    guard: firstGuardAttack(),
    woodant: firstWoodAntAttack(),
    kamikaze: firstKamikazeAttack(),
    hoverfly: firstHoverflyAttack(),
    trapjaw: firstTrapjawAttack(),
    stinkbug: firstStinkbugAttack(),
    wasp: firstWaspAttack(),
    hornet: firstHornetAttack(),
    harlequin: firstHarlequinAttack(),
    cuckoowasp: firstCuckooAttack(),
    housefly: firstHouseflyAttack(),
    fruitfly: { swarms: [] },
    greenbottle: firstCarpet(),
    divingbeetle: firstBeetleLeap(),
    waterscorpion: firstScorpionStrike(),
    whirligig: firstWhirls(),
    strider: firstConcert(),
    damselfly: firstWheel(),
    mayfly: firstMayflies(),
    woodlouse: firstWoodlouseAttack(),
    cockroach: firstCockroachAttack(),
    cellarspider: firstSilk(),
    millipede: firstMillipedes(),
    mealmoth: firstMothAttack(),
    silverfish: firstShoals(),
    fungusgnat: firstGnatAttack(),
    whitefly: firstWhiteflyAttack(),
    froghopper: firstFroghopperAttack(),
    weaver: firstWeaverAttack(),
    argiope: firstArgiopeAttack(),
    raindrop: firstLightning(),
    drone: firstNuptialAttack(),
    honeypot: firstHoneyAttack(),
    raft: firstFloodAttack(),
    puffball: firstPuffAttack(),
    thief: firstThiefAttack(),
    roller: firstRollAttack(),
    bottle: firstBottleRun(),
    lazyfly: firstSwatterAttack(),
    kernel: firstPopcornAttack(),
    lump: firstCoalAttack(),
    pearl: firstPearlAttack(),
    midge: firstFrogAttack(),
    cattail: firstStormAttack(),
    cricket: firstTrapFloor(),
    hawkmoth: firstChandelier(),
    sprayer: firstPestControl(),
    sun: firstMiddayHeat(),
    harvester: firstHarvester(),
    bales: firstBaleStorm(),
    organ: firstOrgan(),
    glowCurtain: firstGlowCurtains(),
    echoLake: firstEchoLake(),
    mealybug: firstHoneydew(),
    owlbutterfly: firstOwlAttack(),
    crabspider: firstCrabSpiderAttack(),
    robberfly: firstRobberFlyAttack(),
    cicada: firstCicadaAttack(),
    whipspider: firstWhipSpiderAttack(),
    spitter: firstSpitterAttack(),
    locust: firstLocustAttack(),
    clickbeetle: firstClickBeetleAttack(),
    springtail: firstSpringtailAttack(),
    cavecricket: firstCaveCricketAttack(),
    trapdoor: firstTrapdoorAttack(),
    ivybee: firstIvyBeeAttack(),
    cranefly: firstCraneFlyAttack(),
    admiral: firstAdmiralAttack(),
    acornweevil: firstAcornWeevilAttack(),
    wintermoth: firstWinterMothAttack(),
  };
}
