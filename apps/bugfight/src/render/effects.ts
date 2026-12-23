import { Color } from "three";
import { CLOCK, MUZZLE_Y } from "../content/tuning.ts";
import type { DropKind } from "../content/drops.ts";
import { BOSS_DEATH } from "../content/boss-death.ts";
import { bodyOf, STINK, TRAPJAW } from "../content/enemies.ts";
import { cryLengthOf, mouthOf } from "../sim/boss-bar.ts";
import { isBoss, isBossKind, type Boss } from "../sim/boss.ts";
import { isLarva } from "../sim/dragonfly-body.ts";
import type { EnemyKindName } from "../content/enemies.ts";
import type { PuffSize } from "../content/puffballs.ts";
import { SHELL_COLORS } from "../content/seven-colors.ts";
import { SPECIAL_WEAPONS } from "../content/weapons.ts";
import { hasPlates } from "../sim/beetles.ts";
import {
  burstTypeOf,
  isSpecialBurst,
  type SimEvent,
  type SpecialBurstEvent,
} from "../sim/events.ts";
import { FIELD } from "../sim/field.ts";
import type { GameState } from "../sim/state.ts";
import { lookOf, PAPER } from "./enemy-looks.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { createParticles, puffsIn, type Burst, type Particles } from "./particles.ts";
import { SPECIAL_LOOKS } from "./special-looks.ts";
import { DOLL_BLAST } from "./doll-look.ts";
import { VORTEX_LEAVES } from "./garden-tool-looks.ts";
import { bottleEffects, isBottleEvent } from "./bottle-effects.ts";
import { isRollEvent, rollEffects } from "./roller-effects.ts";
import { baleEffects, isBaleEvent } from "./bale-effects.ts";
import { deathwatchEffects, isDeathwatchEvent, OAK_CHIPS } from "./deathwatch-effects.ts";
import { CADDIS_CHIPS, caddisEffects, isCaddisEvent } from "./caddis-effects.ts";
import { isWalkingLeafEvent, walkingLeafEffects } from "./walkingleaf-effects.ts";
import { footBursts, harvestmanEffects, isHarvestmanEvent } from "./harvestman-effects.ts";
import { WATER_DROPS } from "./water-view.ts";
import { isPearlEvent, pearlEffects } from "./pearl-effects.ts";
import { coalEffects, isCoalEvent } from "./coal-effects.ts";
import { isPicnicEvent, picnicEffects } from "./picnic-effects.ts";
import { isPondEvent, pondEffects } from "./pond-weather-effects.ts";
import { cellarHazardEffects, isCellarHazardEvent } from "./cellar-hazard-effects.ts";
import { isLonglegsEvent, longlegsEffects } from "./longlegs-effects.ts";
import { isLightfolkEvent, lightfolkEffects } from "./lightfolk-effects.ts";
import { harvesterEffects, isHarvesterEvent } from "./harvester-effects.ts";
import { isPestEvent, pestEffects } from "./pests-effects.ts";
import { hunterEffects, isHunterEvent } from "./hunters-effects.ts";
import { isSwimmerEvent, swimmerEffects } from "./swimmer-effects.ts";
import { crawlerEffects, crawlerTrails, isCrawlerEvent } from "./crawler-effects.ts";
import { isSwarmEvent, swarmEffects } from "./swarm-effects.ts";
import { hopperEffects, isHopperEvent } from "./hoppers-effects.ts";
import { dancerEffects, isDancerEvent } from "./dancer-effects.ts";
import { centipedeEffects, isCentipedeEvent, segmentBursts } from "./centipede-effects.ts";
import { isShopEvent, shopEffects } from "./shop-effects.ts";
import { createGuestTrails, guestEffects, isGuestEvent } from "./guest-effects.ts";
import { ambushEffects, isAmbushEvent } from "./ambush-effects.ts";
import { EGG_SPLAT, flyEffects, GREEN_SPLASH, isFlyEvent } from "./fly-effects.ts";
import { IRON_PLATES, IRON_WOODLOUSE } from "../content/ironwoodlouse.ts";
import { EGG_CLUSTER } from "../content/flies.ts";
import { GREENBOTTLE_POP_SECONDS } from "../models/greenbottle.ts";
import {
  armHitPlace,
  dragonflyChips,
  dragonflyEffects,
  fallIntoWater,
  isDragonflyEvent,
} from "./dragonfly-effects.ts";
import { ATLAS_MOTH_CHIPS, atlasMothEffects, isAtlasMothEvent } from "./atlasmoth-effects.ts";
import { BIKER_CHIPS, BIKER_WOOD, bikerEffects, isBikerEvent } from "./blackbiker-effects.ts";
import { DIVA_CHIPS, divaEffects, isDivaEvent } from "./diva-effects.ts";
import { creamRain, flylordEffects, flylordSkin, isFlylordEvent } from "./flylord-effects.ts";
import { greenKnightEffects, isGreenKnightEvent } from "./greenknight-effects.ts";
import { ironEffects, ironFallsApart, ironStroke, isIronEvent } from "./iron-effects.ts";
import { isRoachKingEvent, roachKingEffects, roachKingSkin } from "./roachking-effects.ts";
import { isStagEvent, stagEffects } from "./stag-effects.ts";
import { isWaspQueenEvent, PAPER_COLORS, waspQueenEffects } from "./waspqueen-effects.ts";
import {
  giantMosquitoEffects,
  isGiantMosquitoEvent,
  mosquitoDeath,
} from "./giantmosquito-effects.ts";
import { GLOW } from "./stage.ts";

/** The effects of the picture for the events of the sim: particles and the screen shake. */
export type Effects = {
  particles: Particles;
  /** Starts the effects of these events and moves all effects on by this time. */
  update: (state: GameState, events: SimEvent[], seconds: number) => void;
  /** The move of the camera for the screen shake, in field units. */
  shake: () => { x: number; y: number };
  reset: () => void;
  dispose: () => void;
};

const glow = (hex: string) => new Color(hex).multiplyScalar(GLOW);

/** The colors of silk: pale silver and white. They do not glow: silk is no loot. */
const SILK = [new Color("#e4e9ec"), new Color("#c9d0d6"), new Color("#ffffff")];
/** A stone sticks in a web: a few fine flecks of silk. */
const SILK_FLECKS: Burst = {
  count: 3,
  colors: SILK,
  slowest: 30,
  fastest: 140,
  size: 2.5,
  seconds: 0.35,
  fall: 200,
};
/** A cell of a web tears open: shreds of silk flutter down, and the stones in it fall. */
const SILK_SHREDS: Burst = {
  count: 14,
  colors: SILK,
  slowest: 40,
  fastest: 220,
  size: 3.5,
  seconds: 0.9,
  fall: 220,
};
/** A weaver mended a hole: a short shine of fresh silk. */
const FRESH_SILK: Burst = {
  count: 6,
  colors: [glow("#f4f8ff"), new Color("#ffffff")],
  slowest: 20,
  fastest: 90,
  size: 2.5,
  seconds: 0.4,
};
/** A weapon hits a wasp nest: some scraps of paper fly off and flutter down. */
const PAPER_SCRAPS: Burst = {
  count: 4,
  colors: PAPER,
  slowest: 80,
  fastest: 260,
  size: 6,
  seconds: 0.9,
  fall: 300,
};
/** A wasp crawls out of its nest: a little dust of paper at the hole. */
const HATCH_DUST: Burst = {
  look: "puff",
  count: 8,
  colors: PAPER,
  slowest: 30,
  fastest: 140,
  size: 5,
  seconds: 0.6,
  fall: 120,
};
/** The nest broke, and its wasps get angry: red sparks fly from each of them. */
const RAGE_SPARKS: Burst = {
  count: 10,
  colors: [glow("#ff5a2a"), glow("#ffb02a")],
  slowest: 120,
  fastest: 380,
  size: 4,
  seconds: 0.45,
};
/** The bang of a bombardier: a hot, bright puff of steam at the tip of its back part. */
const BANG: Burst = {
  look: "puff",
  count: 12,
  colors: [glow("#fff1a8"), glow("#ffd36b"), new Color("#f4f1ea")],
  slowest: 60,
  fastest: 300,
  size: 7,
  seconds: 0.35,
};
/** A plate of the armor of a beetle breaks off: big, glossy golden brown and black pieces that fall far. */
const ARMOR_PIECES: Burst = {
  count: 18,
  colors: [new Color("#b8741f"), new Color("#f0b860"), new Color("#1d1512")],
  slowest: 160,
  fastest: 520,
  size: 9,
  seconds: 0.7,
  fall: 900,
};
/** A falling leaf tears: green bits that drift down slowly. A hit on it makes a few of them. */
const LEAF_BITS: Burst = {
  count: 14,
  colors: [new Color("#5f9e3a"), new Color("#7fc04f"), new Color("#3f6f28")],
  slowest: 60,
  fastest: 240,
  size: 7,
  seconds: 0.9,
  fall: 260,
};
/** A stone hits the armor of an earwig: hard, white sparks that fly fast and go out soon. */
const BOUNCE_SPARKS: Burst = {
  count: 6,
  colors: [glow("#ffffff"), glow("#d9e4ff")],
  slowest: 220,
  fastest: 560,
  size: 3,
  seconds: 0.16,
};
/** The burst of a caterpillar: a cloud of bright acid that flies far, and fades. */
const BLAST_ACID: Burst = {
  count: 44,
  colors: [glow("#d8ff6a"), glow("#a6f03c"), glow("#fff3b0")],
  slowest: 150,
  fastest: 720,
  size: 7,
  seconds: 0.55,
  fall: 250,
};
/** The bright flash of a death. */
const DEATH_SPARKS: Burst = {
  count: 9,
  colors: [glow("#fff3b0"), glow("#ffd36b")],
  slowest: 200,
  fastest: 620,
  size: 5,
  seconds: 0.3,
};
/**
 * The flash of a death: a star with eight spikes that pops up for a moment, as in a cartoon. It glows only a little:
 * a very bright star makes the glow effect (bloom) a blurred square.
 */
const DEATH_STAR: Burst = {
  look: "star",
  count: 1,
  colors: [new Color("#fff6d6").multiplyScalar(1.4)],
  slowest: 0,
  fastest: 0,
  size: 26,
  seconds: 0.14,
};
/** Some sparks where a weapon hurts an enemy. */
const HIT_SPARKS: Burst = {
  count: 3,
  colors: [glow("#fff7d1")],
  slowest: 80,
  fastest: 260,
  size: 3.5,
  seconds: 0.2,
};
/** A chili stone sets an enemy on fire: a burst of hot orange sparks. */
const CHILI_FLARE: Burst = {
  count: 14,
  colors: [glow("#ffb347"), glow("#ff5a1f"), glow("#ffe28a")],
  slowest: 80,
  fastest: 320,
  size: 5.5,
  seconds: 0.4,
};
/** A burning enemy: embers rise from it while its fire lasts. */
const CHILI_EMBERS: Burst = {
  count: 1,
  colors: [glow("#ff7a1a"), glow("#ffc24a"), glow("#ff3d12")],
  slowest: 20,
  fastest: 70,
  size: 3.5,
  seconds: 0.5,
  fall: -160,
  look: "spark",
};
/** A resin stone splashes: thick drops of golden resin. */
const RESIN_SPLASH: Burst = {
  count: 6,
  colors: [new Color("#e8a838"), new Color("#c9821f"), new Color("#f5c86a")],
  slowest: 40,
  fastest: 160,
  size: 5,
  seconds: 0.45,
  fall: 500,
  look: "chip",
};
/** A sticky enemy drips resin while it sticks. */
const RESIN_DRIP: Burst = { ...RESIN_SPLASH, count: 1, slowest: 0, fastest: 30, size: 3.5 };
/** Each pulse of a fire hurts: a burst of flame sparks, and a puff of fire that rises. */
const FIRE_PULSE: Burst = {
  count: 10,
  colors: [glow("#ff7a1a"), glow("#ffc24a"), glow("#ff3d12")],
  slowest: 70,
  fastest: 260,
  size: 5.5,
  seconds: 0.45,
  fall: -220,
  look: "spark",
};
const FIRE_PUFF: Burst = {
  count: 3,
  colors: [glow("#ff6a14"), glow("#ffb347")],
  slowest: 20,
  fastest: 70,
  size: 18,
  seconds: 0.4,
  fall: -320,
  look: "puff",
};
/** Only blast stones are left in the finale drum: a ring of hot sparks. */
const FINALE_READY: Burst = {
  count: 18,
  colors: [glow("#ff7a1a"), glow("#ffd25a")],
  slowest: 180,
  fastest: 240,
  size: 4,
  seconds: 0.3,
  look: "spark",
};
/** A blast stone of the finale drum bursts: a ball of fire and a ring of fast sparks. */
const FINALE_FIRE: Burst = {
  count: 18,
  colors: [glow("#ff7a1a"), glow("#ffc24a"), glow("#ff3d12")],
  slowest: 40,
  fastest: 200,
  size: 22,
  seconds: 0.5,
  fall: -120,
  look: "puff",
};
const FINALE_SPARKS: Burst = {
  count: 26,
  colors: [glow("#fff1a8"), glow("#ffb347")],
  slowest: 300,
  fastest: 620,
  size: 4.5,
  seconds: 0.4,
  look: "spark",
};
/** A kill gives the refill drum stones back: a few pale chips of shell, as of cherry stones (not gold: pollen glow gold). */
const STONES_BACK: Burst = {
  count: 6,
  colors: [new Color("#f3d39a"), new Color("#c99a62")],
  slowest: 60,
  fastest: 180,
  size: 3.5,
  seconds: 0.35,
  fall: 300,
  look: "chip",
};
/** A chili stone sprays small sparks behind it on its way. */
const CHILI_SPARKS: Burst = {
  count: 1,
  colors: [glow("#ffd25a"), glow("#ff7a1a"), glow("#ff3d12")],
  slowest: 20,
  fastest: 110,
  size: 3,
  seconds: 0.3,
  look: "spark",
};
const CHILI_SPARKS_PER_SECOND = 40;
/** Embers and drips per second on a burning or sticky enemy. */
const EMBERS_PER_SECOND = 24;
const DRIPS_PER_SECOND = 6;
/** Seven loses a spot: red and black bits, and bright sparks. */
const PLAYER_BITS: Burst = {
  count: 16,
  colors: [new Color(SHELL_COLORS.red.shell), new Color(SHELL_COLORS.red.spots), glow("#ffb3a8")],
  slowest: 150,
  fastest: 560,
  size: 6,
  seconds: 0.5,
  fall: 300,
};
/** A hit knocks the acorn cap off the head of Seven: chips of brown wood. */
const ACORN_BITS: Burst = {
  count: 26,
  colors: [new Color("#c8924f"), new Color("#96652f"), new Color("#e8cf9a")],
  slowest: 160,
  fastest: 620,
  size: 9,
  seconds: 0.7,
  fall: 420,
  look: "chip",
};
/** The maple seed (a talisman) strikes: chips of its golden wing and a light blue glint. */
const MAPLE_BITS: Burst = {
  count: 12,
  colors: [new Color("#ffe2a0"), new Color("#e0a13c"), glow("#a6e6ff")],
  slowest: 80,
  fastest: 360,
  size: 5,
  seconds: 0.4,
  fall: 260,
  look: "chip",
};
/** The nettle (a talisman) stings back: its fine hairs fly out in all directions. */
const NETTLE_HAIRS: Burst = {
  count: 34,
  colors: [glow("#d8ff8a"), glow("#8fd63a"), new Color("#f2ffdc")],
  slowest: 420,
  fastest: 980,
  size: 5,
  seconds: 0.42,
  look: "spark",
};
/** A flower of a lesson bursts into its petals: white and pink, they flutter down slowly. */
const PETALS: Burst = {
  count: 18,
  colors: [new Color("#fffaf0"), new Color("#ffd6e8"), new Color("#ffe8f2")],
  slowest: 120,
  fastest: 380,
  size: 7,
  seconds: 1,
  fall: 260,
};
/** Golden sparks where Seven collects pollen. */
const LOOT_SPARKS: Burst = {
  count: 6,
  colors: [glow("#ffe27a"), glow("#ffcf3a")],
  slowest: 60,
  fastest: 300,
  size: 4,
  seconds: 0.35,
};
/** A bubble of a drop pops: small drops of soap film in its colors fly off. */
const BUBBLE_POP: Burst = {
  count: 16,
  colors: [glow("#ffffff"), glow("#bff3ff"), glow("#ffb8e6"), glow("#fff0a0")],
  slowest: 160,
  fastest: 420,
  size: 4,
  seconds: 0.4,
};
/** What the drop gave: sparks around Seven in its colors. */
const DROP_SPARKS: Record<DropKind, Burst> = {
  heart: {
    count: 80,
    colors: [glow("#ff4a4a"), glow("#ffd83a"), glow("#ffffff")],
    slowest: 140,
    fastest: 620,
    size: 7,
    seconds: 1.1,
  },
  "little-heart": {
    count: 34,
    colors: [glow("#ff4a4a"), glow("#ff9a8a"), glow("#ffffff")],
    slowest: 100,
    fastest: 420,
    size: 5,
    seconds: 0.7,
  },
  spot: {
    count: 20,
    colors: [glow("#ff6a55"), glow("#ffffff")],
    slowest: 80,
    fastest: 320,
    size: 5,
    seconds: 0.55,
  },
  charge: {
    count: 16,
    colors: [glow("#ffd27a"), glow("#ffffff")],
    slowest: 80,
    fastest: 300,
    size: 4,
    seconds: 0.5,
  },
  shield: {
    count: 24,
    colors: [glow("#a6e6ff"), glow("#ffffff")],
    slowest: 120,
    fastest: 380,
    size: 5,
    seconds: 0.6,
  },
  rush: {
    count: 26,
    colors: [glow("#fff6b8"), glow("#ff9ad5"), glow("#ffffff")],
    slowest: 160,
    fastest: 520,
    size: 4,
    seconds: 0.5,
  },
};
/** The flash at the end of the barrel. */
const MUZZLE_FLASH: Burst = {
  count: 4,
  colors: [glow("#ffe9a8")],
  slowest: 60,
  fastest: 240,
  size: 5,
  seconds: 0.09,
};

/** The steam of an angry beetle: small white puffs that rise and fade. */
const STEAM: Burst = {
  count: 3,
  colors: [glow("#ffffff"), new Color("#f4f1ea"), new Color("#ffb4a0")],
  slowest: 40,
  fastest: 120,
  size: 8,
  seconds: 0.6,
  fall: -220,
};
/** The stink of a stink bug: murky yellow-green and dark puffs that rise slowly and fade. */
const STINK_PUFFS: Burst = {
  count: 10,
  colors: [new Color("#c9d145"), new Color("#8f9433"), new Color("#5e4d5c")],
  slowest: 30,
  fastest: 140,
  size: 7,
  seconds: 0.6,
  fall: -120,
};
/** The trail of a stink bomb: small, dull puffs. */
const BOMB_TRAIL: Burst = {
  ...STINK_PUFFS,
  count: 1,
  slowest: 5,
  fastest: 30,
  size: 5,
  seconds: 0.45,
};
/** Seven in the stink: green bubbles that rise from him. More of them, the longer he is in it. */
const GAG: Burst = {
  count: 1,
  colors: [new Color("#c9d145"), new Color("#7d8a2a")],
  slowest: 20,
  fastest: 90,
  size: 5,
  seconds: 0.5,
  fall: -260,
};
/** Puffs per second: of the trail of a bomb, of a stink bug that pumps itself up, and of Seven at most. */
const TRAIL_PER_SECOND = 30;
const CHARGE_PER_SECOND = 12;
const GAG_PER_SECOND = 30;
/** The scent glands of a stink bug are this far to the sides of its middle, and this far to its head. */
const GLAND_SIDE = 15;
const GLAND_AHEAD = 5;

/**
 * An angry beetle puffs steam this many times per second. The jets start beside its head: this far in front of
 * its middle, and this far to each side.
 */
const STEAM_PER_SECOND = 6;
const STEAM_REACH = 20;
const STEAM_SIDE = 26;

/** An angry wasp leaves a trail of hot red sparks: this many small bursts per second. */
const RAGE_TRAIL: Burst = {
  count: 3,
  colors: [glow("#ff4a1f"), glow("#ff9a2a")],
  slowest: 20,
  fastest: 110,
  size: 4.5,
  seconds: 0.4,
};
const RAGE_TRAIL_PER_SECOND = 12;

/**
 * The snap of a trap-jaw ant: a ring of pale sparks that flies out to the radius of its ring of shock in its time. All
 * sparks have nearly the same speed: the player sees the ring that hurts.
 */
const SNAP_RING: Burst = {
  count: 48,
  colors: [glow("#fff6d8"), glow("#ffd98a")],
  slowest: TRAPJAW.shockRadius / TRAPJAW.shockSeconds - 20,
  fastest: TRAPJAW.shockRadius / TRAPJAW.shockSeconds,
  size: 6,
  seconds: TRAPJAW.shockSeconds,
};

/**
 * A clod of the crumbling roof lands: a cloud of dust of loam puffs out of its shadow. A crumb makes a small cloud, a
 * big clod a big one (`size` of the event, 1 or 3).
 */
const IMPACT_DUST: Burst = {
  look: "puff",
  count: 10,
  colors: [new Color("#8a6d52"), new Color("#a08466"), new Color("#6e5640")],
  slowest: 40,
  fastest: 200,
  size: 9,
  seconds: 0.8,
  fall: 0,
};

/** Chips of loam fly out of a landing of the crumbling roof, in all directions: more and faster with its `size`. */
const IMPACT_CHIPS: Burst = {
  look: "chip",
  count: 8,
  colors: [new Color("#7a583c"), new Color("#b08a62"), new Color("#4a3220"), new Color("#8f897e")],
  slowest: 120,
  fastest: 340,
  size: 6,
  seconds: 0.55,
  fall: 0,
};

/**
 * A big clod that Seven shot breaks apart in the air: big chunks and small chips fly wide, and a cloud of dust puffs
 * out. (The user missed effects of the breaking clods.)
 */
const CLOD_CHUNKS: Burst = {
  look: "chip",
  count: 26,
  colors: [new Color("#7a583c"), new Color("#b08a62"), new Color("#3e2a1a"), new Color("#8f897e")],
  slowest: 160,
  fastest: 560,
  size: 11,
  seconds: 0.75,
  fall: 0,
};
const CLOD_DUST: Burst = { ...IMPACT_DUST, count: 26, fastest: 300, size: 14, seconds: 1 };

/** The seed cracker cracks a grain (or Seven cracks a big seed): golden shells of the grain fly. */
const GRAIN_SHELLS: Burst = {
  look: "chip",
  count: 16,
  colors: [new Color("#d9a955"), new Color("#b07c34"), new Color("#fff1c8")],
  slowest: 140,
  fastest: 420,
  size: 7,
  seconds: 0.6,
  fall: 0,
};

/** A hover fly darts away: a few golden glints stay where it was. */
const DART_GLINTS: Burst = {
  count: 7,
  colors: [new Color("#ffe04a"), new Color("#fff3c4"), new Color("#ffb21e")],
  slowest: 30,
  fastest: 130,
  size: 6,
  seconds: 0.35,
  fall: 0,
};

/** A splitting stone of the "Kernspucker" bursts: a few small pale chips. */
const STONE_CHIPS: Burst = { ...GRAIN_SHELLS, count: 6, fastest: 260, size: 4, seconds: 0.35 };

/** The seed cracker lands from its leap: a big cloud of the pale sand of the storerooms, and chips. */
const LANDING_DUST: Burst = { ...IMPACT_DUST, count: 34, fastest: 340, size: 16, seconds: 1.1 };

/** A jet of the flood bursts out of the wall: drops and foam. */
const JET_SPLASH: Burst = {
  count: 46,
  colors: [new Color("#e8f8ff"), new Color("#9ad6f0"), new Color("#4f9fc4")],
  slowest: 120,
  fastest: 900,
  size: 9,
  seconds: 0.6,
  fall: 500,
};

/** A puffball bursts: its spores fly out as fine brown dust that hangs in the air. */
const SPORES: Burst = {
  look: "puff",
  count: 26,
  colors: [new Color("#8a6238"), new Color("#a9804e"), new Color("#6b4a2a")],
  slowest: 20,
  fastest: 260,
  size: 20,
  seconds: 1.1,
};
const SPORE_CLOUDS: Record<PuffSize, Burst> = {
  big: SPORES,
  middle: { ...SPORES, count: 16, fastest: 190, size: 14, seconds: 0.9 },
  small: { ...SPORES, count: 9, fastest: 130, size: 9, seconds: 0.7 },
};

/** Seven picks up an egg: a few golden sparks. */
const EGG_SPARKS: Burst = {
  look: "star",
  count: 8,
  colors: [glow("#ffe27a"), glow("#ffc02a")],
  slowest: 60,
  fastest: 220,
  size: 8,
  seconds: 0.5,
};
/** A thief takes an egg: red sparks fly from its leaf. The player must look there. */
const EGG_ALARM: Burst = { ...EGG_SPARKS, count: 12, colors: [glow("#ff5a3a"), glow("#ffb02a")] };

/** The roof cracks over the place where a big clod will land: sand trickles down there, pale and soft. */
const ROOF_SAND: Burst = {
  look: "puff",
  count: 14,
  colors: [new Color("#c8ad88"), new Color("#a8906c")],
  slowest: 10,
  fastest: 70,
  size: 6,
  seconds: 1.2,
  fall: 0,
};

/** The sparks of a lamp of the cellar that flares up. */
const LAMP_SPARKS: Burst = {
  look: "spark",
  count: 12,
  colors: [new Color("#fff3cf"), new Color("#ffcf8a")],
  slowest: 90,
  fastest: 330,
  size: 5,
  seconds: 0.45,
  fall: 0,
};

/** The cry of a boss: a ring of pale dust flies out of it. */
const ROAR_DUST: Burst = {
  look: "puff",
  count: 46,
  colors: [new Color("#f4f1e2"), new Color("#dfe8c8"), new Color("#c9d6ae")],
  slowest: 260,
  fastest: 620,
  size: 7,
  seconds: 0.9,
  fall: 0,
};

/** Bits of its leaf fly off at the cry of the big caterpillar. */
const BOSS_LEAF_BITS: Burst = {
  count: 22,
  colors: [new Color("#4e8f3a"), new Color("#6aa83d"), new Color("#3b7030")],
  slowest: 120,
  fastest: 420,
  size: 6,
  seconds: 1,
  fall: 700,
};

/** Crumbs of bark that fly when the big caterpillar drums its jaws on its twig: few, small and slow. */
const DRUM_CRUMBS: Burst = {
  count: 9,
  colors: [new Color("#6b5137"), new Color("#8a6a48"), new Color("#4e3a26")],
  slowest: 60,
  fastest: 200,
  size: 4,
  seconds: 0.7,
  fall: 500,
};

/** Small leaves that fall from the bough when the weight of the big caterpillar bends its twig: slowly, turning. */
const BOUGH_LEAVES: Burst = {
  count: 6,
  colors: [new Color("#2f5e2c"), new Color("#3c6f33"), new Color("#5a4a2a")],
  slowest: 20,
  fastest: 110,
  size: 7,
  seconds: 2.4,
  fall: 260,
};

/** A hit on the big caterpillar: bits of its green skin. */
const BOSS_SKIN: Burst = {
  count: 6,
  colors: [new Color("#7fc64a"), new Color("#93d356"), new Color("#c8ec9a")],
  slowest: 90,
  fastest: 300,
  size: 4.5,
  seconds: 0.4,
  fall: 600,
};

/** The shake of each segment of a dead giant centipede that bursts. */
const SEGMENT_TRAUMA = 0.3;

/** A hit on the stag beetle or on the giant centipede: chips of the chestnut shell. */
const SHELL_CHIPS: Burst = {
  ...BOSS_SKIN,
  colors: [new Color("#8a3b18"), new Color("#c8713a"), new Color("#f0cfa0")],
};

/** A hit on the wasp queen: chips of her black shell and her deep yellow marks. */
const WASP_CHIPS: Burst = {
  ...BOSS_SKIN,
  colors: [new Color("#2a2226"), new Color("#f2b21b"), new Color("#ffe08a")],
};

/** A hit on the giant mosquito: black chips of her shell, and the silver scales. */
const MOSQUITO_CHIPS: Burst = {
  ...BOSS_SKIN,
  colors: [new Color("#191c2b"), new Color("#dfe7f5"), new Color("#8f9cba")],
};

/** A hit on a hexagon of a paper wall: small scraps of gray paper. */
const WALL_SCRAPS: Burst = { ...BOSS_SKIN, count: 4, size: 5, fall: 260, colors: PAPER_COLORS };

/** The chips that a hit knocks off each boss. A boss without an entry has a green skin. */
const BOSS_CHIPS: Partial<Record<EnemyKindName, Burst>> = {
  stagbeetle: SHELL_CHIPS,
  ironwoodlouse: {
    ...BOSS_SKIN,
    colors: [new Color("#7d97b4"), new Color("#b9d0e4"), new Color("#c4672f")],
  },
  centipede: SHELL_CHIPS,
  harvestman: SHELL_CHIPS,
  caddis: {
    ...BOSS_SKIN,
    colors: [new Color("#f6ead0"), new Color("#e2c89c"), new Color("#c99d6b")],
  },
  caddispart: { ...CADDIS_CHIPS, count: 4, size: 6 },
  deathwatch: SHELL_CHIPS,
  deathwatchpart: { ...OAK_CHIPS, count: 3, size: 6 },
  waspqueen: WASP_CHIPS,
  giantmosquito: MOSQUITO_CHIPS,
  mosquitodouble: MOSQUITO_CHIPS,
  atlasmoth: ATLAS_MOTH_CHIPS,
  blackbiker: BIKER_CHIPS,
  diva: DIVA_CHIPS,
  // Old green iron, dull gold and his soft green.
  greenknight: {
    ...BOSS_SKIN,
    colors: [new Color("#76856a"), new Color("#7d6430"), new Color("#c3d68f")],
  },
};

/** The bits of a hit on a boss: some bosses change their body in the fight. */
function chipsOf(boss: Boss): Burst {
  if (boss.kind === "flylord") return flylordSkin(boss.fat);
  if (boss.kind === "roachking") return roachKingSkin(boss.phase);
  if (boss.kind === "dragonfly") return dragonflyChips(isLarva(boss));
  return BOSS_CHIPS[boss.kind] ?? BOSS_SKIN;
}

/** A shot bounces off a boss that nothing can hurt now: short, hard, light sparks. */
const DEFLECT_SPARKS: Burst = {
  look: "spark",
  count: 7,
  colors: [glow("#ffffff"), glow("#dfe8f0"), new Color("#b8c4cc")],
  slowest: 220,
  fastest: 560,
  size: 3,
  seconds: 0.18,
  fall: 300,
};

/** A hit on the weak spot of a boss: bright sparks that the player cannot miss. */
const WEAK_SPOT_SPARKS: Burst = {
  count: 10,
  colors: [glow("#fff3b0"), glow("#ffd23a"), glow("#ffffff")],
  slowest: 160,
  fastest: 520,
  size: 4,
  seconds: 0.3,
};

/** The weak spot of the wasp queen is her face: few sparks, that fly away fast. Her tired eyes must stay visible. */
const FACE_SPARKS: Burst = { ...WEAK_SPOT_SPARKS, count: 4, size: 3, slowest: 420, fastest: 760 };

/** A dead boss bursts into a shower of golden pollen dust. The pollen that Seven can collect falls as loot. */
const BOSS_POLLEN: Burst = {
  look: "dot",
  count: 70,
  colors: [glow("#ffe45c"), glow("#ffcf3a"), new Color("#fff6c4")],
  slowest: 120,
  fastest: 700,
  size: 5,
  seconds: 1.3,
  fall: 420,
};

/** The silk of a cocoon tears: white bits fall off the enemy. */
const TORN_SILK: Burst = {
  count: 16,
  colors: [new Color("#ffffff"), new Color("#e9e6f2"), new Color("#d6d2e0")],
  slowest: 40,
  fastest: 220,
  size: 5,
  seconds: 0.7,
  fall: 700,
};

/** An enemy shot that a special weapon with its last step took away: light blue sparks, the color of what helps Seven. */
const SAVED_SHOT: Burst = {
  count: 6,
  colors: [new Color("#8fdcff"), new Color("#eef9ff")],
  slowest: 50,
  fastest: 240,
  size: 3.4,
  seconds: 0.28,
};

/** A small blast on the body of a dying boss: hot sparks of fire and white light. */
const BOSS_POP: Burst = {
  look: "spark",
  count: 14,
  colors: [glow("#fff3b0"), glow("#ffb347"), glow("#ff6a2a"), new Color("#ffffff")],
  slowest: 60,
  fastest: 380,
  size: 7,
  seconds: 0.35,
};
/** The blast of a boss: a ring of white light that flies out fast. All its sparks have nearly the same speed. */
const BLAST_RING: Burst = {
  count: 110,
  colors: [glow("#ffffff"), glow("#fff3b0")],
  slowest: 1500,
  fastest: 1580,
  size: 10,
  seconds: 0.9,
};
/** A second, slower ring of gold after the white ring. */
const GOLD_RING: Burst = {
  count: 80,
  colors: [glow("#ffd36b"), glow("#ffb347")],
  slowest: 820,
  fastest: 880,
  size: 8,
  seconds: 1.1,
};
/** A perfect swarm of the nuptial flight: a small, fast ring of gold, as the gold ring of a boss, but much smaller. */
const PERFECT_RING: Burst = {
  count: 36,
  colors: [glow("#fff3b0"), glow("#ffd36b"), glow("#ffb347")],
  slowest: 420,
  fastest: 460,
  size: 7,
  seconds: 0.5,
};
/** The core of the blast of a boss: a dense ball of fire and light. */
const BLAST_CORE: Burst = {
  look: "puff",
  count: 90,
  colors: [glow("#ffffff"), glow("#fff3b0"), glow("#ffb347"), glow("#ff6a2a")],
  slowest: 40,
  fastest: 520,
  size: 14,
  seconds: 0.7,
};
/** At first, a dying boss pops this many times per second; at its blast, `BOSS_POPS_MOST` times. */
const BOSS_POPS_FIRST = 4;
const BOSS_POPS_MOST = 22;

/**
 * The trauma of the screen: 0 is calm, 1 is the strongest shake. An event adds to it, and time takes from it. The
 * trauma of the burst of a special weapon is in `SPECIAL_LOOKS`.
 */
/** The leaves of an air vortex when it bursts: more of them, and much faster. */
const TORN_AIR = { count: 90, slowest: 160, fastest: 1150, seconds: 0.75, size: 4.4 };

const TRAUMA = {
  bang: 0.1,
  nestBroke: 0.5,
  enemyDied: 0.14,
  armorBroke: 0.25,
  blast: 0.45,
  /** An air vortex with the last step bursts in its eye. */
  implosion: 0.8,
  /** The bark doll bursts at the end of its time. */
  dollBlast: 0.6,
  playerHit: 0.65,
  playerDied: 1,
  /** The leaf of the big caterpillar comes down: its weight bends the twig. */
  bossLand: 0.4,
  /** A boss cries out: the screen shakes for the whole cry. */
  bossCry: 0.75,
  /** In the last phase of the queen of the ants, her hall trembles with each beat of the drums of her court. */
  hallTremble: 0.22,
  weakSpot: 0.08,
  /** The hit that kills a boss. Then the screen shakes more and more until its blast. */
  bossDied: 0.6,
  bossDyingFirst: 0.25,
  bossDyingMost: 0.7,
  bossBlast: 1,
};
const TRAUMA_PER_SECOND = 1.7;

/** The shake of the death of an enemy: a boss shakes the screen most, a nest much, other enemies a little. */
function deathTrauma(kind: EnemyKindName): number {
  if (isBossKind(kind)) return TRAUMA.bossDied;
  // Many fruit flies die at once.
  if (kind === "fruitfly") return TRAUMA.enemyDied * 0.2;
  // So do the locusts of a river.
  if (kind === "locust") return TRAUMA.enemyDied * 0.4;
  return kind === "nest" ? TRAUMA.nestBroke : TRAUMA.enemyDied;
}
/** The longest move of the camera, in field units. */
const SHAKE_UNITS = 16;

/** A seed of the "Pusteblume" hits: a few soft white hairs fly off. */
const FLUFF_PUFF: Burst = {
  count: 5,
  colors: [new Color("#fbf9f0"), new Color("#e9e4d4")],
  slowest: 30,
  fastest: 110,
  size: 3,
  seconds: 0.5,
  fall: -40,
};

/** A full lens puffs steam this many times per second, until it is cool. */
const LENS_STEAM_PER_SECOND = 9;
/** The steam of a full lens: a few light puffs that rise from the glass. */
const LENS_STEAM: Burst = {
  count: 2,
  colors: [new Color("#f4f1ea"), new Color("#d9d4cc")],
  slowest: 20,
  fastest: 70,
  size: 7,
  seconds: 0.7,
  fall: -140,
};

/** The embers and the smoke at the hot spot of the beam, per second at full focus. */
const BEAM_SPARKS_PER_SECOND = 36;
/** The hot spot throws small glowing embers that fall. */
const EMBERS: Burst = {
  count: 1,
  colors: [glow("#ffd36b"), glow("#ff8a2a"), glow("#fff1c4")],
  slowest: 60,
  fastest: 220,
  size: 3,
  seconds: 0.45,
  fall: 520,
};
/** Thin dark smoke that rises from the hot spot. */
const SMOKE: Burst = {
  count: 1,
  colors: [new Color("#5b524b"), new Color("#3d3631"), new Color("#7a6e62")],
  slowest: 10,
  fastest: 50,
  size: 8,
  seconds: 0.9,
  fall: -160,
};

/**
 * The hot spot of the beam burns: embers and smoke. More focus makes more of them.
 */
function burnBeam(state: GameState, particles: Particles, time: number, seconds: number): void {
  const { beam } = state;
  if (beam === null || (beam.target === null && beam.webCell === null)) return;
  const rate = BEAM_SPARKS_PER_SECOND * (0.3 + 0.7 * beam.focus);
  const count = puffsIn(time, seconds, rate);
  for (let index = 0; index < count; index++) {
    particles.burst(beam.x, beam.toY, index % 3 === 0 ? SMOKE : EMBERS);
  }
}

/** A boss that dies now: where, how big, the time since its death, and the time to its next small blast. */
type DyingBoss = {
  kind: EnemyKindName;
  x: number;
  y: number;
  radius: number;
  seconds: number;
  nextPop: number;
};

/**
 * The marks of the coating of the stones: sparks fly from each stone with chili on its way (not from its many
 * splinters), embers rise from each burning enemy, and each pulse of a fire (its damage got less: `burned` keeps the damage of the last picture) throws
 * a burst of flame, so that the player sees the fire hurt. Resin drips from each sticky enemy.
 */
function emitCoreMarks(
  state: GameState,
  time: number,
  seconds: number,
  particles: Particles,
  burned: Map<number, number>,
): void {
  const sparks = puffsIn(time, seconds, CHILI_SPARKS_PER_SECOND);
  if (sparks > 0) {
    for (const seed of state.seeds) {
      if (seed.coat !== "chili" || seed.kind === "splinter") continue;
      particles.burst(seed.x, seed.y - seed.radius * 2, CHILI_SPARKS);
    }
  }
  const burning = new Set<number>();
  for (const burn of state.burns) {
    burning.add(burn.id);
    const before = burned.get(burn.id);
    burned.set(burn.id, burn.damage);
    const enemy = state.enemies.find((candidate) => candidate.id === burn.id);
    if (enemy === undefined || before === undefined || burn.damage >= before) continue;
    particles.burst(enemy.x, enemy.y, FIRE_PULSE);
    particles.burst(enemy.x, enemy.y, FIRE_PUFF);
  }
  for (const id of burned.keys()) if (!burning.has(id)) burned.delete(id);
  const embers = puffsIn(time, seconds, EMBERS_PER_SECOND);
  const drips = puffsIn(time, seconds, DRIPS_PER_SECOND);
  if (embers === 0 && drips === 0) return;
  for (const enemy of state.enemies) {
    const radius = bodyOf(enemy.kind).radius * 0.6;
    if (embers > 0 && burning.has(enemy.id)) {
      for (let ember = 0; ember < embers; ember++) {
        const turn = (time * 7 + ember * 2.4 + enemy.id) % (Math.PI * 2);
        particles.burst(
          enemy.x + Math.cos(turn) * radius,
          enemy.y + Math.sin(turn) * radius,
          CHILI_EMBERS,
        );
      }
    }
    if (drips > 0 && state.sticky.some((sticky) => sticky.id === enemy.id)) {
      particles.burst(enemy.x, enemy.y - radius * 0.5, RESIN_DRIP);
    }
  }
}

export function createEffects(seed: number): Effects {
  const particles = createParticles(seed);
  const guests = createGuestTrails(particles);
  const random = cosmeticRandom(seed + 1);
  let trauma = 0;
  let time = 0;
  /** The bosses that die now. */
  let dyingBosses: DyingBoss[] = [];
  /** The dead greenbottles that did not pop yet. */
  let pops: { x: number; y: number; seconds: number }[] = [];
  /** The parts of a dead boss that still burst, one after the other: the segments of the giant centipede, the feet of the harvestman. */
  let waiting: { kind: EnemyKindName; x: number; y: number; seconds: number }[] = [];
  /** The damage of each fire in the last picture: a pulse makes it less. */
  const burned = new Map<number, number>();

  /**
   * A dying boss in this time: small blasts pop on its body, faster and faster, and the screen shakes more and more.
   * At the end, it bursts (`BOSS_DEATH`). Returns false after its blast.
   */
  const advanceDeath = (boss: DyingBoss, seconds: number): boolean => {
    boss.seconds += seconds;
    const part = Math.min(boss.seconds / BOSS_DEATH.blastSeconds, 1);
    const falls = boss.kind === "dragonfly";
    // The giant mosquito has no blast of fire: her belly bursts as a firework of juice, and she sinks.
    if (boss.kind === "giantmosquito") {
      const before = boss.seconds - seconds;
      const end = BOSS_DEATH.blastSeconds;
      trauma = Math.max(trauma, mosquitoDeath(boss, before, boss.seconds, end, particles));
      return part < 1;
    }
    // The Iron Woodlouse loses one plate at each stroke. Then its armor falls apart.
    if (boss.kind === "ironwoodlouse") {
      const stroke = BOSS_DEATH.blastSeconds / (IRON_PLATES + 0.5);
      const before = Math.floor((boss.seconds - seconds) / stroke);
      if (Math.floor(boss.seconds / stroke) > before && part < 1) {
        const at = boss.x + (before - (IRON_PLATES - 1) / 2) * IRON_WOODLOUSE.body.gap;
        trauma = Math.max(trauma, ironStroke(at, boss.y, part, particles));
      }
      if (part < 1) return true;
      ironFallsApart(boss.x, boss.y, particles);
      particles.burst(boss.x, boss.y, BOSS_POLLEN);
      trauma += TRAUMA.bossBlast * 0.7;
      return false;
    }
    if (part >= 1) {
      if (falls) fallIntoWater(boss.x, boss.y, particles);
      else {
        particles.burst(boss.x, boss.y, BLAST_CORE);
        particles.burst(boss.x, boss.y, BLAST_RING);
        particles.burst(boss.x, boss.y, GOLD_RING);
      }
      particles.burst(boss.x, boss.y, BOSS_POLLEN);
      const splinters = lookOf(boss.kind).splinters;
      particles.burst(boss.x, boss.y, { ...splinters, count: splinters.count * 4, fastest: 900 });
      // The Lord of the Flies swelled up as a balloon: his cream rains down.
      if (boss.kind === "flylord") creamRain(boss.x, boss.y, particles);
      trauma += TRAUMA.bossBlast;
      return false;
    }
    trauma = Math.max(
      trauma,
      TRAUMA.bossDyingFirst + (TRAUMA.bossDyingMost - TRAUMA.bossDyingFirst) * part,
    );
    boss.nextPop -= seconds;
    while (boss.nextPop <= 0) {
      const angle = random() * 2 * Math.PI;
      const reach = Math.sqrt(random()) * boss.radius;
      const x = boss.x + Math.cos(angle) * reach;
      const y = boss.y + Math.sin(angle) * reach;
      if (!falls) particles.burst(x, y, BOSS_POP);
      particles.burst(x, y, { ...lookOf(boss.kind).splinters, count: 3 });
      boss.nextPop += 1 / (BOSS_POPS_FIRST + (BOSS_POPS_MOST - BOSS_POPS_FIRST) * part);
    }
    return true;
  };

  /** The puffs of the stink: the trails of the bombs, the glands of stink bugs that pump themselves up, and Seven in a cloud. */
  const emitStink = (state: GameState, seconds: number) => {
    const trail = puffsIn(time, seconds, TRAIL_PER_SECOND);
    for (const bomb of state.stinkBombs) {
      for (let puff = 0; puff < trail; puff++) particles.burst(bomb.x, bomb.y, BOMB_TRAIL);
    }
    const charge = puffsIn(time, seconds, CHARGE_PER_SECOND);
    for (const enemy of state.enemies) {
      if (enemy.kind !== "stinkbug" || enemy.state !== "charging" || charge === 0) continue;
      for (const side of [-1, 1]) {
        const x = enemy.x + enemy.aimX * GLAND_AHEAD + enemy.aimY * side * GLAND_SIDE;
        const y = enemy.y + enemy.aimY * GLAND_AHEAD - enemy.aimX * side * GLAND_SIDE;
        particles.burst(x, y, { ...BOMB_TRAIL, count: charge });
      }
    }
    const { player } = state;
    const gag = puffsIn(time, seconds, (GAG_PER_SECOND * player.stink) / STINK.hurtSeconds);
    if (gag > 0) particles.burst(player.x, player.y + 20, { ...GAG, count: gag });
  };

  /** The trails of the special shots, for example smoke and sparks behind a rocket (`trail` in `SPECIAL_LOOKS`). */
  const emitTrails = (state: GameState, seconds: number) => {
    for (const shot of state.specials) {
      for (const trail of SPECIAL_LOOKS[shot.kind].trail) {
        const count = puffsIn(time, seconds, trail.perSecond);
        if (count > 0) particles.burst(shot.x, shot.y - trail.behind, { ...trail.burst, count });
      }
    }
  };

  /** The burst of a special shot: its particles and the shake of the screen. */
  const emitBurst = (event: SpecialBurstEvent) => {
    for (const kind of SPECIAL_WEAPONS) {
      if (event.type !== burstTypeOf(kind)) continue;
      const look = SPECIAL_LOOKS[kind];
      // A small chestnut (the last step of the rocket) has a third of the bits and of the shake.
      const part = event.small === true ? 1 / 3 : 1;
      for (const burst of look.burstParticles) {
        particles.burst(event.x, event.y, { ...burst, count: Math.ceil(burst.count * part) });
      }
      trauma += look.trauma * part;
    }
  };

  return {
    particles,
    update(state, events, seconds) {
      const { player } = state;
      const later = new Map([...segmentBursts(events), ...footBursts(events)]);
      for (const event of events) {
        if (isSpecialBurst(event)) {
          emitBurst(event);
          continue;
        }
        if (isGreenKnightEvent(event)) {
          trauma = Math.max(trauma, greenKnightEffects(event, particles));
          continue;
        }
        if (isIronEvent(event)) {
          trauma = Math.max(trauma, ironEffects(event, particles));
          continue;
        }
        if (isStagEvent(event)) {
          trauma = Math.max(trauma, stagEffects(event, particles));
          continue;
        }
        if (isAmbushEvent(event)) {
          trauma = Math.max(trauma, ambushEffects(event, particles));
          continue;
        }
        if (isFlyEvent(event)) {
          trauma = Math.max(trauma, flyEffects(event, particles));
          continue;
        }
        if (isBottleEvent(event)) {
          trauma = Math.max(trauma, bottleEffects(event, particles));
          continue;
        }
        if (isDragonflyEvent(event)) {
          trauma = Math.max(trauma, dragonflyEffects(event, particles));
          continue;
        }
        if (isAtlasMothEvent(event)) {
          trauma = Math.max(trauma, atlasMothEffects(event, particles));
          continue;
        }
        if (isBikerEvent(event)) {
          trauma = Math.max(trauma, bikerEffects(event, particles));
          continue;
        }
        if (isDivaEvent(event)) {
          trauma = Math.max(trauma, divaEffects(event, particles));
          continue;
        }
        if (isFlylordEvent(event)) {
          trauma = Math.max(trauma, flylordEffects(event, particles));
          continue;
        }
        if (isRoachKingEvent(event)) {
          trauma = Math.max(trauma, roachKingEffects(event, particles));
          continue;
        }
        if (isGiantMosquitoEvent(event)) {
          trauma = Math.max(trauma, giantMosquitoEffects(event, particles));
          continue;
        }
        if (isWaspQueenEvent(event)) {
          trauma = Math.max(trauma, waspQueenEffects(event, particles));
          continue;
        }
        if (isRollEvent(event)) {
          trauma = Math.max(trauma, rollEffects(event, particles));
          continue;
        }
        if (isBaleEvent(event)) {
          trauma = Math.max(trauma, baleEffects(event, particles));
          continue;
        }
        if (isGuestEvent(event)) {
          trauma = Math.max(trauma, guestEffects(event, particles));
          continue;
        }
        if (isPicnicEvent(event)) {
          trauma = Math.max(trauma, picnicEffects(event, particles));
          continue;
        }
        if (isCrawlerEvent(event)) {
          trauma = Math.max(trauma, crawlerEffects(event, particles));
          continue;
        }
        if (isHopperEvent(event)) {
          trauma = Math.max(trauma, hopperEffects(event, particles));
          continue;
        }
        if (isSwarmEvent(event)) {
          trauma = Math.max(trauma, swarmEffects(event, particles));
          continue;
        }
        if (isDancerEvent(event)) {
          trauma = Math.max(trauma, dancerEffects(event, particles));
          continue;
        }
        if (isPearlEvent(event)) {
          trauma = Math.max(trauma, pearlEffects(event, particles));
          continue;
        }
        if (isCoalEvent(event)) {
          trauma = Math.max(trauma, coalEffects(event, particles));
          continue;
        }
        if (isPondEvent(event)) {
          trauma = Math.max(trauma, pondEffects(event, particles));
          continue;
        }
        if (isCellarHazardEvent(event)) {
          trauma = Math.max(trauma, cellarHazardEffects(event, particles));
          continue;
        }
        if (isShopEvent(event)) {
          trauma = Math.max(trauma, shopEffects(event, particles));
          continue;
        }
        if (isLonglegsEvent(event)) {
          trauma = Math.max(trauma, longlegsEffects(event, particles));
          continue;
        }
        if (isSwimmerEvent(event)) {
          trauma = Math.max(trauma, swimmerEffects(event, particles));
          continue;
        }
        if (isLightfolkEvent(event)) {
          trauma = Math.max(trauma, lightfolkEffects(event, particles));
          continue;
        }
        if (isHarvesterEvent(event)) {
          trauma = Math.max(trauma, harvesterEffects(event, particles));
          continue;
        }
        if (isPestEvent(event)) {
          trauma = Math.max(trauma, pestEffects(event, particles));
          continue;
        }
        if (isHunterEvent(event)) {
          trauma = Math.max(trauma, hunterEffects(event, particles));
          continue;
        }
        if (isCentipedeEvent(event)) {
          trauma = Math.max(trauma, centipedeEffects(event, particles));
          continue;
        }
        if (isHarvestmanEvent(event)) {
          trauma = Math.max(trauma, harvestmanEffects(event, particles));
          continue;
        }
        if (isDeathwatchEvent(event)) {
          trauma = Math.max(trauma, deathwatchEffects(event, particles));
          continue;
        }
        if (isCaddisEvent(event)) {
          trauma = Math.max(trauma, caddisEffects(event, particles));
          continue;
        }
        if (isWalkingLeafEvent(event)) {
          trauma = Math.max(trauma, walkingLeafEffects(event, particles));
          continue;
        }
        switch (event.type) {
          case "roof-crack":
            particles.burst(event.x, event.y, ROOF_SAND);
            break;
          // The rings on the pond are in the view "water".
          case "water-ring":
            break;
          case "lamp-flare":
            particles.burst(event.x, event.y, LAMP_SPARKS);
            break;
          case "water-splash":
            particles.burst(event.x, event.y, {
              ...WATER_DROPS,
              count: Math.round(WATER_DROPS.count * Math.min(event.size, 3)),
            });
            break;
          case "enemy-died": {
            const wait = later.get(event.id);
            if (wait !== undefined) {
              waiting.push({ kind: event.kind, x: event.x, y: event.y, seconds: wait });
              break;
            }
            particles.burst(event.x, event.y, lookOf(event.kind).splinters);
            if (event.kind === "fruitfly") {
              // A tiny fly makes no star: the view shows how it spins away.
              trauma += deathTrauma(event.kind);
              break;
            }
            // A greenbottle swells first: it pops a moment later.
            if (event.kind === "greenbottle")
              pops.push({ x: event.x, y: event.y, seconds: GREENBOTTLE_POP_SECONDS });
            if (event.kind === "eggcluster" && event.y <= EGG_CLUSTER.ground)
              particles.burst(event.x, event.y, EGG_SPLAT);
            // A big clod of the crumbling roof breaks apart in chunks and dust.
            if (event.kind === "clod") {
              particles.burst(event.x, event.y, CLOD_CHUNKS);
              particles.burst(event.x, event.y, CLOD_DUST);
            }
            particles.burst(event.x, event.y, DEATH_SPARKS);
            particles.burst(event.x, event.y, DEATH_STAR);
            trauma += deathTrauma(event.kind);
            if (isBossKind(event.kind)) {
              particles.burst(event.x, event.y, { ...DEATH_SPARKS, count: 40, fastest: 900 });
              dyingBosses.push({
                kind: event.kind,
                x: event.x,
                y: event.y,
                radius: bodyOf(event.kind).radius,
                seconds: 0,
                nextPop: 0,
              });
            }
            if (event.kind === "nest") {
              for (const enemy of state.enemies) {
                if (enemy.kind === "wasp" && enemy.angry) {
                  particles.burst(enemy.x, enemy.y, RAGE_SPARKS);
                }
              }
            }
            break;
          }
          // The queen comes up out of her tunnel: earth flies out of it.
          case "queen-emerge":
            trauma = Math.max(trauma, TRAUMA.bang);
            particles.burst(event.x, event.y, IMPACT_DUST);
            particles.burst(event.x, event.y, IMPACT_CHIPS);
            break;
          case "queen-takeoff":
            particles.burst(event.x, event.y, CLOD_DUST);
            break;
          case "clod-impact":
            particles.burst(event.x, event.y, {
              ...IMPACT_DUST,
              count: IMPACT_DUST.count * event.size,
              fastest: IMPACT_DUST.fastest * (0.8 + 0.2 * event.size),
            });
            particles.burst(event.x, event.y, {
              ...IMPACT_CHIPS,
              count: IMPACT_CHIPS.count * event.size * event.size,
              fastest: IMPACT_CHIPS.fastest * (0.7 + 0.3 * event.size),
              size: IMPACT_CHIPS.size + 2 * event.size,
            });
            trauma = Math.max(trauma, TRAUMA.blast * 0.12 * event.size);
            break;
          // A honeypot ant lays a drop of honey: the drop itself is the picture. Only its plop sounds.
          case "honey-laid":
            break;
          // The flood: water dribbles out of the crack, then the jet bursts out of the wall.
          case "jet-crack":
            particles.burst(event.x, event.y, { ...JET_SPLASH, count: 12, fastest: 260 });
            break;
          case "jet-burst":
            particles.burst(event.x, event.y, JET_SPLASH);
            trauma = Math.max(trauma, TRAUMA.blast * 0.3);
            break;
          // A puffball bursts: a cloud of brown spores, the larger the puffball, the larger the cloud.
          case "puff-burst":
            particles.burst(event.x, event.y, SPORE_CLOUDS[event.size]);
            break;
          // The eggs of the ladybugs: a golden ring where Seven picks one up, where one is home again, and where a saved
          // one opens. `eggs-view.ts` draws the eggs.
          case "egg-caught":
            particles.burst(event.x, event.y, EGG_SPARKS);
            break;
          case "egg-home":
          case "egg-open":
            particles.burst(event.x, event.y, PERFECT_RING);
            break;
          case "egg-stolen":
            particles.burst(event.x, event.y, EGG_ALARM);
            break;
          case "egg-lost":
            break;
          // A gust of wind: `wind-view.ts` draws it.
          case "gust":
            break;
          // A perfect swarm of the nuptial flight: a small ring of gold pops where its last member fell.
          case "swarm-perfect":
            particles.burst(event.x, event.y, PERFECT_RING);
            particles.burst(event.x, event.y, DEATH_STAR);
            break;
          case "jaw-snap":
            particles.burst(event.x, event.y, SNAP_RING);
            trauma = Math.max(trauma, TRAUMA.blast * 0.5);
            break;
          case "blast":
            particles.burst(event.x, event.y, BLAST_ACID);
            trauma += TRAUMA.blast;
            break;
          case "special-fired": {
            const { launch } = SPECIAL_LOOKS[event.kind];
            if (launch !== null) particles.burst(event.x, event.y, launch);
            break;
          }
          case "silk-torn":
            particles.burst(event.x, event.y, TORN_SILK);
            break;
          case "doll-broken":
            for (const bits of DOLL_BLAST) particles.burst(event.x, event.y, bits);
            trauma += TRAUMA.dollBlast;
            break;
          case "doll-threw":
          case "shot-swept":
            particles.burst(event.x, event.y, SAVED_SHOT);
            break;
          case "vortex-imploded":
            particles.burst(event.x, event.y, { ...VORTEX_LEAVES, ...TORN_AIR });
            trauma += TRAUMA.implosion;
            break;
          case "vortex-closed":
            particles.burst(event.x, event.y, VORTEX_LEAVES);
            break;
          case "enemy-hit": {
            // The beam of the "Brennglas" makes its own embers at its hot spot.
            const enemy = state.enemies.find((candidate) => candidate.id === event.id);
            if (enemy !== undefined && state.beam?.target !== event.id) {
              // The barrel and the hands of the Deathwatch are long: the sparks are where the stone hit.
              const { x, y } = (enemy.kind === "deathwatchpart" ? enemy.struck : null) ?? enemy;
              particles.burst(x, y, HIT_SPARKS);
            }
            if (enemy?.kind === "nest") particles.burst(enemy.x, enemy.y, PAPER_SCRAPS);
            if (enemy?.kind === "bikerpost") particles.burst(player.x, enemy.y, BIKER_WOOD);
            if (enemy?.kind === "paperwall") particles.burst(enemy.x, enemy.y, WALL_SCRAPS);
            if (enemy !== undefined && isBoss(enemy)) {
              // A place on its body: the hits do not all spark at the same point.
              const side = (time * 977) % 1;
              const x = enemy.x + (side - 0.5) * 70;
              const y = enemy.y + side * 65;
              // A shot that bounced off: hard light sparks, as on armor. Nothing hurts it now.
              const at = (enemy.kind === "dragonfly" ? armHitPlace(enemy, player.x) : null) ?? {
                x,
                y,
              };
              if (enemy.blockTicks > 0) particles.burst(x, y, DEFLECT_SPARKS);
              // A hit that hurt it: bits of its green skin. A hit on its weak spot, its head up, gives bright sparks
              // at its head too, and the screen jumps a little.
              if (enemy.hitTicks > 0) {
                particles.burst(at.x, at.y, chipsOf(enemy));
              }
              if (enemy.hitTicks > 0 && enemy.hitWeak) {
                const mouth = at.x === x && at.y === y ? mouthOf(enemy) : at;
                const sparks = enemy.kind === "waspqueen" ? FACE_SPARKS : WEAK_SPOT_SPARKS;
                particles.burst(mouth.x, mouth.y, sparks);
                trauma += TRAUMA.weakSpot;
              }
            }
            break;
          }
          case "wasp-hatched":
            particles.burst(event.x, event.y, HATCH_DUST);
            break;
          case "acorn-broken":
            particles.burst(event.x, event.y, ACORN_BITS);
            trauma += TRAUMA.playerHit * 0.6;
            break;
          case "maple-strike":
            particles.burst(event.x, event.y, MAPLE_BITS);
            break;
          case "nettle-burst":
            particles.burst(event.x, event.y, NETTLE_HAIRS);
            break;
          case "talisman-worked":
            particles.burst(event.x, event.y, LOOT_SPARKS);
            break;
          case "player-hit":
            particles.burst(player.x, player.y, PLAYER_BITS);
            trauma += TRAUMA.playerHit;
            break;
          case "player-died":
            particles.burst(player.x, player.y, { ...PLAYER_BITS, count: 40, fastest: 800 });
            trauma += TRAUMA.playerDied;
            break;
          case "loot-collected":
            // A bigger clump makes more sparks.
            particles.burst(event.x, event.y, {
              ...LOOT_SPARKS,
              count: LOOT_SPARKS.count + 3 * event.grains,
            });
            break;
          case "drop-caught":
            particles.burst(event.x, event.y, BUBBLE_POP);
            particles.burst(player.x, player.y, DROP_SPARKS[event.kind]);
            break;
          // The view of Seven shows the end of the shield and of the rush.
          case "boost-ended":
            break;
          // The falling raindrop of the lesson only has a sound.
          case "drop-falling":
            break;
          // Seven in a burning spot of the midday heat: a wisp of steam.
          case "seven-smokes":
            particles.burst(event.x, event.y, STEAM);
            break;
          // The big feet of the mantis hit the crown: dust.
          case "mantis-land":
            particles.burst(event.x, event.y, LANDING_DUST);
            break;
          // The greenhouse: these have only a sound, or their own view draws them (`flytraps-view.ts`,
          // `poison-view.ts`, `heat-view.ts`, `mantis-marks-view.ts`), and the field (`seedheads-view.ts`, `pinwheel-view.ts`). Also the silk between cocoons (`silk-links-view.ts`).
          case "silk-shared":
          case "feeding-goal":
          case "feeding-swarm":
          case "seedhead-shake":
          case "seedhead-throw":
          case "seedhead-ripe":
          case "seedhead-hit":
          case "pinwheel-push":
          case "pinwheel-clack":
          case "pinwheel-mow":
          case "pinwheel-gust":
          case "pinwheel-wind-warn":
          case "pinwheel-wind":
          case "pinwheel-goal":
          case "pinwheel-lifts":
          case "flytrap-bounce":
          case "flytrap-ready":
          case "flytrap-snap":
          case "flytrap-warn":
          case "pest-poisoned":
          case "pests-gone":
          case "sprayer-puff":
          case "sprayer-warn":
          case "roof-drop-burst":
          case "roof-drop-forms":
          case "roof-drop-hit":
          case "spot-burns":
          case "spot-hot":
          case "sun-burns":
          case "sun-covered":
          case "mantis-cock":
          case "mantis-display":
          case "mantis-groom":
          case "mantis-hatch":
          case "mantis-lay":
          case "mantis-leap":
          case "mantis-lock":
          case "mantis-miss":
          case "mantis-notice":
          case "mantis-rattle":
          case "mantis-strike":
          case "mantis-unfold":
          case "mantis-walk":
            break;
          case "bombard":
          case "mortar-shot":
            particles.burst(event.x, event.y, BANG);
            trauma += TRAUMA.bang;
            break;
          case "mortar-burst":
            particles.burst(event.x, event.y, { ...BANG, count: BANG.count + 8 });
            trauma += TRAUMA.bang;
            break;
          case "armor-broke": {
            particles.burst(event.x, event.y, ARMOR_PIECES);
            particles.burst(event.x, event.y, DEATH_SPARKS);
            trauma += TRAUMA.armorBroke;
            // The last plate: the beetle gets angry, with a big burst of steam.
            const beetle = state.enemies.find((enemy) => enemy.id === event.id);
            if (beetle?.kind === "beetle" && !hasPlates(beetle)) {
              particles.burst(event.x, event.y, { ...STEAM, count: 24, fastest: 320, size: 13 });
            }
            break;
          }
          case "leaf-torn":
            particles.burst(event.x, event.y, LEAF_BITS);
            break;
          case "leaf-hit":
            particles.burst(event.x, event.y, { ...LEAF_BITS, count: 4, fastest: 140, size: 5 });
            break;
          case "armor-hit":
          case "web-bounce":
            particles.burst(event.x, event.y, BOUNCE_SPARKS);
            break;
          case "stink-bomb":
            particles.burst(event.x, event.y, STINK_PUFFS);
            trauma += TRAUMA.bang;
            break;
          case "stink-cloud":
            // A bigger cloud makes a bigger splash.
            particles.burst(event.x, event.y, {
              ...STINK_PUFFS,
              count: Math.round(event.radius / 5),
              fastest: 60 + event.radius * 1.6,
              size: 9,
            });
            break;
          case "web-hit":
            particles.burst(event.x, event.y, SILK_FLECKS);
            break;
          case "web-torn":
            particles.burst(event.x, event.y, SILK_SHREDS);
            break;
          case "web-mended":
            particles.burst(event.x, event.y, FRESH_SILK);
            break;
          case "seed-shot":
            particles.burst(player.x, player.y + MUZZLE_Y, MUZZLE_FLASH);
            break;
          case "fluff-hit":
            particles.burst(event.x, event.y, FLUFF_PUFF);
            break;
          case "clock-empty":
            // The last seeds leave the clock: a soft white puff at the stalk.
            particles.burst(player.x, player.y + CLOCK.y, {
              ...FLUFF_PUFF,
              count: 12,
              fastest: 160,
            });
            break;
          case "fluff-blown":
            break;
          case "lens-hot":
            // The full lens hisses: a puff of steam comes off the hot glass.
            particles.burst(player.x, player.y + MUZZLE_Y, { ...STEAM, count: 14, fastest: 200 });
            break;
          case "flower-reached":
            particles.burst(event.x, event.y, PETALS);
            particles.burst(event.x, event.y, { ...LOOT_SPARKS, count: 14, fastest: 420 });
            break;
          // A hover fly darts: where it was, some glints stay in the air.
          case "hover-dart":
            particles.burst(event.x, event.y, DART_GLINTS);
            break;
          // The flare of the fireflies shows the volley: no particles, so the player sees the drops. The other events
          // have no effect. The spit, the dive and the fall are for the sound: the picture shows them already.
          case "firefly-volley":
          case "glowworm-call":
          case "chasers-come":
          case "chaser-buzz":
          case "chaser-dash":
          case "tank-empty":
          case "drum-empty":
          case "special-empty":
          case "wave-done":
          case "wave-cleared":
          case "lesson-step":
          case "hover-warn": // The figure of the hover fly blinks and jerks.
          case "hover-string":
          case "enemy-spit":
          case "enemy-dive":
          case "carriers-down":
          case "acid-drip":
          case "frass-drop":
          case "leaf-cut":
          case "jaw-open": // The figure of the trap-jaw ant shows its open jaws and its jump.
          case "jaw-dash":
          case "lightning": // The weather view draws the flash of a lightning.
          case "seven-surprised": // The figure of Seven shows his surprise, his trick and his landing.
          case "seven-trick":
          case "seven-landed":
            break;
          // Its weight bends the twig: the screen shakes a little, and leaves fall from the bough.
          case "boss-land":
            trauma = Math.max(trauma, TRAUMA.bossLand);
            particles.burst(event.x, FIELD.height / 2 - 20, BOUGH_LEAVES);
            break;
          // The seed cracker: the shells of its grain fly, the roof shakes, its landing raises dust.
          case "seed-crack":
            particles.burst(event.x, event.y, GRAIN_SHELLS);
            trauma = Math.max(trauma, TRAUMA.bang);
            break;
          case "seed-slam":
            particles.burst(event.x, FIELD.height / 2 - 20, ROOF_SAND);
            trauma = Math.max(trauma, TRAUMA.bossLand);
            break;
          case "leap-land":
            particles.burst(event.x, event.y, LANDING_DUST);
            particles.burst(event.x, event.y, IMPACT_CHIPS);
            trauma = Math.max(trauma, TRAUMA.blast);
            break;
          case "seed-bounce":
            particles.burst(event.x, event.y, IMPACT_DUST);
            break;
          // The giant leafcutter: her blades flash as they leave her jaws, bits of leaf fly.
          case "blade-throw":
            particles.burst(event.x, event.y, BOUNCE_SPARKS);
            particles.burst(event.x, event.y, LEAF_BITS);
            trauma = Math.max(trauma, TRAUMA.bang);
            break;
          // Her ring catches a shot: bits of leaf fly.
          case "ring-catch":
            particles.burst(event.x, event.y, LEAF_BITS);
            break;
          case "whirl-burst":
            particles.burst(event.x, event.y, LEAF_BITS);
            trauma = Math.max(trauma, TRAUMA.bang);
            break;
          // The bullet ant bursts out of her burrow: clods and dust of earth fly, the screen shakes.
          case "burrow-burst":
            particles.burst(event.x, event.y, CLOD_CHUNKS);
            particles.burst(event.x, event.y, CLOD_DUST);
            trauma = Math.max(trauma, TRAUMA.blast);
            break;
          // The bullet ant brakes at the end of her sprint: dust flies. A drop of venom leaves her sting with a flash.
          case "bullet-brake":
            particles.burst(event.x, event.y, IMPACT_DUST);
            trauma = Math.max(trauma, TRAUMA.bang);
            break;
          case "venom-shot":
            particles.burst(event.x, event.y, MUZZLE_FLASH);
            break;
          // Their figures show the spin and the start of the sprint.
          case "whirl-spin":
          case "bullet-sprint":
            break;
          // A stone of the "Kernspucker" flies on through an enemy, or splits into splinters.
          case "seed-pierce":
            particles.burst(event.x, event.y, HIT_SPARKS);
            break;
          case "seed-split":
            particles.burst(event.x, event.y, STONE_CHIPS);
            break;
          case "seed-burn":
            particles.burst(event.x, event.y, CHILI_FLARE);
            break;
          case "seed-stick":
            particles.burst(event.x, event.y, RESIN_SPLASH);
            break;
          // The sight view shows them (`sight-view.ts`).
          case "sight-full":
          case "sight-slip":
            break;
          // The ticks of the finale drum: the glow at the muzzle shows them (`finale-view.ts`).
          case "finale-tick":
            break;
          // Only blast stones are left: a ring of hot sparks around the muzzle.
          case "finale-ready":
            particles.burst(player.x, player.y + MUZZLE_Y, FINALE_READY);
            break;
          // A blast stone of the finale drum bursts: a ball of fire, sparks and a shake.
          case "finale-blast":
            particles.burst(event.x, event.y, FINALE_FIRE);
            particles.burst(event.x, event.y, FINALE_SPARKS);
            particles.burst(event.x, event.y, FIRE_PUFF);
            trauma += TRAUMA.blast;
            break;
          // The refill drum gets stones back: pale chips where they come from (`refills-view.ts`).
          case "stones-back":
            particles.burst(event.x, event.y, STONES_BACK);
            break;
          // Its figure shows its toss and its jump.
          case "seed-toss":
          case "boss-leap":
            break;
          // Both cries of a boss look the same (the user's wish): its roar and its cry of rage.
          case "boss-roar":
          case "boss-rage":
            particles.burst(event.x, event.y, ROAR_DUST);
            particles.burst(event.x, event.y - 40, BOSS_LEAF_BITS);
            break;
          // A call is no cry: no dust and no shake. The big caterpillar drums on its twig, and crumbs of bark fly.
          case "caterpillar-drum":
            particles.burst(event.x, event.y + 40, DRUM_CRUMBS);
            break;
          // The queen points with a leg: her figure shows the command.
          case "queen-command":
            break;
          // Her court drums in the picture (`court-view.ts`). In her last phase, her hall trembles with each beat.
          case "court-drum":
            if (event.tremble) trauma = Math.max(trauma, TRAUMA.hallTremble);
            break;
        }
      }
      // A boss that cries out shakes the screen for the whole cry, not only at its start.
      for (const enemy of state.enemies) {
        if (isBoss(enemy) && cryLengthOf(enemy) !== null) trauma = Math.max(trauma, TRAUMA.bossCry);
      }
      trauma = Math.max(Math.min(trauma, 1) - TRAUMA_PER_SECOND * seconds, 0);
      // An angry beetle (without armor) puffs steam a few times per second, in two jets at the left and the
      // right of its head. The face with the red eyes stays free.
      const puffs = puffsIn(time, seconds, STEAM_PER_SECOND);
      if (puffs > 0) {
        for (const enemy of state.enemies) {
          if (enemy.kind !== "beetle" || hasPlates(enemy) || enemy.state === "waiting") continue;
          for (const side of [-1, 1]) {
            const x = enemy.x + enemy.aimX * STEAM_REACH + enemy.aimY * side * STEAM_SIDE;
            const y = enemy.y + enemy.aimY * STEAM_REACH - enemy.aimX * side * STEAM_SIDE;
            particles.burst(x, y, STEAM);
          }
        }
      }
      burnBeam(state, particles, time, seconds);
      // A full lens steams until it is cool again.
      const steams = puffsIn(time, seconds, LENS_STEAM_PER_SECOND);
      if (
        steams > 0 &&
        player.weapon === "lens" &&
        player.gauges.lens.locked &&
        state.over !== "lost"
      ) {
        particles.burst(player.x, player.y + MUZZLE_Y, LENS_STEAM);
      }
      dyingBosses = dyingBosses.filter((boss) => advanceDeath(boss, seconds));
      pops = pops.filter((pop) => {
        pop.seconds -= seconds;
        if (pop.seconds > 0) return true;
        particles.burst(pop.x, pop.y, GREEN_SPLASH);
        particles.burst(pop.x, pop.y, { ...DEATH_STAR, size: 44 });
        trauma += TRAUMA.enemyDied;
        return false;
      });
      waiting = waiting.filter((segment) => {
        segment.seconds -= seconds;
        if (segment.seconds > 0) return true;
        particles.burst(segment.x, segment.y, lookOf(segment.kind).splinters);
        particles.burst(segment.x, segment.y, DEATH_SPARKS);
        trauma = Math.max(trauma, SEGMENT_TRAUMA);
        return false;
      });
      emitStink(state, seconds);
      guests.emit(state, events, time, seconds);
      crawlerTrails(state, particles, time, seconds);
      emitTrails(state, seconds);
      emitCoreMarks(state, time, seconds, particles, burned);
      // An angry wasp (its nest is gone) leaves a trail of hot red sparks: the player sees its rage.
      const sparks = puffsIn(time, seconds, RAGE_TRAIL_PER_SECOND);
      if (sparks > 0) {
        for (const enemy of state.enemies) {
          if (enemy.kind === "wasp" && enemy.angry) particles.burst(enemy.x, enemy.y, RAGE_TRAIL);
        }
      }
      time += seconds;
      particles.update(seconds);
    },
    shake() {
      // The square makes a small trauma nearly calm and a large one strong.
      const reach = trauma * trauma * SHAKE_UNITS;
      return { x: Math.sin(time * 61) * reach, y: Math.sin(time * 53 + 1.3) * reach };
    },
    reset() {
      trauma = 0;
      dyingBosses = [];
      waiting = [];
      pops = [];
      burned.clear();
      guests.reset();
      particles.reset();
    },
    dispose: particles.dispose,
  };
}
