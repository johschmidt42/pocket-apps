import type { Language } from "@pocket-apps/core/language";
import { createContext, useContext } from "react";
import type { SceneName } from "../content/scenes.ts";
import type { Fight } from "../content/rounds.ts";
import type { LevelId, PartId } from "../content/campaign.ts";
import type { BossChoice, EnemyChoice } from "../content/waves.ts";
import type { WeaponName } from "../content/weapons.ts";

/** The numbers of stones in one shot that have a name. */
export type ShotStones = 2 | 3 | 4;

/** True if a shot with this number of stones has a name. */
export function isShotStones(stones: number): stones is ShotStones {
  return stones === 2 || stones === 3 || stones === 4;
}

/** The names of a shot with 2, 3 and 4 stones. */
const SHOTS_ENGLISH: Record<ShotStones, string> = {
  2: "Double shot",
  3: "Triple shot",
  4: "Quad shot",
};

const SHOTS_GERMAN: Record<ShotStones, string> = {
  2: "Doppelschuss",
  3: "Dreifachschuss",
  4: "Vierfachschuss",
};

/** A list of names by key, for example the names of the figures. The other language must have the same type. */
function names(list: Record<string, string>): Record<string, string> {
  return list;
}

/** All texts of the game in English. English is the default language of the game. */
const ENGLISH = {
  // The title and the menus.
  start: "Start",
  settings: "Settings",
  /** The heading of the setup of the next game, after "Start". */
  setupTitle: "Choose your fight",
  /** The button of the setup that starts the game. */
  fight: "Fight!",
  location: "Location",
  /** The choice of the primary weapon on the setup screen. */
  weapon: "Weapon",
  weaponNames: { lens: "Burning Glass", seeds: "Seed Spitter", dandelion: "Dandelion" },
  /** The choice of the special weapon on the setup screen. */
  special: "Special",
  specialNames: { rocket: "Chestnut Rocket", silk: "Silk Bomb" },
  enemies: "Enemies",
  /** The round on the setup screen: the waves, and the settings of the round with their three steps. */
  waves: "Waves",
  /** The label of one wave, and the big words at its start: "Wave 2 / 5". */
  wave: "Wave",
  /** The name of an empty wave for a screen reader. */
  emptyWave: "empty",
  /** The choice of the enemies of a wave: at most 3. */
  enemiesOfWave: "Enemies of wave",
  /** The tabs of the round on the setup screen: its waves, or one boss alone. */
  fightKind: "Fight",
  fightNames: { waves: "Waves", boss: "Bosses" } satisfies Record<Fight, string>,
  /** The label of the grid of the bosses, for a screen reader. */
  bossOfFight: "Boss of the fight",
  /** The name of each boss, and the line over it when it comes (its place in the campaign). */
  bossNames: {
    bigcaterpillar: "The Big Caterpillar",
    antqueen: "The Ant Queen",
  } satisfies Record<BossChoice, string>,
  bossTitles: {
    bigcaterpillar: "Tutorial · Mini Boss",
    antqueen: "Chapter 1 · The Ant Nest",
  } satisfies Record<BossChoice, string>,
  /** The cry of a boss, for a screen reader. */
  bossCries: (name: string) => `${name} cries out`,
  settingNames: {
    amount: "Amount",
    toughness: "Toughness",
    pollen: "Pollen",
    upgrades: "Upgrades",
  },
  stepNames: {
    amount: { low: "Few", normal: "Normal", high: "Many" },
    toughness: { low: "Soft", normal: "Normal", high: "Tough" },
    pollen: { low: "Little", normal: "Normal", high: "Lots" },
    upgrades: { low: "Rare", normal: "Normal", high: "Often" },
  },
  /** The dice in the grid of a wave: the wave gets random enemies. */
  randomWave: "Random",
  /** The choice of the enemies on the setup screen of the demo: one kind, or all. */
  enemyChoiceNames: {
    ants: "Ants",
    carpenters: "Carpenter Ants",
    fireants: "Fire Ants",
    leafcutters: "Leafcutter Ants",
    mosquitoes: "Mosquitoes",
    anopheles: "Malaria Mosquitoes",
    fireflies: "Fireflies",
    glowworms: "Glowworms",
    caterpillars: "Caterpillars",
    peacocks: "Peacock Larvae",
    processionaries: "Processionaries",
    earwigs: "Earwigs",
    beetles: "Rhino Beetles",
    chafers: "Rose Chafers",
    guards: "Guard Ants",
    bombardiers: "Bombardiers",
    mortars: "Mortar Beetles",
    stinkbugs: "Stink Bugs",
    wasps: "Wasps",
    hornets: "Hornets",
    weavers: "Orb Weavers",
    argiopes: "Wasp Spiders",
    mothers: "Spider Mothers",
    all: "All",
  } satisfies Record<EnemyChoice, string>,
  figures: "Figures",
  figureMotion: "Motion",
  figureSpeed: "Speed",
  frontView: "Front view",
  /** The settings: the label over the way to the figures, and what the figures show. */
  extras: "Extras",
  figuresInfo: "Each figure of the game in 3D, with its motions.",
  /** The settings: the save game in the data folder, and the records. */
  saveGame: "Save game",
  saved: "Saved in your data folder.",
  notSaved: "Not saved. Choose where your data lives.",
  chooseStorage: "Choose storage",
  /** The sign in the field while the game saves. */
  saving: "Saving …",
  savedShort: "Saved",
  saveFailed: "Not saved",
  changeStorage: "Change storage",
  records: (games: number, wins: number, pollen: number) =>
    `${String(games)} games, ${String(wins)} won, best: ${String(pollen)} pollen`,
  /** The settings: the choice of the color of Seven. */
  sevenColor: "Ladybug",
  sevenColorNames: {
    red: "Red",
    yellow: "Yellow",
    orange: "Orange",
    "black-red": "Black, red spots",
    "black-yellow": "Black, yellow spots",
    "black-orange": "Black, orange spots",
  },
  back: "Back",
  dragHint: "Drag with the mouse to turn the figure.",
  /** The name of each figure in the gallery. */
  figureNames: names({
    seven: "Seven",
    spider: "Jumping Spider",
    scarab: "Scarab",
    ant: "Flying Ant",
    carpenter: "Carpenter Ant",
    fireant: "Fire Ant",
    leafcutter: "Leafcutter Ant",
    mosquito: "Tiger Mosquito",
    anopheles: "Malaria Mosquito",
    firefly: "Firefly",
    glowworm: "Glowworm",
    caterpillar: "Caterpillar",
    peacock: "Peacock Caterpillar",
    processionary: "Processionary",
    earwig: "Earwig",
    beetle: "Rhino Beetle",
    chafer: "Rose Chafer",
    guard: "Guard Ant",
    bombardier: "Bombardier Beetle",
    mortar: "Mortar Beetle",
    stinkbug: "Stink Bug",
    wasp: "Wasp",
    nest: "Wasp Nest",
    hornet: "Hornet",
    weaver: "Orb Weaver",
    argiope: "Wasp Spider",
    mother: "Spider Mother",
    eggsac: "Egg Sac",
    spiderling: "Spiderling",
    bigcaterpillar: "Big Caterpillar",
    antqueen: "Ant Queen",
    soldier: "Soldier Ant",
    bearer: "Carrier Ant",
  }),
  /** What each figure does, in one or two sentences. */
  figureInfos: names({
    seven:
      "A seven-spot ladybug with pilot goggles. His spots are his lives. He burns with a lens, spits cherry stones and sprays gas.",
    spider:
      "The mechanic of Seven. She sews armor from silk and ties new weapons to him with her threads.",
    scarab:
      "An old scarab with a crown of six gold teeth. He finds his way by the stars of the Milky Way, and Seven listens to his advice.",
    ant: "Flies in a block with the others and spits drops of formic acid.",
    carpenter:
      "Black, big and very tough. It spits as the flying ant. Hit it, and it opens its jaws and dives straight at Seven.",
    fireant:
      "Small, fire red, with a stinger. When one dies, its neighbors get angry: they blink and spit much faster. Shoot the block from its edge.",
    leafcutter:
      "Cuts pieces of leaves and lets them fall. The leaves sail down as a curtain and catch your stones. Find the gaps, burn the leaves with the glass, or use the gas: it goes through.",
    mosquito: "Aims at Seven in a squad, blinks, and stings in a straight line.",
    anopheles:
      "Brown, with spotted wings and two long feelers beside its sting. Its sting has a kink: after a short dive, it turns to you again, blinks and dives on.",
    caterpillar: "Drifts down on a silk thread. Near Seven, it swells, blinks and bursts.",
    glowworm:
      "The female cannot fly. She sits on a tall blade of grass, and her tail glows. When she flashes, the nearest males leave the swarm and circle around her, low in the field. Shoot her first.",
    firefly:
      "Blinks in its own rhythm and spits at the peak of a flash. The swarm slowly finds one rhythm: then all flash together and spit a volley. A hit throws a firefly out of the rhythm.",
    peacock:
      "The caterpillar of the peacock butterfly: black, with white dots and spines. Wherever it bursts, it shoots its spines in two rings, and one spine flies at you.",
    processionary:
      "Crawls nose to tail in a long chain on its own silk thread. The chain closes each gap. Hit the head, and the next caterpillar leads at once.",
    earwig:
      "Its wing covers are its armor. It opens its fans only to sweep across the field, pincers first.",
    beetle:
      "Three plates of armor. Without them it gets angry: its back glows red, and it thrusts three times.",
    chafer:
      "Its shining green shell is a mirror: the beam of the burning glass glances off it. Under it, watch out: it folds its wings and drops like a stone.",
    guard:
      "A flying ant in armor: most of each hit glances off. It curls up into a ball, glints, and bounces through the field. As a ball nothing hurts it. Then it is dazed: shoot it now.",
    bombardier: "Turns its back to Seven and shoots a fan of three hot drops, with a bang.",
    mortar:
      "An iron barrel on its back. It lobs a hot bubble high to the place where you were. A ring on the ground shows it: there, the bubble bursts into a ring of drops.",
    stinkbug:
      "Pumps itself up and lobs stink bombs at Seven. Its clouds stay. Even dead, it leaves a big cloud.",
    wasp: "Swarms around its nest. It buzzes, then hunts Seven on a curve. A hook to the side makes it fly past.",
    nest: "Paper in layers. A wasp crawls out every few seconds. Break it, and its wasps go into a rage.",
    hornet:
      "Big, brown and gold, and tough. It hunts alone and does not give up: it turns and comes back for a second pass. Its sting costs two spots.",
    weaver:
      "Spins a web that catches your stones. When you are under it, it drops and bites. It mends each hole, and then it is open to hits.",
    mother:
      "A nursery web spider. She swings on her thread over the field and carries her egg sac. As long as she lives, she spins a new one.",
    eggsac:
      "It ripens under its mother. When it is ripe, it bursts, and a brood of spiderlings swarms out. Shoot it before: then nothing comes out.",
    spiderling:
      "Small, yellow and weak, but many. They spread out of the egg sac and crawl at you. Each hit kills one. The gas is good against the swarm.",
    argiope:
      "Yellow and black as a wasp. A white zigzag band runs through the middle of its web: your stones bounce back off it. Burn the band, or tear a hole beside it to lure the spider out.",
    bigcaterpillar:
      "The mini boss of the tutorial. It eats its leaf on a twig. When it lifts its head to spit or to cry out, shoot its head: there it is weak. Its cries call small caterpillars.",
    antqueen:
      "The boss of the ant nest. Four carrier ants carry her in the cap of an acorn from place to place. She sprays a fan of acid, bursts out rings of acid, rams through the field and commands her soldiers. When her huge back part bends or swells, its pale skin is open: shoot it there. Her carriers wear armor, and a new one comes for a dead one. Shoot all four fast, and she falls.",
    soldier:
      "A soldier of the ant queen: a big worker with big jaws. It dives at you in a straight line, flies out at the bottom and comes back from the top. Get out of its line.",
    bearer:
      "A carrier of the ant queen: a flying ant in armor at the rim of her acorn cap. Its armor takes most of each hit. Do not touch it. With fewer carriers she flies slower, and a new carrier comes after a few seconds. Without carriers she falls out of the field, and after a moment she comes back from below with four new ones.",
  }),
  /** The name of each motion of the figures. */
  motionNames: names({
    hover: "Hover",
    idle: "Ready",
    wave: "Wave",
    work: "Sew",
    jump: "Jump",
    stars: "Read the stars",
    advise: "Advise",
    laugh: "Laugh",
    spray: "Spray",
    shoot: "Shoot",
    reload: "Reload",
    empty: "Empty tank",
    win: "Victory",
    enter: "Fly in",
    spit: "Spit",
    aim: "Aim",
    warn: "Blink",
    dive: "Sting",
    fuse: "Fuse",
    chain: "Chain",
    cling: "On the stem",
    crawl: "Crawl",
    glow: "Glow",
    ripen: "Ripen",
    call: "Lure",
    eat: "Eat",
    command: "Command",
    roar: "Roar",
    rear: "Rear up",
    snap: "Snap",
    sweep: "Sweep",
    ram: "Ram",
    rush: "Rush",
    swell: "Swell",
    burst: "Acid ring",
    stuck: "Dizzy",
    curl: "Curl up",
    roll: "Roll",
    dazed: "Dazed",
    recoil: "Bang",
    charge: "Pump up",
    release: "Stink bomb",
    hang: "Hang",
    hatch: "Hatch",
    crack: "Cracks",
    emerge: "Crawl out",
    buzz: "Buzz",
    hunt: "Hunt",
    rage: "Rage",
    plunge: "Dive",
    drop: "Drop",
    sit: "Sit",
    lower: "Descend",
    spin: "Spin",
    threat: "Threat",
    bite: "Bite",
    climb: "Climb",
    mend: "Mend",
    hit: "Hit",
    death: "Death",
  }),
  /** The names of the locations. */
  sceneNames: {
    garden: "Garden",
    pond: "Pond",
    sunflowers: "Sunflowers",
    autumn: "Autumn",
    greenhouse: "Greenhouse",
    cellar: "Cellar",
    antnest: "Ant Nest",
    picnic: "Picnic",
    forest: "Forest Floor",
    cave: "Cave",
    night: "Night",
  } satisfies Record<SceneName, string>,
  controls:
    "Mouse: fly · Left click: fire · Right click or F: special · Wheel, 1 or 2: switch weapon · Esc: pause",
  pause: "Paused",
  resume: "Resume",
  mainMenu: "Main menu",
  won: "Victory",
  lost: "Game Over",
  lostLine: "Seven spots. All gone.",
  again: "Play again",
  pollenCollected: (score: number) => `Pollen collected: ${String(score)}`,
  // The campaign.
  /** The buttons of the title: the campaign and the free play (the setup of each game). */
  campaign: "Campaign",
  freePlay: "Free Play",
  /** The heading of the map of the campaign. */
  mapTitle: "Campaign",
  /** The name of each part of the campaign, and of each level. */
  partNames: { tutorial: "Tutorial · The Garden" } satisfies Record<PartId, string>,
  levelNames: {
    "first-wings": "First Wings",
    toolbox: "The Toolbox",
    "mini-boss": "Mini Boss",
  } satisfies Record<LevelId, string>,
  /** Under the name of a boss fight on the map. The other levels show only their name: their waves are inside. */
  bossLevel: "Boss fight",
  /** The bar at the top of a level of the campaign: the way to the goal, for a screen reader. */
  levelProgress: "Way to the goal",
  /** The lines under the jar of pollen after a won level (the bonus and the pollen of Seven), for a screen reader. */
  pollenSummary: "Your pollen",
  /** The jar of pollen after a won level, for a screen reader. */
  pollenJar: (pollen: number, dropped: number) =>
    `Pollen collected: ${String(pollen)} of ${String(dropped)}`,
  /** The label of the list of the levels on the map, for a screen reader. */
  levels: "Levels",
  /** A level on the map for a screen reader: its number, its name, and if the player won it. */
  levelLabel: (number: number, name: string, cleared: boolean) =>
    `Level ${String(number)}: ${name}${cleared ? " (cleared)" : ""}`,
  /** The pollen that Seven has, on the map and after a level. */
  pollenOwned: (pollen: number) => `Your pollen: ${String(pollen)}`,
  /** The map after the last level. */
  campaignDone: "Tutorial complete! Chapter 1 comes soon.",
  /** The end of a won level of the campaign. */
  levelWon: "Level cleared!",
  noDamageBonus: (bonus: number) => `No damage bonus: +${String(bonus)}`,
  /** The button after a won level, and the button back to the map. */
  next: "Continue",
  toMap: "Map",
  language: "Language",
  fullscreen: "Fullscreen",
  exitFullscreen: "Exit fullscreen",
  noWebGlTitle: "The game needs WebGL 2",
  noWebGlText:
    "Your browser can't render the game. Open this page in an up-to-date Chrome or Edge.",

  // The cockpit.
  lives: (spots: number, all: number) => `Lives: ${String(spots)} of ${String(all)} spots`,
  seedsLeft: (seeds: number, all: number) => `Seeds: ${String(seeds)} of ${String(all)}`,
  clockSeeds: (seeds: number, all: number) => `Dandelion seeds: ${String(seeds)} of ${String(all)}`,
  tankPressure: "Tank pressure",
  gaugeGas: "GAS",
  lensHeat: "Lens heat",
  gaugeHeat: "HEAT",
  /** The short name of each weapon in the cockpit. */
  weaponLabels: {
    lens: "Lens",
    seeds: "Seeds",
    dandelion: "Fluff",
    spray: "Gas",
  } satisfies Record<WeaponName, string>,
  /** The charges of the special weapon in the cockpit, and the short name of its key: the right mouse button. */
  charges: (name: string, charges: number, all: number) =>
    `${name}: ${String(charges)} of ${String(all)}`,
  specialKey: "Right mouse button or F",
  fireKey: "Left mouse button or Space",
  level: "Level",
  firePower: (level: number, all: number) => `Firepower: level ${String(level)} of ${String(all)}`,
  score: (score: number) => `Pollen: ${String(score)}`,

  // The words for a new level.
  shots: SHOTS_ENGLISH,
  moreSeeds: "More seeds",
  strongerSeeds: "Stronger seeds",
  moreFluff: "More fluff",
  strongerFluff: "Stronger fluff",
  gasStreams: (count: number) => `${String(count)} gas streams`,
  hotterLens: "Hotter beam",

  // The debug panel.
  debugFramesPerSecond: "Frames per second",
  debugPuffs: "Gas clouds",
  debugEnemies: "Enemies",
  debugDrops: "Drops",
  debugPointer: "Mouse pointer",
  debugLocked: "locked",
  debugFree: "free",
  debugHitAreas: "Show hitboxes",
  debugImmortal: "God mode",
  debugRefill: "Refill specials",
  debugTime: "Time",
  debugFirePower: "Firepower",
  debugOneTick: "Step one tick",
  debugPauseFirst: "For the buttons: pause with Esc first.",
};

/** The texts of the game. Each language has all of them. */
export type Texts = typeof ENGLISH;

const GERMAN: Texts = {
  start: "Start",
  settings: "Einstellungen",
  setupTitle: "Wähle deinen Kampf",
  fight: "Los!",
  location: "Ort",
  weapon: "Waffe",
  weaponNames: { lens: "Brennglas", seeds: "Kernspucker", dandelion: "Pusteblume" },
  special: "Spezial",
  specialNames: { rocket: "Kastanien-Rakete", silk: "Seidenbombe" },
  enemies: "Gegner",
  waves: "Wellen",
  wave: "Welle",
  emptyWave: "leer",
  enemiesOfWave: "Gegner der Welle",
  fightKind: "Kampf",
  fightNames: { waves: "Wellen", boss: "Bosse" },
  bossOfFight: "Boss des Kampfes",
  bossNames: { bigcaterpillar: "Die große Raupe", antqueen: "Die Ameisenkönigin" },
  bossTitles: { bigcaterpillar: "Tutorial · Mini-Boss", antqueen: "Kapitel 1 · Das Ameisennest" },
  bossCries: (name: string) => `${name} schreit`,
  settingNames: { amount: "Menge", toughness: "Zähigkeit", pollen: "Pollen", upgrades: "Upgrades" },
  stepNames: {
    amount: { low: "Wenige", normal: "Normal", high: "Viele" },
    toughness: { low: "Weich", normal: "Normal", high: "Zäh" },
    pollen: { low: "Wenig", normal: "Normal", high: "Viel" },
    upgrades: { low: "Selten", normal: "Normal", high: "Oft" },
  },
  randomWave: "Zufall",
  enemyChoiceNames: {
    ants: "Ameisen",
    carpenters: "Rossameisen",
    fireants: "Feuerameisen",
    leafcutters: "Blattschneiderameisen",
    mosquitoes: "Mücken",
    anopheles: "Malariamücken",
    fireflies: "Glühwürmchen",
    glowworms: "Glühwürmchen-Weibchen",
    caterpillars: "Raupen",
    peacocks: "Pfauenraupen",
    processionaries: "Prozessionsspinner",
    earwigs: "Ohrwürmer",
    beetles: "Nashornkäfer",
    chafers: "Rosenkäfer",
    guards: "Wächterameisen",
    bombardiers: "Bombardierkäfer",
    mortars: "Mörserkäfer",
    stinkbugs: "Stinkwanzen",
    wasps: "Wespen",
    hornets: "Hornissen",
    weavers: "Kreuzspinnen",
    argiopes: "Wespenspinnen",
    mothers: "Spinnenmütter",
    all: "Alle",
  },
  figures: "Figuren",
  figureMotion: "Bewegung",
  figureSpeed: "Tempo",
  frontView: "Vorderansicht",
  extras: "Extras",
  figuresInfo: "Jede Figur des Spiels in 3D, mit ihren Bewegungen.",
  saveGame: "Spielstand",
  saved: "Gespeichert in deinem Datenordner.",
  notSaved: "Nicht gespeichert. Wähle, wo deine Daten liegen.",
  chooseStorage: "Speicherort wählen",
  saving: "Speichert …",
  savedShort: "Gespeichert",
  saveFailed: "Nicht gespeichert",
  changeStorage: "Speicherort wechseln",
  records: (games: number, wins: number, pollen: number) =>
    `${String(games)} Spiele, ${String(wins)} gewonnen, Bestwert: ${String(pollen)} Pollen`,
  sevenColor: "Marienkäfer",
  sevenColorNames: {
    red: "Rot",
    yellow: "Gelb",
    orange: "Orange",
    "black-red": "Schwarz, rote Punkte",
    "black-yellow": "Schwarz, gelbe Punkte",
    "black-orange": "Schwarz, orange Punkte",
  },
  back: "Zurück",
  dragHint: "Mit der Maus ziehen: die Figur dreht sich.",
  figureNames: {
    seven: "Seven",
    spider: "Springspinne",
    scarab: "Skarabäus",
    ant: "Flugameise",
    carpenter: "Rossameise",
    fireant: "Feuerameise",
    leafcutter: "Blattschneiderameise",
    mosquito: "Tigermücke",
    anopheles: "Malariamücke",
    firefly: "Glühwürmchen",
    glowworm: "Glühwürmchen-Weibchen",
    caterpillar: "Raupe",
    peacock: "Tagpfauenaugen-Raupe",
    processionary: "Prozessionsspinner",
    earwig: "Ohrwurm",
    beetle: "Nashornkäfer",
    chafer: "Rosenkäfer",
    guard: "Wächterameise",
    bombardier: "Bombardierkäfer",
    mortar: "Mörserkäfer",
    stinkbug: "Stinkwanze",
    wasp: "Wespe",
    nest: "Wespennest",
    hornet: "Hornisse",
    weaver: "Kreuzspinne",
    argiope: "Wespenspinne",
    mother: "Spinnenmutter",
    eggsac: "Eikokon",
    spiderling: "Jungspinne",
    bigcaterpillar: "Große Raupe",
    antqueen: "Ameisenkönigin",
    soldier: "Soldatin",
    bearer: "Trägerameise",
  },
  figureInfos: {
    seven:
      "Ein Siebenpunkt-Marienkäfer mit Fliegerbrille. Seine Punkte sind seine Leben. Er brennt mit einer Linse, spuckt Kirschkerne und sprüht Gas.",
    spider:
      "Die Mechanikerin von Seven. Sie näht ihm Rüstung aus Seide und bindet neue Waffen mit ihren Fäden an ihn.",
    scarab:
      "Ein alter Skarabäus mit einer Krone aus sechs goldenen Zähnen. Er findet seinen Weg an den Sternen der Milchstraße, und Seven hört auf seinen Rat.",
    ant: "Fliegt mit den anderen im Block und spuckt Tropfen aus Ameisensäure.",
    carpenter:
      "Schwarz, groß und sehr zäh. Sie spuckt wie die Flugameise. Triff sie, und sie öffnet ihre Kiefer und stürzt sich direkt auf Seven.",
    fireant:
      "Klein, feuerrot, mit Stachel. Stirbt eine, werden ihre Nachbarn wütend: Sie blinken und spucken viel schneller. Schieß den Block vom Rand her ab.",
    leafcutter:
      "Schneidet Blattstücke ab und lässt sie fallen. Die Blätter segeln als Vorhang herab und fangen deine Kerne. Such die Lücken, verbrenn die Blätter mit dem Glas, oder nimm das Gas: Es zieht hindurch.",
    mosquito: "Zielt im Trupp auf Seven, blinkt und sticht in gerader Linie zu.",
    anopheles:
      "Braun, mit gefleckten Flügeln und zwei langen Tastern neben dem Stachel. Ihr Stich hat einen Knick: Nach einem kurzen Sturz dreht sie sich wieder zu dir, blinkt und sticht weiter.",
    caterpillar:
      "Schwebt an einem Seidenfaden herab. Nahe bei Seven schwillt sie an, blinkt und platzt.",
    glowworm:
      "Das Weibchen kann nicht fliegen. Es sitzt auf einem hohen Grashalm, und sein Hinterleib leuchtet. Blitzt es, verlassen die nächsten Männchen den Schwarm und kreisen tief im Feld um es herum. Schieß es zuerst ab.",
    firefly:
      "Blinkt in seinem eigenen Takt und spuckt, wenn es am hellsten leuchtet. Der Schwarm findet langsam in einen Takt: Dann blitzen alle zusammen und spucken eine Salve. Ein Treffer bringt ein Glühwürmchen aus dem Takt.",
    peacock:
      "Die Raupe des Tagpfauenauges: schwarz, mit weißen Punkten und Dornen. Wo sie auch platzt, sie schießt ihre Dornen in zwei Ringen, und ein Dorn fliegt auf dich zu.",
    processionary:
      "Kriecht Kopf an Schwanz in einer langen Kette auf ihrem eigenen Seidenfaden. Die Kette schließt jede Lücke. Triff den Kopf, und die nächste Raupe führt sofort.",
    earwig:
      "Seine Flügeldecken sind sein Panzer. Die Fächer öffnet er nur für den Flug quer über das Feld, Zange voran.",
    beetle:
      "Drei Panzerplatten. Ohne sie wird er wütend: sein Rücken glüht rot, und er stößt dreimal zu.",
    chafer:
      "Sein glänzender grüner Panzer ist ein Spiegel: Der Strahl des Brennglases prallt ab. Pass auf, wenn du unter ihm bist: Er klappt die Flügel zu und fällt wie ein Stein.",
    guard:
      "Eine Flugameise mit Panzer: Die meisten Treffer prallen ab. Sie rollt sich zur Kugel ein, blitzt auf und prallt durch das Feld. Als Kugel ist sie unverwundbar. Danach ist sie benommen: Jetzt schieß.",
    bombardier:
      "Dreht Seven den Rücken zu und schießt mit einem Knall einen Fächer aus drei heißen Tropfen.",
    mortar:
      "Ein eisernes Rohr auf dem Rücken. Er schießt eine heiße Blase hoch dorthin, wo du warst. Ein Ring am Boden zeigt die Stelle: Dort platzt die Blase in einen Ring aus Tropfen.",
    stinkbug:
      "Pumpt sich auf und wirft Stinkbomben auf Seven. Ihre Wolken bleiben. Noch tot hinterlässt sie eine große Wolke.",
    wasp: "Schwärmt um ihr Nest. Sie summt und jagt Seven dann im Bogen. Ein Haken zur Seite lässt sie vorbeifliegen.",
    nest: "Papier in Schichten. Alle paar Sekunden kriecht eine Wespe heraus. Zerstörst du es, werden seine Wespen rasend.",
    hornet:
      "Groß, braun und golden, und zäh. Sie jagt allein und gibt nicht auf: Sie wendet und kommt ein zweites Mal. Ihr Stich kostet zwei Punkte.",
    weaver:
      "Spinnt ein Netz, das deine Kerne fängt. Bist du unter ihr, lässt sie sich fallen und beißt. Sie flickt jedes Loch, und dann ist sie offen für Treffer.",
    mother:
      "Eine Raubspinne. Sie schwingt an ihrem Faden über dem Feld und trägt ihren Eikokon. Solange sie lebt, spinnt sie einen neuen.",
    eggsac:
      "Er reift unter seiner Mutter. Ist er reif, platzt er, und eine Brut Jungspinnen schwärmt aus. Schieß ihn vorher ab: Dann kommt nichts heraus.",
    spiderling:
      "Klein, gelb und schwach, aber viele. Sie schwärmen aus dem Eikokon und krabbeln auf dich zu. Jeder Treffer tötet eine. Das Gas ist gut gegen den Schwarm.",
    argiope:
      "Gelb und schwarz wie eine Wespe. Durch die Mitte ihres Netzes läuft ein weißes Zickzack-Band: Deine Kerne prallen davon zurück. Brenn das Band durch, oder reiß daneben ein Loch, um die Spinne herauszulocken.",
    bigcaterpillar:
      "Der Mini-Boss des Tutorials. Sie frisst ihr Blatt an einem Zweig. Hebt sie den Kopf zum Spucken oder Schreien, schieß auf den Kopf: Dort ist sie schwach. Ihre Schreie rufen kleine Raupen.",
    antqueen:
      "Der Boss des Ameisennests. Vier Trägerameisen tragen sie in einem Eichelhütchen von Platz zu Platz. Sie sprüht Säurefächer, schleudert Säureringe, rammt quer durch das Feld und befiehlt ihren Soldatinnen. Biegt sich ihr riesiger Hinterleib oder schwillt er an, liegt seine helle Haut offen: Dort schieß hin. Ihre Träger tragen Panzer, und für einen toten kommt ein neuer. Schieß alle vier schnell ab, dann stürzt sie.",
    soldier:
      "Eine Soldatin der Ameisenkönigin: eine große Arbeiterin mit großen Kiefern. Sie stürzt sich in gerader Linie auf dich, fliegt unten hinaus und kommt von oben wieder. Weich ihrer Linie aus.",
    bearer:
      "Eine Trägerin der Ameisenkönigin: eine Flugameise mit Panzer am Rand ihres Eichelhütchens. Ihr Panzer fängt den Großteil jedes Treffers ab. Berühre sie nicht. Mit weniger Trägern fliegt die Königin langsamer, und nach wenigen Sekunden kommt ein neuer Träger. Ohne Träger stürzt sie aus dem Bild und kommt kurz danach mit vier neuen von unten wieder.",
  },
  motionNames: {
    hover: "Schweben",
    idle: "Bereit",
    wave: "Winken",
    work: "Nähen",
    jump: "Springen",
    stars: "Sterne lesen",
    advise: "Rat geben",
    laugh: "Lachen",
    spray: "Sprühen",
    shoot: "Schuss",
    reload: "Nachladen",
    empty: "Tank leer",
    win: "Sieg",
    enter: "Einfliegen",
    spit: "Spucken",
    aim: "Zielen",
    warn: "Blinken",
    dive: "Stechen",
    fuse: "Zünden",
    chain: "Kette",
    cling: "Am Halm",
    crawl: "Krabbeln",
    glow: "Leuchten",
    ripen: "Reifen",
    call: "Locken",
    eat: "Fressen",
    command: "Befehlen",
    roar: "Brüllen",
    rear: "Aufrichten",
    snap: "Zwicken",
    sweep: "Angriff",
    ram: "Rammen",
    rush: "Eilen",
    swell: "Anschwellen",
    burst: "Säurering",
    stuck: "Benommen",
    curl: "Einrollen",
    roll: "Rollen",
    dazed: "Benommen",
    recoil: "Knall",
    charge: "Aufpumpen",
    release: "Stinkbombe",
    hang: "Hängen",
    hatch: "Schlüpfen",
    crack: "Risse",
    emerge: "Herauskriechen",
    buzz: "Summen",
    hunt: "Jagen",
    rage: "Wut",
    plunge: "Sturzflug",
    drop: "Fallen",
    sit: "Sitzen",
    lower: "Abseilen",
    spin: "Spinnen",
    threat: "Drohen",
    bite: "Beißen",
    climb: "Klettern",
    mend: "Flicken",
    hit: "Treffer",
    death: "Tod",
  },
  sceneNames: {
    garden: "Garten",
    pond: "Teich",
    sunflowers: "Sonnenblumen",
    autumn: "Herbst",
    greenhouse: "Gewächshaus",
    cellar: "Keller",
    antnest: "Ameisenbau",
    picnic: "Picknick",
    forest: "Waldboden",
    cave: "Höhle",
    night: "Nacht",
  },
  controls:
    "Maus: fliegen · Links: Waffe · Rechts oder F: Spezial · Rad, 1, 2: Waffe wechseln · Esc: Pause",
  pause: "Pause",
  resume: "Weiter",
  mainMenu: "Hauptmenü",
  won: "Gewonnen",
  lost: "Verloren",
  lostLine: "Sieben Punkte. Alle weg.",
  again: "Nochmal",
  pollenCollected: (score) => `Pollen gesammelt: ${String(score)}`,
  campaign: "Kampagne",
  freePlay: "Freies Spiel",
  mapTitle: "Kampagne",
  partNames: { tutorial: "Tutorial · Der Garten" },
  levelNames: {
    "first-wings": "Erste Flügel",
    toolbox: "Werkzeugkiste",
    "mini-boss": "Mini-Boss",
  },
  bossLevel: "Bosskampf",
  levelProgress: "Weg zum Ziel",
  pollenSummary: "Deine Pollen",
  pollenJar: (pollen, dropped) => `Pollen gesammelt: ${String(pollen)} von ${String(dropped)}`,
  levels: "Level",
  levelLabel: (number, name, cleared) =>
    `Level ${String(number)}: ${name}${cleared ? " (geschafft)" : ""}`,
  pollenOwned: (pollen) => `Deine Pollen: ${String(pollen)}`,
  campaignDone: "Tutorial geschafft! Kapitel 1 kommt bald.",
  levelWon: "Level geschafft!",
  noDamageBonus: (bonus) => `Bonus ohne Schaden: +${String(bonus)}`,
  next: "Weiter",
  toMap: "Zur Karte",
  language: "Sprache",
  fullscreen: "Vollbild",
  exitFullscreen: "Vollbild beenden",
  noWebGlTitle: "Das Spiel braucht WebGL 2",
  noWebGlText:
    "Dein Browser kann das Bild des Spiels nicht zeichnen. Öffne die Seite in einem aktuellen Chrome oder Edge.",

  lives: (spots, all) => `Leben: ${String(spots)} von ${String(all)} Punkten`,
  seedsLeft: (seeds, all) => `Kerne: ${String(seeds)} von ${String(all)}`,
  clockSeeds: (seeds, all) => `Flugsamen: ${String(seeds)} von ${String(all)}`,
  tankPressure: "Druck im Tank",
  gaugeGas: "GAS",
  lensHeat: "Hitze der Linse",
  gaugeHeat: "HITZE",
  weaponLabels: {
    lens: "Glas",
    seeds: "Kerne",
    dandelion: "Puste",
    spray: "Gas",
  },
  charges: (name, charges, all) => `${name}: ${String(charges)} von ${String(all)}`,
  specialKey: "Rechte Maustaste oder F",
  fireKey: "Linke Maustaste oder Leertaste",
  level: "Stufe",
  firePower: (level, all) => `Feuerkraft: Stufe ${String(level)} von ${String(all)}`,
  score: (score) => `Pollen: ${String(score)}`,

  shots: SHOTS_GERMAN,
  moreSeeds: "Mehr Kerne",
  strongerSeeds: "Stärkere Kerne",
  moreFluff: "Mehr Flugsamen",
  strongerFluff: "Stärkere Flugsamen",
  gasStreams: (count) => `${String(count)} Gasstrahlen`,
  hotterLens: "Heißerer Strahl",

  debugFramesPerSecond: "Bilder pro Sekunde",
  debugPuffs: "Gaswolken",
  debugEnemies: "Gegner",
  debugDrops: "Tropfen",
  debugPointer: "Mauszeiger",
  debugLocked: "gefangen",
  debugFree: "frei",
  debugHitAreas: "Trefferzonen zeigen",
  debugImmortal: "Unverwundbar",
  debugRefill: "Spezial auffüllen",
  debugTime: "Zeit",
  debugFirePower: "Feuerkraft",
  debugOneTick: "Ein Tick weiter",
  debugPauseFirst: "Für die Knöpfe: zuerst mit Esc pausieren.",
};

/** The default language of the game. */
export const DEFAULT_LANGUAGE: Language = "en";

export const TEXTS: Record<Language, Texts> = { en: ENGLISH, de: GERMAN };

/** The name of each language in the language itself, for the language switch. */
export const LANGUAGE_NAMES: Record<Language, string> = { en: "English", de: "Deutsch" };

/** The texts of the language that the player picked. A component alone, as in a unit test, gets the default language. */
export const TextsContext = createContext<Texts>(TEXTS[DEFAULT_LANGUAGE]);

export function useTexts(): Texts {
  return useContext(TextsContext);
}
