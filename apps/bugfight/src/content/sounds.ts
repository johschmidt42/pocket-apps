import type { Sound, Variation } from "../audio/sound.ts";

/**
 * The sounds of the game. Each sound has up to four candidates (A to D). The player listens to them in the sound lab
 * or in the debug panel, and chooses one. The app file holds only the chosen candidate of most sounds: the other takes
 * are in the sound library (see `FILES`).
 *
 * Most sounds are recordings from ElevenLabs: short MP3 files in `src/sounds/`. They were made from prompts in the
 * style of a playful, hand-drawn cartoon game (see `sound-library/README.md`). Each prompt gave three takes, and the
 * takes are the candidates A, B and C. The shot, the hit and the pollen are also sounds from code (see `synth.ts`):
 * the player liked them in the first rounds. There, candidate A is the sound from code, and B to D are the takes.
 */

/**
 * Each file in `src/sounds/` goes into the app file. Thus the folder holds only the files that the game plays: the chosen
 * candidate of each sound, as Opus (`sound-library/tools/to-app.sh`). The other takes stay in `sound-library/` (all takes, with their prompts). To try one of them
 * in the sound lab, copy it into `src/sounds/`.
 */
const FILES = import.meta.glob<string>("../sounds/*.ogg", {
  query: "?inline",
  import: "default",
  eager: true,
});

/** The data of a file that is not in `src/sounds/`: a candidate with such a file is left out (`playable()`). */
const NO_FILE = "";

/** The data URL of a file in `src/sounds/`, by its name without ".ogg", or `NO_FILE`. */
function file(name: string): string {
  return FILES[`../sounds/${name}.ogg`] ?? NO_FILE;
}

/**
 * The sounds in the order of the sound lab: Seven and the weapons, the enemies, the bosses, the world, the music, the
 * places, the menus.
 */
export const SOUND_NAMES = [
  // Seven and the weapons
  "spit",
  "powerThump",
  "reloadTick",
  "fluff",
  "fluffHit",
  "empty",
  "weaponReady",
  "triggerDrawn",
  "drawnShot",
  "finaleTick1",
  "finaleTick2",
  "finaleTick3",
  "finaleTick4",
  "finaleTick5",
  "weaponSwitch",
  "gasLoop",
  "beamLoop",
  "lensHot",
  "launch",
  "blast",
  "silkBurst",
  "silkWrap",
  "rocketWhistle",
  "sevenWings",
  "pollen",
  "upgradeBought",
  "acornBreak",
  "sevenPainted",
  "talismanWorn",
  "lootDrop",
  "dropAppear",
  "dropSpot",
  "dropCharge",
  "dropShield",
  "dropRush",
  "boostEnd",
  "sevenHit",
  "sevenGag",
  "heartbeat",
  "shieldEnd",
  "sevenDied",
  // Hits and deaths
  "hit",
  "hitShell",
  "hitSquish",
  "hitSpider",
  "hitPaper",
  "armorHit",
  "armorBroke",
  "enemyDied",
  "deathShell",
  "deathSpider",
  "deathWasp",
  "deathMosquito",
  "deathFirefly",
  "trickFlip",
  "trickTwist",
  "deathCarpenter",
  "deathFireant",
  "deathLeafcutter",
  "deathWoodant",
  "deathArmyant",
  "deathKamikaze",
  "deathTrapjaw",
  "deathGuard",
  "deathSoldier",
  "deathBearer",
  "deathDrone",
  "deathPrincess",
  "deathHoneypot",
  "deathRaft",
  "deathPuffball",
  "deathThief",
  "hitHoney",
  "honeyDrop",
  "seedCrack",
  "seedToss",
  "seedSlam",
  "bossLeap",
  "leapLand",
  "seedBounce",
  "cutterFan",
  "bladeThrow",
  "bladeTorn",
  "whirlStart",
  "whirlLoop",
  "whirlBurst",
  "ringCatch",
  "cutterDizzy",
  "cutterWhet",
  "cutterEmerge",
  "cutterDeath",
  "laneWarn",
  "bulletDash",
  "venomSpit",
  "bulletPant",
  "burrowBurst",
  "bulletCry",
  "bulletRear",
  "bulletReturn",
  "bulletDeath",
  "caterpillarBurst",
  "eggsacBurst",
  "nestDeath",
  "silkTorn",
  // What the enemies do
  "swarmWings",
  "mosquitoBuzz",
  "waspBuzz",
  "beetleDrone",
  "spiderCrawl",
  "spiderlingPatter",
  "enemySpit",
  "enemyDive",
  "enemyRage",
  "fireantAlarm",
  "mosquitoWarn",
  "mosquitoDive",
  "caterpillarDrop",
  "processionMarch",
  "fuseHiss",
  "earwigSnap",
  "beetleWarn",
  "beetleRam",
  "beetleStuck",
  "chaferDrop",
  "beamGlance",
  "guardRoll",
  "guardDazed",
  "bombardierAim",
  "beetleRecoil",
  "bombard",
  "mortarShot",
  "mortarBurst",
  "stinkCharge",
  "stinkBomb",
  "stinkCloud",
  "nestHatch",
  "waspHatched",
  "waspHunt",
  "waspsAngry",
  "hornetHunt",
  "glowwormCall",
  "fireflyVolley",
  "spiderLower",
  "webSpin",
  "spiderThreat",
  "spiderBite",
  "spiderScuttle",
  "spiderClimb",
  "spiderSwing",
  // The bosses
  "bossIntro",
  "caterpillarRoar",
  "caterpillarRage",
  "crackerRoar",
  "crackerRage",
  "queenRoar",
  "queenRage",
  "cutterRoar",
  "cutterRage",
  "bulletRage",
  "stagRoar",
  "stagRage",
  "caterpillarDrum",
  "queenCommand",
  "courtDrum",
  "bossHit",
  "bossEat",
  "bossRear",
  "bossSpit",
  "bossSwing",
  "frassDrop",
  "queenFly",
  "queenBend",
  "acidSpray",
  "acidDrip",
  "queenSwell",
  "ringBurst",
  "queenAim",
  "queenRam",
  "queenHalt",
  "acidWhirl",
  "guardHit",
  "bearerArrive",
  "bearerRush",
  "bearerFlee",
  "carriersDown",
  "queenRise",
  "bossDying",
  "bossDied",
  // The world and the round
  "webHit",
  "webBounce",
  "webTorn",
  "webMended",
  "leafHit",
  "leafTorn",
  "leafCut",
  "rainLoop",
  "raindropSplash",
  "dropFalling",
  "ambCavein",
  "caveinCrumb",
  "caveinClod",
  "clodBurst",
  "roofCrack",
  "ambFlood",
  "jetCrack",
  "jetBurst",
  "windGust",
  "ballPush",
  "ballKnock",
  "rollerBowled",
  "rollLoop",
  "eggStolen",
  "eggHome",
  "eggLost",
  "stagSnap",
  "stagStuck",
  "stagToss",
  "stagStamp",
  "stagDrone",
  "dragonflyWingLoop",
  "plateBreak",
  "branchBreak",
  "stagDeath",
  "centipedeRoar",
  "centipedeRage",
  "centipedeRun",
  "centipedeBite",
  "centipedeBurst",
  "pawSlam",
  "mouseSqueak",
  "giantSnap",
  "giantLands",
  "pawSniff",
  "clearedTitle",
  "bonusShield",
  "bonusFlower",
  "clearedPerfect",
  "centipedeHeap",
  "centipedeRattle",
  "deathwatchKnock",
  "deathwatchAnswer",
  "deathwatchOut",
  "deathwatchSpit",
  "deathwatchStave",
  "deathwatchCork",
  "deathwatchCorkBounce",
  "deathwatchSpout",
  "deathwatchBurst",
  "deathwatchThud",
  "deathwatchTick",
  "deathwatchStrike",
  "deathwatchTear",
  "deathwatchHum",
  "deathwatchRam",
  "deathwatchCrash",
  "deathwatchSwing",
  "deathwatchChime",
  "deathwatchFall",
  "deathwatchTwitch",
  "deathwatchWake",
  "deathwatchListen",
  "deathwatchLove",
  "deathwatchDizzy",
  "deathwatchRoar",
  "deathwatchRage",
  "deathwatchDeath",
  "leafGust",
  "leafFound",
  "leafRustle",
  "leafThrow",
  "leafEgg",
  "leafEggLand",
  "leafHatch",
  "leafLift",
  "leafLand",
  "leafRoar",
  "leafRage",
  "leafDeath",
  "fallenLeafTorn",
  "leafNymphDeath",
  "trapLands",
  "trapSnap",
  "trapFull",
  "trapsWake",
  "trapHops",
  "lidTurns",
  "baitBreaks",
  "jarClink",
  "cricketChirp",
  "cricketNibbles",
  "cricketCaught",
  "deathCricket",
  "candleLit",
  "candleOut",
  "candleChime",
  "candleBlaze",
  "hawkmothSqueak",
  "deathHawkmoth",
  "draftWarn",
  "draftBlows",
  "vaultDrip",
  "vaultDropHit",
  "vaultSpray",
  "vaultSplash",
  "greatGust",
  "darkComes",
  "darkBites",
  // The Venus flytraps of the greenhouse, and "Feeding Time"
  "flytrapSnap",
  "flytrapReady",
  "flytrapBounce",
  "flytrapWarn",
  "feedingSwarm",
  "feedingGoal",
  "coalChute",
  "coalTip",
  "coalTipBlock",
  "coalBreak",
  "coalBreakBig",
  "coalCrack",
  "coalBounce",
  "coalClink",
  "briquetteBurst",
  "bootSqueak",
  "fossilFree",
  "fossilWake",
  "cleanFloor",
  "sprayerWarn",
  "pestInfected",
  "pestPoisoned",
  "pestChain",
  "gasCan",
  "pestsGone",
  "roofDropForm",
  "roofDropBurst",
  "spotHot",
  "spotBurn",
  "sevenScorch",
  "sunCovered",
  "seedheadShake",
  "seedheadThrow",
  "seedheadRipe",
  "pinwheelPush",
  "pinwheelClack",
  "pinwheelMow",
  "pinwheelGust",
  "pinwheelLift",
  "harvesterRumble",
  "harvesterHorn",
  "harvesterJam",
  "harvesterBreak",
  "harvesterWipe",
  "harvesterBlow",
  "harvesterFuse",
  "harvesterStop",
  "baleGust",
  "baleRoll",
  "baleHit",
  "baleKnock",
  "baleBurst",
  "baleFlat",
  "balesCalm",
  "organTone1",
  "organTone2",
  "organTone3",
  "organTone4",
  "organTone5",
  "organTone6",
  "organTone7",
  "organCannon",
  "organChord",
  "organCrystal",
  "organEnds",
  "curtainFall",
  "curtainFreed",
  "curtainBurst",
  "curtainSpin",
  "curtainMother",
  "echoRock",
  "echoRipples",
  "echoOlm",
  "echoEats",
  "chestnutHusk",
  "chestnutGiantCrack",
  "kitePush",
  "kiteWhip",
  "iceBreak",
  "iceShatter",
  "lanternBurst",
  "roachKingWake",
  "roachKingRoar",
  "roachKingRage",
  "roachKingDeath",
  "roachLightOn",
  "roachLightOff",
  "roachWhipLift",
  "roachWhip",
  "roachKnot",
  "roachRummage",
  "roachThrow",
  "roachBonk",
  "roachPotatoHop",
  "roachPotatoSplat",
  "roachKingCommand",
  "roachSquad",
  "roachStamp",
  "roachHiss",
  "roachSteam",
  "roachCower",
  "roachPlop",
  "roachJoin",
  "roachStilt",
  "roachOrder",
  "roachConfused",
  "roachCurse",
  "roachCharge",
  "roachBounce",
  "roachBoiler",
  "roachSpread",
  "roachCrash",
  "roachUpended",
  "ironRoar",
  "ironRage",
  "ironDeath",
  "ironRattle",
  "ironCrates",
  "ironTurn",
  "ironCurl",
  "ironWind",
  "ironLaunch",
  "ironBounce",
  "ironDizzy",
  "ironRear",
  "ironSlam",
  "ironBrick",
  "ironShake",
  "ironRust",
  "ironDisc",
  "ironCatch",
  "ironWall",
  "ironCrack",
  "ironBreak",
  "ironStrain",
  "ironMoult",
  "ironShell",
  "ironLeap",
  "ironWell",
  "ironCall",
  "ironYoung",
  "ironDrink",
  "ironMend",
  "ironChoke",
  "ironDazzle",
  "ironHeat",
  "ironWheel",
  "ironCool",
  "mantisRoar",
  "mantisRage",
  "mantisDeath",
  "mantisNotice",
  "mantisUnfold",
  "mantisWalk",
  "mantisLeap",
  "mantisLand",
  "mantisCock",
  "mantisLock",
  "mantisStrike",
  "mantisMiss",
  "mantisDisplay",
  "mantisRattle",
  "mantisGroom",
  "mantisLay",
  "mantisHatch",
  "knightRoar",
  "knightRage",
  "knightDeath",
  "knightShadow",
  "knightNotice",
  "knightSalute",
  "knightLevel",
  "knightLock",
  "knightRide",
  "knightTrip",
  "knightFall",
  "knightTired",
  "knightCrouch",
  "knightLeap",
  "knightStop",
  "knightLand",
  "knightHop",
  "knightStep",
  "knightWind",
  "knightSwing",
  "knightParry",
  "knightChirp",
  "knightCall",
  "knightSquire",
  "knightThrow",
  "knightRicochet",
  "knightShield",
  "knightCrack",
  "knightPlate",
  "greatWeaverRoar",
  "greatWeaverRage",
  "greatWeaverDeath",
  "greatWeaverTear",
  "greatWeaverKnot",
  "greatWeaverPluck",
  "greatWeaverString",
  "greatWeaverRing",
  "greatWeaverStar",
  "greatWeaverAnswer",
  "greatWeaverThrow",
  "greatWeaverNet",
  "greatWeaverHatch",
  "greatWeaverTremble",
  "greatWeaverRise",
  "greatWeaverNotice",
  "greatWeaverBrace",
  "greatWeaverLock",
  "greatWeaverRush",
  "greatWeaverCrouch",
  "greatWeaverClimb",
  "greatWeaverStop",
  "greatWeaverLand",
  "greatWeaverShake",
  "greatWeaverPour",
  "greatWeaverSpin",
  "greatWeaverMend",
  "greatWeaverBreak",
  "greatWeaverPant",
  "corkShot",
  "corkBounce",
  "corkFoam",
  "rubberBounce",
  "cellarSpiderLower",
  "cellarSpiderStride",
  "cellarSpiderWhirl",
  "whirlPing",
  "cellarSpiderDizzy",
  "lassoSwing",
  "lassoThrow",
  "lassoLand",
  "lassoShut",
  "ropeSlap",
  "ropeTorn",
  "cellarSpiderDeath",
  "millipedeRoll",
  "millipedeSpray",
  "millipedeBead",
  "millipedeFalls",
  "mothLure",
  "mothGather",
  "mothLine",
  "deathMoth",
  "silverGlint",
  "silverRush",
  "silverFlee",
  // The swarms of the greenhouse (chapter 6), from `sound-library/ch6-swarms.tsv`.
  "mealyWax",
  "waxBurn",
  "mealyWarn",
  "mealyFlick",
  "mealyFall",
  "mealyLand",
  "deathMealybug",
  "owlFlutter",
  "owlOpen",
  "owlFan",
  "owlHitOpen",
  "deathOwl",
  // The guests of the sunflower field (chapter 7): the locusts and the click beetles.
  "locustsWarn",
  "locustsCome",
  "locustLand",
  "locustSpit",
  "locustLeave",
  "deathLocust",
  "clickAim",
  "clickDive",
  "clickCrash",
  "clickTopple",
  "clickBack",
  "clickTick",
  "clickSnap",
  "deathClickbeetle",
  // The guests of the cave (chapter 8): the springtails, the cave crickets and the trapdoor spiders.
  "springtailCrouch",
  "springtailFlip",
  "springtailLand",
  "springtailBump",
  "deathSpringtail",
  "cavecricketFound",
  "cavecricketCrouch",
  "cavecricketLeap",
  "cavecricketLand",
  "deathCavecricket",
  "trapdoorDig",
  "trapdoorTrip",
  "trapdoorTremble",
  "trapdoorOpen",
  "trapdoorSnap",
  "trapdoorShoot",
  "trapdoorClose",
  "deathTrapdoor",
  // The whip spiders, the spitting spiders and the hanging cocoons of the cave (chapter 8).
  "whipTouch",
  "whipCoil",
  "whipCrack",
  "glueSwell",
  "glueSpit",
  "glueCut",
  "glueDry",
  "cocoonHit",
  "cocoonTear",
  "cocoonThanks",
  "cocoonBrood",
  "cocoonLarva",
  "fireflyBurst",
  "deathWhipspider",
  "deathSpitter",
  "thornRoar",
  "thornRage",
  "thornDeath",
  "thornSnore",
  "thornLift",
  "thornCrawl",
  "thornSniff",
  "thornTickled",
  "thornSneeze",
  "thornThrow",
  "thornHusk",
  "thornPop",
  "thornShiver",
  "thornWave",
  "thornSpines",
  "thornCurl",
  "thornLock",
  "thornRoll",
  "thornBounce",
  "thornRake",
  "thornWhack",
  "thornFlip",
  "thornUncurl",
  "thornSink",
  "thornHunt",
  "thornWake",
  "thornTremble",
  "thornBurst",
  "thornFling",
  "thornPant",
  "thornGust",
  // The guests of the autumn garden (chapter 9): the ivy bees and the crane flies. The chestnut husks.
  "ivyballBounce",
  "ivyballPeel",
  "ivyballBurst",
  "ivybeeShoot",
  "deathIvybee",
  "craneflyLeg",
  "craneflySpread",
  "craneflyShake",
  "craneflyDart",
  "craneflyKick",
  "deathCranefly",
  "huskHit",
  "huskCrack",
  "huskOpen",
  "chestnutMan",
  "chestnutKnock",
  "chestnutBounce",
  "chestnutPush",
  "chestnutOut",
  // The guests of the autumn garden (chapter 9): the red admirals, the acorn weevils and the winter moths.
  "admiralPuff",
  "admiralHiccup",
  "admiralWhizz",
  "admiralBump",
  "deathAdmiral",
  "weevilLand",
  "weevilBore",
  "weevilSpin",
  "weevilStuck",
  "weevilFree",
  "weevilacornAim",
  "weevilacornRoll",
  "weevilacornBounce",
  "weevilacornHit",
  "weevilacornBowl",
  "weevilacornBreak",
  "deathAcornweevil",
  "icestarNew",
  "icestarWarn",
  "icestarBurst",
  "icestarBreak",
  "wintermothCall",
  "wintermothPair",
  "deathWintermoth",
  "silverScales",
  "deathSilverfish",
  // The pests of the greenhouse (chapter 6).
  "gnatColumn",
  "gnatCrumbs",
  "gnatRise",
  "gnatDive",
  "tomatoTouch",
  "tomatoNew",
  "tomatoWindup",
  "tomatoSmash",
  "tomatoHit",
  "tomatoReturn",
  "tomatoBurst",
  "hopperCrouch",
  "hopperLeap",
  "hopperLand",
  "hopperSpit",
  "foamPuff",
  "foamCatch",
  "foamBurst",
  "crabRear",
  "crabLeap",
  "crabSnap",
  "crabExposed",
  "petalHit",
  "petalCurl",
  "robberAim",
  "robberLock",
  "robberStrike",
  "robberTurn",
  "cicadaSwell",
  "cicadaSing",
  "cicadaHush",
  "cicadaFlee",
  "deathCrabspider",
  "deathRobberfly",
  "deathCicada",
  "lampFlare",
  "louseCurl",
  "lousePush",
  "louseClack",
  "louseTick",
  "louseOpen",
  "louseWind",
  "deathLouse",
  "roachSqueeze",
  "roachPanic",
  "roachWarn",
  "roachRush",
  "roachPop",
  "roachBump",
  "deathRoach",
  "caddisWreck",
  "caddisSweep",
  "damselflyDodge",
  "damselflyWinded",
  "damselflyWheel",
  "damselflyDart",
  "deathDamselfly",
  "mayflyMoult",
  "skinTear",
  "mayflyMark",
  "mayflyFall",
  "mayflyGather",
  "mayflyRing",
  "deathMayfly",
  "pearlRoll",
  "pearlBack",
  "pearlTray",
  "pearlEdge",
  "pearlPush",
  "pearlTone1",
  "pearlTone2",
  "pearlTone3",
  "pearlTone4",
  "pearlTone5",
  "pearlTone6",
  "pearlTone7",
  "pearlTone8",
  "budOpen",
  "plantKnock",
  "jellyWobble",
  "shellCrack",
  "padBoing",
  "snailBite",
  "pearlBurst",
  "pearlBurstSmall",
  "pearlNet",
  "pearlSplit",
  "pearlSteel",
  "trayCaught",
  "netCaught",
  "pictureCleared",
  "pondCurrent",
  "lilyOpens",
  "deathDancemidge",
  "fireJump",
  "airbellBurst",
  "balsamThrow",
  "balsamOpen",
  "podBurst",
  "frogCome",
  "frogDive",
  "frogOpen",
  "frogClose",
  "frogSpot",
  "frogTongue",
  "frogGulp",
  "frogCroak",
  "frogDazed",
  "frogOuch",
  "midgeCaught",
  "midgesFly",
  "nutClink",
  "cattailsRise",
  "cattailGlow",
  "stormStrike",
  "stormFinale",
  "clegZapped",
  "stormGust",
  "deathCattail",
  "deathMidge",
  "deathCleg",
  "caddisRoar",
  "caddisRage",
  "caddisDeath",
  "caddisBurst",
  "caddisPeek",
  "caddisClack",
  "caddisOff",
  "caddisTwist",
  "caddisThread",
  "caddisWind",
  "caddisThrow",
  "caddisSkip",
  "caddisTuck",
  "caddisRoll",
  "caddisKnock",
  "caddisDizzy",
  "caddisNet",
  "caddisDisc",
  "caddisMarble",
  "caddisBounce",
  "caddisCoil",
  "caddisDart",
  "caddisPant",
  "caddisKick",
  "caddisHat",
  "caddisPlonk",
  "caddisWhirl",
  "giantMosquitoRoar",
  "giantMosquitoRage",
  "giantMosquitoDeath",
  "giantMosquitoImage",
  "giantMosquitoDescend",
  "giantMosquitoAim",
  "giantMosquitoStab",
  "giantMosquitoStitch",
  "giantMosquitoStuck",
  "giantMosquitoFree",
  "giantMosquitoOpen",
  "giantMosquitoNeedles",
  "giantMosquitoGlide",
  "giantMosquitoRaft",
  "giantMosquitoHatch",
  "giantMosquitoFly",
  "giantMosquitoRaise",
  "giantMosquitoSlap",
  "giantMosquitoBreathe",
  "giantMosquitoToneHigh",
  "giantMosquitoToneLow",
  "giantMosquitoMist",
  "giantMosquitoSwap",
  "giantMosquitoFound",
  "giantMosquitoSip",
  "giantMosquitoSpill",
  "giantMosquitoThread",
  "giantMosquitoTired",
  "dragonflyRoar",
  "dragonflyRage",
  "dragonflyDeath",
  "dragonflyMask",
  "dragonflyClack",
  "dragonflyJet",
  "dragonflyBoil",
  "dragonflySurge",
  "dragonflyHatch",
  "dragonflyUnfold",
  "dragonflyLock",
  "dragonflyStrike",
  "dragonflyWind",
  "countRoar",
  "countRage",
  "countDeath",
  "countPing",
  "countEcho",
  "countSweep",
  "countColony",
  "countSneeze",
  "atlasRoar",
  "atlasRage",
  "atlasDeath",
  "atlasWake",
  "atlasBeat",
  "atlasHiss",
  "atlasStrike",
  "atlasShiver",
  "atlasSlam",
  "atlasLured",
  "bikerRoar",
  "bikerRage",
  "bikerDeath",
  "bikerPass",
  "bikerRev",
  "bikerGo",
  "bikerDrift",
  "bikerCrash",
  "bikerWhistle",
  "watchmanRoar",
  "watchmanRage",
  "watchmanDeath",
  "watchmanRing",
  "watchmanShatter",
  "watchmanStomp",
  "watchmanListen",
  "watchmanCharge",
  "divaRoar",
  "divaRage",
  "divaDeath",
  "divaBeat",
  "divaFalse",
  "divaBreath",
  // The Fog Crow: her own takes (`sound-library/ch9-crow.tsv`), and takes of other sounds.
  "crowRoar",
  "crowRage",
  "crowDeath",
  "crowPeck",
  "crowWings",
  "crowCall",
  "crowCrave",
  "crowThud",
  "divaNote",
  "divaMoult",
  "divaLift",
  // The Drillmaster (chapter 9)
  "drillRoar",
  "drillRage",
  "drillDeath",
  "drillBore",
  "drillSpurt",
  "drillBurst",
  "drillClonk",
  "drillJam",
  "drillStuck",
  "drillSplit",
  "drillTrunks",
  "deathDrillgrub",
  "deathDrilllog",
  "whirligigSpin",
  "whirligigThrow",
  "whirligigDive",
  "deathWhirligig",
  "striderTap",
  "striderWave",
  "spout",
  "spoutLarge",
  "striderLeap",
  "deathStrider",
  "beetleBubbles",
  "beetleLeap",
  "beetleGasp",
  "scorpionFound",
  "scorpionRaise",
  "scorpionStrike",
  "driftLeafTorn",
  "waspQueenRoar",
  "waspQueenRage",
  "waspQueenDeath",
  "waspQueenCut",
  "waspQueenEmerge",
  "waspQueenSalute",
  "waspQueenGuard",
  "waspQueenLunge",
  "waspQueenFeint",
  "waspQueenVolley",
  "waspQueenParry",
  "waspQueenRiposte",
  "waspQueenCall",
  "waspQueenBuild",
  "waspQueenCell",
  "waspGuardThrust",
  "waspGuardHatch",
  "waspQueenPant",
  "bottleClink",
  "glassBreak",
  "bottleKnock",
  "corkPop",
  "corkParty",
  "chasersCome",
  "chaserBuzz",
  "chaserDash",
  "chaserCrash",
  "flylordRoar",
  "flylordRage",
  "flylordDeath",
  "flylordLand",
  "flylordSlurp",
  "flylordBurp",
  "flylordChoke",
  "flylordSpew",
  "flylordJump",
  "flylordFlop",
  "flylordRoll",
  "flylordBounce",
  "flylordDash",
  "flylordSpit",
  "flylordLob",
  "flylordSplat",
  "flylordCrown",
  "flylordCollar",
  "flylordKnock",
  "pupaHatch",
  "swatMark",
  "swatSlam",
  "swatPaper",
  "swatSweep",
  "swatBroken",
  "flySquashed",
  "deathLazyfly",
  "panRattle",
  "kernelJump",
  "kernelSplit",
  "kernelPop",
  "kernelPopBig",
  "kernelPopGiant",
  "bigChain",
  "muffinBurnt",
  "kernelOut",
  "muffinSaved",
  "stoneBack",
  "berryThrow",
  "berryPop",
  "mapleStrike",
  "fireflyShot",
  "giftTaken",
  "nettleBurst",
  "hoverDart",
  "hoverWarn",
  "hoverString",
  "deathHoverfly",
  "houseflyJump",
  "flyWarn",
  "houseflyRub",
  "houseflyDash",
  "deathHousefly",
  "swarmForm",
  "swarmWarn",
  "swarmStrike",
  "deathFruitfly",
  "greenbottleBay",
  "eggDrop",
  "eggBurst",
  "deathGreenbottle",
  "harlequinShow",
  "harlequinCommand",
  "harlequinDive",
  "harlequinShot",
  "harlequinFurious",
  "harlequinConfused",
  "deathHarlequin",
  "deathHarlequinLead",
  "cuckooFan",
  "cuckooCurl",
  "cuckooClink",
  "cuckooBounce",
  "cuckooStrike",
  "cuckooOpen",
  "deathCuckoo",
  "harvestmanRoar",
  "harvestmanRage",
  "harvestmanDeath",
  "harvestmanWake",
  "harvestmanStep",
  "harvestmanStamp",
  "harvestmanSweep",
  "harvestmanPlunge",
  "harvestmanSquirt",
  "harvestmanBreak",
  "harvestmanTwitch",
  "centipedeTrail",
  "centipedeWalk",
  "centipedeGnaw",
  "ironRollLoop",
  "millipedeCrawl",
  "centipedeDeath",
  "jawOpen",
  "jawDash",
  "jawSnap",
  "thunder",
  "waveDone",
  "flowerGlow",
  "lessonStep",
  "waveCleared",
  "levelUnlock",
  // The music
  "musicMenu",
  "musicMap",
  "musicMapAntnest",
  "musicMapForest",
  "musicMapPicnic",
  "musicMapPond",
  "musicMapCellar",
  "musicMapGreenhouse",
  "musicMapSunflowers",
  "musicFight",
  "musicPond",
  "musicPondStorm",
  "musicPondNight",
  "musicSunflowers",
  "musicSunflowersNoon",
  "musicSunflowersDusk",
  "musicAutumn",
  "musicGreenhouse",
  "musicGreenhouseWarm",
  "musicGreenhousePalm",
  "musicCellar",
  "musicCellarCoal",
  "musicCellarVault",
  "musicAntnest",
  "musicAntnestDeep",
  "musicAntnestHollow",
  "musicPicnic",
  "musicPicnicDusk",
  "musicPicnicWasps",
  "musicForest",
  "musicForestDeep",
  "musicForestBreeze",
  "musicCave",
  "musicCaveSilk",
  "musicCaveLake",
  "musicMapCave",
  "musicMapAutumn",
  "musicAutumnFog",
  "musicAutumnFrost",
  "musicNight",
  "musicBoss",
  "musicBossBullet",
  "musicBossSeed",
  "musicBossQueen",
  "musicBossCutter",
  "musicBossCentipede",
  "musicBossStag",
  "musicBossFly",
  "musicBossHarvestman",
  "musicBossWasp",
  "musicBossCaddis",
  "musicBossDeathwatch",
  "musicBossRoach",
  "musicBossWoodlouse",
  "musicBossMantis",
  "musicBossKnight",
  "musicBossMosquito",
  "musicBossDragonfly",
  "musicBossLeaf",
  "musicBossWeaver",
  "musicBossAtlas",
  "musicBossCount",
  "musicBossBiker",
  "musicBossWatchman",
  "musicBossDiva",
  "musicBossThorn",
  "musicBossCrow",
  "musicBossDrill",
  "musicRain",
  // The places
  "ambGarden",
  "ambPond",
  "ambSunflowers",
  "ambAutumn",
  "ambGreenhouse",
  "ambCellar",
  "ambAntnest",
  "ambPicnic",
  "ambForest",
  "ambCave",
  "ambNight",
  "ambRain",
  "dragonflyWings",
  "mothFlutter",
  "houseFlyBuzz",
  "bumblebeeBuzz",
  "gnatWhine",
  "stormWind",
  // The menus
  "uiClick",
  "uiChoice",
  "uiBack",
  "uiStart",
  "uiPause",
  "uiResume",
  "goalPop",
  "jarFill",
  "confettiPop",
] as const;
export type SoundName = (typeof SOUND_NAMES)[number];

export const CANDIDATES = ["a", "b", "c", "d"] as const;
export type Candidate = (typeof CANDIDATES)[number];

/** The candidates of one sound: always A, the others only while the player still chooses. */
export type Candidates = { a: Sound } & Partial<Record<Exclude<Candidate, "a">, Sound>>;

/** The variation of a sound that the player hears very often: the shot, the hit, the pollen. */
const OFTEN: Variation = { pitch: 0.07, length: 0.1, volume: 0.12 };

/** The variation of a recording: its speed (and so its pitch) and its volume. Its times change with its speed. */
const RECORDED: Variation = { pitch: 0.05, length: 0, volume: 0.12 };

/**
 * The part of a loop file that loops, in seconds: `sound-library/make-loop.py` makes 1.5 s of seamless loop with a margin of 0.2 s
 * before and after it (see `sound-library/README.md`).
 */
const LOOP = { start: 0.2, end: 1.7 };

/** A piece of music from `src/sounds/` (a loop file, see `loopFile`): it follows the volume of the music. */
function music(name: string, length: number, volume: number): Candidates {
  return { a: { ...loopFile(name, length, volume), bus: "music" } };
}

/** The quiet sound of a place: a loop file as `music`, but it follows the volume of the sounds. */
function place(name: string, length: number, volume: number): Candidates {
  return { a: loopFile(name, length, volume) };
}

/** A loop file of `make-loop.py`: it loops from 0.2 s to 0.2 s + `length`, and it does not vary. */
function loopFile(name: string, length: number, volume: number): Sound {
  return {
    layers: [
      {
        kind: "clip",
        data: file(name),
        start: 0,
        gain: 1,
        rate: 1,
        loop: { start: LOOP.start, end: LOOP.start + length },
      },
    ],
    volume,
    variation: { pitch: 0, length: 0, volume: 0 },
    gap: length,
  };
}

/** The thunder comes this many seconds after the flash of the lightning. */
const THUNDER_DELAY = 0.35;

/** The same candidates, `seconds` later: each layer of each candidate starts later. */
function later(candidates: Candidates, seconds: number): Candidates {
  const delayed = (sound: Sound): Sound => ({
    ...sound,
    layers: sound.layers.map((layer) => ({ ...layer, start: layer.start + seconds })),
  });
  const result: Candidates = { a: delayed(candidates.a) };
  for (const key of LATER_CANDIDATES) {
    const sound = candidates[key];
    if (sound !== undefined) result[key] = delayed(sound);
  }
  return result;
}

/**
 * The takes of one prompt: A picks one of them at random for each play (a sound that the player hears often), and B to
 * D are the takes one by one, so that the player can choose one in the sound lab.
 */
function randomAndTakes(
  name: string,
  volumes: readonly [number, ...number[]],
  gap: number,
): Candidates {
  return { ...takes(name, volumes, gap), a: anyTake(name, volumes, gap) };
}

/** A sound that is one recording from `src/sounds/`. A loop file loops from `LOOP.start` to `LOOP.end`. */
function recording(name: string, volume: number, gap: number): Sound {
  const loop = name.startsWith("loop-") ? { loop: LOOP } : {};
  return {
    layers: [{ kind: "clip", data: file(name), start: 0, gain: 1, rate: 1, ...loop }],
    volume,
    variation: RECORDED,
    gap,
  };
}

/** The candidates after A, in their order. */
const LATER_CANDIDATES = ["b", "c", "d"] as const;

/**
 * The takes of one prompt (`<name>-1`, `<name>-2` and so on) as candidates A, B, C and so on. Each take has its
 * own volume: the same loudness in the mix needs another volume for each take.
 */
function takes(name: string, volumes: readonly [number, ...number[]], gap: number): Candidates {
  const [first, ...rest] = volumes;
  const candidates: Candidates = { a: recording(`${name}-1`, first, gap) };
  rest.forEach((volume, index) => {
    const key = LATER_CANDIDATES[index];
    if (key !== undefined) candidates[key] = recording(`${name}-${String(index + 2)}`, volume, gap);
  });
  return candidates;
}

/**
 * All takes of one prompt in one sound: each play picks one at random. Then a sound that the player hears often is
 * not always the same. Each take has its own volume, as in `takes`.
 */
function anyTake(name: string, volumes: readonly [number, ...number[]], gap: number): Sound {
  const [first, ...rest] = volumes;
  // The loudest take sets the volume of the sound. Each take gets its part of it, at most 1.
  const loudest = Math.max(...volumes);
  return {
    layers: [
      {
        kind: "clip",
        data: file(`${name}-1`),
        start: 0,
        gain: first / loudest,
        rate: 1,
        alternatives: rest.map((volume, index) => ({
          data: file(`${name}-${String(index + 2)}`),
          gain: volume / loudest,
        })),
      },
    ],
    volume: loudest,
    variation: RECORDED,
    gap,
  };
}

/** A sound of several recordings with the same volume: each play picks one of them at random. */
function anyOf(files: readonly [string, ...string[]], volume: number, gap: number): Sound {
  const [first, ...rest] = files;
  return {
    layers: [
      {
        kind: "clip",
        data: file(first),
        start: 0,
        gain: 1,
        rate: 1,
        alternatives: rest.map((name) => ({ data: file(name), gain: 1 })),
      },
    ],
    volume,
    variation: RECORDED,
    gap,
  };
}

/** Two recordings one after the other: the second starts `after` seconds after the first. */
function oneThenOther(
  first: string,
  second: string,
  after: number,
  volume: number,
  gap: number,
): Sound {
  return {
    layers: [
      { kind: "clip", data: file(first), start: 0, gain: 1, rate: 1 },
      { kind: "clip", data: file(second), start: after, gain: 1, rate: 1 },
    ],
    volume,
    variation: RECORDED,
    gap,
  };
}

/**
 * The three takes of the roar of a boss (`<name>-1` to `-3`), played `rate` times as fast: higher and shorter. Its cry
 * of rage is a variation of its own roar (the user's wish: the first recordings of the rage did not fit the boss; and
 * each boss has its own cry, 2026-12-10). Candidate A to C are the takes 1 to 3, as for the roar.
 */
function roarAt(
  name: string,
  volumes: readonly [number, number, number],
  rate: number,
  gap: number,
): Candidates {
  const at = (take: number, volume: number): Sound => {
    const sound = recording(`${name}-${String(take)}`, volume, gap);
    return { ...sound, layers: sound.layers.map((layer) => ({ ...layer, rate })) };
  };
  return { a: at(1, volumes[0]), b: at(2, volumes[1]), c: at(3, volumes[2]) };
}

/** A sound with all its clips at `rate` times their speed: lower and slower. */
function slower(sound: Sound, rate: number): Sound {
  return {
    ...sound,
    layers: sound.layers.map((layer) => (layer.kind === "clip" ? { ...layer, rate } : layer)),
  };
}

/**
 * The tick of the finale drum at a step (`finaleTick1` to `finaleTick5`, the stones 6 to 2 before the blast stone):
 * the three takes of `finaleTick` as candidates, played two half tones higher at each step. Its pitch does not vary:
 * the player hears the ticks climb to the blast stone. A higher tick is shorter and sounds quieter: the volumes make
 * the ticks a little louder at each step instead (from −39 to −37 LUFS).
 */
function tickAt(step: number, volume: number): Candidates {
  const rate = 2 ** ((2 * step) / 12);
  const at = (take: number): Sound => ({
    ...slower(recording(`finaleTick-${String(take)}`, volume, 0.05), rate),
    variation: { ...RECORDED, pitch: 0 },
  });
  return { a: at(1), b: at(2), c: at(3) };
}

/** Two clean tones of the marimba, with the pitch of each recording in hertz, and the first tone of the row: a G. */
const ROW_TAKES = [
  { file: "pearlTone7-1", pitch: 1004 },
  { file: "pearlTone8-1", pitch: 1289 },
] as const;
const ROW_PITCH = 784;

/**
 * The tone of a plant that the water pearl breaks, this many half tones over the first one of the row (`pearlTone1` to
 * `pearlTone8`). A prompt for a note does not give that note. Thus all tones come from two takes: each one plays at the
 * speed that gives the right pitch. Its pitch does not vary.
 */
function rowToneAt(halfTones: number, volume: number): Candidates {
  const pitch = ROW_PITCH * 2 ** (halfTones / 12);
  const at = (take: (typeof ROW_TAKES)[number]): Sound => ({
    ...slower(recording(take.file, volume, 0.04), pitch / take.pitch),
    variation: { ...RECORDED, pitch: 0 },
  });
  return { a: at(ROW_TAKES[0]), b: at(ROW_TAKES[1]) };
}

/** The clean tone of the stone pipe: its pitch in hertz, and the middle tone of the organ, a G one octave under the row. */
const PIPE_TAKE = { file: "organTone-1", pitch: 235 } as const;
const PIPE_PITCH = ROW_PITCH / 2;

/** The tone of a pipe of the dripstone organ, this many half tones over its middle tone. Its pitch does not vary. */
function pipeToneAt(halfTones: number, volume: number): Candidates {
  const pitch = PIPE_PITCH * 2 ** (halfTones / 12);
  return {
    a: {
      ...slower(recording(PIPE_TAKE.file, volume, 0.04), pitch / PIPE_TAKE.pitch),
      variation: { ...RECORDED, pitch: 0 },
    },
  };
}

/** One take of a prompt as the only candidate. The other takes stay in the library. */
function oneTake(file: string, volume: number, gap: number): Candidates {
  return { a: recording(file, volume, gap) };
}

/** A sound from code as candidate A, and the three takes of its prompt as candidates B, C and D. */
function codeAndTakes(
  code: Sound,
  name: string,
  volumes: readonly [number, number, number],
): Candidates {
  return {
    a: code,
    b: recording(`${name}-1`, volumes[0], code.gap),
    c: recording(`${name}-2`, volumes[1], code.gap),
    d: recording(`${name}-3`, volumes[2], code.gap),
  };
}

/** The gap of the shot in the sound lab: the Kernspucker shoots 6 times per second. */
const SHOT_GAP = 1 / 6;

/** The shot of the Kernspucker from code, "Plupp": a soft tap whose tone goes up a little, as a mouth that opens. */
const SPIT: Sound = {
  layers: [
    {
      kind: "tone",
      wave: "sine",
      from: 300,
      to: 520,
      glide: 0.02,
      start: 0,
      attack: 0.004,
      decay: 0.045,
      gain: 0.5,
    },
    {
      kind: "noise",
      color: "brown",
      filter: "lowpass",
      from: 700,
      to: 400,
      q: 0.7,
      start: 0,
      attack: 0.006,
      decay: 0.025,
      gain: 0.2,
    },
  ],
  volume: 2.6,
  variation: OFTEN,
  gap: SHOT_GAP,
};

/** The bass under a shot at a higher fire power: a deep tone that falls, and a soft thump of brown noise. */
const POWER_THUMP: Sound = {
  layers: [
    {
      kind: "tone",
      wave: "sine",
      from: 150,
      to: 55,
      glide: 0.07,
      start: 0,
      attack: 0.004,
      decay: 0.1,
      gain: 0.6,
    },
    {
      kind: "noise",
      color: "brown",
      filter: "lowpass",
      from: 400,
      to: 120,
      q: 0.7,
      start: 0,
      attack: 0.004,
      decay: 0.08,
      gain: 0.35,
    },
  ],
  volume: 1.6,
  variation: OFTEN,
  gap: SHOT_GAP,
};

/** The heart of Seven with few spots: two soft, deep beats, "lub-dub". The game plays it once a second. */
const HEARTBEAT: Sound = {
  layers: [
    {
      kind: "tone",
      wave: "sine",
      from: 70,
      to: 45,
      glide: 0.08,
      start: 0,
      attack: 0.004,
      decay: 0.14,
      gain: 0.8,
    },
    {
      kind: "noise",
      color: "brown",
      filter: "lowpass",
      from: 200,
      to: 120,
      q: 0.7,
      start: 0,
      attack: 0.004,
      decay: 0.08,
      gain: 0.3,
    },
    {
      kind: "tone",
      wave: "sine",
      from: 65,
      to: 42,
      glide: 0.08,
      start: 0.2,
      attack: 0.004,
      decay: 0.12,
      gain: 0.55,
    },
  ],
  volume: 0.73,
  variation: { pitch: 0.02, length: 0.03, volume: 0.05 },
  gap: 1,
};

/** The hit from code, "Dopp": a soft drum on the shell. */
const HIT: Sound = {
  layers: [
    {
      kind: "tone",
      wave: "sine",
      from: 330,
      to: 220,
      glide: 0.03,
      start: 0,
      attack: 0.004,
      decay: 0.07,
      gain: 0.5,
    },
    {
      kind: "tone",
      wave: "triangle",
      from: 660,
      to: 440,
      glide: 0.03,
      start: 0,
      attack: 0.004,
      decay: 0.03,
      gain: 0.12,
    },
  ],
  volume: 3.01,
  variation: OFTEN,
  gap: 0.12,
};

/**
 * All sounds with all their candidates, also those whose files are only in the sound library. The volume of each sound sets its loudness in the mix: the measured maximum
 * momentary loudness of a play, in LUFS, is in the comment. A soft sound of many (a seed that hits) is about -45, the
 * shot about -40, the death of an enemy -34, an explosion or the roar of a boss -25.
 */
const CATALOG = {
  spit: codeAndTakes(SPIT, "spit", [0.75, 0.15, 0.14]), // -40.5
  fluff: takes("fluff", [0.17, 0.15, 0.18], 0.3), // -40
  fluffHit: takes("fluffHit", [0.089, 0.16, 0.11], 0.2), // -45
  empty: takes("empty", [0.35, 0.36, 0.35], 0.5), // -34
  lensHot: takes("lensHotStone", [0.39, 0.4], 1), // -33
  launch: takes("launch", [0.58, 0.51, 0.62], 0.7), // -31
  blast: { a: recording("blast-1-1", 1, 1.2) }, // -25
  // A loop: a quarter of the volume of the first try (-12 dB, the wish of the player, two times).
  // Both takes are in the app file: the tests change the candidate of a loop while it plays.
  sevenWings: takes("loop-sevenWings", [0.045, 0.048], 2.4), // -56
  silkBurst: takes("silkBurst", [0.62, 0.71, 0.7], 0.9), // -28
  // Each play picks one of the five takes (the user, 2026-12-14: the old glide from the code did not fit).
  pollen: { a: anyTake("pollenPick", [0.57, 0.57, 0.57, 0.57, 0.57], 0.15) }, // -36.5
  // The old sound of a weapon capsule: now a purchase in the workshop.
  upgradeBought: takes("capsule", [0.42, 0.44, 0.41], 0.9), // -31
  // Seven and his talismans (66.0): his acorn cap flies off, he gets a new color or a spot, he puts on a thing that he owns.
  acornBreak: takes("acornBreak", [1.45, 1.27], 0.8), // -27
  sevenPainted: takes("sevenPainted", [0.39, 0.39, 0.36], 0.3), // -32
  talismanWorn: takes("talismanWorn", [0.35, 0.34, 0.32], 0.3), // -34
  // A: each play picks one of the three takes. B to D: one take each.
  sevenHit: {
    a: anyTake("sevenHitThud", [1.12, 1.43, 1.51], 0.5),
    b: recording("sevenHitThud-1", 1.12, 0.5),
    c: recording("sevenHitThud-2", 1.43, 0.5),
    d: recording("sevenHitThud-3", 1.51, 0.5),
  }, // -29
  sevenDied: takes("sevenDied", [0.68, 0.62, 0.62], 2), // -28
  hit: codeAndTakes(HIT, "hit", [0.38, 0.56, 0.34]), // -37
  armorHit: takes("armorHit", [0.28, 0.24, 0.3], 0.3), // -39
  armorBroke: takes("armorBroke", [0.38, 0.33, 0.36], 0.6), // -33
  enemyDied: { a: recording("death-1-1", 0.33, 0.45) }, // -34
  caterpillarBurst: takes("caterpillarBurst", [0.59, 0.95], 0.7), // -32
  // The swarm of the ants and the other insects. A: the buzz of the wasps at 0.66 of its speed, a hum of about 104 Hz:
  // flying ants beat their wings about 100 times a second (fire ants 96 to 108 Hz). B and C: the first swarm, a hiss
  // without a clear tone.
  swarmWings: {
    a: slower(recording("loop-waspBuzz-1", 0.65, 3.1), 0.66),
    b: recording("loop-swarmWings-1", 0.5, 3.1),
    c: recording("loop-swarmWings-2", 0.46, 3.1),
  }, // -36 with many enemies, a loop (the player found -31 too loud)
  enemySpit: takes("antSpit", [0.25, 0.12], 0.4), // -42
  enemyDive: takes("antDive", [0.68], 0.9), // -30
  silkTorn: takes("silkTorn", [0.31, 0.27, 0.34], 0.6), // -35
  bombard: takes("bombard", [0.35, 0.36, 0.36], 0.6), // -33
  mortarShot: takes("mortarShot", [0.39, 0.48, 0.34], 0.5), // -36
  mortarBurst: takes("mortarBurst", [0.5, 0.88, 0.34], 0.6), // -33
  stinkBomb: takes("stinkBomb", [0.23, 0.25, 0.23], 0.5), // -37
  stinkCloud: takes("stinkCloud", [0.45, 0.37, 0.39], 0.9), // -33
  waspHatched: takes("waspHatched", [0.28, 0.27, 0.28], 0.8), // -35
  glowwormCall: takes("glowwormCall", [0.23, 0.28, 0.26], 0.6), // -37
  fireflyVolley: takes("fireflyVolley", [0.44, 0.4, 0.38], 0.7), // -33
  // Each boss has its own cry (the user's wish, 2026-12-10: no shared roar): its roar at the end of its entrance, and
  // its cry of rage at a new phase, a variation of its roar: faster, so higher and angrier.
  caterpillarRoar: takes("caterpillarRoar", [1, 0.93, 0.95], 2.1), // -24
  caterpillarRage: roarAt("caterpillarRoar", [1, 0.93, 0.95], 1.12, 1.6), // -24
  crackerRoar: takes("crackerRoar", [0.92, 0.92, 0.93], 2.1), // -24
  crackerRage: roarAt("crackerRoar", [0.92, 0.92, 0.93], 1.12, 1.6), // -24
  queenRoar: takes("queenRoar", [0.97, 0.93, 0.92], 2.1), // -24
  queenRage: roarAt("queenRoar", [0.97, 0.93, 0.92], 1.12, 1.6), // -24
  cutterRoar: takes("cutterRoar", [1.06, 1.05, 1.2], 2.1), // -24
  cutterRage: roarAt("cutterRoar", [1.06, 1.21, 1.35], 1.12, 1.6), // -24
  bulletRage: roarAt("bulletCry", [0.95, 0.95, 1.01], 1.12, 1.6), // -24
  stagRoar: takes("stagCry", [1.17, 1.19, 1.16], 2.1), // -22
  stagRage: roarAt("stagCry", [1.17, 1.17, 1.17], 1.12, 1.6), // -22
  // A call in a phase is no cry (the user's rule): the big caterpillar drums on its twig, the queen chirps.
  // Chosen by measure (the user left it to the agent): take 3 is a steady roll of 9 knocks, 0.1 s apart; take 1 of the
  // command has its clicks and its chirp, with few deep tones (no growl).
  caterpillarDrum: oneTake("caterpillarDrum-3", 0.49, 1.2), // -30
  queenCommand: oneTake("queenCommand-1", 0.48, 1), // -30
  // The court of the queen drums in the beat of the alarm (2026-12-08). The user chooses the take.
  courtDrum: takes("courtDrum", [0.47, 0.49, 0.52], 0.2), // -32
  bossHit: takes("bossHit", [0.8, 1.06], 0.4), // -33
  guardHit: {
    a: recording("armorHit-2", 0.27, 0.3),
    b: recording("armorHit-3", 0.33, 0.3),
    c: recording("hit-1", 0.34, 0.3),
  }, // -38
  carriersDown: {
    a: oneThenOther("guardsDown-1", "queenFall-1", 0.35, 0.58, 2),
    b: oneThenOther("guardsDown-2", "queenFall-2", 0.35, 0.6, 2),
    c: recording("queenFall-1", 0.79, 1.6),
    d: recording("queenFall-2", 0.8, 1.6),
  }, // -26
  // The death of a boss: first the build-up, while its body pops faster and faster; then, at the big blast in the
  // picture (about 2 s later), an epic explosion. D is the explosion that played at the death before.
  bossDying: takes("bossDying", [0.82, 0.82, 0.84], 2.2), // -26
  bossDied: {
    a: recording("bossBlastEpic-1", 1.7, 4.2),
    b: recording("bossBlastEpic-2", 1.7, 4.2),
    c: recording("bossBlastEpic-3", 1.5, 4.2),
    d: recording("bossDied-3", 1.26, 2.6),
  }, // -20
  webHit: takes("webHit", [0.3, 0.28, 0.26], 0.6), // -38
  webBounce: takes("webBounce", [0.28, 0.32, 0.28], 0.5), // -38
  webTorn: takes("webTorn", [0.31, 0.33, 0.36], 0.5), // -35
  webMended: takes("webMended", [0.13, 0.13, 0.15], 0.6), // -42
  leafHit: takes("leafHit", [0.24, 0.23, 0.2], 0.4), // -42
  leafTorn: takes("leafTorn", [0.22, 0.23, 0.22], 0.6), // -37
  // Seven cheers after a wave: no jingle. The first one, and a horn at the start of each wave, were very annoying (the
  // player, 2026-12-22). A new wave has no sound now.
  // One of two cheers at random (the player): "Woohoo, yeah!", or "Woo-hoo!" and a buzz of the wings.
  waveDone: { a: anyOf(["sevenCheerYes-1", "sevenCheerWings-1"], 0.45, 1.6) }, // -31
  // The tutorial: Seven reaches a glowing flower, and a step of a lesson is done.
  flowerGlow: takes("flowerGlow", [0.31, 0.28, 0.28], 0.5), // -35
  lessonStep: takes("lessonStep", [0.44, 0.56, 0.52], 0.6), // -33
  // The idea of the player: a cool riff of an electric guitar. D is the fanfare that played before.
  // The idea of the player: a cool riff of an electric guitar. A: one of the five cleanest riffs, a new one at
  // random each time. B: only the riff that the player heard first. C: the fanfare that played before.
  waveCleared: {
    a: anyOf(
      ["victoryRiff-3", "victoryRiff-1", "victoryRiff-4", "victoryRiff-5", "victoryRiffFast-3"],
      0.58,
      2.7,
    ),
    b: recording("victoryRiff-3", 0.58, 2.6),
    c: recording("waveClearedFanfare-2", 0.58, 2.2),
  }, // -28
  // The sounds of the whole game (2026-12-03): one take each, chosen by the agent. The other takes are in the
  // library.
  reloadTick: oneTake("reloadTick-3", 0.16, 0.6), // -44
  weaponReady: oneTake("weaponReady-3", 0.22, 0.8), // -38
  // For now, takes of other sounds: the wishes are in `sound-library/ch8-trigger.tsv`.
  triggerDrawn: oneTake("triggerDrawn-1", 0.22, 0.6), // -42
  drawnShot: oneTake("drawnShot-1", 0.16, 0.2), // -34
  finaleTick1: tickAt(0, 0.2), // -39
  finaleTick2: tickAt(1, 0.25), // -38.5
  finaleTick3: tickAt(2, 0.29), // -38
  finaleTick4: tickAt(3, 0.32), // -37.5
  finaleTick5: tickAt(4, 0.37), // -37

  weaponSwitch: oneTake("weaponSwitch-3", 0.38, 0.7), // -40
  gasLoop: oneTake("loop-gasLoop-1", 0.75, 3.2), // -36
  beamLoop: oneTake("loop-beamLoop-1", 0.48, 3.2), // -36
  silkWrap: oneTake("silkWrap-2", 0.23, 0.9), // -36
  sevenGag: oneTake("sevenGag-1", 0.37, 1.1), // -32
  enemyRage: oneTake("enemyRage-1", 0.19, 0.6), // -38
  fireantAlarm: oneTake("fireantAlarm-3", 0.19, 1.1), // -38
  mosquitoWarn: oneTake("mosquitoWarn-2", 0.19, 1.1), // -38
  mosquitoDive: oneTake("mosquitoDive-1", 0.19, 0.8), // -38
  caterpillarDrop: oneTake("caterpillarDrop-2", 0.19, 0.8), // -38
  fuseHiss: oneTake("fuseHiss-2", 0.19, 1.0), // -38
  earwigSnap: oneTake("earwigSnap-2", 0.35, 0.5), // -37
  beetleWarn: oneTake("beetleWarn-1", 0.27, 1.0), // -35
  beetleRam: oneTake("beetleRam-3", 0.37, 1.1), // -34
  beetleStuck: oneTake("beetleStuck-2", 0.35, 0.8), // -34
  chaferDrop: oneTake("chaferDrop-3", 0.23, 0.6), // -37
  guardRoll: oneTake("guardRoll-3", 0.28, 1.2), // -35
  guardDazed: oneTake("guardDazed-3", 0.23, 1.2), // -36
  bombardierAim: oneTake("bombardierAim-2", 0.23, 0.7), // -37
  stinkCharge: oneTake("stinkCharge-1", 0.23, 1.0), // -36
  nestHatch: oneTake("nestHatch-2", 0.31, 1.2), // -34
  waspHunt: oneTake("waspHunt-2", 0.23, 1.1), // -36
  hornetHunt: oneTake("hornetHunt-3", 0.31, 1.1), // -34
  spiderLower: oneTake("spiderLower-2", 0.19, 1.1), // -38
  webSpin: oneTake("webSpin-2", 0.19, 1.2), // -38
  spiderThreat: oneTake("spiderThreat-2", 0.25, 0.8), // -36
  spiderBite: oneTake("spiderBite-2", 0.27, 0.7), // -36
  bearerArrive: oneTake("bearerArrive-2", 0.33, 1.2), // -34
  // The wings of the carriers beat faster while the queen rams, and they fly away when she dies: a take at random.
  bearerRush: { a: anyTake("bearerRush", [0.18, 0.18, 0.21], 1.5) }, // -38
  bearerFlee: { a: anyTake("bearerFlee", [0.28, 0.24, 0.23], 2) }, // -36
  bossSpit: oneTake("bossSpit-2", 0.49, 1.0), // -30
  bossRear: oneTake("bossRear-3", 0.58, 1.2), // -29
  bossSwing: oneTake("bossSwing-2", 0.4, 1.1), // -32
  bossEat: oneTake("bossEat-2", 0.46, 1.2), // -32
  queenFly: oneTake("queenFly-1", 0.47, 1.4), // -30
  queenBend: oneTake("queenBend-3", 0.47, 1.1), // -31
  acidSpray: oneTake("acidSpray-3", 0.52, 1.4), // -29
  queenSwell: oneTake("queenSwell-3", 0.48, 1.2), // -30
  ringBurst: oneTake("ringBurst-3", 0.6, 1.1), // -28
  queenAim: oneTake("queenAim-1", 0.56, 0.8), // -31
  queenRam: oneTake("queenRam-1", 0.59, 1.2), // -28
  // The smash and the whirl of the queen in her phases 4 and 5 (2026-12-10). The user chooses the take.
  queenHalt: takes("queenHalt", [0.56, 0.68, 0.55], 0.8), // -29
  acidWhirl: takes("acidWhirl", [0.53, 0.54, 0.53], 2.6), // -29
  queenRise: oneTake("queenRise-2", 0.52, 1.7), // -29
  acidDrip: oneTake("acidDrip-2", 0.23, 0.7), // -38
  hitShell: oneTake("hitShell-2", 0.8, 0.4), // -37
  hitSquish: oneTake("hitSquish-2", 0.53, 0.5), // -37
  hitSpider: oneTake("hitSpider-2", 0.75, 0.6), // -37
  hitPaper: oneTake("hitPaper-1", 0.31, 0.7), // -37
  deathShell: oneTake("deathShell-1", 0.47, 0.7), // -33
  deathSpider: oneTake("deathSpider-1", 0.32, 0.9), // -34
  deathWasp: oneTake("deathWasp-1", 0.33, 0.9), // -34
  deathMosquito: oneTake("deathMosquito-3", 0.28, 0.7), // -36
  deathFirefly: oneTake("deathFirefly-1", 0.27, 0.8), // -35
  // Each kind of ant but the flying ant dies with its own sound (the user's wish, 2026-12-09); the flying ant keeps
  // "enemyDied". The tricks of Seven before he lands at a workshop. All takes are candidates.
  trickFlip: takes("trickFlip", [0.32, 0.34, 0.33], 0.5), // -33
  trickTwist: takes("trickTwist", [0.33, 0.38, 0.33], 0.5), // -33
  deathCarpenter: takes("deathCarpenter", [0.42, 0.37, 0.36], 0.4), // -34
  deathFireant: takes("deathFireant", [0.37, 0.43, 0.36], 0.4), // -34
  deathLeafcutter: takes("deathLeafcutter", [0.43, 0.39, 0.37], 0.4), // -34
  deathWoodant: takes("deathWoodant", [0.34, 0.35, 0.35], 0.4), // -34
  deathArmyant: takes("deathArmyant", [0.49, 0.4, 0.35], 0.4), // -34
  deathKamikaze: takes("deathKamikaze", [0.46, 0.67, 0.95], 0.4), // -34
  deathTrapjaw: takes("deathTrapjaw", [0.48, 0.86, 0.51], 0.4), // -34
  deathGuard: takes("deathGuard", [0.85, 1.1, 0.72], 0.5), // -33
  deathSoldier: takes("deathSoldier", [0.53, 0.47, 0.42], 0.5), // -32
  deathBearer: takes("deathBearer", [0.45, 0.48, 0.47], 0.6), // -32
  // The ants of the hazard levels (2026-12-10): the winged male, the young queen and the honeypot ant die with their own
  // sounds; a hit on the ball of honey is sticky, and an ant that lays honey plops. All takes are candidates.
  deathDrone: takes("deathDrone", [0.47, 0.46, 0.58], 0.08), // -36
  deathPrincess: takes("deathPrincess", [0.4, 0.46, 0.42], 0.4), // -33
  deathRaft: takes("raftBurst", [0.54, 0.54, 0.62], 0.3), // -31
  deathPuffball: takes("puffBurst", [0.36, 0.4, 0.38], 0.35), // -33
  deathThief: takes("deathThief", [0.54, 0.41, 0.54], 0.2), // -31
  deathHoneypot: takes("deathHoneypot", [0.68, 0.63, 0.75], 0.4), // -31
  hitHoney: takes("hitHoney", [0.65, 1.02, 0.61], 0.08), // -38
  honeyDrop: takes("honeyDrop", [0.54, 0.55, 0.23], 0.2), // -38
  // The seed cracker, the mini boss of chapter 1 (2026-12-10): its crack, its toss, its slam, its leap and its landing,
  // and the bounce of its big seeds. All takes are candidates.
  seedCrack: takes("seedCrack", [0.47, 1.27, 0.72], 0.2), // -30
  seedToss: takes("seedToss", [0.35, 0.56, 0.4], 0.3), // -33
  seedSlam: takes("seedSlam", [0.73, 0.79, 0.68], 0.5), // -29
  bossLeap: takes("bossLeap", [0.38, 0.48, 0.41], 0.4), // -32
  leapLand: takes("leapLand", [0.9, 0.88, 1.1], 0.4), // -27
  seedBounce: takes("seedBounce", [0.44, 0.39, 0.53], 0.1), // -37
  // The prototypes of two mini bosses (2026-12-10): the giant leafcutter and the bullet ant. All takes are candidates.
  cutterFan: takes("cutterFan", [0.43, 0.47, 0.41], 0.4), // -32
  bladeThrow: takes("bladeThrow", [0.43, 0.42, 0.43], 0.3), // -31
  bladeTorn: takes("bladeTorn", [0.22, 0.22, 0.21], 0.08), // -37
  // Her whirl: a short start, then a loop as long as her spin and her sweep last (`game-sounds.ts`), and the burst.
  whirlStart: takes("whirlStart", [0.6, 0.65, 0.71], 0.5), // -30
  whirlLoop: {
    a: loopFile("loop-whirlLoop-1", 2.4, 0.92),
    b: loopFile("loop-whirlLoop-2", 2.4, 1),
    c: loopFile("loop-whirlLoop-3", 2.4, 1.05),
  }, // -32, a loop
  whirlBurst: takes("whirlBurst", [0.77, 0.73, 0.78], 0.5), // -29
  ringCatch: takes("ringCatch", [0.38, 0.29, 0.52], 0.08), // -37
  cutterDizzy: takes("cutterDizzy", [0.33, 0.33, 0.34], 1), // -33
  cutterWhet: takes("cutterWhet", [0.32, 0.32, 0.35], 1), // -33
  cutterEmerge: takes("cutterEmerge", [0.63, 0.55, 0.6], 1), // -29
  cutterDeath: takes("cutterDeath", [0.79, 0.76, 0.82], 2.2), // -26
  laneWarn: takes("laneWarn", [0.33, 0.33, 0.37], 0.3), // -33
  bulletDash: takes("bulletDash", [0.79, 0.47, 0.48], 0.3), // -30
  venomSpit: takes("venomSpit", [0.36, 0.36, 0.35], 0.1), // -35
  bulletPant: takes("bulletPant", [0.32, 0.33, 0.32], 1.2), // -33
  burrowBurst: takes("burrowBurst", [0.78, 0.83, 0.71], 1), // -27
  bulletRear: takes("bulletRear", [0.38, 0.38, 0.35], 0.5), // -33
  bulletReturn: takes("bulletReturn", [0.39, 0.42, 0.54], 0.3), // -32
  bulletCry: takes("bulletCry", [0.95, 0.95, 1.01], 1.5), // -24
  bulletDeath: takes("bulletDeath", [0.83, 0.79, 0.81], 2.2), // -26
  eggsacBurst: oneTake("eggsacBurst-1", 0.59, 0.9), // -34
  nestDeath: oneTake("nestDeath-2", 0.48, 1.3), // -30
  // The first click did not please the player: four new candidates of two prompts.
  uiClick: {
    a: recording("uiClickBubble-1", 0.45, 0.5),
    b: recording("uiClickBubble-2", 0.6, 0.5),
    c: recording("uiClickMarimba-1", 0.54, 0.5),
    d: recording("uiClickMarimba-2", 0.47, 0.5),
  }, // -36
  uiChoice: oneTake("uiChoice-2", 0.3, 0.7), // -38
  uiBack: oneTake("uiBack-3", 0.27, 0.7), // -37
  uiStart: oneTake("uiStart-2", 0.52, 1.0), // -32
  uiPause: oneTake("uiPause-2", 0.25, 0.8), // -36
  uiResume: oneTake("uiResume-3", 0.5, 0.8), // -36
  goalPop: oneTake("goalPop-1", 0.37, 1.1), // -32
  jarFill: oneTake("jarFill-3", 0.33, 1.4), // -33
  confettiPop: oneTake("confettiPop-2", 0.53, 1.2), // -31
  // The lasting sounds of the kinds of enemies, and more sounds of the spiders (after the first play of the player).
  mosquitoBuzz: takes("loop-mosquitoBuzz", [0.52, 0.83], 3.1), // -38 with many mosquitoes, a loop
  waspBuzz: takes("loop-waspBuzz", [0.55, 0.5], 3.1), // -36 with many wasps, a loop
  beetleDrone: takes("loop-beetleDrone", [0.44, 0.48], 3.1), // -37 with many beetles, a loop
  // The first crawl squeaked: a dry rustle without its highs (a low-pass filter at 3.5 kHz).
  spiderCrawl: {
    a: recording("loop-spiderRustleSoft-4", 1.9, 3.1),
    b: recording("loop-spiderRustleSoft-3", 1.9, 3.1),
  }, // -38 with many spiders, a loop
  spiderScuttle: oneTake("spiderScuttle-3", 0.23, 0.9), // -37
  spiderClimb: oneTake("spiderClimb-2", 0.19, 1.1), // -38
  // The bass under a shot of the Kernspucker or the Pusteblume at a higher fire power (see `audio/power.ts`). The game
  // plays it louder with each level: at level 1 it is silent, at level 10 it has this volume.
  powerThump: { a: POWER_THUMP }, // -40
  // The swing of the spider mothers and the patter of the spiderlings (after the second play of the player). The patter
  // has no highs over 5 kHz: no squeak.
  spiderSwing: oneTake("spiderSwing-3", 0.29, 1.1), // -36
  spiderlingPatter: {
    a: recording("loop-spiderlingPatterSoft-2", 2.4, 3.1),
    b: recording("loop-spiderlingPatterSoft-1", 3.3, 3.1),
  }, // -35 with many spiderlings, a loop
  // The music (ElevenLabs Music, 60 s for each piece, the take with the smaller loudness range; the other take is in the
  // library). It loops without its intro and its ending.
  // Cool and easygoing, with a whistle (the user, 2026-12-17): the first menu piece (loop-musicMenu-2) was too sweet,
  // the badass takes too hard, a calm one too much like elevator music. All takes are in the sound library.
  musicMenu: music("loop-musicTitleEasy-1", 48.029, 0.182), // -34 integrated
  musicMap: music("loop-musicMap-2", 48.082, 0.21), // -34 integrated (the whole piece, not its loudest moment)
  // The music of the map of each chapter (the tutorial has musicMap).
  musicMapAntnest: music("loop-musicMapAntnest-2", 48.029, 0.254), // -34 integrated
  // Calmer, close to the ant nest (the user, 2026-12-17): the first take (loop-musicMapForest-1) was too busy.
  musicMapForest: music("loop-musicMapForestCalm-3", 48.082, 0.398), // -34 integrated
  musicMapPicnic: music("loop-musicMapPicnic-1", 48.029, 0.24), // -34 integrated
  musicMapPond: music("loop-musicMapPond-1", 48.029, 0.248), // -34 integrated
  musicMapCellar: music("loop-musicMapCellar-2", 48.029, 0.269), // -34 integrated
  musicFight: music("loop-musicFight-2", 48.029, 0.15), // -34 integrated (the whole piece, not its loudest moment)
  // The music of the fight at each place (the garden has musicFight).
  musicPond: music("loop-musicPond-2", 48.029, 0.17), // -34 integrated
  musicSunflowers: music("loop-musicSunflowers-2", 48.082, 0.17), // -34 integrated
  musicAutumn: music("loop-musicAutumn-2", 48.029, 0.2), // -34 integrated
  musicGreenhouse: music("loop-musicGreenhouse-1", 48.082, 0.16), // -34 integrated
  musicGreenhouseWarm: music("loop-musicGreenhouse-2", 48.082, 0.16), // -34 integrated
  musicGreenhousePalm: music("loop-musicPond-1", 48.082, 0.186), // -34 integrated
  musicMapGreenhouse: music("loop-musicTitleCalm-1", 48.082, 0.16), // -34 integrated
  musicBossLeaf: music("loop-musicBossCentipede-1", 48.082, 0.257), // -34 integrated
  musicBossWatchman: music("loop-musicBossDeathwatch-1", 48.082, 0.23), // -32 integrated
  musicBossCount: music("loop-musicBossMosquito-2", 48.082, 0.173), // -32 integrated
  musicBossWeaver: music("loop-musicBossHarvestman-2", 48.082, 0.22), // -32 integrated
  musicBossThorn: music("loop-musicBossWoodlouse-2", 48.082, 0.193), // -32 integrated
  musicBossAtlas: music("loop-musicAntnestAlarm-2", 48.082, 0.216), // -34 integrated
  musicBossMantis: music("loop-musicTitleWestern-1", 48.029, 0.143), // -34 integrated
  // Chapter 7 takes pieces of the library that no place played until now (no credits for new music, the user, 2026-12-22).
  musicMapSunflowers: music("loop-musicMapPicnic-2", 48.029, 0.279), // -34 integrated
  musicSunflowersNoon: music("loop-musicSunflowers-1", 48.082, 0.178), // -34 integrated
  musicSunflowersDusk: music("loop-musicAutumn-1", 48.082, 0.224), // -34 integrated
  // The three bosses of chapter 7: two title pieces of the library that no screen used, and an unused take of the stag beetle.
  musicBossBiker: music("loop-musicTitleRock-1", 48.029, 0.151), // -34 integrated
  musicBossDiva: music("loop-musicTitle80s-1", 48.029, 0.148), // -34 integrated
  // The Fog Crow: an old take of the Emperor Dragonfly.
  musicBossCrow: music("loop-musicBossDragonfly-1", 48.082, 0.23), // -32 integrated
  // The first mini boss of chapter 9. An old take of the Master Builder: his own piece is a wish.
  musicBossDrill: music("loop-musicBossCaddis-2", 48.082, 0.265), // -32 integrated
  musicBossKnight: music("loop-musicBossStag-4", 48.082, 0.168), // -34 integrated
  // Chapters 8 and 9 take takes of the library that no place played until now (no new music, the user, 2026-12-23).
  musicMapCave: music("loop-musicMapCellar-1", 48.029, 0.3), // -34 integrated
  musicCaveSilk: music("loop-musicCellarVault-1", 48.082, 0.2), // -34 integrated
  musicCaveLake: music("loop-musicPondNight-1", 48.082, 0.165), // -34 integrated
  musicMapAutumn: music("loop-musicMapPond-2", 48.029, 0.2), // -34 integrated
  musicAutumnFog: music("loop-musicForestDeep-2", 48.082, 0.195), // -34 integrated
  musicAutumnFrost: music("loop-musicPicnicDusk-1", 48.082, 0.19), // -34 integrated
  musicCellar: music("loop-musicCellarDark-1", 48.029, 0.24), // -34 integrated (darker: it should sound a little threatening)
  musicCellarCoal: music("loop-musicCellarCoal-2", 48.082, 0.21), // -34 integrated
  musicCellarVault: music("loop-musicCellarVault-2", 48.082, 0.14), // -34 integrated
  musicAntnest: music("loop-musicAntnestDark-1", 48.082, 0.21), // -34 integrated (darker: it should sound a little threatening)
  // The variations after the workshops of the chapter (see `FIGHT_VARIATIONS`): the same tempo, other instruments.
  musicAntnestDeep: music("loop-musicAntnestDeep-2", 48.082, 0.18), // -34 integrated
  musicAntnestHollow: music("loop-musicAntnestHollow-2", 48.082, 0.26), // -34 integrated
  musicPicnic: music("loop-musicPicnic-2", 48.082, 0.16), // -34 integrated
  musicPondStorm: music("loop-musicPondStorm-1", 48.082, 0.18), // -34 integrated
  musicPondNight: music("loop-musicPondNight-2", 48.082, 0.17), // -34 integrated
  musicPicnicDusk: music("loop-musicPicnicDusk-2", 48.082, 0.15), // -34 integrated
  musicPicnicWasps: music("loop-musicPicnicWasps-1", 48.082, 0.16), // -34 integrated
  musicForest: music("loop-musicForest-1", 48.082, 0.16), // -34 integrated
  musicForestDeep: music("loop-musicForestDeep-1", 48.082, 0.14), // -34 integrated
  musicForestBreeze: music("loop-musicForestBreeze-1", 48.082, 0.25), // -34 integrated
  musicCave: music("loop-musicCaveDark-1", 48.082, 0.3), // -34 integrated (darker: it should sound a little threatening)
  musicNight: music("loop-musicNightDark-1", 48.082, 0.23), // -34 integrated (darker: it should sound a little threatening)
  // The music of the fight with each boss (musicBoss: the big caterpillar). In its last phases it plays faster.
  musicBoss: music("loop-musicBoss-2", 48.082, 0.2), // -32 integrated (the whole piece, not its loudest moment)
  musicBossBullet: music("loop-musicBossBullet-2", 48.082, 0.2), // -32 integrated
  musicBossSeed: music("loop-musicBossSeed-2", 48.082, 0.23), // -32 integrated
  musicBossQueen: music("loop-musicBossQueen-1", 48.082, 0.29), // -32 integrated
  musicBossCutter: music("loop-musicBossShears-3", 48.082, 0.35), // -32 integrated
  // The old piece of the giant leafcutter (the user, 2026-12-14: great, but it fits the centipede better).
  musicBossCentipede: music("loop-musicBossCutter-2", 48.082, 0.22), // -32 integrated
  musicBossStag: music("loop-musicBossStag-3", 48.082, 0.2), // -32 integrated
  musicBossFly: music("loop-musicBossFly-2", 48.082, 0.19), // -32 integrated
  musicBossHarvestman: music("loop-musicBossHarvestman-1", 48.082, 0.21), // -32 integrated
  musicBossWasp: music("loop-musicBossWasp-1", 48.082, 0.22), // -32 integrated
  musicBossCaddis: music("loop-musicBossCaddis-1", 48.082, 0.26), // -32 integrated
  musicBossDeathwatch: music("loop-musicBossDeathwatch-2", 48.082, 0.36), // -32 integrated
  musicBossRoach: music("loop-musicBossRoach-1", 48.082, 0.18), // -32 integrated
  musicBossWoodlouse: music("loop-musicBossWoodlouse-1", 48.082, 0.25), // -32 integrated
  // For now: the first take of the centipede piece, which no fight plays any more (the user, 2026-12-21: few credits).
  musicBossMosquito: music("loop-musicBossMosquito-1", 48.082, 0.175), // -32 integrated
  musicBossDragonfly: music("loop-musicBossDragonfly-2", 48.082, 0.2), // -32 integrated
  // The shower of rain: calm music, quiet under the rain (the user's wish).
  musicRain: music("loop-musicRain-1", 48.082, 0.116), // -40 integrated
  // The feedback of the game (group 2 of the list of the missing sounds).
  heartbeat: { a: HEARTBEAT }, // -36
  lootDrop: oneTake("lootDrop-1", 0.14, 0.6), // -42
  // The drops (`content/drops.ts`): a bubble comes, Seven catches it, and the shield or the rush ends.
  dropAppear: takes("dropAppear", [0.34, 0.41, 0.34], 1), // -34
  dropSpot: takes("dropSpot", [0.48, 0.45, 0.46], 0.4), // -31
  dropCharge: takes("dropCharge", [0.46, 0.46, 0.47], 0.4), // -31
  dropShield: takes("dropShield", [0.58, 0.52, 0.5], 0.4), // -31
  dropRush: takes("dropRush", [0.42, 0.42, 0.42], 0.4), // -31
  boostEnd: takes("boostEnd", [0.29, 0.31, 0.3], 0.6), // -36
  rocketWhistle: oneTake("loop-rocketWhistle-1", 1.55, 3.2), // -36, a loop
  shieldEnd: oneTake("shieldEnd-3", 0.21, 0.9), // -38
  bossIntro: oneTake("bossIntro-1", 0.78, 2.2), // -26
  levelUnlock: oneTake("levelUnlock-1", 0.68, 1.4), // -30
  // The rare details of the enemies and the bosses (group 3 of the list of the missing sounds).
  frassDrop: oneTake("frassDrop-1", 0.24, 0.8), // -38
  leafCut: oneTake("leafCut-2", 0.3, 0.7), // -40
  beamGlance: oneTake("beamGlance-1", 0.3, 0.8), // -38
  processionMarch: oneTake("processionMarch-2", 0.33, 1.7), // -36
  // The quiet sound of each place (16 s of ElevenLabs, a loop of 13.5 s). It is under the music.
  ambGarden: place("loop-ambGarden-1", 13.5, 0.5), // -42 integrated
  ambPond: place("loop-ambPond-1", 13.5, 0.97), // -42 integrated
  ambSunflowers: place("loop-ambSunflowers-1", 13.5, 0.28), // -42 integrated
  ambAutumn: place("loop-ambAutumn-1", 13.5, 0.97), // -42 integrated
  ambGreenhouse: place("loop-ambGreenhouse-1", 13.5, 0.64), // -42 integrated
  ambCellar: place("loop-ambCellar-1", 13.5, 0.62), // -42 integrated
  ambAntnest: place("loop-ambAntnest-1", 13.5, 0.71), // -42 integrated
  ambPicnic: place("loop-ambPicnic-1", 13.5, 0.79), // -42 integrated
  ambForest: place("loop-ambForest-1", 13.5, 0.55), // -42 integrated
  ambCave: place("loop-ambCave-1", 13.5, 0.66), // -42 integrated
  ambNight: place("loop-ambNight-1", 13.5, 0.38), // -42 integrated
  // The shower of rain: steady rain and a far thunder in place of the sound of the place (two takes).
  ambRain: {
    a: loopFile("loop-ambRain-1", 13.5, 0.34),
    b: loopFile("loop-ambRain-2", 13.5, 0.26),
  }, // -40 integrated: the rain is a little louder than the birds of the garden
  // The fliers of the scenery: the dragonflies over the pond (about 40 Hz, as their real wingbeat) and the moths at the
  // lantern at night. 3 dB under the sound of the place.
  dragonflyWings: place("loop-dragonflyWings-1", 5.4, 0.25), // -45 integrated
  mothFlutter: place("loop-mothFlutter-3", 5.4, 0.25), // -45 integrated
  // More fliers, each take at the real wingbeat: house flies at about 190 Hz, bumblebees at about 130 Hz. The gnats are
  // only a soft whine. The butterflies of the scenery have no sound: real butterflies are silent.
  houseFlyBuzz: place("loop-houseFlyBuzz-3", 5.4, 0.34), // -45 integrated
  bumblebeeBuzz: place("loop-bumblebeeBuzz-3", 5.4, 0.33), // -45 integrated
  gnatWhine: place("loop-gnatWhine-2", 5.4, 0.14), // -48 integrated
  // The wind of the storm in the fight with the big caterpillar, under its rain and its thunder.
  stormWind: place("loop-stormWind-2", 11.4, 0.58), // -40 integrated
  // The last two details: the wasps that get angry when their nest breaks, and the recoil of a bombardier beetle.
  waspsAngry: oneTake("waspsAngry-2", 0.35, 1.4), // -33
  // The shower of rain: the patter while it rains (three loops of 2.4 s), and the splash of a big raindrop that bursts.
  // A of the splash: each play picks one of the three takes; the rain falls for 35 s, and the player bursts many drops.
  rainLoop: {
    a: loopFile("loop-rainLoop-1", 2.4, 0.67),
    b: loopFile("loop-rainLoop-2", 2.4, 0.67),
    c: loopFile("loop-rainLoop-3", 2.4, 0.56),
  }, // -37, a loop
  raindropSplash: randomAndTakes("raindropSplash", [0.4, 0.46, 0.47], 0.15), // -33
  // The raindrop of the tutorial falls on Seven with a whistle, as a bomb (the user, 2026-12-21). One take for now.
  dropFalling: oneTake("dropFalling-1", 0.45, 1), // -32
  // The falls from the roof of the ant nest: the rumble of the earth, the landings, a shot clod, the crack of the roof.
  // They came first in the cave-in of chapter 1 (removed in 57.0). (A root fell too, with its own sound: the user found
  // the roots silly.) The second set (2026-12-08): the first one (`ambCavein-*`, `caveinCrumb-*` and so on) was not
  // menacing enough for the user; it stays in the library.
  ambCavein: {
    a: loopFile("loop-ambCaveinDeep-1", 13.4, 0.4),
    b: loopFile("loop-ambCaveinDeep-2", 13.4, 0.4),
  }, // -38
  caveinCrumb: takes("caveinThud", [0.33, 0.31, 0.34], 0.08), // -35
  caveinClod: takes("caveinBoom", [0.68, 0.68, 0.66], 0.2), // -28
  clodBurst: takes("clodCrunch", [0.52, 0.47, 0.56], 0.1), // -31
  roofCrack: takes("roofCrack", [0.41, 0.37, 0.46], 0.3), // -33
  // The flood of chapter 1: the stream under the floor, the wall that cracks, and the jet of water.
  ambFlood: {
    a: loopFile("loop-floodLoop-1", 13.4, 0.4),
    b: loopFile("loop-floodLoop-2", 13.4, 0.4),
  }, // -38
  jetCrack: takes("jetCrack", [0.48, 0.46, 0.48], 0.3), // -32
  jetBurst: takes("jetBurst", [0.59, 0.55, 0.56], 0.2), // -29
  // The egg thieves of chapter 2: the alarm, an egg on its leaf again, and an egg that is lost.
  eggStolen: takes("eggStolen", [0.41, 0.42], 0.4), // -31
  eggHome: takes("eggHome", [0.42, 0.47], 0.1), // -33
  eggLost: takes("eggLost", [0.38, 0.4], 0.4), // -32
  // The puffballs of chapter 2: a gust of wind with dry leaves.
  windGust: takes("windGust", [0.29, 0.3], 0.2), // -34
  // The ball rollers of chapter 2: a stone hits a ball of earth, two balls knock into each other, and a ball bowls a beetle
  // over. The balls roll over the leaves as long as one is in the field (`game-sounds.ts`).
  ballPush: takes("ballPush", [0.35, 0.43], 0.07), // -35
  ballKnock: takes("ballKnock", [1.02, 0.66], 0.08), // -32
  rollerBowled: takes("rollerBowled", [0.38, 0.39], 0.08), // -32
  rollLoop: { a: loopFile("loop-rollLoop-1", 3.4, 0.43) }, // -38, a loop
  // The stag beetle, the boss of chapter 2: his antlers snap shut or stick in the wood, he throws bark, and he stamps on
  // the stump. His drone lasts as long as his flight (`game-sounds.ts`). A plate of his armor breaks off.
  stagSnap: takes("stagSnap", [0.83, 1.18, 0.73], 0.2), // -27
  stagStuck: takes("stagStuck", [0.52, 0.92, 0.52], 0.5), // -29
  stagToss: takes("stagToss", [0.41, 0.41, 0.48], 0.2), // -31
  stagStamp: takes("stagStamp", [1.1, 0.85, 0.93], 0.4), // -27
  dragonflyWingLoop: { a: loopFile("loop-dragonflyWingLoop-1", 4.2, 0.36) }, // -38, a loop
  stagDrone: {
    a: loopFile("loop-stagDrone-1", 7, 1.5),
    b: loopFile("loop-stagDrone-2", 7, 0.8),
  }, // -34 and -32, a loop: A hums at 42 Hz, as a real rhinoceros beetle
  plateBreak: takes("plateBreak", [0.66, 0.7, 1.03], 0.3), // -27
  branchBreak: takes("branchBreak", [0.55, 0.57, 0.58], 0.1), // -31
  stagDeath: takes("stagDeath", [0.73, 0.73, 0.74], 2.2), // -26
  // The giant centipede. Its cry of rage is a cry of its own.
  centipedeRoar: takes("centipedeRoar", [0.93, 0.93], 2.1), // -24
  centipedeRage: takes("centipedeRage", [0.94, 0.93], 1.6), // -24
  centipedeRun: takes("centipedeRun", [0.51, 0.52], 0.6), // -30
  centipedeBite: takes("centipedeBite", [0.76, 0.72], 0.2), // -27
  centipedeBurst: takes("centipedeBurst", [0.79, 0.81], 0.2), // -27
  pawSlam: takes("pawSlam", [4.06, 3.38, 10.7], 0.5), // -21
  mouseSqueak: takes("mouseSqueak", [1.14, 1.06, 1.04], 0.5), // -23
  giantSnap: takes("giantSnap", [2.94, 2.12, 2.84], 1), // -19
  giantLands: takes("giantLands", [3.04, 2.41, 3.26], 1), // -21
  pawSniff: takes("pawSniff", [0.58, 0.6, 0.59], 0.5), // -28
  clearedTitle: takes("clearedTitle", [1.28, 1.44, 1.71], 0.5), // -24
  bonusShield: takes("bonusShield", [1.48, 1.56, 0.84], 0.5), // -26
  bonusFlower: takes("bonusFlower", [0.64, 0.95, 1.37], 0.5), // -28
  clearedPerfect: takes("clearedPerfect", [1.27, 1.51, 0.98], 1), // -24
  centipedeHeap: takes("centipedeHeap", [0.68, 0.7], 1), // -28
  centipedeRattle: takes("centipedeRattle", [0.51, 0.46], 0.8), // -31
  deathwatchKnock: takes("deathwatchKnock", [0.58, 0.55, 0.54], 0.08), // -32
  deathwatchAnswer: takes("deathwatchAnswer", [0.37, 0.41], 0.5), // -32
  deathwatchOut: takes("deathwatchOut", [0.63, 0.72], 0.3), // -31
  deathwatchSpit: takes("deathwatchSpit", [0.56, 0.57, 0.55], 0.12), // -36
  deathwatchStave: takes("deathwatchStave", [0.53, 2.45, 1.06], 0.1), // -32
  deathwatchCork: takes("deathwatchCork", [0.68, 0.62], 0.4), // -30
  deathwatchCorkBounce: takes("deathwatchCorkBounce", [0.41, 0.39, 0.38], 0.08), // -36
  deathwatchSpout: takes("deathwatchSpout", [0.34, 0.31], 0.5), // -34
  deathwatchBurst: takes("deathwatchBurst", [0.52, 0.64], 0.5), // -29
  deathwatchThud: takes("deathwatchThud", [0.66, 0.68], 0.2), // -31
  deathwatchTick: takes("deathwatchTick", [0.41, 0.52, 0.49], 0.2), // -33
  deathwatchStrike: takes("deathwatchStrike", [0.6, 0.58], 0.4), // -30
  deathwatchTear: takes("deathwatchTear", [1.17, 0.98], 0.5), // -31
  deathwatchHum: takes("deathwatchHum", [0.37, 0.37], 0.5), // -32
  deathwatchRam: takes("deathwatchRam", [0.44, 0.42], 0.3), // -32
  deathwatchCrash: takes("deathwatchCrash", [0.55, 0.69], 0.4), // -30
  deathwatchSwing: takes("deathwatchSwing", [0.24, 0.23, 0.24], 0.4), // -36
  deathwatchChime: takes("deathwatchChime", [0.29, 0.31, 0.28], 0.1), // -35
  deathwatchFall: takes("deathwatchFall", [0.46, 0.45], 0.5), // -31
  deathwatchTwitch: takes("deathwatchTwitch", [0.72, 0.71], 0.5), // -32
  deathwatchWake: takes("deathwatchWake", [0.66, 0.59], 0.5), // -30
  deathwatchListen: takes("deathwatchListen", [0.41, 0.36], 0.5), // -34
  deathwatchLove: takes("deathwatchLove", [0.38, 0.38], 0.5), // -32
  deathwatchDizzy: takes("deathwatchDizzy", [0.37, 0.37], 0.5), // -33
  deathwatchRoar: takes("deathwatchRoar", [0.54, 0.57], 0.5), // -29
  deathwatchRage: takes("deathwatchRage", [0.52, 0.53], 0.5), // -29
  deathwatchDeath: takes("deathwatchDeath", [0.5, 0.51], 0.5), // -29
  // The sounds of the Walking Leaf, the first mini boss of chapter 6: one own take each (`sound-library/ch6-leaf.tsv`).
  leafGust: takes("leafGust", [0.29], 0.2), // -34
  leafFound: takes("leafFound", [0.32], 0.15), // -34
  leafRustle: takes("cutterFan", [0.43], 0.4), // -32
  leafThrow: takes("leafThrow", [0.7], 0.3), // -31
  leafEgg: takes("leafEgg", [1.39], 0.1), // -33
  leafEggLand: takes("seedBounce", [0.44], 0.1), // -37
  leafHatch: takes("leafHatch", [0.58], 0.08), // -33
  leafLift: takes("leafLift", [0.46], 1), // -30
  leafLand: takes("leafLand", [0.67], 0.4), // -27
  leafRoar: takes("leafRoar", [0.95], 2.1), // -24
  leafRage: takes("leafRage", [0.94], 1.6), // -24
  leafDeath: takes("leafDeath", [0.72], 2.2), // -26
  fallenLeafTorn: oneTake("leafTorn-3", 0.22, 0.2), // -37
  leafNymphDeath: takes("deathWoodant", [0.34], 0.1), // -34
  trapLands: takes("trapLands", [0.24, 0.79], 0.05), // -38
  trapSnap: takes("trapSnap", [0.54, 1.03, 0.37], 0.05), // -34
  trapFull: takes("trapFull", [0.6, 0.58], 0.5), // -28
  trapsWake: takes("trapsWake", [0.39, 0.42], 0.5), // -32
  trapHops: takes("trapHops", [0.32, 0.48, 0.28], 0.07), // -38
  lidTurns: takes("lidTurns", [0.18, 0.18], 0.2), // -39
  baitBreaks: takes("baitBreaks", [0.26, 0.19], 0.06), // -38
  jarClink: takes("jarClink", [0.32, 0.23, 0.37], 0.08), // -37
  cricketChirp: takes("cricketChirp", [0.26, 0.26], 0.4), // -35
  cricketNibbles: takes("cricketNibbles", [0.21, 0.22], 0.2), // -37
  cricketCaught: takes("cricketCaught", [0.27, 0.34], 0.08), // -35
  deathCricket: takes("deathCricket", [0.2, 0.16], 0.06), // -39
  candleLit: takes("candleLit", [0.31, 0.27, 0.31], 0.08), // -35
  candleOut: takes("candleOut", [0.29, 0.3, 0.49], 0.1), // -35
  candleChime: takes("candleChime", [0.41, 0.38], 0.5), // -32
  candleBlaze: takes("candleBlaze", [0.58, 0.59], 0.5), // -28
  hawkmothSqueak: takes("hawkmothSqueak", [0.26, 0.29], 0.3), // -35
  deathHawkmoth: takes("deathHawkmoth", [0.24, 0.22], 0.06), // -38
  draftWarn: takes("draftWarn", [0.41, 0.4], 0.3), // -32
  draftBlows: takes("draftBlows", [0.26, 0.26], 0.4), // -35
  vaultDrip: takes("vaultDrip", [0.32, 0.37], 0.12), // -36
  vaultDropHit: takes("vaultDropHit", [0.42, 0.65], 0.06), // -39
  vaultSpray: takes("vaultSpray", [0.29, 0.42], 0.08), // -37
  vaultSplash: takes("vaultSplash", [0.43, 0.55, 0.48], 0.08), // -34
  greatGust: takes("greatGust", [0.69, 0.61], 0.5), // -28
  darkComes: takes("darkComes", [0.46, 0.45], 0.5), // -30
  darkBites: takes("darkBites", [0.69, 0.79], 0.4), // -29
  // The Venus flytraps (chapter 6), and "Feeding Time": one take each (prompts in `sound-library/ch6-flytraps.tsv`).
  flytrapSnap: oneTake("flytrapSnap-1", 3.16, 0.12), // -27
  flytrapReady: oneTake("flytrapReady-1", 0.25, 0.3), // -35
  flytrapBounce: oneTake("flytrapBounce-1", 0.32, 0.06), // -38
  flytrapWarn: oneTake("flytrapWarn-1", 0.4, 0.25), // -32
  feedingSwarm: oneTake("feedingSwarm-1", 0.23, 0.5), // -36
  feedingGoal: oneTake("feedingGoal-1", 0.63, 0.5), // -28
  coalChute: takes("coalChute", [0.38, 0.38], 0.4), // -32
  coalTip: takes("coalTip", [0.28, 0.24, 0.25], 0.12), // -36
  coalTipBlock: takes("coalTipBlock", [0.58, 0.59], 0.5), // -28
  coalBreak: takes("coalBreak", [0.3, 0.46, 0.43, 0.39], 0.05), // -36
  coalBreakBig: takes("coalBreakBig", [0.87, 0.4, 0.44], 0.1), // -32
  coalCrack: takes("coalCrack", [0.66, 0.59], 0.3), // -28
  coalBounce: takes("coalBounce", [0.23, 0.33, 0.35], 0.15), // -40
  coalClink: takes("coalClink", [0.37, 0.43, 0.67], 0.08), // -36
  briquetteBurst: takes("briquetteBurst", [0.78, 1.28, 0.8], 0.1), // -28
  bootSqueak: takes("bootSqueak", [0.55, 0.37], 0.3), // -32
  fossilFree: takes("fossilFree", [0.85, 0.72], 0.3), // -32
  fossilWake: takes("fossilWake", [0.6, 0.58], 0.5), // -28
  cleanFloor: takes("cleanFloor", [0.38, 0.39], 0.5), // -32
  // The two hazards of the greenhouse (2026-12-21), from `sound-library/ch6-hazards.tsv`.
  sprayerWarn: takes("sprayerWarn", [0.3], 0.4), // -35
  pestInfected: oneTake("foamPuff-1", 0.2, 0.16),
  pestPoisoned: takes("pestPoisoned", [0.33], 0.06), // -36
  pestChain: oneTake("bigChain-1", 0.45, 0.5),
  gasCan: oneTake("sprayerPuff-1", 0.6, 0.12),
  pestsGone: takes("pestsGone", [0.43], 0.5), // -32
  roofDropForm: takes("roofDropForm", [0.3], 0.2), // -38
  roofDropBurst: takes("roofDropBurst", [0.23], 0.08), // -37
  spotHot: takes("spotHot", [0.25], 0.4), // -37
  spotBurn: takes("spotBurn", [0.88], 0.3), // -35
  sevenScorch: takes("sevenScorch", [0.32], 0.5), // -34
  sunCovered: takes("sunCovered", [0.44], 1), // -32
  // The ripe sunflower heads and the pinwheel of chapter 7, from `sound-library/ch7-seedheads.tsv`.
  seedheadShake: oneTake("seedheadShake-1", 0.33, 0.12), // -34
  seedheadThrow: oneTake("seedheadThrow-1", 0.34, 0.12), // -34
  seedheadRipe: oneTake("seedheadRipe-1", 0.2, 0.3), // -38
  pinwheelPush: oneTake("pinwheelPush-1", 0.32, 0.07), // -40
  pinwheelClack: oneTake("pinwheelClack-1", 0.93, 0.08), // -40
  pinwheelMow: oneTake("pinwheelMow-1", 0.46, 0.07), // -32
  pinwheelGust: oneTake("pinwheelGust-1", 0.36, 0.5), // -35
  pinwheelLift: oneTake("pinwheelLift-1", 0.57, 1), // -29
  // The harvester (chapter 7), from `sound-library/ch7-harvester.tsv`.
  harvesterRumble: oneTake("harvesterRumble-1", 0.38, 0.8), // -32
  harvesterHorn: oneTake("harvesterHorn-1", 0.38, 0.8), // -32
  harvesterJam: oneTake("harvesterJam-1", 0.64, 0.3), // -28
  harvesterBreak: oneTake("harvesterBreak-1", 0.59, 0.5), // -29
  harvesterWipe: oneTake("harvesterWipe-1", 0.44, 0.2), // -31
  harvesterBlow: oneTake("harvesterBlow-1", 0.53, 0.2), // -31
  harvesterFuse: oneTake("harvesterFuse-1", 0.4, 0.2), // -32
  harvesterStop: oneTake("harvesterStop-1", 0.58, 0.8), // -28
  // The rolling bales (2026-12-22, `sound-library/ch7-sideways.tsv`).
  baleGust: oneTake("baleGust-1", 0.38, 0.3), // -33
  baleRoll: oneTake("baleRoll-1", 0.26, 0.3), // -36
  baleHit: oneTake("baleHit-1", 0.15, 0.09), // -42
  baleKnock: oneTake("baleKnock-1", 0.33, 0.15), // -35
  baleBurst: oneTake("baleBurst-1", 1, 0.08), // -32
  baleFlat: oneTake("baleFlat-1", 0.49, 0.08), // -32
  balesCalm: oneTake("balesCalm-1", 0.45, 1), // -32
  // The dripstone organ (chapter 8): one scale of five tones, all from one take of a pipe of stone.
  organTone1: pipeToneAt(-7, 0.61), // -34
  organTone2: pipeToneAt(-5, 0.63), // -34
  organTone3: pipeToneAt(-3, 0.64), // -34
  organTone4: pipeToneAt(0, 0.66), // -34
  organTone5: pipeToneAt(2, 0.68), // -34
  organTone6: pipeToneAt(5, 0.7), // -34
  organTone7: pipeToneAt(7, 0.72), // -34
  organCannon: oneTake("organCannon-1", 0.49, 0.2), // -30
  organChord: oneTake("organChord-1", 0.51, 0.4), // -30
  organCrystal: takes("candleChime", [0.41, 0.38], 0.2), // -32
  organEnds: oneTake("feedingGoal-1", 0.63, 0.5), // -28
  // The glowing curtain (chapter 8), with takes of other levels until it has its own.
  curtainFall: oneTake("curtainFall-1", 0.57, 0.08), // -33
  curtainFreed: takes("midgeCaught", [0.38, 0.57, 0.38], 0.05), // -36
  curtainBurst: oneTake("silkBurst-3", 0.62, 0.1), // -29
  curtainSpin: oneTake("curtainSpin-1", 0.31, 0.5), // -36
  curtainMother: oneTake("silkBurst-3", 0.7, 0.4), // -28
  // The echo on the dark lake (chapter 8), with takes of other levels until it has its own.
  echoRock: oneTake("echoRock-1", 0.66, 0.09), // -35
  echoRipples: oneTake("pondCurrent-1", 0.4, 0.4), // -32
  echoOlm: oneTake("echoOlm-1", 0.53, 0.5), // -29
  echoEats: oneTake("echoEats-1", 0.57, 0.12), // -33
  roachKingWake: takes("roachKingWake", [0.37, 0.37], 0.5), // -32
  roachKingRoar: takes("roachKingRoar", [0.59, 0.58], 0.5), // -28
  roachKingRage: takes("roachKingRage", [0.59, 0.59], 0.5), // -28
  roachKingDeath: takes("roachKingDeath", [0.59, 0.58], 0.5), // -28
  roachLightOn: takes("roachLightOn", [0.93, 0.97], 0.2), // -32
  roachLightOff: takes("roachLightOff", [0.48, 0.85], 0.2), // -36
  roachWhipLift: takes("roachWhipLift", [0.37, 0.38], 0.2), // -32
  roachWhip: takes("roachWhip", [0.5, 0.52], 0.2), // -32
  roachKnot: takes("roachKnot", [0.38, 0.4], 0.5), // -32
  roachRummage: takes("roachRummage", [0.29, 0.24], 0.3), // -36
  roachThrow: takes("roachThrow", [0.33, 0.26], 0.15), // -36
  roachBonk: takes("roachBonk", [1.11, 0.74], 0.2), // -32
  roachPotatoHop: takes("roachPotatoHop", [0.36, 0.42], 0.1), // -36
  roachPotatoSplat: takes("roachPotatoSplat", [0.65, 0.52], 0.15), // -32
  roachKingCommand: takes("roachKingCommand", [0.41, 0.39], 0.5), // -32
  roachSquad: takes("roachSquad", [0.25, 0.23], 0.2), // -36
  roachStamp: takes("roachStamp", [0.48, 0.59], 0.3), // -32
  roachHiss: takes("roachHiss", [0.38, 0.4], 0.15), // -32
  roachSteam: takes("roachSteam", [0.37, 0.37], 0.15), // -32
  roachCower: takes("roachCower", [0.37, 0.37], 0.5), // -32
  roachPlop: takes("roachPlop", [0.71, 0.63], 0.5), // -28
  roachJoin: takes("roachJoin", [0.62, 0.65], 0.5), // -28
  roachStilt: takes("roachStilt", [0.16, 0.2], 0.12), // -40
  roachOrder: takes("roachOrder", [0.37, 0.4], 0.2), // -32
  roachConfused: takes("roachConfused", [0.4, 0.41], 0.3), // -32
  roachCurse: takes("roachCurse", [0.34, 0.33], 0.15), // -34
  roachCharge: takes("roachCharge", [0.43, 0.39], 0.2), // -32
  roachBounce: takes("roachBounce", [0.71, 0.97], 0.12), // -32
  roachBoiler: takes("roachBoiler", [0.68, 0.69], 0.5), // -28
  roachSpread: takes("roachSpread", [0.37, 0.37], 0.3), // -32
  roachCrash: takes("roachCrash", [0.59, 0.65], 0.5), // -28
  roachUpended: takes("roachUpended", [0.23, 0.23], 0.5), // -36
  ironRoar: takes("ironRoar", [0.6, 0.58], 0.5), // -28
  ironRage: takes("ironRage", [0.59, 0.6], 0.5), // -28
  ironDeath: takes("ironDeath", [0.59, 0.58], 0.5), // -28
  ironRattle: takes("ironRattle", [0.65, 0.66], 0.2), // -32
  ironCrates: takes("ironCrates", [0.67, 0.69], 0.5), // -28
  ironTurn: takes("ironTurn", [0.3, 0.24], 0.3), // -36
  ironCurl: takes("ironCurl", [0.64, 0.48], 0.3), // -32
  ironWind: takes("ironWind", [0.42, 0.38], 0.3), // -32
  ironLaunch: takes("ironLaunch", [0.49, 0.5], 0.3), // -32
  ironBounce: takes("ironBounce", [0.57, 0.69, 0.72], 0.1), // -30
  ironDizzy: takes("ironDizzy", [0.37, 0.35], 0.5), // -33
  ironRear: takes("ironRear", [0.42, 0.39], 0.3), // -32
  ironSlam: takes("ironSlam", [0.79, 0.83], 0.3), // -28
  ironBrick: takes("ironBrick", [0.5, 0.39, 0.67, 0.42], 0.06), // -36
  ironShake: takes("ironShake", [0.39, 0.39], 0.3), // -32
  ironRust: takes("ironRust", [0.49, 0.52], 0.1), // -33
  ironDisc: takes("ironDisc", [0.33, 0.34, 0.36], 0.1), // -33
  ironCatch: takes("ironCatch", [0.54, 0.57], 0.1), // -36
  ironWall: takes("ironWall", [0.46, 0.5], 0.5), // -31
  ironCrack: takes("ironCrack", [0.43, 0.29, 0.4], 0.08), // -35
  ironBreak: takes("ironBreak", [0.65, 0.52], 0.1), // -30
  ironStrain: takes("ironStrain", [0.37, 0.36], 0.5), // -32
  ironMoult: takes("ironMoult", [0.46, 0.47], 0.5), // -30
  ironShell: takes("ironShell", [0.31, 0.3], 0.1), // -34
  ironLeap: takes("ironLeap", [0.44, 0.44], 0.3), // -31
  ironWell: takes("ironWell", [0.65, 0.58], 0.5), // -28
  ironCall: takes("ironCall", [0.68, 0.5], 0.3), // -32
  ironYoung: takes("ironYoung", [0.67, 0.71, 0.71], 0.08), // -31
  ironDrink: takes("ironDrink", [0.33, 0.33], 0.5), // -33
  ironMend: takes("ironMend", [0.42, 0.47], 0.5), // -32
  ironChoke: takes("ironChoke", [0.44, 0.45], 0.5), // -31
  ironDazzle: takes("ironDazzle", [0.34, 0.38], 0.3), // -34
  ironHeat: takes("ironHeat", [0.42, 0.43], 0.5), // -31
  ironWheel: takes("ironWheel", [0.55, 0.58], 0.3), // -29
  ironCool: takes("ironCool", [0.38, 0.38], 0.5), // -32
  // The praying mantis (chapter 6). Her steps, leaps and display use takes of other sounds.
  mantisRoar: takes("mantisRoar", [0.95], 2.1), // -24
  mantisRage: takes("mantisRage", [1.03], 1.6), // -24
  mantisDeath: takes("mantisDeath", [0.74], 2.2), // -26
  mantisNotice: oneTake("scorpionFound-1", 0.68, 0.15), // -31
  mantisUnfold: oneTake("dragonflyUnfold-1", 0.43, 1), // -31
  mantisWalk: oneTake("spiderClimb-2", 0.21, 1.1), // -38
  mantisLeap: oneTake("beetleLeap-1", 0.52, 0.12), // -33
  mantisLand: oneTake("leapLand-1", 0.64, 0.4), // -30
  mantisCock: takes("mantisCock", [0.28], 0.15), // -35
  mantisLock: takes("mantisLock", [0.44], 0.3), // -34
  mantisStrike: takes("mantisStrike", [0.53], 0.12), // -30
  mantisMiss: oneTake("earwigSnap-2", 0.56, 0.3), // -34
  mantisDisplay: oneTake("cuckooFan-1", 0.4, 0.3), // -33
  mantisRattle: takes("mantisRattle", [0.38], 0.3), // -33
  mantisGroom: takes("mantisGroom", [0.24], 0.5), // -37
  mantisLay: takes("mantisLay", [0.3], 0.2), // -34
  mantisHatch: takes("mantisHatch", [0.57], 0.9), // -31
  // The Green Knight (chapter 7), from `sound-library/ch7-knight.tsv`, and some takes of other sounds.
  knightRoar: oneTake("knightRoar-1", 1.06, 2.1), // -23
  knightRage: oneTake("knightRage-1", 0.58, 1.7), // -29
  knightDeath: oneTake("knightDeath-1", 0.65, 2.2), // -27
  knightShadow: oneTake("dragonflyWind-1", 0.6, 1),
  knightNotice: oneTake("dragonflyUnfold-1", 0.4, 0.5),
  knightSalute: oneTake("knightSalute-1", 0.38, 0.3), // -32
  knightLevel: oneTake("ironRear-1", 0.4, 0.3),
  knightLock: oneTake("dragonflyLock-1", 0.42, 0.2),
  knightRide: oneTake("knightRide-1", 0.47, 0.3), // -30
  knightTrip: oneTake("roachUpended-1", 0.23, 0.5),
  knightFall: oneTake("ironSlam-1", 0.75, 0.3),
  knightTired: oneTake("bulletPant-1", 0.32, 1.2),
  knightCrouch: oneTake("hopperCrouch-1", 0.36, 0.2),
  knightLeap: oneTake("flylordJump-1", 0.5, 0.2),
  knightStop: oneTake("beetleWarn-1", 0.27, 0.3),
  knightLand: oneTake("stagStamp-1", 1.1, 0.3),
  knightHop: oneTake("ironLeap-1", 0.36, 0.2),
  knightStep: oneTake("leapLand-1", 0.45, 0.2),
  knightWind: oneTake("ironWind-1", 0.42, 0.2),
  knightSwing: oneTake("caddisSweep-1", 0.5, 0.2),
  knightParry: oneTake("knightParry-1", 0.88, 0.3), // -29
  knightChirp: oneTake("knightChirp-1", 0.33, 0.3), // -34
  knightCall: oneTake("ironCall-1", 0.6, 0.5),
  knightSquire: oneTake("hopperLeap-1", 0.26, 0.1),
  knightThrow: oneTake("ironLaunch-1", 0.5, 0.3),
  knightRicochet: oneTake("ironBounce-1", 0.5, 0.1),
  knightShield: oneTake("plateBreak-1", 0.75, 0.3),
  knightCrack: oneTake("ironCrack-1", 0.43, 0.1),
  knightPlate: oneTake("knightPlate-1", 0.91, 0.2), // -30
  // The Great Weaver (chapter 8): her own takes (`sound-library/ch8-weaver.tsv`), and takes of other sounds.
  greatWeaverRoar: oneTake("greatWeaverRoar-1", 1.07, 2.1),
  greatWeaverRage: oneTake("greatWeaverRage-1", 1.05, 1.7),
  greatWeaverDeath: oneTake("greatWeaverDeath-1", 1.37, 2.2),
  greatWeaverTear: oneTake("greatWeaverTear-1", 0.36, 0.2),
  greatWeaverKnot: oneTake("webHit-1", 0.26, 0.12),
  greatWeaverPluck: oneTake("greatWeaverPluck-1", 0.25, 0.15),
  greatWeaverString: oneTake("greatWeaverString-1", 0.38, 0.12),
  greatWeaverRing: oneTake("caddisThread-1", 0.2, 0.3),
  greatWeaverStar: oneTake("ringBurst-3", 0.4, 0.3),
  greatWeaverAnswer: oneTake("pearlNet-1", 0.45, 0.15),
  greatWeaverThrow: oneTake("silkTorn-2", 0.25, 0.12),
  greatWeaverNet: oneTake("silkBurst-3", 0.4, 0.2),
  greatWeaverHatch: oneTake("eggsacBurst-1", 0.55, 0.4),
  greatWeaverTremble: oneTake("atlasShiver-1", 0.4, 1),
  greatWeaverRise: oneTake("harvestmanWake-1", 0.6, 1),
  greatWeaverNotice: oneTake("spiderThreat-2", 0.35, 0.8),
  greatWeaverBrace: oneTake("mantisRattle-1", 0.34, 0.3),
  greatWeaverLock: oneTake("dragonflyLock-1", 0.38, 0.2),
  greatWeaverRush: oneTake("greatWeaverRush-1", 0.49, 0.3),
  greatWeaverCrouch: oneTake("hopperCrouch-1", 0.36, 0.2),
  greatWeaverClimb: oneTake("spiderClimb-2", 0.34, 0.6),
  greatWeaverStop: oneTake("beetleWarn-1", 0.27, 0.3),
  greatWeaverLand: oneTake("stagStamp-1", 1.1, 0.3),
  greatWeaverShake: oneTake("harvestmanTwitch-1", 0.36, 0.3),
  greatWeaverPour: oneTake("feedingSwarm-1", 0.34, 0.5),
  greatWeaverSpin: oneTake("webSpin-2", 0.22, 1),
  greatWeaverMend: oneTake("webMended-2", 0.18, 0.6),
  greatWeaverBreak: oneTake("greatWeaverBreak-1", 0.59, 0.3),
  greatWeaverPant: oneTake("bulletPant-1", 0.32, 1.2),
  corkShot: takes("corkShot", [0.44, 1.01], 0.2), // -31
  corkBounce: takes("corkBounce", [0.24, 0.27, 0.4], 0.05), // -37
  corkFoam: takes("corkFoam", [0.32, 0.32], 0.2), // -35
  rubberBounce: takes("rubberBounce", [0.24, 0.29, 0.34], 0.07), // -40
  cellarSpiderLower: takes("cellarSpiderLower", [0.3, 0.33], 0.2), // -36
  cellarSpiderStride: takes("cellarSpiderStride", [0.21, 0.47, 0.16], 0.25), // -40
  cellarSpiderWhirl: takes("cellarSpiderWhirl", [0.37, 0.49], 0.15), // -32
  whirlPing: takes("whirlPing", [0.17, 0.21, 0.19, 0.18], 0.05), // -40
  cellarSpiderDizzy: takes("cellarSpiderDizzy", [0.23, 0.26], 0.3), // -36
  lassoSwing: takes("lassoSwing", [0.39, 0.36], 0.2), // -32
  lassoThrow: takes("lassoThrow", [0.28, 0.24], 0.1), // -36
  lassoLand: takes("lassoLand", [0.16, 0.15, 0.17], 0.1), // -40
  lassoShut: takes("lassoShut", [0.48, 0.37], 0.1), // -32
  ropeSlap: takes("ropeSlap", [0.42, 0.4, 0.4], 0.2), // -32
  ropeTorn: takes("ropeTorn", [0.38, 0.41], 0.3), // -32
  cellarSpiderDeath: takes("cellarSpiderDeath", [0.28, 0.23, 0.23], 0.1), // -36
  millipedeRoll: takes("millipedeRoll", [0.37, 0.36], 0.3), // -32
  millipedeSpray: takes("millipedeSpray", [0.28, 0.25, 0.26], 0.15), // -36
  millipedeBead: takes("millipedeBead", [0.47, 0.87, 0.76, 0.64], 0.06), // -36
  millipedeFalls: takes("millipedeFalls", [0.62, 0.6], 0.3), // -28
  mothLure: takes("mothLure", [0.22, 0.22], 0.3), // -37
  mothGather: takes("mothGather", [0.35, 0.31], 0.2), // -34
  mothLine: takes("mothLine", [0.26, 0.27], 0.2), // -35
  deathMoth: takes("deathMoth", [0.19, 0.17], 0.06), // -39
  silverGlint: takes("silverGlint", [0.38, 0.35], 0.15), // -33
  silverRush: takes("silverRush", [0.29, 0.35], 0.15), // -34
  silverFlee: takes("silverFlee", [0.19, 0.19], 0.2), // -38
  silverScales: takes("silverScales", [0.34, 0.26], 0.08), // -37
  deathSilverfish: takes("deathSilverfish", [0.21, 0.21], 0.08), // -37
  // The pests of the greenhouse (chapter 6): own takes (`sound-library/ch6-pests.tsv`), five takes of other sounds.
  gnatColumn: oneTake("clodCrunch-1", 0.28, 0.5), // -37
  gnatCrumbs: oneTake("gnatCrumbs-1", 0.22, 0.45), // -38
  gnatRise: oneTake("gnatRise-1", 0.23, 0.3), // -36
  gnatDive: oneTake("gnatDive-1", 0.31, 0.2), // -35
  tomatoTouch: oneTake("ivyballBounce-1", 0.26, 0.1),
  tomatoNew: oneTake("foamPuff-1", 0.2, 0.3),
  tomatoWindup: oneTake("hopperCrouch-1", 0.26, 0.3),
  tomatoSmash: oneTake("giantMosquitoSlap-1", 0.75, 0.15),
  tomatoHit: oneTake("hitHoney-1", 0.5, 0.08),
  tomatoReturn: oneTake("flytrapBounce-1", 0.38, 0.1),
  tomatoBurst: takes("roachPotatoSplat", [0.65, 0.52], 0.12),
  hopperCrouch: oneTake("hopperCrouch-1", 0.2, 0.2), // -38
  hopperLeap: oneTake("hopperLeap-1", 0.36, 0.12), // -36
  hopperLand: oneTake("leapLand-1", 0.29, 0.12), // -37
  hopperSpit: oneTake("venomSpit-1", 0.3, 0.2), // -37
  foamPuff: oneTake("foamPuff-1", 0.31, 0.12), // -38
  foamCatch: oneTake("hitHoney-1", 0.73, 0.08), // -37
  foamBurst: oneTake("foamBurst-1", 0.21, 0.12), // -37
  // The hunters of the sunflower field (chapter 7), from `sound-library/ch7-hunters.tsv`, and some takes of other sounds.
  crabRear: oneTake("crabRear-1", 0.26, 0.3), // -36
  crabLeap: oneTake("crabLeap-1", 0.55, 0.15), // -36
  crabSnap: oneTake("earwigSnap-2", 0.35, 0.2), // -37
  crabExposed: oneTake("spiderSwing-3", 0.29, 0.3), // -36
  petalHit: oneTake("leafHit-1", 0.24, 0.08), // -42
  petalCurl: oneTake("leafTorn-3", 0.22, 0.15), // -37
  robberAim: oneTake("hoverWarn-1", 0.25, 0.2), // -36
  robberLock: oneTake("jawOpen-1", 0.33, 0.15), // -35
  robberStrike: oneTake("robberStrike-1", 0.45, 0.12), // -33
  robberTurn: oneTake("damselflyWinded-1", 0.2, 0.3), // -37
  cicadaSwell: oneTake("cicadaSwell-1", 0.21, 0.4), // -37
  cicadaSing: oneTake("cicadaSing-1", 0.2, 0.2), // -38
  cicadaHush: oneTake("midgeCaught-1", 0.3, 0.2), // -38
  cicadaFlee: oneTake("owlFlutter-1", 0.26, 0.3), // -35
  deathCrabspider: oneTake("deathCrabspider-1", 0.24, 0.12), // -36
  deathRobberfly: oneTake("deathRobberfly-1", 0.24, 0.1), // -36
  deathCicada: oneTake("deathCicada-1", 0.33, 0.1), // -39
  lampFlare: takes("lampFlare", [0.26, 0.3, 0.26], 0.08), // -36
  louseCurl: takes("louseCurl", [0.46, 0.24], 0.06), // -38
  lousePush: takes("lousePush", [0.73, 0.68], 0.06), // -38
  louseClack: takes("louseClack", [0.56, 0.5], 0.05), // -35
  louseTick: takes("louseTick", [0.25, 0.27], 0.08), // -40
  louseOpen: takes("louseOpen", [0.16, 0.24], 0.1), // -40
  louseWind: takes("louseWind", [0.33, 0.39], 0.2), // -33
  deathLouse: takes("deathLouse", [0.25, 0.24], 0.05), // -36
  roachSqueeze: takes("roachSqueeze", [0.19, 0.19], 0.15), // -38
  roachPanic: takes("roachPanic", [0.21, 0.21], 0.2), // -37
  roachWarn: takes("roachWarn", [0.4, 0.4], 0.15), // -32
  roachRush: takes("roachRush", [0.31, 0.3], 0.1), // -34
  roachPop: takes("roachPop", [0.75, 0.31], 0.08), // -34
  roachBump: takes("roachBump", [0.24, 0.51], 0.12), // -39
  deathRoach: takes("deathRoach", [0.33, 0.29], 0.06), // -36
  caddisWreck: takes("caddisWreck", [0.42, 0.42], 0.5), // -31
  caddisSweep: takes("caddisSweep", [0.42, 0.53, 0.71], 0.2), // -31
  damselflyDodge: takes("damselflyDodge", [0.4, 0.61, 0.32], 0.08), // -38
  damselflyWinded: takes("damselflyWinded", [0.23, 0.25], 0.3), // -36
  damselflyWheel: takes("damselflyWheel", [0.37, 0.37], 0.4), // -32
  damselflyDart: takes("damselflyDart", [0.42, 0.37], 0.2), // -32
  deathDamselfly: takes("deathDamselfly", [0.48, 0.35], 0.08), // -34
  mayflyMoult: takes("mayflyMoult", [0.19, 0.18, 0.22], 0.06), // -38
  skinTear: takes("skinTear", [0.15, 0.15], 0.06), // -40
  mayflyMark: takes("mayflyMark", [0.33, 0.33], 0.25), // -34
  mayflyFall: takes("mayflyFall", [0.26, 0.25], 0.15), // -36
  mayflyGather: oneTake("mayflyGather-1", 0.56, 0.5), // -30
  mayflyRing: takes("mayflyRing", [0.33, 0.37], 0.2), // -34
  deathMayfly: takes("deathMayfly", [0.16, 0.16, 0.16], 0.05), // -40
  pearlRoll: takes("pearlRoll", [0.29, 0.29], 0.3), // -34
  pearlBack: takes("pearlBack", [0.36, 0.35], 0.06), // -34
  pearlTray: takes("pearlTray", [0.71, 0.58], 0.06), // -34
  pearlEdge: takes("pearlEdge", [0.72, 0.31], 0.06), // -40
  pearlPush: takes("pearlPush", [0.22, 0.25], 0.08), // -38
  pearlTone1: rowToneAt(0, 0.48), // -34
  pearlTone2: rowToneAt(2, 0.53), // -34
  pearlTone3: rowToneAt(4, 0.57), // -34
  pearlTone4: rowToneAt(7, 0.64), // -34
  pearlTone5: rowToneAt(9, 0.69), // -34
  pearlTone6: rowToneAt(12, 0.77), // -34
  pearlTone7: rowToneAt(14, 0.82), // -34
  pearlTone8: rowToneAt(16, 0.89), // -34
  budOpen: takes("budOpen", [0.48, 0.51], 0.08), // -35
  plantKnock: takes("plantKnock", [0.52, 0.23], 0.06), // -38
  jellyWobble: takes("jellyWobble", [0.3, 0.34], 0.08), // -36
  shellCrack: takes("shellCrack", [0.33, 0.34], 0.08), // -35
  padBoing: takes("padBoing", [0.55, 0.42], 0.06), // -34
  snailBite: takes("snailBite", [0.23, 0.21], 0.2), // -38
  pearlBurst: takes("pearlBurst", [0.81, 0.68], 0.3), // -29
  pearlBurstSmall: takes("pearlBurstSmall", [0.28, 0.27], 0.1), // -37
  pearlNet: takes("pearlNet", [0.65, 0.56], 0.3), // -32
  pearlSplit: takes("pearlSplit", [0.37, 0.39], 0.2), // -32
  pearlSteel: takes("pearlSteel", [0.87, 0.63], 0.2), // -32
  trayCaught: takes("trayCaught", [0.57, 0.56], 0.2), // -33
  netCaught: takes("netCaught", [0.38, 0.41], 0.2), // -33
  pictureCleared: takes("pictureCleared", [0.56, 0.45], 0.5), // -30
  pondCurrent: takes("pondCurrent", [0.31, 0.3], 0.5), // -34
  lilyOpens: takes("lilyOpens", [0.67, 0.58], 1), // -28
  deathDancemidge: takes("deathDancemidge", [0.28, 0.7], 0.06), // -38
  fireJump: takes("fireJump", [0.21, 0.37], 0.06), // -37
  airbellBurst: takes("airbellBurst", [0.8, 0.48], 0.3), // -30
  balsamThrow: takes("balsamThrow", [0.51, 0.4], 0.15), // -34
  balsamOpen: takes("balsamOpen", [0.58, 0.99], 0.15), // -32
  podBurst: takes("podBurst", [0.35, 0.35, 0.31], 0.05), // -34
  frogCome: takes("frogCome", [0.46, 0.46], 0.8), // -30
  frogDive: takes("frogDive", [0.41, 0.49], 0.8), // -31
  frogOpen: takes("frogOpen", [0.45, 0.37], 0.3), // -32
  frogClose: takes("frogClose", [0.45, 0.26], 0.3), // -36
  frogSpot: takes("frogSpot", [0.49, 0.79], 0.2), // -30
  frogTongue: takes("frogTongue", [0.48, 0.48, 0.51], 0.12), // -30
  frogGulp: takes("frogGulp", [0.33, 0.31], 0.2), // -34
  frogCroak: takes("frogCroak", [0.46, 0.46, 0.47], 0.6), // -30
  frogDazed: takes("frogDazed", [0.5, 0.44], 0.6), // -31
  frogOuch: takes("frogOuch", [0.54, 0.33], 0.3), // -33
  midgeCaught: takes("midgeCaught", [0.3, 0.45, 0.3], 0.05), // -38
  midgesFly: takes("midgesFly", [0.22, 0.21], 0.5), // -37
  nutClink: takes("nutClink", [0.81, 0.49, 0.38], 0.05), // -38
  cattailsRise: takes("cattailsRise", [0.37, 0.31], 0.5), // -34
  cattailGlow: takes("cattailGlow", [0.48, 0.41, 0.41], 0.08), // -34
  stormStrike: takes("stormStrike", [0.86, 0.86, 0.73, 0.86], 0.3), // -26
  stormFinale: takes("stormFinale", [1.08, 1.04], 1), // -23
  clegZapped: takes("clegZapped", [0.31, 0.29, 0.32], 0.06), // -35
  stormGust: takes("stormGust", [0.33, 0.38], 0.8), // -33
  deathCattail: takes("deathCattail", [0.76, 0.33, 0.26], 0.05), // -36
  deathMidge: takes("deathMidge", [0.17, 0.33, 0.21], 0.04), // -41
  deathCleg: takes("deathCleg", [0.25, 0.25, 0.21], 0.05), // -37
  caddisRoar: takes("caddisRoar", [0.83, 0.82], 1.6), // -25
  caddisRage: takes("caddisRage", [0.85, 0.83], 1.6), // -25
  caddisDeath: takes("caddisDeath", [0.87, 0.65], 2), // -27
  caddisBurst: takes("caddisBurst", [0.82, 0.8], 0.5), // -27
  caddisPeek: takes("caddisPeek", [0.3, 0.28], 0.5), // -36
  caddisClack: takes("caddisClack", [0.28, 0.2, 0.29], 0.06), // -40
  caddisOff: takes("caddisOff", [0.51, 0.51, 0.32], 0.06), // -36
  caddisTwist: takes("caddisTwist", [0.24, 0.28], 0.3), // -36
  caddisThread: takes("caddisThread", [0.17, 0.15], 0.1), // -40
  caddisWind: takes("caddisWind", [0.37, 0.37], 0.3), // -32
  caddisThrow: takes("caddisThrow", [0.27, 0.34], 0.08), // -36
  caddisSkip: takes("caddisSkip", [0.48, 0.36, 0.38], 0.06), // -36
  caddisTuck: takes("caddisTuck", [0.42, 0.39], 0.3), // -32
  caddisRoll: takes("caddisRoll", [0.41, 0.43], 0.3), // -32
  caddisKnock: takes("caddisKnock", [0.7, 0.57], 0.15), // -32
  caddisDizzy: takes("caddisDizzy", [0.24, 0.23], 0.5), // -36
  caddisNet: takes("caddisNet", [0.26, 0.31], 0.3), // -36
  caddisDisc: takes("caddisDisc", [0.74, 0.37], 0.2), // -32
  caddisMarble: takes("caddisMarble", [0.55, 0.76], 0.2), // -32
  caddisBounce: takes("caddisBounce", [0.25, 0.28, 0.38], 0.06), // -36
  caddisCoil: takes("caddisCoil", [0.4, 0.43], 0.3), // -32
  caddisDart: takes("caddisDart", [0.5, 0.49], 0.15), // -32
  caddisPant: takes("caddisPant", [0.23, 0.25], 0.5), // -36
  caddisKick: takes("caddisKick", [0.57, 0.56], 0.1), // -32
  caddisHat: takes("caddisHat", [0.26, 0.32], 0.3), // -36
  caddisPlonk: takes("caddisPlonk", [0.74, 0.38], 0.3), // -32
  caddisWhirl: takes("caddisWhirl", [0.39, 0.43], 0.3), // -32
  giantMosquitoRoar: takes("giantMosquitoRoar", [0.83, 0.83], 2.1), // -25
  giantMosquitoRage: takes("giantMosquitoRage", [0.82, 0.83], 1.6), // -25
  giantMosquitoDeath: takes("giantMosquitoDeath", [0.74, 0.73], 2.2), // -26
  giantMosquitoImage: takes("giantMosquitoImage", [0.3, 0.29], 1), // -34
  giantMosquitoDescend: takes("giantMosquitoDescend", [0.41, 0.42], 1), // -31
  giantMosquitoAim: takes("giantMosquitoAim", [0.27, 0.27], 0.2), // -35
  giantMosquitoStab: takes("giantMosquitoStab", [0.62, 1.1], 0.12), // -31
  giantMosquitoStitch: takes("giantMosquitoStitch", [0.84, 0.27], 0.06), // -38
  giantMosquitoStuck: takes("giantMosquitoStuck", [0.51, 0.57], 0.5), // -30
  giantMosquitoFree: takes("giantMosquitoFree", [0.32, 0.35], 0.3), // -34
  giantMosquitoOpen: takes("giantMosquitoOpen", [0.42, 0.33], 0.3), // -33
  giantMosquitoNeedles: takes("giantMosquitoNeedles", [0.41, 0.45], 0.2), // -31
  giantMosquitoGlide: takes("giantMosquitoGlide", [0.3, 0.31], 0.5), // -34
  giantMosquitoRaft: takes("giantMosquitoRaft", [0.48, 0.32], 0.15), // -35
  giantMosquitoHatch: takes("giantMosquitoHatch", [0.36, 0.29], 0.2), // -35
  giantMosquitoFly: takes("giantMosquitoFly", [0.25, 0.24], 0.15), // -36
  giantMosquitoRaise: takes("giantMosquitoRaise", [0.33, 0.33], 0.4), // -33
  giantMosquitoSlap: takes("giantMosquitoSlap", [0.97, 0.72], 0.06), // -33
  giantMosquitoBreathe: takes("giantMosquitoBreathe", [0.35, 0.33], 0.4), // -33
  giantMosquitoToneHigh: takes("giantMosquitoToneHigh", [0.35, 0.33], 0.15), // -33
  giantMosquitoToneLow: takes("giantMosquitoToneLow", [0.38, 0.43], 0.15), // -32
  giantMosquitoMist: takes("giantMosquitoMist", [0.37, 0.36], 1), // -32
  giantMosquitoSwap: takes("giantMosquitoSwap", [0.3, 0.32], 0.3), // -35
  giantMosquitoFound: takes("giantMosquitoFound", [0.65, 0.63], 0.5), // -29
  giantMosquitoSip: takes("giantMosquitoSip", [0.38, 0.37], 0.4), // -32
  giantMosquitoSpill: takes("giantMosquitoSpill", [1.32, 1.42], 0.8), // -28
  giantMosquitoThread: takes("giantMosquitoThread", [0.38, 0.39], 0.5), // -32
  giantMosquitoTired: takes("giantMosquitoTired", [0.29, 0.3], 0.8), // -34
  dragonflyRoar: takes("dragonflyRoar", [1.05, 1.07], 2.1), // -24
  dragonflyRage: takes("dragonflyRage", [0.93, 0.94], 1.6), // -24
  dragonflyDeath: takes("dragonflyDeath", [0.8, 0.77], 2.2), // -26
  dragonflyMask: takes("dragonflyMask", [1.44, 0.62], 0.3), // -30
  dragonflyClack: takes("dragonflyClack", [0.52, 0.5], 0.2), // -30
  dragonflyJet: takes("dragonflyJet", [0.42, 0.42], 0.25), // -31
  dragonflyBoil: takes("dragonflyBoil", [0.4, 0.37], 0.5), // -32
  dragonflySurge: takes("dragonflySurge", [0.66, 0.68], 0.5), // -28
  dragonflyHatch: takes("dragonflyHatch", [0.55, 0.52], 1), // -29
  dragonflyUnfold: takes("dragonflyUnfold", [0.46, 0.48], 1), // -30
  dragonflyLock: takes("dragonflyLock", [0.51, 0.65], 0.3), // -30
  dragonflyStrike: takes("dragonflyStrike", [0.59, 0.77], 0.3), // -29
  dragonflyWind: takes("dragonflyWind", [0.67, 0.54], 0.8), // -30
  // The Count (chapter 8): his own takes (`sound-library/ch8-count.tsv`), and takes of other bosses.
  countRoar: oneTake("countRoar-1", 0.91, 1.9),
  countRage: oneTake("countRage-1", 0.95, 1.6),
  countDeath: oneTake("countDeath-1", 1.38, 2.2),
  countPing: oneTake("countPing-1", 0.33, 0.2),
  countEcho: oneTake("countEcho-1", 0.65, 0.2),
  countSweep: oneTake("countSweep-1", 0.64, 0.2),
  countColony: oneTake("countColony-1", 0.47, 0.5),
  countSneeze: oneTake("countSneeze-1", 0.53, 0.5),
  // The Atlas Moth (chapter 6), from `sound-library/ch6-atlas.tsv`.
  atlasRoar: takes("atlasRoar", [0.92], 2.1), // -24
  atlasRage: takes("atlasRage", [0.94], 1.6), // -24
  atlasDeath: takes("atlasDeath", [1.46], 2.2), // -26
  atlasWake: takes("atlasWake", [0.38], 0.5), // -34
  atlasBeat: takes("atlasBeat", [0.74], 0.4), // -28
  atlasHiss: takes("atlasHiss", [0.39], 0.3), // -32
  atlasStrike: takes("atlasStrike", [0.39], 0.12), // -32
  atlasShiver: takes("atlasShiver", [0.23], 0.3), // -37
  atlasSlam: takes("atlasSlam", [2.51], 1), // -21
  atlasLured: takes("atlasLured", [0.21], 0.5), // -37
  // The Black Biker (chapter 7), from `sound-library/ch7-biker.tsv`, and one take of another sound.
  bikerRoar: oneTake("bikerRoar-1", 1.05, 2), // -23
  bikerRage: oneTake("bikerRage-1", 1.14, 1.6), // -23
  bikerDeath: oneTake("bikerDeath-1", 1.45, 2.2), // -20
  bikerPass: oneTake("bikerPass-1", 0.87, 0.5), // -26
  bikerRev: oneTake("bikerRev-1", 0.58, 0.4), // -29
  bikerGo: oneTake("bikerGo-1", 0.34, 0.2), // -33
  bikerDrift: oneTake("bikerDrift-1", 0.39, 0.3), // -34
  bikerCrash: takes("roachCrash", [0.8], 0.6),
  bikerWhistle: oneTake("bikerWhistle-1", 0.42, 0.6), // -32
  // The Blind Watchman (chapter 8): his own takes (`sound-library/ch8-watchman.tsv`), and takes of other sounds.
  watchmanRoar: oneTake("watchmanRoar-1", 1.31, 1),
  watchmanRage: oneTake("watchmanRage-1", 1.13, 1),
  watchmanDeath: oneTake("watchmanDeath-1", 0.51, 0.5),
  watchmanRing: oneTake("watchmanRing-1", 0.34, 0.5),
  watchmanShatter: oneTake("watchmanShatter-1", 0.59, 0.1),
  watchmanStomp: oneTake("watchmanStomp-1", 0.82, 0.08),
  watchmanListen: oneTake("watchmanListen-1", 0.33, 0.5),
  watchmanCharge: oneTake("watchmanCharge-1", 0.36, 0.2),
  // The Thorn King (chapter 9): his own takes (`sound-library/ch9-thorn.tsv`), and takes of other sounds.
  thornRoar: oneTake("thornRoar-1", 1.27, 2.1),
  thornRage: oneTake("thornRage-1", 1.24, 1.6),
  thornDeath: oneTake("thornDeath-1", 0.86, 2.2),
  thornSnore: oneTake("thornSnore-1", 0.56, 1.2),
  thornLift: oneTake("centipedeHeap-1", 0.6, 1),
  thornCrawl: oneTake("leafGust-1", 0.22, 0.5),
  thornSniff: oneTake("pawSniff-1", 0.5, 0.5),
  thornTickled: oneTake("roachUpended-1", 0.36, 0.5),
  thornSneeze: oneTake("thornSneeze-1", 0.42, 0.15),
  thornThrow: oneTake("seedToss-1", 0.3, 0.1),
  thornHusk: oneTake("kernelPop-1", 1, 0.06),
  thornPop: oneTake("seedCrack-1", 0.4, 0.05),
  thornShiver: oneTake("thornShiver-1", 0.37, 0.4),
  thornWave: oneTake("caddisSweep-1", 0.36, 0.2),
  thornSpines: oneTake("leafThrow-1", 0.16, 0.1),
  thornCurl: oneTake("ironCurl-1", 0.42, 0.4),
  thornLock: oneTake("dragonflyLock-1", 0.42, 0.2),
  thornRoll: oneTake("roachRush-1", 0.4, 0.2),
  thornBounce: oneTake("thornBounce-1", 0.55, 0.15),
  thornRake: oneTake("roachWhip-1", 0.5, 0.3),
  thornWhack: oneTake("thornWhack-1", 0.65, 0.3),
  thornFlip: oneTake("flylordFlop-1", 1.3, 0.3),
  thornUncurl: oneTake("louseOpen-1", 0.3, 0.3),
  thornSink: oneTake("burrowBurst-1", 0.5, 0.5),
  thornHunt: oneTake("bearerRush-1", 0.3, 0.4),
  thornWake: oneTake("leafGust-1", 0.16, 0.12),
  thornTremble: oneTake("ironRattle-1", 0.45, 0.4),
  thornBurst: oneTake("centipedeBurst-1", 0.8, 0.3),
  thornFling: oneTake("mapleStrike-1", 0.3, 0.12),
  thornPant: oneTake("bulletPant-1", 0.4, 1.2),
  thornGust: oneTake("windGust-1", 0.35, 1),
  // The Diva (chapter 7), from `sound-library/ch7-diva.tsv`, and one take of another sound.
  divaRoar: oneTake("divaRoar-1", 1.15, 2.1), // -22
  divaRage: { a: slower(recording("harvestmanRoar-1", 1.17, 1.6), 0.92) },
  divaDeath: oneTake("divaDeath-1", 1.31, 2.2), // -21
  divaBeat: oneTake("divaBeat-1", 0.33, 0.2), // -36
  divaFalse: oneTake("divaFalse-1", 0.65, 0.5), // -29
  divaBreath: oneTake("divaBreath-1", 0.33, 0.4), // -33
  // The Fog Crow: her own takes, and takes of other bosses.
  crowRoar: oneTake("crowRoar-1", 0.99, 2.1),
  crowRage: oneTake("crowRage-1", 1.01, 1.6),
  crowDeath: oneTake("crowDeath-1", 0.79, 2.2),
  crowPeck: oneTake("crowPeck-1", 1.01, 0.12),
  crowWings: oneTake("crowWings-1", 0.64, 0.4),
  crowCall: oneTake("crowCall-1", 0.48, 0.6),
  crowCrave: oneTake("crowCrave-1", 0.39, 0.15),
  crowThud: oneTake("crowThud-1", 1.6, 1),
  divaNote: oneTake("divaNote-1", 0.97, 0.8), // -26
  divaMoult: oneTake("divaMoult-1", 0.38, 0.5), // -32
  divaLift: oneTake("divaLift-1", 0.3, 0.3), // -34
  // The Drillmaster (chapter 9): takes of other sounds. His own ones are wishes in `sound-library/ch9-drill.tsv`.
  drillRoar: oneTake("drillRoar-1", 1.01, 2.1), // -23, for now
  drillRage: { a: slower(recording("knightRoar-1", 1.08, 1.6), 0.88) }, // -23, for now
  drillDeath: oneTake("drillDeath-1", 0.67, 2.2), // -26, for now
  drillBore: oneTake("drillBore-1", 0.39, 0.4), // -31, for now
  drillSpurt: oneTake("gnatCrumbs-1", 0.18, 0.3), // -40
  drillBurst: oneTake("drillBurst-1", 0.59, 0.3), // -29, for now
  drillClonk: oneTake("drillClonk-1", 0.41, 0.08), // -36, for now
  drillJam: oneTake("drillJam-1", 0.63, 0.5), // -27, for now
  drillStuck: oneTake("stagStuck-1", 0.52, 0.5), // -29
  drillSplit: oneTake("drillSplit-1", 0.39, 0.09), // -34, for now
  drillTrunks: oneTake("drillTrunks-1", 0.53, 0.8), // -28, for now
  deathDrillgrub: oneTake("deathMealybug-1", 0.36, 0.1), // -34
  deathDrilllog: oneTake("branchBreak-1", 0.55, 0.08), // -31
  whirligigSpin: takes("whirligigSpin", [0.25, 0.24], 0.2), // -36
  whirligigThrow: takes("whirligigThrow", [0.47, 0.34], 0.1), // -34
  whirligigDive: takes("whirligigDive", [0.28, 0.26], 0.15), // -38
  deathWhirligig: takes("deathWhirligig", [0.37, 0.25], 0.05), // -38
  striderTap: takes("striderTap", [0.46, 0.28], 0.08), // -36
  striderWave: takes("striderWave", [0.61, 0.52], 0.2), // -30
  spout: takes("spout", [0.27, 0.26], 0.08), // -37
  spoutLarge: takes("spoutLarge", [0.47, 0.45], 0.12), // -32
  striderLeap: takes("striderLeap", [0.32, 0.36], 0.12), // -34
  deathStrider: takes("deathStrider", [0.5, 0.43], 0.1), // -34
  beetleBubbles: takes("beetleBubbles", [0.29, 0.3], 0.25), // -34
  beetleLeap: takes("beetleLeap", [0.52, 0.43], 0.12), // -32
  beetleGasp: takes("beetleGasp", [0.29, 0.29], 0.25), // -34
  scorpionFound: takes("scorpionFound", [0.48, 0.49], 0.15), // -34
  scorpionRaise: takes("scorpionRaise", [0.37, 0.36], 0.15), // -32
  scorpionStrike: takes("scorpionStrike", [1.24, 0.96], 0.12), // -32
  driftLeafTorn: takes("driftLeafTorn", [0.16, 0.16], 0.1), // -40
  waspQueenRoar: takes("waspQueenRoar", [1.16, 1.17], 1), // -22
  waspQueenRage: takes("waspQueenRage", [1.07, 1.16], 1), // -23
  waspQueenDeath: takes("waspQueenDeath", [1.51, 1.54], 1), // -20
  waspQueenCut: takes("waspQueenCut", [0.51, 0.53], 1), // -29
  waspQueenEmerge: takes("waspQueenEmerge", [0.89, 0.85], 1), // -28
  waspQueenSalute: oneTake("waspQueenSalute-1", 0.57, 1), // -29
  waspQueenGuard: takes("waspQueenGuard", [0.37, 0.41], 0.2), // -32
  waspQueenLunge: takes("waspQueenLunge", [0.59, 0.7], 0.1), // -28
  waspQueenFeint: takes("waspQueenFeint", [0.3, 0.34], 0.1), // -34
  waspQueenVolley: takes("waspQueenVolley", [0.49, 0.67], 0.1), // -31
  waspQueenParry: oneTake("waspQueenParry-1", 1.54, 0.3), // -29
  waspQueenRiposte: takes("waspQueenRiposte", [0.52, 0.39], 0.05), // -33
  waspQueenCall: takes("waspQueenCall", [0.51, 0.54], 0.3), // -29
  waspQueenBuild: takes("waspQueenBuild", [0.31, 0.3], 0.05), // -34
  waspQueenCell: takes("waspQueenCell", [0.56, 0.47], 0.05), // -31
  waspGuardThrust: takes("waspGuardThrust", [0.57, 0.52], 0.2), // -30
  waspGuardHatch: oneTake("waspGuardHatch-1", 0.38, 0.3), // -32
  waspQueenPant: takes("waspQueenPant", [0.33, 0.33], 0.5), // -33
  bottleClink: takes("bottleClink", [0.33, 0.43], 0.06), // -37
  glassBreak: takes("glassBreak", [0.6, 0.55], 0.1), // -31
  bottleKnock: takes("bottleKnock", [0.52, 0.64], 0.3), // -30
  corkPop: takes("corkPop", [0.54, 0.77], 0.3), // -29
  corkParty: takes("corkParty", [0.59, 0.75], 1), // -28
  chasersCome: takes("chasersCome", [0.42, 0.42], 1), // -31
  chaserBuzz: takes("chaserBuzz", [0.33, 0.29], 0.2), // -34
  chaserDash: takes("chaserDash", [0.49, 0.48], 0.2), // -31
  chaserCrash: takes("chaserCrash", [0.48, 0.5], 0.2), // -30
  flylordRoar: takes("flylordRoar", [1.14, 1.18], 1), // -22
  flylordRage: takes("flylordRage", [1.16, 1.04], 1), // -23
  flylordDeath: takes("flylordDeath", [1.47, 1.47], 1), // -20
  flylordLand: takes("flylordLand", [0.61, 0.57], 0.3), // -31
  flylordSlurp: takes("flylordSlurp", [0.43, 0.42], 0.2), // -32
  flylordBurp: takes("flylordBurp", [0.56, 0.55], 0.5), // -29
  flylordChoke: takes("flylordChoke", [0.52, 0.69], 0.5), // -29
  flylordSpew: takes("flylordSpew", [0.67, 0.67], 0.5), // -27
  flylordJump: takes("flylordJump", [0.42, 0.42], 0.3), // -31
  flylordFlop: takes("flylordFlop", [1.65, 1.9], 0.3), // -25
  flylordRoll: takes("flylordRoll", [0.52, 0.52], 0.5), // -29
  flylordBounce: takes("flylordBounce", [1.12, 2.01], 0.1), // -28
  flylordDash: takes("flylordDash", [0.52, 0.49], 0.1), // -30
  flylordSpit: takes("flylordSpit", [0.6, 0.31], 0.08), // -35
  flylordLob: takes("flylordLob", [0.84, 0.5], 0.1), // -32
  flylordSplat: takes("flylordSplat", [0.68, 0.51], 0.08), // -31
  flylordCrown: takes("flylordCrown", [0.89, 0.86], 0.5), // -27
  flylordCollar: takes("flylordCollar", [0.57, 0.62], 0.5), // -28
  flylordKnock: takes("flylordKnock", [2.5, 0.94], 0.3), // -30
  pupaHatch: takes("pupaHatch", [0.43, 0.44], 0.08), // -33
  swatMark: oneTake("swatMark-1", 0.4, 0.3), // -33
  swatSlam: takes("swatSlam", [0.85, 0.93], 0.2), // -25
  swatPaper: oneTake("swatPaper-1", 0.93, 0.2), // -25
  swatSweep: oneTake("swatSweep-1", 0.87, 0.4), // -27
  swatBroken: oneTake("swatBroken-1", 0.94, 1), // -24
  flySquashed: takes("flySquashed", [0.37, 0.37], 0.06), // -33
  deathLazyfly: oneTake("deathLazyfly-1", 0.26, 0.06), // -35
  panRattle: oneTake("panRattle-1", 0.43, 0.5), // -32
  kernelJump: takes("kernelJump", [0.19, 0.21], 0.06), // -38
  kernelSplit: oneTake("kernelSplit-1", 0.62, 0.1), // -32
  kernelPop: takes("kernelPop", [1.34, 1.65], 0.04), // -33
  kernelPopBig: oneTake("kernelPopBig-1", 0.7, 0.1), // -29
  kernelPopGiant: oneTake("kernelPopGiant-1", 1.41, 0.5), // -22
  bigChain: oneTake("bigChain-1", 0.52, 0.5), // -29
  muffinBurnt: oneTake("muffinBurnt-1", 0.55, 0.2), // -30
  kernelOut: oneTake("kernelOut-1", 0.24, 0.06), // -39
  muffinSaved: oneTake("muffinSaved-1", 0.53, 0.1), // -31
  stoneBack: takes("stoneBack", [0.35, 0.26], 0.04), // -40
  berryThrow: takes("berryThrow", [0.43, 0.32], 0.2), // -36
  berryPop: takes("berryPop", [0.47, 0.9], 0.04), // -34
  mapleStrike: takes("mapleStrike", [0.22, 0.26], 0.1), // -38
  // The little firefly shoots about once a second: hardly louder than the wings.
  fireflyShot: { a: anyTake("fireflyShot", [0.08, 0.08], 0.2) }, // -46
  giftTaken: takes("giftTaken", [0.41, 0.49], 0.5), // -31
  nettleBurst: takes("nettleBurst", [0.42, 0.37], 0.3), // -32
  hoverDart: takes("hoverDart", [0.17, 0.21], 0.15), // -40
  hoverWarn: takes("hoverWarn", [0.25, 0.24], 0.2), // -36
  hoverString: takes("hoverString", [0.52, 0.33], 0.12), // -36
  deathHoverfly: takes("deathHoverfly", [0.29, 0.26], 0.06), // -36
  houseflyJump: takes("houseflyJump", [0.28, 0.23], 0.1), // -38
  flyWarn: takes("flyWarn", [0.16, 0.16], 0.4), // -40
  houseflyRub: takes("houseflyRub", [0.095, 0.094], 0.5), // -44
  houseflyDash: takes("houseflyDash", [0.31, 0.29], 0.3), // -34
  deathHousefly: takes("deathHousefly", [0.24, 0.37], 0.06), // -36
  swarmForm: takes("swarmForm", [0.24, 0.24], 0.5), // -36
  swarmWarn: takes("swarmWarn", [0.33, 0.36], 0.3), // -33
  swarmStrike: takes("swarmStrike", [0.38, 0.37], 0.3), // -32
  deathFruitfly: takes("deathFruitfly", [0.12, 0.13], 0.04), // -42
  greenbottleBay: takes("greenbottleBay", [1.13, 0.37], 0.2), // -37
  eggDrop: takes("eggDrop", [0.3, 0.19], 0.1), // -38
  eggBurst: takes("eggBurst", [0.67, 0.6], 0.08), // -33
  deathGreenbottle: takes("deathGreenbottle", [0.42, 0.5], 0.1), // -31
  harlequinShow: takes("harlequinShow", [0.37, 0.36], 1.5), // -32
  harlequinCommand: takes("harlequinCommand", [0.29, 0.31], 0.3), // -34
  harlequinDive: takes("harlequinDive", [0.31, 0.3], 0.2), // -34
  harlequinShot: takes("harlequinShot", [0.82, 0.86], 0.04), // -36
  harlequinFurious: takes("harlequinFurious", [0.4, 0.32], 0.3), // -33
  harlequinConfused: takes("harlequinConfused", [0.29, 0.29], 1), // -34
  deathHarlequin: takes("deathHarlequin", [0.35, 0.32], 0.08), // -33
  deathHarlequinLead: takes("deathHarlequinLead", [0.48, 0.48], 0.2), // -30
  cuckooFan: takes("cuckooFan", [0.26, 0.26], 0.1), // -35
  cuckooCurl: takes("cuckooCurl", [0.37, 0.26], 0.1), // -36
  cuckooClink: takes("cuckooClink", [0.29, 0.23], 0.05), // -38
  cuckooBounce: takes("cuckooBounce", [0.24, 0.48], 0.08), // -38
  cuckooStrike: takes("cuckooStrike", [0.82, 0.75], 0.1), // -31
  cuckooOpen: takes("cuckooOpen", [0.35, 0.28], 0.1), // -36
  deathCuckoo: takes("deathCuckoo", [0.38, 0.36], 0.08), // -33
  harvestmanRoar: takes("harvestmanRoar", [1.18, 1.18], 1), // -22
  harvestmanRage: takes("harvestmanRage", [1.03, 1.03], 1), // -23
  harvestmanDeath: takes("harvestmanDeath", [1.54, 1.47], 1), // -20
  harvestmanWake: takes("harvestmanWake", [0.63, 0.62], 1), // -28
  harvestmanStep: takes("harvestmanStep", [0.26, 0.34], 0.05), // -40
  harvestmanStamp: takes("harvestmanStamp", [0.69, 0.65], 0.08), // -28
  harvestmanSweep: takes("harvestmanSweep", [0.55, 0.53], 0.3), // -29
  harvestmanPlunge: takes("harvestmanPlunge", [0.97, 0.78], 0.3), // -27
  harvestmanSquirt: takes("harvestmanSquirt", [0.59, 0.57], 0.1), // -34
  harvestmanBreak: takes("harvestmanBreak", [1.6, 1.24], 0.2), // -26
  harvestmanTwitch: takes("harvestmanTwitch", [0.26, 0.27], 0.1), // -38
  centipedeTrail: { a: loopFile("loop-centipedeTrail-1", 4, 0.6) }, // -33, a loop
  centipedeWalk: { a: loopFile("loop-centipedeWalk-1", 5.4, 0.73) }, // -35, a loop
  centipedeGnaw: { a: loopFile("loop-centipedeGnaw-2", 3.4, 0.68) }, // -36, a loop
  ironRollLoop: { a: loopFile("loop-ironRollLoop-1", 5.4, 0.54) }, // -34, a loop
  millipedeCrawl: { a: loopFile("loop-millipedeCrawl-1", 5.4, 0.27) }, // -40, a loop
  centipedeDeath: takes("centipedeDeath", [0.73, 0.74], 2.2), // -26
  // The attack of a trap-jaw ant: it opens its jaws (a warning), jumps in a flash, and snaps. The user did not hear the
  // attack coming (2026-12-12): the first two are new, and the snap is a louder one ("jawSnap" in the sound library
  // was a tiny snap at -35).
  jawOpen: takes("jawOpen", [0.47, 0.42, 0.39], 0.2), // -32
  jawDash: takes("jawDash", [0.51, 0.63, 0.54], 0.1), // -31
  jawSnap: takes("jawStrike", [0.61, 0.71, 1.04], 0.1), // -28
  // The thunder after a lightning. It comes a moment after the flash: the light is faster than the sound.
  thunder: later(randomAndTakes("thunder", [0.55, 0.56, 0.54], 3), THUNDER_DELAY), // -29
  beetleRecoil: oneTake("beetleRecoil-2", 0.28, 0.7), // -36
  // The swarms of the greenhouse. The warnings and the hit on the open wings use slower or faster takes of other sounds.
  // A flake of wax flies off a mealybug: a muffled puff of fluff.
  mealyWax: takes("mealyWax", [0.24], 0.12), // -37
  // The chili coating burns the wax off at once.
  waxBurn: takes("waxBurn", [0.35], 0.4), // -33
  // A mealybug gathers a drop of honeydew (the warning) and flicks it.
  mealyWarn: { a: slower(recording("honeyDrop-1", 0.3, 0.3), 0.75) },
  mealyFlick: takes("mealyFlick", [0.31], 0.2), // -36
  // Its ant died: the mealybug falls and lands on the floor.
  mealyFall: takes("mealyFall", [0.3], 0.4), // -35
  mealyLand: takes("mealyLand", [0.35], 0.4), // -36
  deathMealybug: takes("deathMealybug", [0.39], 0.1), // -33
  // The owl butterfly flutters (the warning), opens its wings, shoots a fan, and a hit on the open wings.
  owlFlutter: takes("owlFlutter", [0.26], 0.3), // -35
  owlOpen: takes("owlOpen", [0.57], 0.5), // -31
  owlFan: takes("owlFan", [0.47], 0.2), // -34
  owlHitOpen: { a: slower(recording("hitSquish-2", 0.5, 0.09), 1.15) },
  deathOwl: takes("deathOwl", [0.46], 0.1), // -31
  // The locusts and the click beetles (chapter 7), from `sound-library/ch7-hoppers.tsv`, and some takes of other sounds.
  locustsWarn: oneTake("mothGather-1", 0.4, 0.6),
  locustsCome: oneTake("locustsCome-1", 0.3, 0.6), // -34
  locustLand: oneTake("leapLand-1", 0.2, 0.2),
  locustSpit: oneTake("locustSpit-1", 0.23, 0.2), // -38
  locustLeave: oneTake("hopperLeap-1", 0.24, 0.2),
  // Many locusts die one after the other: quiet and short.
  deathLocust: oneTake("deathLocust-1", 0.16, 0.07), // -40
  clickAim: oneTake("beetleWarn-1", 0.24, 0.4),
  clickDive: oneTake("clickDive-1", 0.23, 0.3), // -36
  clickCrash: oneTake("clickCrash-1", 0.26, 0.15), // -39
  clickTopple: oneTake("louseClack-1", 0.56, 0.15),
  clickBack: oneTake("roachUpended-1", 0.26, 0.2),
  clickTick: oneTake("clickTick-1", 0.35, 0.08), // -36
  // The loudest sound of the kind: the player hears it without a look at the beetle.
  clickSnap: oneTake("clickSnap-1", 1.06, 0.12), // -26
  deathClickbeetle: oneTake("deathClickbeetle-1", 0.44, 0.2), // -33
  // The guests of the cave (chapter 8): takes of other sounds, until the ones of `sound-library/ch8-crawlers.tsv` are there.
  springtailCrouch: oneTake("hopperCrouch-1", 0.16, 0.3),
  springtailFlip: oneTake("springtailFlip-1", 0.17, 0.07),
  springtailLand: oneTake("kernelOut-1", 0.13, 0.09),
  springtailBump: oneTake("kernelJump-1", 0.1, 0.1),
  deathSpringtail: oneTake("deathSpringtail-1", 0.23, 0.07),
  cavecricketFound: oneTake("cavecricketFound-1", 0.24, 0.3),
  cavecricketCrouch: oneTake("hopperCrouch-1", 0.24, 0.3),
  cavecricketLeap: oneTake("cavecricketLeap-1", 0.53, 0.15),
  cavecricketLand: oneTake("leapLand-1", 0.34, 0.15),
  deathCavecricket: oneTake("deathCavecricket-1", 0.35, 0.2),
  trapdoorDig: oneTake("gnatCrumbs-1", 0.18, 0.4),
  trapdoorTrip: oneTake("spiderThreat-2", 0.3, 0.3),
  trapdoorTremble: oneTake("trapdoorTremble-1", 0.4, 0.25),
  trapdoorOpen: oneTake("trapdoorOpen-1", 0.34, 0.2),
  trapdoorSnap: oneTake("earwigSnap-2", 0.35, 0.2),
  trapdoorShoot: oneTake("locustSpit-1", 0.24, 0.1),
  trapdoorClose: oneTake("louseTick-1", 0.4, 0.2),
  deathTrapdoor: oneTake("deathTrapdoor-1", 0.29, 0.2),
  // The two spiders and the hanging cocoons of the cave (chapter 8): takes of other sounds, until the takes of
  // `sound-library/ch8-spinners.tsv` are there.
  whipTouch: oneTake("spiderScuttle-3", 0.13, 0.5),
  whipCoil: oneTake("whipCoil-1", 0.4, 0.3),
  whipCrack: oneTake("whipCrack-1", 0.52, 0.2),
  glueSwell: oneTake("glueSwell-1", 0.24, 0.4),
  glueSpit: oneTake("glueSpit-1", 0.3, 0.2),
  glueCut: oneTake("webHit-1", 0.22, 0.08),
  glueDry: oneTake("leafTorn-3", 0.16, 0.3),
  cocoonHit: oneTake("webBounce-1", 0.22, 0.09),
  cocoonTear: oneTake("cocoonTear-1", 0.28, 0.2),
  cocoonThanks: oneTake("cocoonThanks-1", 0.13, 0.2),
  cocoonBrood: oneTake("spiderScuttle-3", 0.28, 0.3),
  cocoonLarva: oneTake("leafHatch-1", 0.3, 0.3),
  fireflyBurst: oneTake("fireflyBurst-1", 0.41, 0.15),
  deathWhipspider: oneTake("deathWhipspider-1", 0.29, 0.2),
  deathSpitter: oneTake("cellarSpiderDeath-1", 0.28, 0.15),
  // The autumn garden (chapter 9): takes of other sounds, until the ones of `sound-library/ch9-husks.tsv` are there.
  ivyballBounce: oneTake("ivyballBounce-1", 0.26, 0.15),
  ivyballPeel: oneTake("midgeCaught-1", 0.13, 0.14),
  ivyballBurst: oneTake("ivyballBurst-1", 0.3, 0.4),
  ivybeeShoot: oneTake("locustSpit-1", 0.13, 0.1),
  deathIvybee: oneTake("deathIvybee-1", 0.19, 0.07),
  craneflyLeg: oneTake("craneflyLeg-1", 0.22, 0.08),
  craneflySpread: oneTake("hoverWarn-1", 0.2, 0.3),
  craneflyShake: oneTake("locustSpit-1", 0.2, 0.15),
  craneflyDart: oneTake("mosquitoDive-1", 0.19, 0.3),
  craneflyKick: oneTake("gnatCrumbs-1", 0.12, 0.2),
  deathCranefly: oneTake("deathCranefly-1", 0.23, 0.12),
  huskHit: oneTake("leafHit-1", 0.17, 0.08),
  huskCrack: oneTake("ironCrack-1", 0.26, 0.1),
  huskOpen: oneTake("huskOpen-1", 0.61, 0.15),
  chestnutMan: oneTake("chestnutMan-1", 0.41, 0.5),
  chestnutKnock: oneTake("chestnutKnock-1", 0.42, 0.06),
  chestnutBounce: oneTake("louseTick-1", 0.24, 0.09),
  chestnutPush: oneTake("pinwheelPush-1", 0.24, 0.08),
  chestnutOut: oneTake("baleRoll-1", 0.16, 0.3),
  // The guests of the autumn garden play existing takes. The wishes for new ones: `sound-library/ch9-fliers.tsv`.
  admiralPuff: oneTake("flylordSlurp-1", 0.13, 0.2),
  admiralHiccup: oneTake("admiralHiccup-1", 0.22, 0.12),
  admiralWhizz: oneTake("admiralWhizz-1", 0.3, 0.15),
  admiralBump: oneTake("rollerBowled-1", 0.2, 0.2),
  deathAdmiral: oneTake("deathAdmiral-1", 0.26, 0.2),
  weevilLand: oneTake("kernelOut-1", 0.14, 0.12),
  weevilBore: oneTake("gnatCrumbs-1", 0.24, 0.2),
  weevilSpin: oneTake("weevilSpin-1", 0.2, 0.25),
  weevilStuck: oneTake("bootSqueak-1", 0.22, 0.25),
  weevilFree: oneTake("weevilFree-1", 0.25, 0.15),
  weevilacornAim: oneTake("nutClink-1", 0.24, 0.25),
  weevilacornRoll: oneTake("weevilacornRoll-1", 0.25, 0.2),
  weevilacornBounce: oneTake("ballKnock-1", 0.24, 0.12),
  weevilacornHit: oneTake("nutClink-1", 0.12, 0.07),
  weevilacornBowl: oneTake("rollerBowled-1", 0.36, 0.15),
  weevilacornBreak: oneTake("acornBreak-1", 0.42, 0.2),
  deathAcornweevil: oneTake("deathShell-1", 0.3, 0.2),
  icestarNew: oneTake("silverGlint-1", 0.08, 0.15),
  icestarWarn: oneTake("jetCrack-1", 0.1, 0.2),
  icestarBurst: oneTake("icestarBurst-1", 0.22, 0.1),
  icestarBreak: oneTake("capsule-1", 0.22, 0.06),
  wintermothCall: oneTake("glowwormCall-2", 0.18, 0.4),
  wintermothPair: oneTake("wintermothPair-1", 0.2, 0.3),
  deathWintermoth: oneTake("deathMoth-1", 0.26, 0.2),
  // The chestnut rain (chapter 9): old takes for now. The new ones are in `sound-library/ch9-hazards.tsv`.
  chestnutHusk: oneTake("chestnutHusk-1", 0.49, 0.12),
  chestnutGiantCrack: oneTake("chestnutGiantCrack-1", 0.52, 0.8),
  // The kite (chapter 9): old takes for now. The new ones are in `sound-library/ch9-hazards.tsv`.
  kitePush: oneTake("kitePush-1", 0.53, 0.06),
  kiteWhip: oneTake("kiteWhip-1", 0.46, 0.2),
  // The first frost (chapter 9): old takes for now. The new ones are in `sound-library/ch9-hazards.tsv`.
  iceBreak: oneTake("iceBreak-1", 0.46, 0.16),
  iceShatter: oneTake("iceShatter-1", 0.58, 0.07),
  lanternBurst: oneTake("lanternBurst-1", 0.54, 0.3),
} satisfies Record<SoundName, Candidates>;

/**
 * The candidate of each sound that plays at the start, if it is not A. For the takes, the choice is the take with the
 * most tone and the least noise (the lowest spectral flatness): the player liked such sounds most.
 */
export const DEFAULT_CANDIDATES: Partial<Record<SoundName, Candidate>> = {
  // The drone of the beetles: B hums at 83 Hz, as a big beetle (43 to 90 Hz); A at 133 Hz is too high.
  beetleDrone: "b",
  bossDying: "b",
  enemySpit: "b",
  sevenWings: "b",
  fluffHit: "c",
  launch: "c",
  sevenDied: "c",
  armorBroke: "b",
  silkTorn: "b",
  mortarShot: "b",
  mortarBurst: "c",
  stinkCloud: "b",
  waspHatched: "c",
  glowwormCall: "b",
  fireflyVolley: "c",
  webTorn: "c",
  webMended: "b",
  leafTorn: "c",
  silkBurst: "c",
};

/** True if all files of the sound are in `src/sounds/`. */
function hasFiles(sound: Sound): boolean {
  return sound.layers.every(
    (layer) =>
      layer.kind !== "clip" ||
      (layer.data !== NO_FILE && (layer.alternatives ?? []).every(({ data }) => data !== NO_FILE)),
  );
}

/**
 * The candidates of a sound that the game can play: those with all their files in `src/sounds/`. The chosen candidate
 * (`DEFAULT_CANDIDATES`, else A) must be one of them. When A has no files, the chosen one takes its place.
 */
function playable(name: SoundName, candidates: Candidates): Candidates {
  const chosen = DEFAULT_CANDIDATES[name] ?? "a";
  const sound = candidates[chosen];
  if (sound === undefined || !hasFiles(sound)) {
    throw new Error(`A file of the sound "${name}" (candidate ${chosen}) is not in src/sounds/.`);
  }
  const first = hasFiles(candidates.a);
  const result: Candidates = { a: first ? candidates.a : sound };
  for (const key of LATER_CANDIDATES) {
    const later = candidates[key];
    if (later !== undefined && hasFiles(later) && (first || key !== chosen)) result[key] = later;
  }
  return result;
}

/** The sounds that the game can play, with their candidates (`playable()`). */
export const SOUNDS: Record<SoundName, Candidates> = { ...CATALOG };
for (const name of SOUND_NAMES) SOUNDS[name] = playable(name, CATALOG[name]);

/** A candidate of a sound. Without this candidate, the sound has only A. */
export function soundOf(name: SoundName, candidate: Candidate): Sound {
  const candidates: Candidates = SOUNDS[name];
  return candidates[candidate] ?? candidates.a;
}

/** The candidates that a sound has, in the order A to D. */
export function candidatesOf(name: SoundName): Candidate[] {
  const candidates: Candidates = SOUNDS[name];
  return CANDIDATES.filter((candidate) => candidates[candidate] !== undefined);
}

/** True if the candidate is a recording, false if it is a sound from code. */
export function isRecording(name: SoundName, candidate: Candidate): boolean {
  return soundOf(name, candidate).layers.some((layer) => layer.kind === "clip");
}
