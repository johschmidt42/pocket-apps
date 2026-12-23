import type { LumpSize } from "../content/coal.ts";
import type { Trick } from "../content/campaign.ts";
import type { DropKind } from "../content/drops.ts";
import type { KernelSize } from "../content/popcorn.ts";
import type { PearlGiftName, Plant } from "../content/pearl.ts";
import type { EnemyKindName } from "../content/enemies.ts";
import type { SoundName } from "../content/sounds.ts";
import { isBossKind } from "../sim/boss.ts";
import { BOSS_CHOICES, type BossChoice } from "../content/waves.ts";
import { isOneOf } from "@pocket-apps/core/one-of";
import type { SimEvent } from "../sim/events.ts";

/** The sound of each event of the game. Hits and deaths choose another sound by the kind of the enemy. */
const EVENT_SOUNDS: Record<SimEvent["type"], SoundName> = {
  "seed-shot": "spit",
  // The bass of the strong shots, on top of the shot.
  "power-shot": "powerThump",
  "fluff-blown": "fluff",
  "fluff-hit": "fluffHit",
  "drum-empty": "empty",
  "tank-empty": "empty",
  "clock-empty": "empty",
  "special-empty": "empty",
  "lens-hot": "lensHot",
  "special-fired": "launch",
  "rocket-burst": "blast",
  blast: "caterpillarBurst",
  "silk-burst": "silkBurst",
  // Each snowberry pops. The pops of one handful come nearly at the same moment: they give one sound or two.
  "berries-burst": "berryPop",
  // The big pod of the touch-me-not opens, and its ripe pods burst one after the other.
  "balsam-burst": "balsamOpen",
  "pod-burst": "podBurst",
  // The champagne cork: its pop (`soundFor()`), its bounces and its foam.
  "cork-bounce": "corkBounce",
  "cork-burst": "corkFoam",
  // The bark doll lands with a knock, and at the end of its time it bursts.
  "doll-burst": "ballKnock",
  "doll-broken": "blast",
  // PROTOTYPE: the whirl spring lets go with the snap of a mousetrap; the vortex opens and blows out with the sound of a burrow.
  "spring-burst": "trapSnap",
  "vortex-burst": "burrowBurst",
  "vortex-closed": "burrowBurst",
  // The features of the last step (2026-12-22): the vortex bursts in its eye, the doll throws a shot back, the whirl
  // spring sweeps a shot away, and a hit runs through the silk of the linked cocoons.
  "vortex-imploded": "blast",
  "doll-threw": "whirlPing",
  "shot-swept": "fluff",
  "silk-shared": "caddisThread",
  // A stone comes back from the edge of the field (the rubber ring).
  "rubber-bounce": "rubberBounce",
  // A talisman worked (the twin cherries, the royal jelly, the clover): a silver glint.
  "talisman-worked": "silverGlint",
  "loot-collected": "pollen",
  // Each drop has its own sound (`DROP_SOUNDS` in `soundFor()`): this entry is only for the list.
  "drop-caught": "dropRush",
  "boost-ended": "boostEnd",
  "acorn-broken": "acornBreak",
  // The talismans of chapter 3: the winged seed strikes, and the nettle stings back.
  "maple-strike": "mapleStrike",
  "companion-shot": "fireflyShot",
  "nettle-burst": "nettleBurst",
  // The talismans of chapter 4: a pearl flies, the bubble of the diving bell bursts.
  "airbell-burst": "airbellBurst",
  "player-hit": "sevenHit",
  "player-died": "sevenDied",
  "enemy-hit": "hit",
  "armor-hit": "armorHit",
  "armor-broke": "armorBroke",
  "enemy-died": "enemyDied",
  "silk-torn": "silkTorn",
  "enemy-spit": "enemySpit",
  "enemy-dive": "enemyDive",
  // The hover fly: a fast whir, a thin tick as it blinks, its string of drops.
  "hover-dart": "hoverDart",
  "hover-warn": "hoverWarn",
  "hover-string": "hoverString",
  "carriers-down": "carriersDown",
  "acid-drip": "acidDrip",
  "frass-drop": "frassDrop",
  // The weight of the big caterpillar bends its twig in its entrance: the twig creaks.
  "boss-land": "bossSwing",
  // A clod of the crumbling roof lands: a crumb. A big clod has its own sound (see `soundFor`).
  "clod-impact": "caveinCrumb",
  // Earth falls off as the queen comes up out of her tunnel.
  "queen-emerge": "caveinCrumb",
  // Her carriers take off with a swoosh of wings.
  "queen-takeoff": "enemyDive",
  "roof-crack": "roofCrack",
  "leaf-cut": "leafCut",
  "jaw-open": "jawOpen",
  "jaw-dash": "jawDash",
  "jaw-snap": "jawSnap",
  bombard: "bombard",
  "mortar-shot": "mortarShot",
  "mortar-burst": "mortarBurst",
  "stink-bomb": "stinkBomb",
  "stink-cloud": "stinkCloud",
  "wasp-hatched": "waspHatched",
  "glowworm-call": "glowwormCall",
  "firefly-volley": "fireflyVolley",
  // Each boss has its own cry (`BOSS_ROARS`, `BOSS_RAGES`): these entries are only for the list.
  "boss-roar": "caterpillarRoar",
  "boss-rage": "caterpillarRage",
  "caterpillar-drum": "caterpillarDrum",
  "queen-command": "queenCommand",
  "court-drum": "courtDrum",
  "web-hit": "webHit",
  "web-bounce": "webBounce",
  "web-torn": "webTorn",
  "web-mended": "webMended",
  "leaf-hit": "leafHit",
  "leaf-torn": "leafTorn",
  "wave-done": "waveDone",
  "flower-reached": "flowerGlow",
  "lesson-step": "lessonStep",
  "wave-cleared": "waveCleared",
  lightning: "thunder",
  // The scene of the workshop: a light "pling" when Seven sees the mechanic, a soft tap when he lands.
  "seven-surprised": "flowerGlow",
  "seven-landed": "leafHit",
  // His trick before he lands: each trick has its own whoosh (see `TRICK_SOUNDS`).
  "seven-trick": "trickFlip",
  // A perfect swarm of the nuptial flight: a golden pop, as the confetti of the jar of pollen.
  "swarm-perfect": "confettiPop",
  "honey-laid": "honeyDrop",
  // The flood: the wall cracks, and a jet of water shoots out of it.
  "jet-crack": "jetCrack",
  "jet-burst": "jetBurst",
  // The puffballs: a gust comes, and a shot one bursts into a cloud of spores.
  gust: "windGust",
  "puff-burst": "deathPuffball",
  // The eggs of the ladybugs: the alarm, the catch, the way home, the loss, and the pollen at the end.
  "egg-stolen": "eggStolen",
  "egg-caught": "pollen",
  "egg-home": "eggHome",
  "egg-lost": "eggLost",
  "egg-open": "eggHome",
  // The ball rollers: a stone pushes a ball, two balls knock, a ball runs over a beetle, a strike.
  "ball-push": "ballPush",
  "ball-knock": "ballKnock",
  bowled: "rollerBowled",
  strike: "confettiPop",
  // The flies of the picnic : the jump of a house fly, the shapes of the fruit flies, the eggs.
  "fly-jump": "houseflyJump",
  "swarm-form": "swarmForm",
  "swarm-warn": "swarmWarn",
  "swarm-strike": "swarmStrike",
  "egg-drop": "eggDrop",
  "egg-burst": "eggBurst",
  // The bottle run: a stone clinks on thick glass, a thing breaks,
  // falls over, a cork pops, and the wasps of the chase.
  "bottle-clink": "bottleClink",
  "bottle-break": "glassBreak",
  "bottle-knock": "bottleKnock",
  "bottle-pop": "corkPop",
  "chasers-come": "chasersCome",
  "chaser-buzz": "chaserBuzz",
  "chaser-dash": "chaserDash",
  "chaser-crash": "chaserCrash",
  // The fly swatter: the mark, the slam, the sweep from the side, the crack of its handle, and a squashed fly.
  "swat-mark": "swatMark",
  "swat-slam": "swatSlam",
  "swat-sweep": "swatSweep",
  "swat-broken": "swatBroken",
  "fly-squashed": "flySquashed",
  // The surface of the pond: something dives or comes up, or steps on it.
  "water-splash": "raindropSplash",
  "drop-falling": "dropFalling",
  "water-ring": "raindropSplash",
  // The lamps of the cellar: the light flares up with a soft call of light.
  "lamp-flare": "lampFlare",
  // The hunters under the pond.
  "beetle-bubbles": "beetleBubbles",
  "beetle-leap": "beetleLeap",
  "beetle-gasp": "beetleGasp",
  "scorpion-found": "scorpionFound",
  "scorpion-raise": "scorpionRaise",
  "scorpion-strike": "scorpionStrike",
  "drift-leaf-torn": "driftLeafTorn",
  // The swimmers of the pond: a whirl that winds up, its throw, the dive of many
  // beetles, the knock of a water strider, a spout.
  "whirligig-spin": "whirligigSpin",
  "whirligig-throw": "whirligigThrow",
  "whirligig-dive": "whirligigDive",
  "strider-tap": "striderTap",
  spout: "spout",
  // The cellar spider whirls, a stone flies off with a ping, its loops and its rope.
  "whirl-start": "cellarSpiderWhirl",
  "whirl-ping": "whirlPing",
  "loop-throw": "lassoThrow",
  "loop-land": "lassoLand",
  "loop-shut": "lassoShut",
  "rope-slap": "ropeSlap",
  "rope-torn": "ropeTorn",
  // The millipede rolls up, sprays and falls apart.
  "millipede-roll": "millipedeRoll",
  "millipede-spray": "millipedeSpray",
  "millipede-falls": "millipedeFalls",
  // The dancers of the pond.
  "damselfly-dodge": "damselflyDodge",
  "mayfly-moult": "mayflyMoult",
  "skin-tear": "skinTear",
  // The runners of the cellar. A clash of two woodlice has a tone for its number in the chain (see `soundFor()`).
  "woodlouse-curl": "louseCurl",
  "woodlouse-push": "lousePush",
  "woodlouse-clack": "louseClack",
  "woodlouse-tick": "louseTick",
  "woodlouse-open": "louseOpen",
  "cockroach-squeeze": "roachSqueeze",
  "cockroach-panic": "roachPanic",
  "cockroach-rush": "roachRush",
  "cockroach-headless": "roachPop",
  "cockroach-bump": "roachBump",
  "mayfly-gather": "mayflyGather",
  "mayfly-ring": "mayflyRing",
  // The meal moths: a flare draws many, a flock winds up, its line flies off.
  // The pests of the greenhouse: the columns and the dives of the fungus gnats, the clouds of the whiteflies, the leaps and
  // the foam of the froghoppers.
  "gnat-column": "gnatColumn",
  "gnat-crumbs": "gnatCrumbs",
  "gnat-rise": "gnatRise",
  "gnat-dive": "gnatDive",
  "whitefly-split": "whiteflySplit",
  "whitefly-join": "whiteflyJoin",
  "whitefly-sink": "whiteflySink",
  "honeydew-drop": "honeydewDrop",
  "hopper-crouch": "hopperCrouch",
  "hopper-leap": "hopperLeap",
  "hopper-land": "hopperLand",
  "hopper-spit": "hopperSpit",
  "foam-puff": "foamPuff",
  "foam-catch": "foamCatch",
  "foam-burst": "foamBurst",
  // The hunters of the sunflower field: the crab spiders and their petals, the robber flies, the songs of the cicadas.
  "crabspider-rear": "crabRear",
  "crabspider-leap": "crabLeap",
  "crabspider-snap": "crabSnap",
  "crabspider-exposed": "crabExposed",
  "petal-hit": "petalHit",
  "petal-curl": "petalCurl",
  "robberfly-aim": "robberAim",
  "robberfly-lock": "robberLock",
  "robberfly-strike": "robberStrike",
  "robberfly-turn": "robberTurn",
  "cicada-swell": "cicadaSwell",
  "cicada-sing": "cicadaSing",
  "cicada-hush": "cicadaHush",
  "cicada-flee": "cicadaFlee",
  "moth-lure": "mothLure",
  "moth-gather": "mothGather",
  "moth-line": "mothLine",
  // The silverfish: the glitter in a lane, the rush, the flight from a light, the scales that fly.
  "silverfish-glint": "silverGlint",
  "silverfish-rush": "silverRush",
  "silverfish-flee": "silverFlee",
  "silverfish-scales": "silverScales",
  // The popcorn: the pan rattles, a kernel jumps, splits and pops, a long chain, a burnt muffin, a kernel goes out on
  // the cloth, a saved muffin. A big and a giant kernel have a deeper burst (see `soundFor`).
  "pan-rattle": "panRattle",
  "kernel-jump": "kernelJump",
  "kernel-split": "kernelSplit",
  "kernel-pop": "kernelPop",
  "big-chain": "bigChain",
  "muffin-burnt": "muffinBurnt",
  "kernel-out": "kernelOut",
  "muffin-saved": "muffinSaved",
  // The coal chute: it rattles, a lump comes down, breaks (see `soundFor`), bounces, and a stone clinks on the anthracite.
  // The block cracks, a briquette bursts, the boot squeaks, and a fossil gets free and wakes.
  "chute-rattle": "coalChute",
  "lump-tip": "coalTip",
  "lump-break": "coalBreak",
  "lump-bounce": "coalBounce",
  "lump-push": "coalClink",
  "block-crack": "coalCrack",
  "briquette-burst": "briquetteBurst",
  "boot-squeak": "bootSqueak",
  "fossil-free": "fossilFree",
  "fossil-wake": "fossilWake",
  "load-done": "cleanFloor",
  // The frog of the pond.
  "frog-come": "frogCome",
  "frog-dive": "frogDive",
  "frog-open": "frogOpen",
  "frog-close": "frogClose",
  "frog-spot": "frogSpot",
  "frog-tongue": "frogTongue",
  "frog-gulp": "frogGulp",
  "frog-croak": "frogCroak",
  "frog-dazed": "frogDazed",
  "frog-ouch": "frogOuch",
  "midge-caught": "midgeCaught",
  "midges-fly": "midgesFly",
  "nut-clink": "nutClink",
  // The thunderstorm: the hum of the cattails, the crack of the lightning, the gust.
  "cattails-rise": "cattailsRise",
  "cattail-glow": "cattailGlow",
  "storm-strike": "stormStrike",
  "cleg-zapped": "clegZapped",
  "storm-gust": "stormGust",
  // The mousetraps: a trap lands, snaps, wakes up and hops, a great chain, the baits, the crickets. The paw of the mouse and
  // the giant trap still play sounds of other things.
  "trap-lands": "trapLands",
  "trap-snap": "trapSnap",
  "trap-chain": "pearlTone1",
  "trap-great": "trapFull",
  "trap-clicks": "lidTurns",
  "trap-push": "jarClink",
  "traps-wake": "trapsWake",
  "trap-hops": "trapHops",
  "lid-turns": "lidTurns",
  "bait-breaks": "baitBreaks",
  "jar-clink": "jarClink",
  "cricket-chirp": "cricketChirp",
  "cricket-nibbles": "cricketNibbles",
  "cricket-caught": "cricketCaught",
  "paw-mark": "pawSniff",
  "paw-slam": "pawSlam",
  "paw-caught": "giantSnap",
  "mouse-squeaks": "mouseSqueak",
  "giant-lands": "giantLands",
  // The candles: a flame comes and goes, the moths squeak, the drafts, the drops of water, the great gust, the dark.
  "candle-lit": "candleLit",
  "candle-out": "candleOut",
  "candle-chime": "candleChime",
  "candle-blaze": "candleBlaze",
  "moths-squeak": "hawkmothSqueak",
  "draft-warn": "draftWarn",
  "draft-blows": "draftBlows",
  "vault-drip": "vaultDrip",
  "vault-drop-hit": "vaultDropHit",
  "vault-spray": "vaultSpray",
  "vault-splash": "vaultSplash",
  "great-gust": "greatGust",
  "dark-comes": "darkComes",
  "dark-bites": "darkBites",
  // The Venus flytraps and "Feeding Time".
  "flytrap-snap": "flytrapSnap",
  "flytrap-ready": "flytrapReady",
  "flytrap-bounce": "flytrapBounce",
  "flytrap-warn": "flytrapWarn",
  "feeding-swarm": "feedingSwarm",
  "feeding-goal": "feedingGoal",
  // The poison of the gardener: the nozzle warns and sprays, a pest dies in the poison, and the last one is gone.
  "sprayer-warn": "sprayerWarn",
  "sprayer-puff": "sprayerPuff",
  "pest-poisoned": "pestPoisoned",
  "pests-gone": "pestsGone",
  // The midday heat: the drops on the roof, their spots of light, and Seven or an enemy in a burning spot.
  "roof-drop-forms": "roofDropForm",
  "roof-drop-hit": "vaultDropHit",
  "roof-drop-burst": "roofDropBurst",
  "spot-hot": "spotHot",
  "spot-burns": "spotBurn",
  "sun-burns": "lensHot",
  "seven-smokes": "sevenScorch",
  "sun-covered": "sunCovered",
  // The ripe sunflower heads: a stone shakes one, its seeds fly and hit, and new seeds are ripe.
  "seedhead-shake": "seedheadShake",
  "seedhead-throw": "seedheadThrow",
  "seedhead-ripe": "seedheadRipe",
  "seedhead-hit": "nutClink",
  // The pinwheel: its push, its clacks, its hits, its gusts, the wind, its goal and its end.
  "pinwheel-push": "pinwheelPush",
  "pinwheel-clack": "pinwheelClack",
  "pinwheel-mow": "pinwheelMow",
  "pinwheel-gust": "pinwheelGust",
  "pinwheel-wind-warn": "draftWarn",
  "pinwheel-wind": "draftBlows",
  "pinwheel-goal": "feedingGoal",
  "pinwheel-lifts": "pinwheelLift",
  // The harvester: the machine and its reel, the clods, the thrown heads, its parts, its fuses and its end.
  "harvester-rumbles": "harvesterRumble",
  "harvester-comes": "harvesterRumble",
  "harvester-hoots": "harvesterHorn",
  "harvester-jams": "harvesterJam",
  "harvester-breaks": "harvesterBreak",
  "harvester-clinks": "coalClink",
  "harvester-clod-hit": "coalBounce",
  "harvester-clod-breaks": "coalBreakBig",
  "harvester-head-warns": "flytrapWarn",
  "harvester-tosses": "seedToss",
  "harvester-head-bursts": "seedCrack",
  "harvester-takes": "flytrapSnap",
  "harvester-wiper-warns": "ironTurn",
  "harvester-wipes": "harvesterWipe",
  "harvester-squirts": "harvestmanSquirt",
  "harvester-pipe-rattles": "ironShake",
  "harvester-pours": "stormGust",
  "harvester-pipe-coughs": "sprayerWarn",
  "harvester-blows": "harvesterBlow",
  "harvester-disc-warns": "ironTurn",
  "harvester-spreads": "louseWind",
  "harvester-bolt-pops": "coalClink",
  "harvester-fuse-hit": "coalClink",
  "harvester-fuse-blows": "harvesterFuse",
  "harvester-coughs": "harvesterStop",
  "harvester-stands": "harvesterStop",
  "harvester-rains": "seedToss",
  "harvester-dust": "roofCrack",
  // The rolling bales of straw.
  "bale-gust": "baleGust",
  "bale-rolls": "baleRoll",
  "bale-hit": "baleHit",
  "bale-knock": "baleKnock",
  "bale-burst": "baleBurst",
  "bale-flattened": "baleFlat",
  "bales-calm": "balesCalm",
  "seed-crack": "seedCrack",
  "seed-toss": "seedToss",
  "seed-slam": "seedSlam",
  "boss-leap": "bossLeap",
  "leap-land": "leapLand",
  "seed-bounce": "seedBounce",
  // The prototypes of the giant leafcutter and the bullet ant (2026-12-10) have their own sounds.
  "blade-throw": "bladeThrow",
  "whirl-spin": "whirlStart",
  "whirl-burst": "whirlBurst",
  "ring-catch": "ringCatch",
  "burrow-burst": "burrowBurst",
  "bullet-sprint": "bulletDash",
  "bullet-brake": "bulletReturn",
  "venom-shot": "venomSpit",
  // The stag beetle: his quiet moments have sounds of other enemies.
  "stag-open": "jawOpen",
  "stag-snap": "stagSnap",
  "stag-stuck": "stagStuck",
  "stag-toss": "stagToss",
  "stag-stamp": "stagStamp",
  "stag-sap": "honeyDrop",
  "stag-wings": "cutterEmerge",
  "stag-charge": "beetleRam",
  "stag-land": "leapLand",
  "stag-plate": "plateBreak",
  // The wasp queen: each moment of her duel has its sound.
  "wasp-queen-cut": "waspQueenCut",
  "wasp-queen-emerge": "waspQueenEmerge",
  "wasp-queen-salute": "waspQueenSalute",
  "wasp-queen-guard": "waspQueenGuard",
  "wasp-queen-lunge": "waspQueenLunge",
  "wasp-queen-feint": "waspQueenFeint",
  "wasp-queen-volley": "waspQueenVolley",
  "wasp-queen-parry": "waspQueenParry",
  "wasp-queen-riposte": "waspQueenRiposte",
  "wasp-queen-call": "waspQueenCall",
  "wasp-queen-build": "waspQueenBuild",
  "wasp-queen-cell": "waspQueenCell",
  "wasp-queen-thrust": "waspGuardThrust",
  // The giant mosquito: nearly all of her moments have their own sound.
  "giant-mosquito-image": "giantMosquitoImage",
  "giant-mosquito-descend": "giantMosquitoDescend",
  "giant-mosquito-aim": "giantMosquitoAim",
  // A stitch of her seams is softer (see `soundFor`).
  "giant-mosquito-stab": "giantMosquitoStab",
  "giant-mosquito-stuck": "giantMosquitoStuck",
  "giant-mosquito-free": "giantMosquitoFree",
  "giant-mosquito-open": "giantMosquitoOpen",
  "giant-mosquito-needles": "giantMosquitoNeedles",
  "giant-mosquito-glide": "giantMosquitoGlide",
  "giant-mosquito-raft": "giantMosquitoRaft",
  "giant-mosquito-hatch": "giantMosquitoHatch",
  "giant-mosquito-fly": "giantMosquitoFly",
  "giant-mosquito-dart": "mosquitoDive",
  "giant-mosquito-raise": "giantMosquitoRaise",
  "giant-mosquito-slap": "giantMosquitoSlap",
  "giant-mosquito-breathe": "giantMosquitoBreathe",
  // A high tone has its own sound (see `soundFor`).
  "giant-mosquito-tone": "giantMosquitoToneLow",
  "giant-mosquito-mist": "giantMosquitoMist",
  "giant-mosquito-swap": "giantMosquitoSwap",
  "giant-mosquito-found": "giantMosquitoFound",
  "giant-mosquito-drink": "giantMosquitoGlide",
  "giant-mosquito-sip": "giantMosquitoSip",
  "giant-mosquito-spill": "giantMosquitoSpill",
  "giant-mosquito-thread": "giantMosquitoThread",
  "giant-mosquito-tired": "giantMosquitoTired",
  // The giant centipede: some smaller sounds are of other bosses.
  "centipede-uncurl": "centipedeHeap",
  "centipede-run": "centipedeRun",
  "centipede-spit": "venomSpit",
  "centipede-bite": "centipedeBite",
  "centipede-dig": "cutterEmerge",
  "centipede-lurk": "laneWarn",
  "centipede-burst": "centipedeBurst",
  "centipede-spine": "leafHit",
  "centipede-break": "plateBreak",
  // The guests of the picnic.
  "harlequin-shot": "harlequinShot",
  "harlequin-command": "harlequinCommand",
  "cuckoo-fan": "cuckooFan",
  "cuckoo-curl": "cuckooCurl",
  "cuckoo-clink": "cuckooClink",
  "cuckoo-bounce": "cuckooBounce",
  "cuckoo-strike": "cuckooStrike",
  "cuckoo-open": "cuckooOpen",
  // The harvestman.
  "harvestman-wake": "harvestmanWake",
  "harvestman-step": "harvestmanStep",
  "harvestman-stamp": "harvestmanStamp",
  "harvestman-sweep": "harvestmanSweep",
  "harvestman-plunge": "harvestmanPlunge",
  "harvestman-squirt": "harvestmanSquirt",
  "harvestman-break": "harvestmanBreak",
  "harvestman-twitch": "harvestmanTwitch",
  // The Deathwatch: its knocks, its barrel, its clock and its pendulum.
  "deathwatch-knock": "deathwatchKnock",
  "deathwatch-answer": "deathwatchAnswer",
  "deathwatch-out": "deathwatchOut",
  "deathwatch-spit": "deathwatchSpit",
  "deathwatch-stave": "deathwatchStave",
  "deathwatch-cork": "deathwatchCork",
  "deathwatch-bounce": "deathwatchCorkBounce",
  "deathwatch-spout": "deathwatchSpout",
  "deathwatch-burst": "deathwatchBurst",
  "deathwatch-thud": "deathwatchThud",
  "deathwatch-tick": "deathwatchTick",
  "deathwatch-strike": "deathwatchStrike",
  "deathwatch-tear": "deathwatchTear",
  "deathwatch-ram": "deathwatchRam",
  "deathwatch-crash": "deathwatchCrash",
  "deathwatch-swing": "deathwatchSwing",
  "deathwatch-chime": "deathwatchChime",
  "deathwatch-dead": "deathwatchFall",
  "deathwatch-twitch": "deathwatchTwitch",
  "deathwatch-wake": "deathwatchWake",
  "leaf-gust": "leafGust",
  "leaf-found": "leafFound",
  "leaf-rustle": "leafRustle",
  "leaf-throw": "leafThrow",
  "leaf-egg": "leafEgg",
  "leaf-egg-land": "leafEggLand",
  "leaf-hatch": "leafHatch",
  "leaf-lift": "leafLift",
  "leaf-land": "leafLand",
  // The Master Builder: each of its moments has its own sound.
  "caddis-peek": "caddisPeek",
  "caddis-clack": "caddisClack",
  "caddis-off": "caddisOff",
  "caddis-twist": "caddisTwist",
  "caddis-thread": "caddisThread",
  "caddis-throw": "caddisThrow",
  "caddis-skip": "caddisSkip",
  "caddis-roll": "caddisRoll",
  "caddis-knock": "caddisKnock",
  "caddis-net": "caddisNet",
  "caddis-disc": "caddisDisc",
  "caddis-marble": "caddisMarble",
  "caddis-bounce": "caddisBounce",
  "caddis-wreck": "caddisWreck",
  "caddis-sweep": "caddisSweep",
  "caddis-burst": "caddisBurst",
  "caddis-dart": "caddisDart",
  "caddis-kick": "caddisKick",
  "caddis-hat": "caddisHat",
  "caddis-plonk": "caddisPlonk",
  "caddis-whirl": "caddisWhirl",
  // The Cockroach King and the lamp with the switch in his hall.
  "lamp-switch": "roachLightOn",
  "roachking-wake": "roachKingWake",
  "roachking-lift": "roachWhipLift",
  "roachking-whip": "roachWhip",
  "roachking-tangle": "roachKnot",
  "roachking-throw": "roachThrow",
  "roachking-bonk": "roachBonk",
  "roachking-hop": "roachPotatoHop",
  "roachking-splat": "roachPotatoSplat",
  "roachking-command": "roachKingCommand",
  "roachking-squad": "roachSquad",
  "roachking-stamp": "roachStamp",
  "roachking-hiss": "roachHiss",
  "roachking-steam": "roachSteam",
  "roachking-cower": "roachCower",
  "roachking-plop": "roachPlop",
  "roachking-join": "roachJoin",
  "roachking-stilt": "roachStilt",
  "roachking-order": "roachOrder",
  "roachking-confused": "roachConfused",
  "roachking-curse": "roachCurse",
  "roachking-charge": "roachCharge",
  "roachking-bounce": "roachBounce",
  "roachking-boiler": "roachBoiler",
  "roachking-spread": "roachSpread",
  "roachking-crash": "roachCrash",
  // The Lord of the Flies: each moment of him has its sound; the clap of his wings is the whirl of the queen of the ants.
  "flylord-land": "flylordLand",
  "flylord-clap": "whirlStart",
  "flylord-slurp": "flylordSlurp",
  "flylord-choke": "flylordChoke",
  "flylord-spew": "flylordSpew",
  "flylord-burp": "flylordBurp",
  "flylord-jump": "flylordJump",
  "flylord-flop": "flylordFlop",
  "flylord-roll": "flylordRoll",
  "flylord-bounce": "flylordBounce",
  "flylord-dash": "flylordDash",
  "flylord-spit": "flylordSpit",
  "flylord-lob": "flylordLob",
  "flylord-splat": "flylordSplat",
  "flylord-crown": "flylordCrown",
  "flylord-collar": "flylordCollar",
  "flylord-knock": "flylordKnock",
  "flylord-hatch": "pupaHatch",
  // The Emperor Dragonfly: some smaller sounds are of other insects.
  "dragonfly-dive": "raindropSplash",
  "dragonfly-bubble": "eggDrop",
  "dragonfly-boil": "dragonflyBoil",
  "dragonfly-surge": "dragonflySurge",
  "dragonfly-mask": "dragonflyMask",
  "dragonfly-clack": "dragonflyClack",
  "dragonfly-jet": "dragonflyJet",
  "dragonfly-crack": "roofCrack",
  "dragonfly-hatch": "dragonflyHatch",
  "dragonfly-unfold": "dragonflyUnfold",
  "dragonfly-lock": "dragonflyLock",
  "dragonfly-strike": "dragonflyStrike",
  "dragonfly-dart": "hoverDart",
  "dragonfly-perch": "leapLand",
  "dragonfly-fan": "bossSpit",
  "dragonfly-wind": "dragonflyWind",
  "dragonfly-beat": "bossSwing",
  "dragonfly-skin-hit": "hitPaper",
  "dragonfly-skin-torn": "silkTorn",
  // The Atlas Moth: some smaller sounds are of other insects.
  "atlasmoth-wake": "atlasWake",
  "atlasmoth-lift": "dragonflyWind",
  "atlasmoth-beat": "atlasBeat",
  "atlasmoth-hiss": "atlasHiss",
  "atlasmoth-strike": "atlasStrike",
  "atlasmoth-snap": "earwigSnap",
  "atlasmoth-shiver": "atlasShiver",
  "atlasmoth-shed": "bossSpit",
  "atlasmoth-slam": "atlasSlam",
  "atlasmoth-aim": "laneWarn",
  "atlasmoth-dive": "bulletDash",
  "atlasmoth-crash": "deathwatchCrash",
  "atlasmoth-lured": "atlasLured",
  "atlasmoth-bump": "roachBump",
  // The Black Biker: some smaller sounds are of other insects.
  "blackbiker-pass": "bikerPass",
  "blackbiker-brake": "bikerDrift",
  "blackbiker-rev": "bikerRev",
  "blackbiker-go": "bikerGo",
  "blackbiker-drift": "bikerDrift",
  "blackbiker-spray": "leafThrow",
  "blackbiker-leap": "leapLand",
  "blackbiker-skid": "bikerDrift",
  "blackbiker-crash": "bikerCrash",
  "blackbiker-aim": "laneWarn",
  "blackbiker-bonk": "roachBonk",
  "blackbiker-gust": "leafThrow",
  "blackbiker-gnaw": "seedCrack",
  "blackbiker-sawdust": "gnatCrumbs",
  "blackbiker-inside": "burrowBurst",
  "blackbiker-peek": "deathwatchOut",
  "blackbiker-plug": "corkPop",
  "blackbiker-spit": "deathwatchSpit",
  "blackbiker-post": "millipedeFalls",
  "blackbiker-whistle": "bikerWhistle",
  "blackbiker-gang": "chasersCome",
  "blackbiker-bee-shot": "enemySpit",
  "blackbiker-dart": "chaserDash",
  // The Diva: her bud, her song and her flight.
  "diva-bud": "budOpen",
  "diva-tune": "harlequinCommand",
  "diva-beat": "divaBeat",
  "diva-false": "divaFalse",
  "diva-drum": "plateBreak",
  "diva-breath": "divaBreath",
  "diva-note": "divaNote",
  "diva-choke": "divaFalse",
  "diva-call": "waspQueenCall",
  "diva-choir": "cricketChirp",
  "diva-lift": "divaLift",
  "diva-land": "flylordLand",
  "diva-aim": "laneWarn",
  "diva-dive": "bulletDash",
  "diva-dizzy": "cutterDizzy",
  "diva-moult": "divaMoult",
  // The water pearl. A broken plant has a tone for its number in the row (`ROW_TONES` in `soundFor()`).
  "pearl-roll": "pearlRoll",
  "pearl-back": "pearlBack",
  "pearl-edge": "pearlEdge",
  "pearl-push": "pearlPush",
  "plant-hit": "plantKnock",
  "plant-broken": "pearlTone1",
  "snail-bite": "snailBite",
  "pearl-burst": "pearlBurst",
  "pearl-net": "pearlNet",
  "pearl-gift": "pearlSplit",
  "picture-cleared": "pictureCleared",
  "pond-current": "pondCurrent",
  "lily-open": "lilyOpens",
  // The prototype of the stones of the "Kernspucker": a soft tick when a stone flies on through an enemy, a flick when
  // it splits. Own sounds come if the user keeps them.
  "seed-pierce": "fluffHit",
  "seed-split": "leafHit",
  // A hiss when a chili stone sets an enemy on fire, a sticky splat when a resin stone hits.
  "seed-burn": "lensHot",
  "seed-stick": "hitHoney",
  // A click when the sight has the most marks, a soft tick when an enemy slips out of it.
  "sight-full": "finaleTick1",
  "sight-slip": "fluffHit",
  // The fire of the chili stones jumps to the next enemy.
  "fire-jump": "fireJump",
  // The blast stone of the finale drum bursts; a kill gives the refill drum stones back.
  // Each tick of the finale drum is higher (`FINALE_TICKS` in `soundFor()`): this entry is only for the list.
  "finale-tick": "finaleTick1",
  "finale-ready": "weaponReady",
  "finale-blast": "blast",
  "stones-back": "stoneBack",
  // The Iron Woodlouse: its ball, its plates, its moult, the well and its wheel.
  "iron-rattle": "ironRattle",
  "iron-crates": "ironCrates",
  "iron-turn": "ironTurn",
  "iron-curl": "ironCurl",
  "iron-wind": "ironWind",
  "iron-roll": "ironLaunch",
  "iron-bounce": "ironBounce",
  "iron-dizzy": "ironDizzy",
  "iron-rear": "ironRear",
  "iron-slam": "ironSlam",
  "iron-brick": "ironBrick",
  "iron-shake": "ironShake",
  "iron-rust": "ironRust",
  "iron-disc": "ironDisc",
  "iron-catch": "ironCatch",
  "iron-wall": "ironWall",
  "iron-crack": "ironCrack",
  "iron-break": "ironBreak",
  "iron-strain": "ironStrain",
  "iron-moult": "ironMoult",
  "iron-shell": "ironShell",
  "iron-leap": "ironLeap",
  "iron-well": "ironWell",
  "iron-call": "ironCall",
  "iron-young": "ironYoung",
  "iron-drink": "ironDrink",
  "iron-mend": "ironMend",
  "iron-choke": "ironChoke",
  "iron-dazzle": "ironDazzle",
  "iron-heat": "ironHeat",
  "iron-wheel": "ironWheel",
  "iron-cool": "ironCool",
  // The mealybug: a flake of wax (or the chili burns the wax off, see `soundFor()`), a drop of honeydew, its fall.
  "mealybug-wax": "mealyWax",
  "mealybug-warn": "mealyWarn",
  "mealybug-flick": "mealyFlick",
  "mealybug-fall": "mealyFall",
  "mealybug-land": "mealyLand",
  // The owl butterfly. A hit on the closed wings sounds as the usual hit on bark (`soundFor()`).
  "owl-flutter": "owlFlutter",
  "owl-open": "owlOpen",
  "owl-fan": "owlFan",
  "owl-hit": "owlHitOpen",
  // The locusts and the click beetles of the sunflower field.
  "locusts-warn": "locustsWarn",
  "locusts-come": "locustsCome",
  "locust-land": "locustLand",
  "locust-spit": "locustSpit",
  "locust-leave": "locustLeave",
  "click-aim": "clickAim",
  "click-dive": "clickDive",
  "click-crash": "clickCrash",
  "click-topple": "clickTopple",
  "click-back": "clickBack",
  "click-tick": "clickTick",
  "click-snap": "clickSnap",
  "mantis-notice": "mantisNotice",
  "mantis-unfold": "mantisUnfold",
  "mantis-walk": "mantisWalk",
  "mantis-leap": "mantisLeap",
  "mantis-land": "mantisLand",
  "mantis-cock": "mantisCock",
  "mantis-lock": "mantisLock",
  "mantis-strike": "mantisStrike",
  "mantis-miss": "mantisMiss",
  "mantis-display": "mantisDisplay",
  "mantis-rattle": "mantisRattle",
  "mantis-groom": "mantisGroom",
  "mantis-lay": "mantisLay",
  "mantis-hatch": "mantisHatch",
  "greenknight-shadow": "knightShadow",
  "greenknight-notice": "knightNotice",
  "greenknight-salute": "knightSalute",
  "greenknight-level": "knightLevel",
  "greenknight-lock": "knightLock",
  "greenknight-ride": "knightRide",
  "greenknight-trip": "knightTrip",
  "greenknight-fall": "knightFall",
  "greenknight-return": "knightTired",
  "greenknight-kneel": "knightTired",
  "greenknight-crouch": "knightCrouch",
  "greenknight-leap": "knightLeap",
  "greenknight-stop": "knightStop",
  "greenknight-land": "knightLand",
  "greenknight-hop": "knightHop",
  "greenknight-step": "knightStep",
  "greenknight-wind": "knightWind",
  "greenknight-swing": "knightSwing",
  "greenknight-parry": "knightParry",
  "greenknight-chirp": "knightChirp",
  "greenknight-call": "knightCall",
  "greenknight-squire": "knightSquire",
  "greenknight-throw": "knightThrow",
  "greenknight-ricochet": "knightRicochet",
  "greenknight-catch": "knightRicochet",
  "greenknight-shield": "knightShield",
  "greenknight-crack": "knightCrack",
  "greenknight-plate": "knightPlate",
};

/** The sound of each drop when Seven catches it. */
const DROP_SOUNDS: Record<DropKind, SoundName> = {
  spot: "dropSpot",
  heart: "dropSpot",
  "little-heart": "dropSpot",
  charge: "dropCharge",
  shield: "dropShield",
  rush: "dropRush",
};

/** The body of each kind of enemy that sounds other than an ant when a weapon hits it or when it dies. */
type Body =
  "shell" | "soft" | "spider" | "paper" | "wasp" | "mosquito" | "light" | "sac" | "water" | "earth";

const BODIES: Partial<Record<EnemyKindName, Body>> = {
  beetle: "shell",
  chafer: "shell",
  bombardier: "shell",
  mortar: "shell",
  earwig: "shell",
  centipedesegment: "shell",
  harvestmanfoot: "shell",
  deathwatchpart: "shell",
  bikerpost: "shell",
  bikerbee: "wasp",
  roachking: "shell",
  roachkinghead: "shell",
  caddispart: "shell",
  caddisthing: "shell",
  caddisnet: "paper",
  guard: "shell",
  stinkbug: "shell",
  aphid: "soft",
  raindrop: "water",
  clod: "earth",
  // The pupa of a fly is a hard barrel.
  pupa: "shell",
  stagbranch: "earth",
  waspguard: "wasp",
  paperwall: "paper",
  caterpillar: "soft",
  peacock: "soft",
  processionary: "soft",
  weaver: "spider",
  argiope: "spider",
  mother: "spider",
  spiderling: "spider",
  eggsac: "sac",
  nest: "paper",
  puffball: "paper",
  thief: "shell",
  roller: "shell",
  rollball: "earth",
  lazyfly: "soft",
  kernel: "shell",
  lump: "shell",
  pondtile: "soft",
  dancemidge: "mosquito",
  midge: "mosquito",
  waternut: "shell",
  cattail: "soft",
  cleg: "wasp",
  cricket: "shell",
  hawkmoth: "soft",
  wasp: "wasp",
  hornet: "wasp",
  harlequinlead: "shell",
  harlequin: "shell",
  cuckoowasp: "shell",
  woodlouse: "shell",
  cockroach: "shell",
  ironwoodlouse: "shell",
  ironpart: "shell",
  mantis: "shell",
  greenknight: "shell",
  knightsquire: "shell",
  knightshield: "shell",
  ootheca: "sac",
  mantisnymph: "shell",
  housefly: "wasp",
  fruitfly: "mosquito",
  greenbottle: "sac",
  eggcluster: "sac",
  divingbeetle: "shell",
  waterscorpion: "shell",
  whirligig: "shell",
  strider: "spider",
  cellarspider: "spider",
  millipede: "shell",
  damselfly: "wasp",
  mayfly: "mosquito",
  mealmoth: "soft",
  fungusgnat: "mosquito",
  whitefly: "soft",
  froghopper: "shell",
  silverfish: "shell",
  bottle: "shell",
  chaser: "wasp",
  mosquito: "mosquito",
  mosquitodouble: "mosquito",
  hatchling: "mosquito",
  // The Walking Leaf and her leaves are soft, as leaves. Her nymphs are small and soft too.
  walkingleaf: "soft",
  fallenleaf: "soft",
  leafnymph: "soft",
  // The Diva and the old shells of her chorus have hard shells.
  diva: "shell",
  divachoir: "shell",
  wriggler: "soft",
  eggraft: "sac",
  anopheles: "mosquito",
  hoverfly: "mosquito",
  firefly: "light",
  glowworm: "light",
  mealybug: "soft",
  owlbutterfly: "paper",
  crabspider: "spider",
  robberfly: "wasp",
  cicada: "shell",
  locust: "soft",
  clickbeetle: "shell",
};

/** The hit on each body. An ant and a body without its own hit get "hit". */
const HITS: Record<Body, SoundName> = {
  shell: "hitShell",
  soft: "hitSquish",
  spider: "hitSpider",
  paper: "hitPaper",
  wasp: "hit",
  mosquito: "hit",
  light: "hit",
  sac: "hitSquish",
  water: "hitSquish",
  earth: "hitShell",
};

/** The death of each body. An ant gets "enemyDied". */
const DEATHS: Record<Body, SoundName> = {
  shell: "deathShell",
  // A caterpillar bursts with its own event ("blast"). The other soft bodies die as an ant does.
  soft: "enemyDied",
  spider: "deathSpider",
  paper: "nestDeath",
  wasp: "deathWasp",
  mosquito: "deathMosquito",
  light: "deathFirefly",
  sac: "eggsacBurst",
  // A big raindrop splashes.
  water: "raindropSplash",
  // A big clod bursts into crumbs.
  earth: "clodBurst",
};

/** The sound of a hit on an enemy of this kind: a boss and the carriers of the queen have their own. */
function hitOf(kind: EnemyKindName): SoundName {
  if (isBossKind(kind)) return "bossHit";
  if (kind === "bearer") return "guardHit";
  if (kind === "honeypot") return "hitHoney";
  const body = BODIES[kind];
  return body === undefined ? "hit" : HITS[body];
}

/**
 * The death of each kind of ant (the user's wish, 2026-12-09: each ant dies with its own sound). The flying ant, the
 * simplest ant, keeps "enemyDied". The guard ant has a shell, but its death is its own too.
 */
const ANT_DEATHS: Partial<Record<EnemyKindName, SoundName>> = {
  carpenter: "deathCarpenter",
  millipede: "millipedeBead",
  cellarspider: "cellarSpiderDeath",
  cockroach: "deathRoach",
  woodlouse: "deathLouse",
  fireant: "deathFireant",
  leafcutter: "deathLeafcutter",
  woodant: "deathWoodant",
  armyant: "deathArmyant",
  kamikaze: "deathKamikaze",
  trapjaw: "deathTrapjaw",
  guard: "deathGuard",
  soldier: "deathSoldier",
  bearer: "deathBearer",
  drone: "deathDrone",
  princess: "deathPrincess",
  honeypot: "deathHoneypot",
  // A raft of fire ants falls apart.
  raft: "deathRaft",
  // The thin skin of a puffball tears. Its burst has its own event ("puff-burst").
  puffball: "hitPaper",
  thief: "deathThief",
  // The swimmers of the pond.
  whirligig: "deathWhirligig",
  dancemidge: "deathDancemidge",
  strider: "deathStrider",
  // The dancers of the pond.
  damselfly: "deathDamselfly",
  mayfly: "deathMayfly",
  // The folk of the cellar.
  mealmoth: "deathMoth",
  silverfish: "deathSilverfish",
  // Takes of other deaths until their own takes come (ch6-pests.tsv).
  fungusgnat: "deathMidge",
  whitefly: "deathMoth",
  froghopper: "deathCricket",
  // The guests of the picnic.
  hoverfly: "deathHoverfly",
  housefly: "deathHousefly",
  fruitfly: "deathFruitfly",
  greenbottle: "deathGreenbottle",
  eggcluster: "eggBurst",
  harlequin: "deathHarlequin",
  harlequinlead: "deathHarlequinLead",
  cuckoowasp: "deathCuckoo",
  // A thing of the bottle run breaks: the same sound as its own event ("bottle-break").
  bottle: "glassBreak",
  // A shot kernel pops (the same sound as its event "kernel-pop").
  kernel: "kernelPop",
  // A lump of coal breaks (the same sound as its event "lump-break").
  lump: "coalBreak",
  // The head of a cattail bursts into fluff.
  cattail: "deathCattail",
  midge: "deathMidge",
  cleg: "deathCleg",
  cricket: "deathCricket",
  hawkmoth: "deathHawkmoth",
  lazyfly: "deathLazyfly",
  // A stone broke a plant on the pond.
  pondtile: "leafTorn",
  // A piece of bark that the stag beetle threw breaks.
  stagbranch: "branchBreak",
  // A hexagon of a wall of the wasp queen tears.
  paperwall: "hitPaper",
  // A big seed cracks as the grain in the jaws of the seed cracker.
  bigseed: "seedCrack",
  // The old post of the Black Biker falls apart.
  bikerpost: "branchBreak",
  // A plate or an old shell of the Iron Woodlouse breaks.
  ironpart: "ironBreak",
  // A leaf blade of the giant leafcutter tears.
  leafblade: "bladeTorn",
  // A fallen leaf of the orchid house tears, or an egg or a nymph of the Walking Leaf dies.
  fallenleaf: "fallenLeafTorn",
  leafnymph: "leafNymphDeath",
  // The swarms of the greenhouse. The black garden ant that carries a mealybug dies as the other black ant.
  mealybug: "deathMealybug",
  herder: "deathCarpenter",
  owlbutterfly: "deathOwl",
  crabspider: "deathCrabspider",
  robberfly: "deathRobberfly",
  cicada: "deathCicada",
  locust: "deathLocust",
  clickbeetle: "deathClickbeetle",
};

/** The whoosh of each trick of Seven before he lands at a workshop. */
const TRICK_SOUNDS: Record<Trick, SoundName> = { flip: "trickFlip", twist: "trickTwist" };

/** The bosses with a death cry of their own (the user's wish: each new kind of enemy dies with its own sound). */
const BOSS_DEATHS: Partial<Record<EnemyKindName, SoundName>> = {
  giantcutter: "cutterDeath",
  bulletant: "bulletDeath",
  stagbeetle: "stagDeath",
  waspqueen: "waspQueenDeath",
  caddis: "caddisDeath",
  deathwatch: "deathwatchDeath",
  roachking: "roachKingDeath",
  giantmosquito: "giantMosquitoDeath",
  centipede: "centipedeDeath",
  harvestman: "harvestmanDeath",
  flylord: "flylordDeath",
  dragonfly: "dragonflyDeath",
  ironwoodlouse: "ironDeath",
  walkingleaf: "leafDeath",
  mantis: "mantisDeath",
  greenknight: "knightDeath",
  atlasmoth: "atlasDeath",
  blackbiker: "bikerDeath",
  diva: "divaDeath",
};

/** The cry of each boss at the end of its entrance (the user's wish, 2026-12-10: each boss has its own cry). */
const BOSS_ROARS: Record<BossChoice, SoundName> = {
  bigcaterpillar: "caterpillarRoar",
  seedcracker: "crackerRoar",
  giantcutter: "cutterRoar",
  bulletant: "bulletCry",
  antqueen: "queenRoar",
  centipede: "centipedeRoar",
  harvestman: "harvestmanRoar",
  caddis: "caddisRoar",
  deathwatch: "deathwatchRoar",
  flylord: "flylordRoar",
  stagbeetle: "stagRoar",
  waspqueen: "waspQueenRoar",
  dragonfly: "dragonflyRoar",
  giantmosquito: "giantMosquitoRoar",
  ironwoodlouse: "ironRoar",
  roachking: "roachKingRoar",
  walkingleaf: "leafRoar",
  mantis: "mantisRoar",
  greenknight: "knightRoar",
  atlasmoth: "atlasRoar",
  blackbiker: "bikerRoar",
  diva: "divaRoar",
};

/** The cry of rage of each boss at a new phase: a variation of its own roar. */
const BOSS_RAGES: Record<BossChoice, SoundName> = {
  bigcaterpillar: "caterpillarRage",
  seedcracker: "crackerRage",
  giantcutter: "cutterRage",
  bulletant: "bulletRage",
  antqueen: "queenRage",
  centipede: "centipedeRage",
  harvestman: "harvestmanRage",
  caddis: "caddisRage",
  deathwatch: "deathwatchRage",
  flylord: "flylordRage",
  stagbeetle: "stagRage",
  waspqueen: "waspQueenRage",
  dragonfly: "dragonflyRage",
  giantmosquito: "giantMosquitoRage",
  ironwoodlouse: "ironRage",
  roachking: "roachKingRage",
  walkingleaf: "leafRage",
  mantis: "mantisRage",
  greenknight: "knightRage",
  atlasmoth: "atlasRage",
  blackbiker: "bikerRage",
  diva: "divaRage",
};

/** The sound of the death of an enemy of this kind: a boss has its build-up to the big blast (see `bossBlast`). */
function deathOf(kind: EnemyKindName): SoundName {
  const own = BOSS_DEATHS[kind];
  if (own !== undefined) return own;
  if (isBossKind(kind)) return "bossDying";
  const ant = ANT_DEATHS[kind];
  if (ant !== undefined) return ant;
  const body = BODIES[kind];
  return body === undefined ? "enemyDied" : DEATHS[body];
}

/** The landing of a fall of the crumbling roof: a crumb, a big clod. */
const IMPACTS: Record<1 | 3, SoundName> = {
  1: "caveinCrumb",
  3: "caveinClod",
};

/** The pop of each size of kernel: the giant one is a blast. */
const POPS: Record<KernelSize, SoundName> = {
  small: "kernelPop",
  split: "kernelPop",
  big: "kernelPopBig",
  giant: "kernelPopGiant",
};

/** The fall of each size of lump of coal out of the chute. Many small lumps rain at the same time: they only knock. */
const LUMP_TIPS: Record<LumpSize, SoundName> = {
  small: "coalBounce",
  middle: "coalTip",
  big: "coalTip",
  block: "coalTipBlock",
};

/** The ticks of the finale drum, from 6 stones left (the lowest) to 2 (the highest). */
const FINALE_TICKS = [
  "finaleTick1",
  "finaleTick2",
  "finaleTick3",
  "finaleTick4",
  "finaleTick5",
] as const satisfies readonly SoundName[];

/** The tones of a chain: the plants that the pearl breaks in a row, the clashes of the woodlice. Each one is higher. */
const ROW_TONES = [
  "pearlTone1",
  "pearlTone2",
  "pearlTone3",
  "pearlTone4",
  "pearlTone5",
  "pearlTone6",
  "pearlTone7",
  "pearlTone8",
] as const satisfies SoundName[];

/** The tone of the number `row` in a chain: after the last tone, it stays. */
function toneOf(row: number): SoundName {
  return ROW_TONES[Math.min(row, ROW_TONES.length) - 1] ?? "pearlTone1";
}

/** The sound of each gift of the water pearl that Seven catches. */
const PEARL_GIFT_SOUNDS: Record<PearlGiftName, SoundName> = {
  split: "pearlSplit",
  steel: "pearlSteel",
  tray: "trayCaught",
  net: "netCaught",
};

/** The sound of a hit of the pearl on a plant that does not break. */
const PLANT_HITS: Record<Plant, SoundName> = {
  duckweed: "plantKnock",
  bud: "budOpen",
  jelly: "jellyWobble",
  snail: "shellCrack",
  petal: "plantKnock",
  heart: "plantKnock",
  pad: "padBoing",
};

/** The tick of the finale drum with `left` stones: higher with fewer stones. */
function finaleTickOf(left: number): SoundName {
  const step = Math.min(Math.max(FINALE_TICKS.length + 1 - left, 0), FINALE_TICKS.length - 1);
  return FINALE_TICKS[step] ?? "finaleTick1";
}

/** The sound of an event. */
export function soundFor(event: SimEvent): SoundName {
  if (event.type === "enemy-hit") return hitOf(event.kind);
  if (event.type === "armor-hit") return event.kind === "bearer" ? "guardHit" : "armorHit";
  if (event.type === "enemy-died") return deathOf(event.kind);
  // A handful of snowberries, the pod of the touch-me-not and the bark doll fly without a bang.
  if (event.type === "special-fired" && event.kind === "berries") return "berryThrow";
  if (event.type === "special-fired" && event.kind === "balsam") return "balsamThrow";
  if (event.type === "special-fired" && event.kind === "doll") return "balsamThrow";
  if (event.type === "special-fired" && (event.kind === "spring" || event.kind === "vortex")) {
    return "balsamThrow";
  }
  if (event.type === "lamp-switch" && !event.on) return "roachLightOff";
  if (event.type === "special-fired" && event.kind === "cork") return "corkShot";
  // One of the swatters is a rolled newspaper; two corks pop at the finish of the bottle run.
  if (event.type === "swat-slam" && event.tool === "paper") return "swatPaper";
  if (event.type === "bottle-pop" && event.party) return "corkParty";
  if (event.type === "seven-trick") return TRICK_SOUNDS[event.trick];
  if (event.type === "drop-caught") return DROP_SOUNDS[event.kind];
  if (event.type === "finale-tick") return finaleTickOf(event.left);
  if (event.type === "kernel-pop") return POPS[event.size];
  if (event.type === "lump-tip") return LUMP_TIPS[event.size];
  if (event.type === "lump-break" && (event.size === "big" || event.size === "block"))
    return "coalBreakBig";
  // Some lumps rolled past Seven: a calmer sound.
  if (event.type === "load-done" && !event.perfect) return "pictureCleared";
  if (event.type === "plant-broken") return toneOf(event.row);
  // The first clash is only a clack. With the second one, the chain starts to sing.
  if (event.type === "woodlouse-clack" && event.count > 1) return toneOf(event.count - 1);
  // A chain is long: its tones climb again and again.
  if (event.type === "trap-chain") return toneOf(((event.number - 2) % ROW_TONES.length) + 1);
  if (event.type === "plant-hit") return PLANT_HITS[event.plant];
  if (event.type === "pearl-gift") return PEARL_GIFT_SOUNDS[event.gift];
  if (event.type === "pearl-back" && event.tray) return "pearlTray";
  // Another pearl still flies: only a small splash.
  if (event.type === "pearl-burst" && !event.last) return "pearlBurstSmall";
  if (event.type === "clod-impact") return IMPACTS[event.size];
  if (event.type === "storm-strike" && event.finale) return "stormFinale";
  if (event.type === "giant-mosquito-tone" && event.pitch === "high")
    return "giantMosquitoToneHigh";
  if (event.type === "giant-mosquito-stab" && event.kind === "stitch") return "giantMosquitoStitch";
  if (event.type === "boss-roar" && isOneOf(BOSS_CHOICES, event.boss))
    return BOSS_ROARS[event.boss];
  if (event.type === "boss-rage" && isOneOf(BOSS_CHOICES, event.boss))
    return BOSS_RAGES[event.boss];
  // The last water strider sends a wave; a large spout throws drops.
  if (event.type === "strider-tap" && event.hurts) return "striderWave";
  if (event.type === "spout" && event.size > 1) return "spoutLarge";
  // The clock of a dandelion is soft: it puffs, and nothing rattles.
  if (event.type === "seedhead-shake" && event.look === "dandelion") return "fluff";
  if (event.type === "seedhead-throw" && event.look === "dandelion") return "windGust";
  if (event.type === "seedhead-hit" && event.look === "dandelion") return "fluffHit";
  if (event.type === "mealybug-wax" && event.burnt) return "waxBurn";
  if (event.type === "owl-hit" && !event.open) return "hitPaper";
  return EVENT_SOUNDS[event.type];
}

/**
 * The sounds that hide other sounds in the same picture. The last spot of Seven is also a hit on Seven. A stone on the
 * wing covers of an earwig or on a carrier of the queen is also a hit. A caterpillar that bursts also dies, and a boss
 * that dies was also hit.
 */
export const HIDES: Partial<Record<SoundName, readonly SoundName[]>> = {
  sevenDied: ["sevenHit"],
  armorHit: ["hit", "hitShell"],
  guardHit: ["hit"],
  caterpillarBurst: ["enemyDied", "hitSquish"],
  bossDying: ["bossHit", "enemyDied"],
  cutterDeath: ["bossHit", "enemyDied"],
  bulletDeath: ["bossHit", "enemyDied"],
  stagDeath: ["bossHit", "enemyDied"],
  centipedeDeath: ["bossHit", "enemyDied"],
  dragonflyDeath: ["bossHit", "enemyDied"],
  caddisDeath: ["bossHit", "enemyDied"],
  giantMosquitoDeath: ["bossHit", "enemyDied"],
  deathwatchDeath: ["bossHit", "enemyDied"],
  leafDeath: ["bossHit", "enemyDied"],
  roachKingDeath: ["bossHit", "enemyDied"],
  ironDeath: ["bossHit", "enemyDied"],
  mantisDeath: ["bossHit", "enemyDied"],
  knightDeath: ["bossHit", "enemyDied"],
  harvestmanDeath: ["bossHit", "enemyDied"],
  flylordDeath: ["bossHit", "enemyDied"],
  waspQueenDeath: ["bossHit", "enemyDied"],
  atlasDeath: ["bossHit", "enemyDied"],
  bikerDeath: ["bossHit", "enemyDied"],
  divaDeath: ["bossHit", "enemyDied"],
  deathShell: ["hitShell"],
  nestDeath: ["hitPaper"],
  // A hit on the open wings of an owl butterfly is a soft hit, not the dry hit on its closed wings.
  owlHitOpen: ["hitPaper"],
};
