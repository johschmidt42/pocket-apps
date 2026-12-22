import { describe, expect, it } from "vitest";
import { FEW_SPOTS } from "../content/tuning.ts";
import { BOSS_WAVES, WAVES } from "../content/waves.ts";
import { createState, type Enemy, type GameState } from "../sim/state.ts";
import { createWatcher } from "./watch.ts";

/** A watcher that saw the state once in the game. `next` moves the time on and returns the sounds of the change. */
function watching(state: GameState) {
  const watch = createWatcher();
  expect(watch(state, "playing")).toEqual([]);
  return (screen: "playing" | "paused" = "playing") => {
    state.tick += 1;
    return watch(state, screen).map(({ name }) => name);
  };
}

function enemyOf<K extends Enemy["kind"]>(state: GameState, kind: K): Extract<Enemy, { kind: K }> {
  return state.enemies.find((enemy) => enemy.kind === kind) as Extract<Enemy, { kind: K }>;
}

describe("the watcher of the sounds", () => {
  it("hears an enemy that starts a state with a sound, once", () => {
    const state = createState(1, WAVES.beetles);
    const next = watching(state);
    const beetle = enemyOf(state, "beetle");
    beetle.state = "warning";
    expect(next()).toEqual(["beetleWarn"]);
    expect(next()).toEqual([]);
    beetle.state = "ramming";
    expect(next()).toEqual(["beetleRam"]);
    // A state without a sound is silent.
    beetle.state = "climbing";
    expect(next()).toEqual([]);
  });

  it("hears new carriers of the queen when they come", () => {
    const state = createState(1, BOSS_WAVES.antqueen);
    const carriers = state.enemies.filter((enemy) => enemy.kind === "bearer");
    state.enemies = state.enemies.filter((enemy) => enemy.kind !== "bearer");
    const next = watching(state);
    state.enemies.push(...carriers);
    expect(next()).toEqual(["bearerArrive"]);
    // Their wings beat faster while she rams, and they fly away when she dies.
    for (const carrier of carriers) carrier.state = "rushing";
    expect(next()).toEqual(["bearerRush"]);
    for (const carrier of carriers) carrier.state = "fleeing";
    expect(next()).toEqual(["bearerFlee"]);
  });

  it("hears a spider mother whoosh as she swings through the middle under her anchor", () => {
    const state = createState(1, WAVES.mothers);
    const mother = enemyOf(state, "mother");
    mother.state = "swinging";
    mother.aimX = -0.3;
    const next = watching(state);
    mother.aimX = -0.1;
    expect(next()).toEqual([]);
    mother.aimX = 0.1;
    expect(next()).toEqual(["spiderSwing"]);
    mother.aimX = 0.3;
    expect(next()).toEqual([]);
  });

  it("hears fire ants that get angry", () => {
    const state = createState(1, WAVES.fireants);
    const next = watching(state);
    enemyOf(state, "fireant").alarmTicks = 30;
    expect(next()).toEqual(["fireantAlarm"]);
    expect(next()).toEqual([]);
  });

  it("hears the twig of the big caterpillar creak when it turns in a wide swing", () => {
    const state = createState(1, BOSS_WAVES.bigcaterpillar);
    const boss = enemyOf(state, "bigcaterpillar");
    boss.swing = 0.3;
    const next = watching(state);
    boss.swing = 0.4;
    expect(next()).toEqual([]);
    boss.swing = 0.35;
    expect(next()).toEqual(["bossSwing"]);
    // A turn in the small sway of the wind is silent.
    boss.swing = 0.05;
    expect(next()).toEqual([]);
    boss.swing = 0.06;
    expect(next()).toEqual([]);
    // In the pause, the watcher keeps the direction: the first picture after it creaks only at a real turn.
    boss.swing = 0.3;
    expect(next("paused")).toEqual(["uiPause"]);
    boss.swing = 0.25;
    expect(next("paused")).toEqual([]);
    boss.swing = 0.22;
    expect(next("playing")).toEqual(["uiResume"]);
    boss.swing = 0.25;
    expect(next()).toEqual(["bossSwing"]);
  });

  it("hears a new cocoon, a loaded round, a weapon that is ready, a switch, the stink and a new wave", () => {
    const state = createState(1, WAVES.ants);
    const { gauges } = state.player;
    state.player.weapon = "seeds";
    gauges.seeds.rounds -= 2;
    gauges.seeds.locked = true;
    gauges.dandelion.rounds -= 1;
    gauges.dandelion.locked = true;
    gauges.spray.locked = true;
    state.round.breakTicks = 10;
    const next = watching(state);

    state.cocoons.push({ id: 7, wrapTicks: 30, settleTicks: 0 });
    expect(next()).toEqual(["silkWrap"]);
    // The drum in the hand loads after it was empty. The clock of the Pusteblume loads silently: Seven does not carry it.
    gauges.seeds.rounds += 1;
    gauges.dandelion.rounds += 1;
    expect(next()).toEqual(["reloadTick"]);
    gauges.dandelion.locked = false;
    expect(next()).toEqual([]);
    // The last round loads, and the drum is free again.
    gauges.seeds.locked = false;
    gauges.seeds.rounds += 1;
    expect(next()).toEqual(["reloadTick", "weaponReady"]);
    // The drum loads after a shot too, but that is silent.
    gauges.seeds.rounds -= 1;
    expect(next()).toEqual([]);
    gauges.seeds.rounds += 1;
    expect(next()).toEqual([]);
    // The gas is always in the hand.
    gauges.spray.locked = false;
    expect(next()).toEqual(["weaponReady"]);
    state.player.weapon = "lens";
    expect(next()).toEqual(["weaponSwitch"]);
    state.player.stink = 0.2;
    expect(next()).toEqual(["sevenGag"]);
    // A new wave comes without a sound.
    state.round.breakTicks = 0;
    expect(next()).toEqual([]);
  });

  it("hears the pause and the return to the game, and nothing of the enemies in the pause", () => {
    const state = createState(1, WAVES.beetles);
    const next = watching(state);
    enemyOf(state, "beetle").state = "warning";
    expect(next("paused")).toEqual(["uiPause"]);
    expect(next("playing")).toEqual(["uiResume"]);
  });

  it("is silent in the first picture of a new game", () => {
    const state = createState(1, WAVES.beetles);
    const next = watching(state);
    // A new game starts its ticks again.
    state.tick = -2;
    enemyOf(state, "beetle").state = "warning";
    expect(next()).toEqual([]);
  });

  it("hears loot that drops, a shield that ends, a boss that comes, and a heart with few spots", () => {
    const state = createState(1, BOSS_WAVES.bigcaterpillar);
    state.player.safeTicks = 2;
    const next = watching(state);
    state.loot.push({ kind: "pollen" } as GameState["loot"][number]);
    expect(next()).toEqual(["lootDrop"]);
    state.loot.push({ kind: "drop" } as GameState["loot"][number]);
    expect(next()).toEqual(["dropAppear"]);
    state.player.safeTicks = 0;
    expect(next()).toEqual(["shieldEnd"]);
    enemyOf(state, "bigcaterpillar").state = "entering";
    expect(next()).toEqual(["bossIntro"]);
    state.player.spots = FEW_SPOTS;
    expect(next()).toEqual(["heartbeat"]);
    expect(next()).toEqual(["heartbeat"]);
    // After the end of the game, the heart is silent.
    state.over = "lost";
    expect(next()).toEqual([]);
  });

  it("gives each boss its own pant, and a harlequin its fury after the death of its wing mate", () => {
    const state = createState(1, WAVES.harlequins);
    state.enemies.push(...createState(1, BOSS_WAVES.bulletant).enemies);
    state.enemies.push(...createState(1, BOSS_WAVES.waspqueen).enemies);
    state.enemies.forEach((enemy, index) => (enemy.id = index + 1));
    const next = watching(state);
    enemyOf(state, "bulletant").state = "panting";
    expect(next()).toEqual(["bulletPant"]);
    enemyOf(state, "waspqueen").state = "panting";
    expect(next()).toEqual(["waspQueenPant"]);
    const [calm, furious] = state.enemies.filter((enemy) => enemy.kind === "harlequin");
    calm!.state = "signaling";
    expect(next()).toEqual(["mosquitoWarn"]);
    furious!.furious = true;
    furious!.state = "signaling";
    expect(next()).toEqual(["harlequinFurious"]);
  });

  it("hears the beam glance off a rose chafer, a chain that crawls in, and a new egg sac", () => {
    const state = createState(1, WAVES.processionaries);
    state.beam = { mirror: false } as GameState["beam"];
    // An egg sac that a mother spins comes into the game later. The test makes one from a mother.
    const mother = createState(1, WAVES.mothers).enemies.find((enemy) => enemy.kind === "mother")!;
    const sac = { ...mother, id: 999, kind: "eggsac", state: "ripening" } as unknown as Enemy;
    const next = watching(state);
    state.beam = { mirror: true } as GameState["beam"];
    expect(next()).toEqual(["beamGlance"]);
    enemyOf(state, "processionary").state = "crawling";
    expect(next()).toEqual(["processionMarch"]);
    // It bristles up and calms down again: it did not come in a second time.
    enemyOf(state, "processionary").state = "bristling";
    next();
    enemyOf(state, "processionary").state = "crawling";
    expect(next()).toEqual([]);
    state.enemies.push(sac);
    expect(next()).toEqual(["webSpin"]);
  });

  it("hears the wasps get angry, and the recoil of a bombardier beetle", () => {
    const state = createState(1, WAVES.wasps);
    state.enemies.push(...createState(1, WAVES.bombardiers).enemies);
    const next = watching(state);
    const wasp = state.enemies.find((enemy) => enemy.kind === "wasp");
    expect(wasp).toBeDefined();
    if (wasp?.kind === "wasp") wasp.angry = true;
    expect(next()).toEqual(["waspsAngry"]);
    enemyOf(state, "bombardier").state = "recoiling";
    expect(next()).toEqual(["beetleRecoil"]);
  });

  it("hears each change at its place in the field", () => {
    const state = createState(1, WAVES.wasps);
    state.enemies.push(...createState(1, WAVES.bombardiers).enemies);
    const watch = createWatcher();
    watch(state, "playing");
    const wasp = state.enemies.find((enemy) => enemy.kind === "wasp");
    if (wasp?.kind === "wasp") {
      wasp.angry = true;
      wasp.x = -300;
    }
    const beetle = enemyOf(state, "bombardier");
    beetle.state = "recoiling";
    beetle.x = 250;
    state.player.x = 120;
    state.player.stink = 0.2;
    state.loot.push({ kind: "drop", x: 40 } as GameState["loot"][number]);
    state.tick += 1;
    expect(watch(state, "playing")).toEqual(
      expect.arrayContaining([
        { name: "waspsAngry", x: -300 },
        { name: "beetleRecoil", x: 250 },
        { name: "sevenGag", x: 120 },
        { name: "dropAppear", x: 40 },
      ]),
    );
    // The heart beats in the middle.
    state.player.spots = 1;
    state.tick += 1;
    expect(watch(state, "playing")).toContainEqual({ name: "heartbeat", x: null });
  });
});
