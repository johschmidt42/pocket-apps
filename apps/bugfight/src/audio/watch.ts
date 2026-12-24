import type { EnemyKindName } from "../content/enemies.ts";
import type { SoundName } from "../content/sounds.ts";
import { FEW_SPOTS } from "../content/tuning.ts";
import type { Screen } from "../game/flow.ts";
import type { Enemy, GameState } from "../sim/state.ts";

/**
 * Most attacks of the enemies are states of the enemy, not events: a beetle that warns, rams and sticks in the
 * ground. The watcher compares each picture with the last one and finds the moments that have a sound: an enemy that
 * starts a state, a weapon that loads or is ready again, Seven in a stink cloud, the pause.
 */

/** The states of a spider that weaves a web: the orb weaver and the wasp spider. */
const SPIDER_STATES: Partial<Record<Enemy["state"], SoundName>> = {
  lowering: "spiderLower",
  spinning: "webSpin",
  running: "spiderScuttle",
  climbing: "spiderClimb",
  threatening: "spiderThreat",
  biting: "spiderBite",
  dropping: "spiderLower",
};

/** The sound when an enemy of this kind starts this state. */
const STATE_SOUNDS: Partial<Record<EnemyKindName, Partial<Record<Enemy["state"], SoundName>>>> = {
  carpenter: { rage: "enemyRage" },
  mosquito: { warning: "mosquitoWarn", diving: "mosquitoDive" },
  anopheles: {
    warning: "mosquitoWarn",
    diving: "mosquitoDive",
    kinking: "mosquitoWarn",
    plunging: "mosquitoDive",
  },
  caterpillar: { falling: "caterpillarDrop", fusing: "fuseHiss" },
  peacock: { falling: "caterpillarDrop" },
  earwig: { snapping: "earwigSnap", sweeping: "chaferDrop" },
  beetle: { warning: "beetleWarn", ramming: "beetleRam", stuck: "beetleStuck" },
  chafer: { warning: "beetleWarn", dropping: "chaferDrop" },
  guard: { curling: "beetleWarn", rolling: "guardRoll", dazed: "guardDazed" },
  bombardier: { aiming: "bombardierAim", recoiling: "beetleRecoil" },
  mortar: { aiming: "bombardierAim", recoiling: "beetleRecoil" },
  stinkbug: { charging: "stinkCharge" },
  nest: { hatching: "nestHatch" },
  wasp: { buzzing: "mosquitoWarn", hunting: "waspHunt" },
  // The hornet turns back with a short whoosh (the sound of a chafer that drops).
  hornet: { buzzing: "mosquitoWarn", hunting: "hornetHunt", turning: "chaferDrop" },
  harlequinlead: {
    showing: "harlequinShow",
    diving: "harlequinDive",
    aiming: "mosquitoWarn",
  },
  harlequin: {
    signaling: "mosquitoWarn",
    diving: "harlequinDive",
    confused: "harlequinConfused",
  },
  cuckoowasp: { aiming: "mosquitoWarn" },
  // The other sounds of the woodlice and the cockroaches are events.
  woodlouse: { winding: "louseWind" },
  cockroach: { shivering: "roachWarn" },
  // The house fly: the fruit flies and the greenbottles have events.
  housefly: { warning: "flyWarn", charging: "houseflyDash", rubbing: "houseflyRub" },
  greenbottle: { opening: "greenbottleBay" },
  // The last water strider leaps. Its knock is an event.
  strider: { crouching: "beetleWarn", leaping: "striderLeap" },
  // The wheel of two damselflies, their dart and their gasp; the mark and the fall of a mayfly.
  damselfly: { circling: "damselflyWheel", darting: "damselflyDart", winded: "damselflyWinded" },
  mayfly: { hanging: "mayflyMark", falling: "mayflyFall" },
  // The cellar spider comes down, walks, whirls its loop and gets dizzy. Its whirl and its silk are events.
  cellarspider: {
    lowering: "cellarSpiderLower",
    striding: "cellarSpiderStride",
    winding: "lassoSwing",
    dizzy: "cellarSpiderDizzy",
  },
  processionary: { crawling: "processionMarch" },
  weaver: SPIDER_STATES,
  argiope: SPIDER_STATES,
  mother: { lowering: "spiderLower" },
  bearer: { rushing: "bearerRush", fleeing: "bearerFlee" },
  bigcaterpillar: {
    entering: "bossIntro",
    eating: "bossEat",
    rearing: "bossRear",
    spitting: "bossSpit",
  },
  seedcracker: { entering: "bossIntro", rising: "bossLeap" },
  // The prototypes of two mini bosses. The bullet ant bursts out of her burrow with an event ("burrow-burst").
  giantcutter: {
    entering: "bossIntro",
    rising: "cutterEmerge",
    winding: "cutterFan",
    whetting: "cutterWhet",
    dizzy: "cutterDizzy",
  },
  bulletant: {
    entering: "bossIntro",
    aiming: "laneWarn",
    returning: "bulletDash",
    panting: "bulletPant",
    rearing: "bulletRear",
  },
  // The giant centipede: its run, its venom and its burst are events.
  centipede: {
    entering: "bossIntro",
    tensing: "centipedeRattle",
    rearing: "bulletRear",
    eyeing: "laneWarn",
    closing: "jawOpen",
    dizzy: "cutterDizzy",
  },
  // The harvestman: its feet, its drops and its stink are events.
  harvestman: {
    entering: "bossIntro",
    sweeping: "laneWarn",
    hunting: "bossRear",
    springing: "bossLeap",
    sitting: "cutterDizzy",
    swelling: "stinkCharge",
  },
  // The Master Builder: its throws and its things are events.
  caddis: {
    entering: "bossIntro",
    winding: "caddisWind",
    tucking: "caddisTuck",
    coiling: "caddisCoil",
    backing: "caddisTuck",
    dizzy: "caddisDizzy",
    dazed: "caddisDizzy",
    panting: "caddisPant",
  },
  // The Deathwatch: its knocks and the ticks of its clock are events.
  deathwatch: {
    entering: "bossIntro",
    listening: "deathwatchListen",
    lovesick: "deathwatchLove",
    humming: "deathwatchHum",
    dizzy: "deathwatchDizzy",
  },
  // The stag beetle: most of his moments are events. A lane of his flight has the warning of a lane.
  stagbeetle: {
    entering: "bossIntro",
    hooking: "beetleRecoil",
    rearing: "beetleWarn",
    dipping: "beetleRecoil",
    aiming: "laneWarn",
  },
  // The Lord of the Flies: each warning has its sound.
  flylord: {
    entering: "bossIntro",
    squatting: "beetleWarn",
    tucking: "beetleRecoil",
    gulping: "beetleRecoil",
    twitching: "laneWarn",
    dizzy: "cutterDizzy",
  },
  // The Cockroach King: all other moments are events.
  roachking: { entering: "bossIntro", rummaging: "roachRummage", upended: "roachUpended" },
  // The wasp queen: most of her moments are events.
  waspqueen: { entering: "bossIntro", panting: "waspQueenPant", curling: "queenSwell" },
  // The Emperor Dragonfly: the warnings of the larva, and the rest on the lily pad. The rest of its moments are events.
  dragonfly: {
    entering: "bossIntro",
    masking: "laneWarn",
    sucking: "bombardierAim",
    stuck: "beetleStuck",
    glaring: "hoverWarn",
    basking: "cutterDizzy",
  },
  // The Iron Woodlouse: all its other moments are events.
  ironwoodlouse: { entering: "bossIntro" },
  // The praying mantis: all her other moments are events.
  mantis: { entering: "bossIntro" },
  // The Green Knight: all his other moments are events.
  greenknight: { entering: "bossIntro" },
  // The Thorn King snores in his entrance. All his moments are events.
  // The Fog Crow: all her other moments are events.
  fogcrow: { entering: "bossIntro" },
  // The Atlas Moth: its weak moments on the floor. Its attacks are events.
  atlasmoth: { entering: "bossIntro", grounded: "cutterDizzy", dazed: "cutterDizzy" },
  // The Count: all his other moments are events.
  count: { entering: "bossIntro", stunned: "cutterDizzy", panting: "bulletPant" },
  // The Black Biker: all its other moments are events.
  blackbiker: { entering: "bossIntro", crashed: "cutterDizzy" },
  bikerbee: { aiming: "mosquitoWarn" },
  // The Blind Watchman: all his other moments are events.
  watchman: { entering: "bossIntro", stunned: "cutterDizzy" },
  // The Diva: all her other moments are events.
  diva: { entering: "bossIntro" },
  // The Drillmaster: all his other moments are events.
  drillmaster: { entering: "bossIntro" },
  hatchling: { aiming: "mosquitoWarn" },
  giantmosquito: { entering: "bossIntro" },
  waspguard: { hatching: "waspGuardHatch", aiming: "mosquitoWarn" },
  antqueen: {
    entering: "bossIntro",
    flying: "queenFly",
    bending: "queenBend",
    spraying: "acidSpray",
    swelling: "queenSwell",
    bursting: "ringBurst",
    aiming: "queenAim",
    ramming: "queenRam",
    // Her smash: she stops at the mark and swells, then the ring bursts out.
    halting: "queenHalt",
    blasting: "ringBurst",
    // Her whirl: her back part swells as before her ring, then the jets turn.
    winding: "queenSwell",
    whirling: "acidWhirl",
    returning: "queenFly",
    rising: "queenRise",
  },
};

/** The sound of an enemy of this kind that comes into the field in this state. */
const ARRIVAL_SOUNDS: Partial<Record<EnemyKindName, SoundName>> = {
  bearer: "bearerArrive",
  spiderling: "spiderScuttle",
  // A spider mother spins a new egg sac.
  eggsac: "webSpin",
};

/** The swing of the twig of the big caterpillar at which a turn of its rocking creaks, in radians. */
const CREAK_SWING = 0.2;

/** The weapons whose drum or clock loads round by round. */
const MAGAZINES = ["seeds", "dandelion"] as const;

/** The weapons that Seven carries: the primary weapon and the gas. The others load too, but silently. */
function carried(state: GameState): string[] {
  return [state.player.weapon, "spray"];
}

/** What the watcher keeps of the last picture. */
type Seen = {
  tick: number;
  screen: Screen;
  enemies: Map<number, Enemy["state"]>;
  swings: Map<number, { swing: number; up: boolean }>;
  /** The side of each spider mother on her thread: left (true) or right of her anchor. */
  sides: Map<number, boolean>;
  alarmed: Set<number>;
  cocoons: Set<number>;
  rounds: Record<(typeof MAGAZINES)[number], number>;
  locked: Set<string>;
  weapon: string;
  stink: number;
  /** The pollen and the drops that fall or lie on the field. */
  pollen: number;
  drops: number;
  safeTicks: number;
  /** True while the beam glances off the mirror shell of a rose chafer. */
  mirror: boolean;
  /** The wasps that are angry: their nest broke. */
  angry: Set<number>;
};

function see(state: GameState, screen: Screen): Seen {
  const { gauges } = state.player;
  return {
    tick: state.tick,
    screen,
    enemies: new Map(state.enemies.map((enemy) => [enemy.id, enemy.state])),
    swings: new Map(
      state.enemies.flatMap((enemy) =>
        enemy.kind === "bigcaterpillar" ? [[enemy.id, { swing: enemy.swing, up: true }]] : [],
      ),
    ),
    sides: new Map(
      state.enemies.flatMap((enemy) =>
        enemy.kind === "mother" && enemy.state === "swinging" ? [[enemy.id, enemy.aimX < 0]] : [],
      ),
    ),
    alarmed: new Set(
      state.enemies.flatMap((enemy) =>
        enemy.kind === "fireant" && enemy.alarmTicks > 0 ? [enemy.id] : [],
      ),
    ),
    // Ice has its own sound (`frost-freeze`).
    cocoons: new Set(
      state.cocoons
        .filter((cocoon) => cocoon.wrapTicks > 0 && cocoon.ice !== true)
        .map(({ id }) => id),
    ),
    rounds: { seeds: gauges.seeds.rounds, dandelion: gauges.dandelion.rounds },
    locked: new Set(
      Object.entries(gauges).flatMap(([weapon, gauge]) => (gauge.locked ? [weapon] : [])),
    ),
    weapon: state.player.weapon,
    stink: state.player.stink,
    pollen: state.loot.filter((loot) => loot.kind === "pollen").length,
    drops: state.loot.filter((loot) => loot.kind === "drop").length,
    safeTicks: state.player.safeTicks,
    mirror: state.beam?.mirror === true,
    angry: new Set(
      state.enemies.flatMap((enemy) => (enemy.kind === "wasp" && enemy.angry ? [enemy.id] : [])),
    ),
  };
}

/** A sound that the watcher heard, and its place in the field from the left to the right (null: no place). */
export type Heard = { name: SoundName; x: number | null };

/**
 * Makes a watcher. Give it each picture: the state of the game and the screen. It returns the sounds of the changes
 * since the last picture, each once, at the place of the first change. A new game gives no sounds in its first picture.
 */
export function createWatcher(): (state: GameState, screen: Screen) => Heard[] {
  let last: Seen | null = null;
  return (state, screen) => {
    const before = last;
    const now = see(state, screen);
    last = now;
    const sounds = new Map<SoundName, number | null>();
    const hear = (name: SoundName, x: number | null = null) => {
      if (!sounds.has(name)) sounds.set(name, x);
    };
    const heard = () => [...sounds].map(([name, x]) => ({ name, x }));
    const enemyX = (id: number) => state.enemies.find((enemy) => enemy.id === id)?.x ?? null;
    const sevenX = state.player.x;
    if (before === null) return [];
    // The direction of the swing of the big caterpillar, also in the pause: else a turn could hide in it.
    for (const enemy of state.enemies) {
      if (enemy.kind !== "bigcaterpillar") continue;
      const swung = before.swings.get(enemy.id);
      const up =
        swung === undefined
          ? true
          : enemy.swing === swung.swing
            ? swung.up
            : enemy.swing > swung.swing;
      now.swings.set(enemy.id, { swing: enemy.swing, up });
      if (
        screen === "playing" &&
        state.tick > before.tick &&
        swung !== undefined &&
        up !== swung.up &&
        Math.abs(enemy.swing) > CREAK_SWING
      ) {
        hear("bossSwing", enemy.x);
      }
    }
    if (before.screen === "playing" && screen === "paused") hear("uiPause");
    if (before.screen === "paused" && screen === "playing") hear("uiResume");
    // A new game starts its ticks again: its first picture has no sounds.
    if (state.tick < before.tick || screen !== "playing") return heard();

    for (const enemy of state.enemies) {
      const was = before.enemies.get(enemy.id);
      const sound =
        was === undefined ? ARRIVAL_SOUNDS[enemy.kind] : STATE_SOUNDS[enemy.kind]?.[enemy.state];
      // A processionary caterpillar that calms down after a wave of hairs does not come in again.
      const calms = was === "bristling";
      // A harlequin whose wing mate died signals in fury.
      const furious = enemy.kind === "harlequin" && enemy.furious && enemy.state === "signaling";
      const own = furious ? "harlequinFurious" : sound;
      if (own !== undefined && was !== enemy.state && !calms) hear(own, enemy.x);
      // A spider mother swings through the middle under her anchor: there she is fastest, and her thread whooshes.
      const side = now.sides.get(enemy.id);
      const wasSide = before.sides.get(enemy.id);
      if (side !== undefined && wasSide !== undefined && side !== wasSide)
        hear("spiderSwing", enemy.x);
      if (enemy.kind === "fireant" && enemy.alarmTicks > 0 && !before.alarmed.has(enemy.id)) {
        hear("fireantAlarm", enemy.x);
      }
    }
    const wrapped = [...now.cocoons].find((id) => !before.cocoons.has(id));
    if (wrapped !== undefined) hear("silkWrap", enemyX(wrapped));
    // The drum or the clock of the weapon in the hand loads after it was empty: a click for each round.
    const weapon = MAGAZINES.find((magazine) => magazine === state.player.weapon);
    if (
      weapon !== undefined &&
      before.locked.has(weapon) &&
      now.rounds[weapon] > before.rounds[weapon]
    ) {
      hear("reloadTick", sevenX);
    }
    if (carried(state).some((name) => before.locked.has(name) && !now.locked.has(name))) {
      hear("weaponReady", sevenX);
    }
    if (now.weapon !== before.weapon) hear("weaponSwitch", sevenX);
    if (now.stink > before.stink) hear("sevenGag", sevenX);
    // New loot comes at the end of the list.
    const newest = (kind: "pollen" | "drop") =>
      state.loot.findLast((loot) => loot.kind === kind)?.x ?? null;
    if (now.pollen > before.pollen) hear("lootDrop", newest("pollen"));
    if (now.drops > before.drops) hear("dropAppear", newest("drop"));
    if (before.safeTicks > 0 && now.safeTicks === 0) hear("shieldEnd", sevenX);
    if (now.mirror && !before.mirror) hear("beamGlance", state.beam?.x ?? null);
    const angry = [...now.angry].find((id) => !before.angry.has(id));
    if (angry !== undefined) hear("waspsAngry", enemyX(angry));
    // With few spots, Seven's heart beats (in the middle: it is in the head of the player). The sound plays again after
    // its interval (see `game-sounds.ts`).
    const { spots } = state.player;
    if (spots > 0 && spots <= FEW_SPOTS && state.over === null) hear("heartbeat");
    return heard();
  };
}
