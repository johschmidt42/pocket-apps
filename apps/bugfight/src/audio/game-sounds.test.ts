import { BOTTLES } from "../content/bottles.ts";
import { NO_INPUT } from "../sim/input.ts";
import { step } from "../sim/step.ts";
import { TICKS_PER_SECOND } from "../sim/field.ts";
import { describe, expect, it, vi } from "vitest";
import type { PartId } from "../content/campaign.ts";
import type { SceneName } from "../content/scenes.ts";
import type { Screen } from "../game/flow.ts";
import { SOUNDS } from "../content/sounds.ts";
import type { SimEvent } from "../sim/events.ts";
import { BOSS_CHOICES, BOSS_WAVES, WAVES } from "../content/waves.ts";
import { createState, type Beam } from "../sim/state.ts";
import { isBoss } from "../sim/boss.ts";
import type { Sound } from "./sound.ts";
import {
  candidateIn,
  createGameSounds,
  DEFAULT_SOUND_SETTINGS,
  hasWings,
  withCandidate,
  type SoundSettings,
} from "./game-sounds.ts";
import type { SoundPlayer } from "./player.ts";
import { warmed } from "./power.ts";

function setup(settings: SoundSettings = DEFAULT_SOUND_SETTINGS) {
  const play = vi.fn<SoundPlayer["play"]>();
  const sustain = vi.fn<SoundPlayer["sustain"]>();
  const setPace = vi.fn<SoundPlayer["setPace"]>();
  const duck = vi.fn<SoundPlayer["duck"]>();
  const muffle = vi.fn<SoundPlayer["muffle"]>();
  let current = settings;
  let time = 10;
  const state = createState();
  const frame = createGameSounds(
    { play, sustain, setPace, setVolume: vi.fn(), duck, muffle },
    () => current,
    () => time,
  );
  return {
    play,
    sustain,
    setPace,
    duck,
    muffle,
    /** One picture of a running game with these events. */
    sounds: (events: readonly SimEvent[]) => {
      frame({
        events,
        state,
        screen: "playing",
        scene: "garden",
        variation: 0,
        part: "tutorial",
        piece: "musicMenu",
        bossBlast: false,
        levelUnlocked: false,
        ended: false,
      });
    },
    frame,
    state,
    wait: (seconds: number) => {
      time += seconds;
    },
    choose: (next: SoundSettings) => {
      current = next;
    },
  };
}

/** The name of a sound in the table of the sounds. */
function nameOf(sound: Sound): string {
  return (
    Object.entries(SOUNDS).find(([, candidates]) =>
      Object.values(candidates).includes(sound),
    )?.[0] ?? ""
  );
}

/** The sounds that the player played, in their order. */
function played(play: ReturnType<typeof setup>["play"]) {
  return play.mock.calls.map(([sound]) => sound);
}

describe("the sounds of a level from the side", () => {
  it("come from their place on the screen: Seven is at the left, and the enemies are at the right", () => {
    const { play, frame, wait } = setup();
    const state = createState(1, WAVES.ants, { view: "side" });
    const [ant] = state.enemies;
    Object.assign(ant!, { x: 0, y: 300 });
    const panOfEvent = (event: SimEvent) => {
      play.mockClear();
      wait(2);
      frame({
        ...{ events: [event], state, screen: "playing", scene: "garden", variation: 0 },
        ...{ part: "tutorial", piece: "musicMenu", bossBlast: false, levelUnlocked: false },
        ended: false,
      });
      return play.mock.lastCall?.[1]?.pan;
    };
    expect(panOfEvent({ type: "seed-shot" })).toBeLessThan(-0.3);
    expect(panOfEvent({ type: "bale-burst", x: 0, y: 300, size: "big" })).toBeGreaterThan(0.3);
    // Down on the screen is right in the field: it changes nothing between the ears.
    expect(panOfEvent({ type: "bale-burst", x: 400, y: -350, size: "big" })).toBeCloseTo(0);
  });
});

describe("the sounds of the game", () => {
  it("plays the chosen candidate of the sound of an event, with the variation", () => {
    const settings: SoundSettings = {
      candidates: { ...DEFAULT_SOUND_SETTINGS.candidates, spit: "c" },
      varied: false,
    };
    const { play, sounds } = setup(settings);
    sounds([{ type: "seed-shot" }]);
    // Seven is in the middle of the field: the shot sounds in the middle.
    expect(play).toHaveBeenCalledExactlyOnceWith(SOUNDS.spit.c, {
      times: 1,
      varied: false,
      pan: 0,
    });
  });

  it("plays candidate A of a sound without a choice, and the default choices at the start", () => {
    const { play, sounds } = setup({ candidates: {}, varied: true });
    sounds([{ type: "enemy-hit", id: 1, kind: "ant" }]);
    expect(play.mock.lastCall?.[0]).toBe(SOUNDS.hit.a);
    expect(candidateIn(DEFAULT_SOUND_SETTINGS, "bossDying")).toBe("b");
    expect(candidateIn(DEFAULT_SOUND_SETTINGS, "spit")).toBe("a");
  });

  it("gives each event its sound: a rocket explodes, a caterpillar bursts", () => {
    const { play, sounds, wait } = setup({ candidates: {}, varied: true });
    sounds([
      { type: "enemy-hit", id: 1, kind: "ant" },
      { type: "enemy-died", id: 2, kind: "ant", x: 0, y: 0 },
      { type: "loot-collected", x: 0, y: 0, grains: 3 },
      { type: "rocket-burst", x: 0, y: 0, size: 1 },
      { type: "enemy-spit", x: 0, y: 0 },
      { type: "carriers-down", x: 0, y: 0 },
    ]);
    expect(played(play)).toEqual([
      SOUNDS.hit.a,
      SOUNDS.enemyDied.a,
      SOUNDS.pollen.a,
      SOUNDS.blast.a,
      SOUNDS.enemySpit.a,
      SOUNDS.carriersDown.a,
    ]);
    play.mockClear();
    wait(1);
    // The caterpillar dies when it bursts: the player hears only the burst.
    sounds([
      { type: "enemy-died", id: 3, kind: "caterpillar", x: 0, y: 0 },
      { type: "blast", x: 0, y: 0 },
    ]);
    expect(played(play)).toEqual([SOUNDS.caterpillarBurst.a]);
  });

  it("gives a boss and the carriers of the queen their own hits, and a boss its own death", () => {
    const { play, sounds, wait } = setup({ candidates: {}, varied: true });
    sounds([{ type: "enemy-hit", id: 1, kind: "antqueen" }]);
    wait(1);
    // A stone on a carrier gives sparks and a hit: one sound.
    sounds([
      { type: "armor-hit", kind: "bearer", x: 0, y: 0 },
      { type: "enemy-hit", id: 2, kind: "bearer" },
    ]);
    wait(1);
    // The gas hurts a carrier without sparks.
    sounds([{ type: "enemy-hit", id: 2, kind: "bearer" }]);
    wait(1);
    sounds([
      { type: "enemy-hit", id: 3, kind: "earwig" },
      { type: "armor-hit", kind: "earwig", x: 0, y: 0 },
    ]);
    wait(1);
    sounds([
      { type: "enemy-hit", id: 1, kind: "bigcaterpillar" },
      { type: "enemy-died", id: 1, kind: "bigcaterpillar", x: 0, y: 0 },
    ]);
    expect(played(play)).toEqual([
      SOUNDS.bossHit.a,
      SOUNDS.guardHit.a,
      SOUNDS.guardHit.a,
      SOUNDS.armorHit.a,
      SOUNDS.bossDying.a,
    ]);
  });

  it("plays only the last spot of Seven", () => {
    const { play, sounds } = setup({ candidates: {}, varied: true });
    sounds([{ type: "player-hit" }, { type: "player-died" }]);
    expect(played(play)).toEqual([SOUNDS.sevenDied.a]);
  });

  it("plays each sound once in a picture, and not again before its gap", () => {
    const { play, sounds, wait } = setup();
    // The gas hurts three enemies in the same picture: one sound.
    sounds([
      { type: "enemy-hit", id: 1, kind: "ant" },
      { type: "enemy-hit", id: 2, kind: "ant" },
      { type: "enemy-hit", id: 3, kind: "ant" },
    ]);
    expect(play).toHaveBeenCalledOnce();
    wait(0.03);
    sounds([{ type: "enemy-hit", id: 1, kind: "ant" }]);
    expect(play).toHaveBeenCalledOnce();
    wait(0.07);
    sounds([{ type: "enemy-hit", id: 1, kind: "ant" }]);
    expect(play).toHaveBeenCalledTimes(2);
    // A sound with the normal gap.
    sounds([{ type: "seed-shot" }]);
    wait(0.07);
    sounds([{ type: "seed-shot" }]);
    expect(play).toHaveBeenCalledTimes(4);
  });

  it("keeps the wings, the groups of enemies, the gas and the beam while they last", () => {
    const { sustain, frame, choose, state } = setup({ candidates: {}, varied: true });
    /** The level of each lasting sound in the last picture. */
    const levels = () =>
      Object.fromEntries(sustain.mock.calls.map(([sound, level]) => [nameOf(sound), level]));
    state.enemies = state.enemies.slice(0, 6);
    frame({
      events: [],
      state,
      screen: "playing",
      scene: "garden",
      variation: 0,
      part: "tutorial",
      piece: "musicMenu",
      bossBlast: false,
      levelUnlocked: false,
      ended: false,
    });
    expect(levels()).toMatchObject({
      sevenWings: 1,
      swarmWings: 0.58,
      mosquitoBuzz: 0,
      waspBuzz: 0,
      beetleDrone: 0,
      spiderCrawl: 0,
      spiderlingPatter: 0,
      gasLoop: 0,
      beamLoop: 0,
      rocketWhistle: 0,
      musicMenu: 0,
      musicMap: 0,
      musicFight: 1,
      musicBoss: 0,
      ambGarden: 1,
      ambPond: 0,
      dragonflyWings: 0,
    });
    sustain.mockClear();
    state.player.gauges.spray.active = true;
    state.beam = { x: 0, fromY: 0, toY: 100 } as Beam;
    state.enemies = [
      ...state.enemies,
      ...createState().enemies,
      ...createState(1, WAVES.mosquitoes).enemies.slice(0, 1),
      ...createState(1, WAVES.weavers).enemies,
    ];
    frame({
      events: [],
      state,
      screen: "playing",
      scene: "garden",
      variation: 0,
      part: "tutorial",
      piece: "musicMenu",
      bossBlast: false,
      levelUnlocked: false,
      ended: false,
    });
    expect(levels()).toMatchObject({ swarmWings: 1, gasLoop: 1, beamLoop: 1, waspBuzz: 0 });
    expect(levels().mosquitoBuzz).toBeCloseTo(0.3875);
    expect(levels().spiderCrawl).toBeGreaterThan(0.3);
    // In the pause, all is silent but the music: it is quieter.
    sustain.mockClear();
    frame({
      events: [],
      state,
      screen: "paused",
      scene: "garden",
      variation: 0,
      part: "tutorial",
      piece: "musicMenu",
      bossBlast: false,
      levelUnlocked: false,
      ended: false,
    });
    expect(levels()).toMatchObject({
      sevenWings: 0,
      gasLoop: 0,
      musicFight: 0.35,
      ambGarden: 0.35,
    });
    // Another choice silences the wings that played before. Without enemies, the swarm is silent.
    sustain.mockClear();
    state.enemies = [];
    choose({ candidates: { sevenWings: "b" }, varied: true });
    frame({
      events: [],
      state,
      screen: "playing",
      scene: "garden",
      variation: 0,
      part: "tutorial",
      piece: "musicMenu",
      bossBlast: false,
      levelUnlocked: false,
      ended: false,
    });
    expect(sustain.mock.calls.slice(0, 3)).toEqual([
      [SOUNDS.sevenWings.a, 0],
      [SOUNDS.sevenWings.b, 1, undefined],
      [SOUNDS.swarmWings.a, 0, undefined],
    ]);
  });

  it("plays the sounds that the watcher finds in the state", () => {
    const { play, frame, state } = setup({ candidates: {}, varied: true });
    frame({
      events: [],
      state,
      screen: "playing",
      scene: "garden",
      variation: 0,
      part: "tutorial",
      piece: "musicMenu",
      bossBlast: false,
      levelUnlocked: false,
      ended: false,
    });
    frame({
      events: [],
      state,
      screen: "paused",
      scene: "garden",
      variation: 0,
      part: "tutorial",
      piece: "musicMenu",
      bossBlast: false,
      levelUnlocked: false,
      ended: false,
    });
    expect(play).toHaveBeenLastCalledWith(SOUNDS.uiPause.a, { times: 1, varied: true });
  });

  it("hears the wings of an ant, not of a caterpillar", () => {
    expect(hasWings("ant")).toBe(true);
    expect(hasWings("caterpillar")).toBe(false);
    for (const kind of [
      "raft",
      "puffball",
      "thief",
      "roller",
      "rollball",
      "kernel",
      "pearl",
      "divingbeetle",
      "waterscorpion",
      "springtail",
      "clod",
      "eggcluster",
      "crabspider",
      "trapdoor",
      "crowthing",
    ] as const)
      expect(hasWings(kind)).toBe(false);
  });

  it("changes the candidate of one sound and keeps the others", () => {
    const next = withCandidate(DEFAULT_SOUND_SETTINGS, "hit", "c");
    expect(candidateIn(next, "hit")).toBe("c");
    expect(candidateIn(next, "bossDying")).toBe("b");
    expect(next.varied).toBe(true);
  });

  it("plays a shot deeper and louder with a bass at a higher fire power", () => {
    const { play, sounds, state } = setup({ candidates: {}, varied: false });
    sounds([{ type: "seed-shot" }]);
    expect(played(play)).toEqual([SOUNDS.spit.a]);
    play.mockClear();
    state.player.level = 10;
    sounds([{ type: "fluff-blown" }]);
    const [shot, bass] = played(play);
    expect(shot!.volume).toBeGreaterThan(SOUNDS.fluff.a.volume);
    expect(bass!.volume).toBeCloseTo(SOUNDS.powerThump.a.volume);
  });

  it("plays the shots of a warm gun higher, and the click and the big stone of the drawn shot", () => {
    const { play, sounds, state } = setup({ candidates: {}, varied: false });
    Object.assign(state.player, { trigger: "rapid", triggerPull: 1 });
    sounds([{ type: "seed-shot" }]);
    expect(played(play)).toEqual([warmed(SOUNDS.spit.a, 1)]);
    play.mockClear();
    Object.assign(state.player, { trigger: "drawn" });
    sounds([{ type: "trigger-drawn" }, { type: "drawn-shot" }]);
    expect(played(play)).toEqual([SOUNDS.triggerDrawn.a, SOUNDS.drawnShot.a]);
  });

  it("plays the piece of the music page", () => {
    const { sustain, frame, state } = setup({ candidates: {}, varied: false });
    frame({
      events: [],
      state,
      screen: "music",
      scene: "garden",
      variation: 0,
      part: "tutorial",
      piece: "musicBossQueen",
      bossBlast: false,
      levelUnlocked: false,
      ended: false,
    });
    const on = sustain.mock.calls.filter(([, level]) => level > 0).map(([sound]) => nameOf(sound));
    expect(on).toContain("musicBossQueen");
    expect(on).not.toContain("musicMenu");
  });

  it("plays the map music of the part on the map and on its gear screen", () => {
    const { sustain, frame, state } = setup({ candidates: {}, varied: false });
    const musicAt = (screen: Screen, part: PartId) => {
      sustain.mockClear();
      frame({
        events: [],
        state,
        screen,
        scene: "garden",
        variation: 0,
        part,
        piece: "musicMenu",
        bossBlast: false,
        levelUnlocked: false,
        ended: false,
      });
      return sustain.mock.calls
        .filter(([sound, level]) => sound.bus === "music" && level > 0)
        .map(([sound]) => sound);
    };
    expect(musicAt("campaign", "tutorial")).toEqual([SOUNDS.musicMap.a]);
    expect(musicAt("campaign", "chapter1")).toEqual([SOUNDS.musicMapAntnest.a]);
    expect(musicAt("campaign", "chapter2")).toEqual([SOUNDS.musicMapForest.a]);
    expect(musicAt("gear", "chapter3")).toEqual([SOUNDS.musicMapPicnic.a]);
    expect(musicAt("campaign", "chapter4")).toEqual([SOUNDS.musicMapPond.a]);
    expect(musicAt("gear", "chapter5")).toEqual([SOUNDS.musicMapCellar.a]);
  });

  it("plays the next variation of the fight music after each workshop, and the last one stays", () => {
    const { sustain, frame, state } = setup({ candidates: {}, varied: false });
    const musicAt = (scene: SceneName, variation: number) => {
      sustain.mockClear();
      frame({
        events: [],
        state,
        screen: "playing",
        scene,
        variation,
        part: "tutorial",
        piece: "musicMenu",
        bossBlast: false,
        levelUnlocked: false,
        ended: false,
      });
      return sustain.mock.calls
        .filter(([sound, level]) => sound.bus === "music" && level > 0)
        .map(([sound]) => sound);
    };
    expect([0, 1, 2, 3].map((variation) => musicAt("antnest", variation))).toEqual([
      [SOUNDS.musicAntnest.a],
      [SOUNDS.musicAntnestDeep.a],
      [SOUNDS.musicAntnestHollow.a],
      [SOUNDS.musicAntnestHollow.a],
    ]);
    expect(musicAt("forest", 2)).toEqual([SOUNDS.musicForestBreeze.a]);
    expect(musicAt("picnic", 1)).toEqual([SOUNDS.musicPicnicDusk.a]);
    expect(musicAt("pond", 2)).toEqual([SOUNDS.musicPondNight.a]);
    expect(musicAt("cellar", 1)).toEqual([SOUNDS.musicCellarCoal.a]);
    expect(musicAt("cellar", 2)).toEqual([SOUNDS.musicCellarVault.a]);
    // A place with one piece only plays it in each level.
    expect(musicAt("garden", 2)).toEqual([SOUNDS.musicFight.a]);
  });

  it("plays the music of the next levels in a workshop, also when the flight to it is over", () => {
    const { sustain, frame, state } = setup({ candidates: {}, varied: false });
    state.over = "won";
    frame({
      events: [],
      state,
      screen: "workshop",
      scene: "forest",
      variation: 1,
      part: "chapter2",
      piece: "musicMenu",
      bossBlast: false,
      levelUnlocked: false,
      ended: false,
    });
    const on = sustain.mock.calls
      .filter(([sound, level]) => sound.bus === "music" && level > 0)
      .map(([sound]) => sound);
    expect(on).toEqual([SOUNDS.musicForestDeep.a]);
  });

  it("plays the own music of a level in place of the music of its place", () => {
    const { sustain, frame, state } = setup({ candidates: {}, varied: false });
    frame({
      events: [],
      state,
      screen: "playing",
      scene: "antnest",
      variation: 1,
      own: "musicCave",
      part: "chapter1",
      piece: "musicMenu",
      bossBlast: false,
      levelUnlocked: false,
      ended: false,
    });
    const playing = sustain.mock.calls
      .filter(([sound, level]) => sound.bus === "music" && level > 0)
      .map(([sound]) => sound);
    expect(playing).toEqual([SOUNDS.musicCave.a]);
  });

  it("plays the epic explosion in the picture in which a dead boss bursts", () => {
    const { play, frame, state } = setup({ candidates: {}, varied: true });
    frame({
      events: [],
      state,
      screen: "playing",
      scene: "garden",
      variation: 0,
      part: "tutorial",
      piece: "musicMenu",
      bossBlast: true,
      levelUnlocked: false,
      ended: false,
    });
    expect(played(play)).toEqual([SOUNDS.bossDied.a]);
  });

  it("plays the music of the screen, the boss music while a boss is on the field, and none after the end", () => {
    const { sustain, frame, state } = setup({ candidates: {}, varied: true });
    const levels = () =>
      Object.fromEntries(sustain.mock.calls.map(([sound, level]) => [nameOf(sound), level]));
    frame({
      events: [],
      state,
      screen: "title",
      scene: "garden",
      variation: 0,
      part: "tutorial",
      piece: "musicMenu",
      bossBlast: false,
      levelUnlocked: false,
      ended: false,
    });
    expect(levels()).toMatchObject({ musicMenu: 1, musicMap: 0, musicFight: 0 });
    // The music fades slower than the other lasting sounds.
    expect(sustain.mock.calls.find(([sound]) => sound === SOUNDS.musicMenu.a)?.[2]).toBe(0.8);
    frame({
      events: [],
      state,
      screen: "campaign",
      scene: "garden",
      variation: 0,
      part: "tutorial",
      piece: "musicMenu",
      bossBlast: false,
      levelUnlocked: false,
      ended: false,
    });
    expect(levels()).toMatchObject({ musicMenu: 0, musicMap: 1 });
    frame({
      events: [],
      state,
      screen: "playing",
      scene: "pond",
      variation: 0,
      part: "tutorial",
      piece: "musicMenu",
      bossBlast: false,
      levelUnlocked: false,
      ended: false,
    });
    // Each place has its own music in the fight, and the dragonflies whir over the pond.
    expect(levels()).toMatchObject({
      musicMap: 0,
      musicFight: 0,
      musicPond: 1,
      dragonflyWings: 1,
      mothFlutter: 0,
    });
    state.enemies.push(...createState(1, BOSS_WAVES.antqueen).enemies);
    frame({
      events: [],
      state,
      screen: "playing",
      scene: "garden",
      variation: 0,
      part: "tutorial",
      piece: "musicMenu",
      bossBlast: false,
      levelUnlocked: false,
      ended: false,
    });
    expect(levels()).toMatchObject({
      musicFight: 0,
      musicPond: 0,
      musicBoss: 0,
      musicBossQueen: 1,
    });
    state.over = "won";
    frame({
      events: [],
      state,
      screen: "playing",
      scene: "garden",
      variation: 0,
      part: "tutorial",
      piece: "musicMenu",
      bossBlast: false,
      levelUnlocked: false,
      ended: false,
    });
    expect(levels()).toMatchObject({ musicFight: 0, musicBossQueen: 0 });
    frame({
      events: [],
      state,
      screen: "won",
      scene: "garden",
      variation: 0,
      part: "tutorial",
      piece: "musicMenu",
      bossBlast: false,
      levelUnlocked: false,
      ended: false,
    });
    expect(levels()).toMatchObject({ musicMenu: 0, musicBossQueen: 0 });
  });

  it("gives the fliers of a place their sound, and a wind to the storm of the big caterpillar", () => {
    const { sustain, frame } = setup({ candidates: {}, varied: true });
    const levels = () =>
      Object.fromEntries(sustain.mock.calls.map(([sound, level]) => [nameOf(sound), level]));
    const state = createState();
    const picture = {
      events: [],
      state,
      screen: "playing",
      scene: "forest",
      variation: 0,
      part: "tutorial",
      piece: "musicMenu",
      bossBlast: false,
      levelUnlocked: false,
      ended: false,
    } as const;
    frame(picture);
    expect(levels()).toMatchObject({
      gnatWhine: 1,
      houseFlyBuzz: 1,
      bumblebeeBuzz: 0,
      stormWind: 0,
    });
    // In the storm of the big caterpillar, the wind blows with the drizzle of its phase.
    sustain.mockClear();
    const boss = createState(1, BOSS_WAVES.bigcaterpillar).enemies.find(
      (enemy) => enemy.kind === "bigcaterpillar",
    );
    expect(boss).toBeDefined();
    if (boss?.kind === "bigcaterpillar") boss.state = "eating";
    state.enemies.push(boss!);
    frame({ ...picture, scene: "sunflowers" });
    expect(levels()).toMatchObject({ bumblebeeBuzz: 0, gnatWhine: 0, stormWind: 0.6 });
  });

  it("whistles while a chestnut rocket flies", () => {
    const { sustain, frame, state } = setup({ candidates: {}, varied: true });
    state.specials.push({ kind: "rocket" } as Parameters<typeof state.specials.push>[0]);
    frame({
      events: [],
      state,
      screen: "playing",
      scene: "garden",
      variation: 0,
      part: "tutorial",
      piece: "musicMenu",
      bossBlast: false,
      levelUnlocked: false,
      ended: false,
    });
    expect(sustain).toHaveBeenCalledWith(SOUNDS.rocketWhistle.a, 1, undefined);
  });

  it("in a shower of rain: the birds fade with the clouds, the rain comes, and the music is calm", () => {
    const { sustain, frame } = setup({ candidates: {}, varied: true });
    const levels = () =>
      Object.fromEntries(sustain.mock.calls.map(([sound, level]) => [nameOf(sound), level]));
    const state = createState(1, { rain: { seconds: 10 } });
    const picture = {
      events: [],
      state,
      screen: "playing",
      scene: "garden",
      variation: 0,
      part: "tutorial",
      piece: "musicMenu",
      bossBlast: false,
      levelUnlocked: false,
      ended: false,
    } as const;
    frame(picture);
    // At the start, the sun still shines: the birds sing, and the rain is not to hear.
    expect(levels()).toMatchObject({ ambGarden: 1, ambRain: 0, musicRain: 1, musicFight: 0 });
    sustain.mockClear();
    state.tick = 5 * TICKS_PER_SECOND;
    frame(picture);
    expect(levels()).toMatchObject({ ambGarden: 0, ambRain: 1, rainLoop: 1 });
    sustain.mockClear();
    frame({ ...picture, screen: "paused" });
    expect(levels()).toMatchObject({ ambGarden: 0, ambRain: 0.35 });
    sustain.mockClear();
    // The sun is out again: the birds sing, and the rain is over.
    state.tick = 20 * TICKS_PER_SECOND;
    frame(picture);
    expect(levels()).toMatchObject({ ambGarden: 1, ambRain: 0, rainLoop: 0 });
  });

  it("plays the next level when the map shows it, and stops all at the end of the game", () => {
    const { play, sustain, frame, state } = setup({ candidates: {}, varied: true });
    frame({
      events: [],
      state,
      screen: "campaign",
      scene: "garden",
      variation: 0,
      part: "tutorial",
      piece: "musicMenu",
      bossBlast: false,
      levelUnlocked: true,
      ended: false,
    });
    expect(played(play)).toEqual([SOUNDS.levelUnlock.a]);
    sustain.mockClear();
    frame({
      events: [],
      state,
      screen: "campaign",
      scene: "garden",
      variation: 0,
      part: "tutorial",
      piece: "musicMenu",
      bossBlast: false,
      levelUnlocked: false,
      ended: true,
    });
    expect(new Set(sustain.mock.calls.map(([, level]) => level))).toEqual(new Set([0]));
  });

  it("places a sound from left to right where its event is in the field", () => {
    const { play, sounds, state, wait } = setup({ candidates: {}, varied: false });
    sounds([{ type: "enemy-died", id: 99, kind: "ant", x: 400, y: 0 }]);
    expect(play.mock.lastCall?.[1].pan).toBeCloseTo(0.35);
    // At the edge, the sound goes only part of the way to the side.
    wait(1);
    sounds([{ type: "rocket-burst", x: -2000, y: 0, size: 1 }]);
    expect(play.mock.lastCall?.[1].pan).toBeCloseTo(-0.7);
    // A hit knows only its enemy: the sound is where the enemy is. An enemy that is gone gives no place.
    wait(1);
    const [ant] = state.enemies;
    ant!.x = -800;
    sounds([{ type: "enemy-hit", id: ant!.id, kind: "ant" }]);
    expect(play.mock.lastCall?.[1].pan).toBeCloseTo(-0.7);
    wait(1);
    sounds([{ type: "enemy-hit", id: 12345, kind: "ant" }]);
    expect(play.mock.lastCall?.[1]).not.toHaveProperty("pan");
    // An event without a place sounds in the middle.
    sounds([{ type: "wave-done", number: 1 }]);
    expect(play.mock.lastCall?.[1]).not.toHaveProperty("pan");
    // A change that the watcher hears sounds where it is: Seven switches the weapon at the left.
    wait(1);
    state.player.x = -800;
    state.player.weapon = state.player.weapon === "lens" ? "seeds" : "lens";
    sounds([]);
    expect(play.mock.lastCall?.[0]).toBe(SOUNDS.weaponSwitch.a);
    expect(play.mock.lastCall?.[1].pan).toBeCloseTo(-0.7);
  });

  it("dips the music under a big sound, and makes it dull with few spots", () => {
    const { duck, muffle, sounds, state } = setup({ candidates: {}, varied: true });
    sounds([{ type: "boss-roar", x: 0, y: 0, boss: "bigcaterpillar" }]);
    expect(duck).toHaveBeenCalledWith(1.8);
    expect(muffle).toHaveBeenLastCalledWith(false);
    state.player.spots = 1;
    sounds([]);
    expect(muffle).toHaveBeenLastCalledWith(true);
  });

  it("plays the whirl of the giant leafcutter as long as her ring turns, and stops it at its end", () => {
    const { sustain, frame, state } = setup({ candidates: {}, varied: true });
    const cutter = createState(1, BOSS_WAVES.giantcutter).enemies.find(
      (enemy) => enemy.kind === "giantcutter",
    )!;
    state.enemies.push(cutter);
    const levelOfWhirl = (whirl: typeof cutter.state) => {
      cutter.state = whirl;
      sustain.mockClear();
      frame({
        events: [],
        state,
        screen: "playing",
        scene: "antnest",
        variation: 0,
        part: "tutorial",
        piece: "musicMenu",
        bossBlast: false,
        levelUnlocked: false,
        ended: false,
      });
      return sustain.mock.calls.find(([sound]) => sound === SOUNDS.whirlLoop.a)?.[1];
    };
    expect(levelOfWhirl("spinning")).toBe(1);
    expect(levelOfWhirl("whirling")).toBe(1);
    expect(levelOfWhirl("dizzy")).toBe(0);
    expect(levelOfWhirl("gliding")).toBe(0);
  });

  it("plays the deep drone of the stag beetle in his flight, not while he walks or sticks", () => {
    const { sustain, frame, state } = setup({ candidates: {}, varied: true });
    const stag = createState(1, BOSS_WAVES.stagbeetle).enemies.find(
      (enemy) => enemy.kind === "stagbeetle",
    )!;
    state.enemies.push(stag);
    const levelOfDrone = (now: typeof stag.state) => {
      stag.state = now;
      sustain.mockClear();
      frame({
        events: [],
        state,
        screen: "playing",
        scene: "forest",
        variation: 0,
        part: "tutorial",
        piece: "musicMenu",
        bossBlast: false,
        levelUnlocked: false,
        ended: false,
      });
      return sustain.mock.calls.find(([sound]) => sound === SOUNDS.stagDrone.a)?.[1];
    };
    expect(levelOfDrone("charging")).toBe(1);
    expect(levelOfDrone("stuck")).toBe(0);
    expect(levelOfDrone("walking")).toBe(0);
  });

  it("plays the gnawing of the giant centipede in its heap, and then its feet as fast as it runs", () => {
    const { sustain, frame, state } = setup({ candidates: {}, varied: true });
    const boss = createState(1, BOSS_WAVES.centipede).enemies.find(
      (enemy) => enemy.kind === "centipede",
    )!;
    state.enemies.push(boss);
    /** The levels of its sounds in this state, at this speed in field units per second. */
    const levelsOfBoss = (now: typeof boss.state, speed: number) => {
      Object.assign(boss, { state: now, prevX: boss.x, prevY: boss.y + speed / TICKS_PER_SECOND });
      sustain.mockClear();
      frame({
        events: [],
        state,
        screen: "playing",
        scene: "forest",
        variation: 0,
        part: "tutorial",
        piece: "musicMenu",
        bossBlast: false,
        levelUnlocked: false,
        ended: false,
      });
      const { centipedeGnaw, centipedeWalk, centipedeTrail } = SOUNDS;
      return [centipedeGnaw, centipedeWalk, centipedeTrail].map(
        ({ a }) => sustain.mock.calls.find(([sound]) => sound === a)?.[1],
      );
    };
    expect(levelsOfBoss("entering", 0)).toEqual([1, 0, 0]);
    expect(levelsOfBoss("rising", 620)).toEqual([0, 1, 0]);
    const [, slow] = levelsOfBoss("crawling", 260);
    expect(slow).toBeGreaterThan(0.5);
    expect(slow).toBeLessThan(0.9);
    expect(levelsOfBoss("gaping", 0)).toEqual([0, 0, 0]);
    expect(levelsOfBoss("hunting", 300)).toEqual([0, 0, 1]);
  });

  it("blows a wind in the bottle run as fast as Seven flies, and rolls each rolling bottle", () => {
    const { sustain, frame } = setup({ candidates: {}, varied: true });
    const run = createState(1, { bottles: { sections: BOTTLES.sections } });
    while (run.attacks.bottle.speed < BOTTLES.speed / 2) step(run, NO_INPUT);
    const levelNow = (sound: unknown) => {
      sustain.mockClear();
      frame({
        events: [],
        state: run,
        screen: "playing",
        scene: "picnic",
        variation: 0,
        part: "tutorial",
        piece: "musicMenu",
        bossBlast: false,
        levelUnlocked: false,
        ended: false,
      });
      return sustain.mock.calls.find(([each]) => each === sound)?.[1];
    };
    expect(levelNow(SOUNDS.stormWind.a)).toBeCloseTo(0.28, 1);
    expect(levelNow(SOUNDS.rollLoop.a)).toBe(0);
    run.player.immortal = true;
    const rolls = () =>
      run.enemies.some((enemy) => enemy.kind === "bottle" && enemy.state === "rolling");
    while (!rolls()) step(run, NO_INPUT);
    expect(levelNow(SOUNDS.rollLoop.a)).toBeGreaterThan(0.2);
  });

  it.each([
    {
      boss: "the queen, the boss of a chapter, in phase 4",
      wave: BOSS_WAVES.antqueen,
      phase: 4,
      music: "musicBossQueen",
    },
    {
      boss: "a mini boss in its phase 3",
      wave: BOSS_WAVES.seedcracker,
      phase: 3,
      music: "musicBossSeed",
    },
  ] as const)(
    "plays the faster boss music in the last third of the phases: $boss",
    ({ wave, phase, music }) => {
      const { sustain, setPace, frame, state } = setup({ candidates: {}, varied: true });
      const boss = createState(1, wave).enemies.find(isBoss)!;
      state.enemies.push(boss);
      Object.assign(boss, { phase });
      frame({
        events: [],
        state,
        screen: "playing",
        scene: "garden",
        variation: 0,
        part: "tutorial",
        piece: "musicMenu",
        bossBlast: false,
        levelUnlocked: false,
        ended: false,
      });
      expect(sustain).toHaveBeenCalledWith(SOUNDS[music].a, 1, 0.8);
      expect(setPace).toHaveBeenLastCalledWith(SOUNDS[music].a, 1.06);
    },
  );

  it("plays the usual boss music in phase 3 of the queen: she has 5 phases", () => {
    const { sustain, setPace, frame, state } = setup({ candidates: {}, varied: true });
    const queen = createState(1, BOSS_WAVES.antqueen).enemies.find(isBoss)!;
    state.enemies.push(queen);
    queen.phase = 3;
    frame({
      events: [],
      state,
      screen: "playing",
      scene: "garden",
      variation: 0,
      part: "tutorial",
      piece: "musicMenu",
      bossBlast: false,
      levelUnlocked: false,
      ended: false,
    });
    expect(sustain).toHaveBeenCalledWith(SOUNDS.musicBossQueen.a, 1, 0.8);
    expect(setPace).toHaveBeenLastCalledWith(SOUNDS.musicBossQueen.a, 1);
  });
  it("gives each boss its own music", () => {
    const pieces = BOSS_CHOICES.map((kind) => {
      const { sustain, frame, state } = setup({ candidates: {}, varied: true });
      state.enemies.push(createState(1, BOSS_WAVES[kind]).enemies.find(isBoss)!);
      frame({
        events: [],
        state,
        screen: "playing",
        scene: "garden",
        variation: 0,
        part: "tutorial",
        piece: "musicMenu",
        bossBlast: false,
        levelUnlocked: false,
        ended: false,
      });
      const playing = sustain.mock.calls.filter(([, level]) => level > 0);
      return playing.map(([sound]) => nameOf(sound)).filter((name) => name.startsWith("music"));
    });
    expect(pieces.every((names) => names.length === 1)).toBe(true);
    expect(new Set(pieces.flat()).size).toBe(BOSS_CHOICES.length);
  });
});
