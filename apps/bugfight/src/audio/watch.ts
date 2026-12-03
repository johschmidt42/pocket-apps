import type { EnemyKindName } from "../content/enemies.ts";
import type { SoundName } from "../content/sounds.ts";
import { FEW_SPOTS } from "../content/tuning.ts";
import type { Screen } from "../game/flow.ts";
import { isQueenPeeking } from "../sim/antqueen.ts";
import type { Enemy, GameState } from "../sim/state.ts";

/**
 * Most attacks of the enemies are states of the enemy, not events: a beetle that warns, rams and sticks in the
 * ground. The watcher compares each picture with the last one and finds the moments that have a sound: an enemy that
 * starts a state, a weapon that loads or is ready again, Seven in a stink cloud, a new wave, the pause.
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
  bombardier: { aiming: "bombardierAim" },
  mortar: { aiming: "bombardierAim" },
  stinkbug: { charging: "stinkCharge" },
  nest: { hatching: "nestHatch" },
  wasp: { buzzing: "mosquitoWarn", hunting: "waspHunt" },
  hornet: { buzzing: "mosquitoWarn", hunting: "hornetHunt", turning: "chaferDrop" },
  processionary: { crawling: "processionMarch" },
  weaver: SPIDER_STATES,
  argiope: SPIDER_STATES,
  mother: { lowering: "spiderLower" },
  bigcaterpillar: {
    entering: "bossIntro",
    eating: "bossEat",
    rearing: "bossRear",
    spitting: "bossSpit",
  },
  antqueen: {
    entering: "bossIntro",
    flying: "queenFly",
    bending: "queenBend",
    spraying: "acidSpray",
    swelling: "queenSwell",
    bursting: "ringBurst",
    aiming: "queenAim",
    ramming: "queenRam",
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
  breakTicks: number;
  /** The pollen and the capsules that fall or lie on the field. */
  pollen: number;
  capsules: number;
  safeTicks: number;
  /** True while the beam glances off the mirror shell of a rose chafer. */
  mirror: boolean;
  /** The queens of the ants that peek in at the bottom edge. */
  peeking: Set<number>;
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
    cocoons: new Set(state.cocoons.filter((cocoon) => cocoon.wrapTicks > 0).map(({ id }) => id)),
    rounds: { seeds: gauges.seeds.rounds, dandelion: gauges.dandelion.rounds },
    locked: new Set(
      Object.entries(gauges).flatMap(([weapon, gauge]) => (gauge.locked ? [weapon] : [])),
    ),
    weapon: state.player.weapon,
    stink: state.player.stink,
    breakTicks: state.round.breakTicks,
    pollen: state.loot.filter((loot) => loot.kind === "pollen").length,
    capsules: state.loot.filter((loot) => loot.kind === "capsule").length,
    safeTicks: state.player.safeTicks,
    mirror: state.beam?.mirror === true,
    peeking: new Set(
      state.enemies.flatMap((enemy) =>
        enemy.kind === "antqueen" && isQueenPeeking(enemy) ? [enemy.id] : [],
      ),
    ),
  };
}

/**
 * Makes a watcher. Give it each picture: the state of the game and the screen. It returns the sounds of the changes
 * since the last picture, each once. A new game gives no sounds in its first picture.
 */
export function createWatcher(): (state: GameState, screen: Screen) => SoundName[] {
  let last: Seen | null = null;
  return (state, screen) => {
    const before = last;
    const now = see(state, screen);
    last = now;
    const sounds = new Set<SoundName>();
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
        sounds.add("bossSwing");
      }
    }
    if (before.screen === "playing" && screen === "paused") sounds.add("uiPause");
    if (before.screen === "paused" && screen === "playing") sounds.add("uiResume");
    // A new game starts its ticks again: its first picture has no sounds.
    if (state.tick < before.tick || screen !== "playing") return [...sounds];

    for (const enemy of state.enemies) {
      const was = before.enemies.get(enemy.id);
      const sound =
        was === undefined ? ARRIVAL_SOUNDS[enemy.kind] : STATE_SOUNDS[enemy.kind]?.[enemy.state];
      if (sound !== undefined && was !== enemy.state) sounds.add(sound);
      // A spider mother swings through the middle under her anchor: there she is fastest, and her thread whooshes.
      const side = now.sides.get(enemy.id);
      const wasSide = before.sides.get(enemy.id);
      if (side !== undefined && wasSide !== undefined && side !== wasSide)
        sounds.add("spiderSwing");
      if (enemy.kind === "fireant" && enemy.alarmTicks > 0 && !before.alarmed.has(enemy.id)) {
        sounds.add("fireantAlarm");
      }
    }
    if ([...now.cocoons].some((id) => !before.cocoons.has(id))) sounds.add("silkWrap");
    // The drum or the clock of the weapon in the hand loads after it was empty: a click for each round.
    const weapon = MAGAZINES.find((magazine) => magazine === state.player.weapon);
    if (
      weapon !== undefined &&
      before.locked.has(weapon) &&
      now.rounds[weapon] > before.rounds[weapon]
    ) {
      sounds.add("reloadTick");
    }
    if (carried(state).some((name) => before.locked.has(name) && !now.locked.has(name))) {
      sounds.add("weaponReady");
    }
    if (now.weapon !== before.weapon) sounds.add("weaponSwitch");
    if (now.stink > before.stink) sounds.add("sevenGag");
    if (before.breakTicks > 0 && now.breakTicks === 0) sounds.add("waveStart");
    if (now.pollen > before.pollen) sounds.add("lootDrop");
    if (now.capsules > before.capsules) sounds.add("capsuleAppear");
    if (before.safeTicks > 0 && now.safeTicks === 0) sounds.add("shieldEnd");
    if (now.mirror && !before.mirror) sounds.add("beamGlance");
    // The queen peeks in at the bottom edge before she comes back: her chitter.
    if ([...now.peeking].some((id) => !before.peeking.has(id))) sounds.add("queenAim");
    // With few spots, Seven's heart beats: the sound plays again after its interval (see `game-sounds.ts`).
    const { spots } = state.player;
    if (spots > 0 && spots <= FEW_SPOTS && state.over === null) sounds.add("heartbeat");
    return [...sounds];
  };
}
