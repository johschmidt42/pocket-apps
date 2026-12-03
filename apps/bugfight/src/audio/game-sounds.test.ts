import { describe, expect, it, vi } from "vitest";
import { SOUNDS } from "../content/sounds.ts";
import type { SimEvent } from "../sim/events.ts";
import { createState, type Beam } from "../sim/state.ts";
import {
  candidateIn,
  createGameSounds,
  DEFAULT_SOUND_SETTINGS,
  hasWings,
  withCandidate,
  type SoundSettings,
} from "./game-sounds.ts";
import type { SoundPlayer } from "./player.ts";

function setup(settings: SoundSettings = DEFAULT_SOUND_SETTINGS) {
  const play = vi.fn<SoundPlayer["play"]>();
  const sustain = vi.fn<SoundPlayer["sustain"]>();
  let current = settings;
  let time = 10;
  const state = createState();
  const frame = createGameSounds(
    { play, sustain },
    () => current,
    () => time,
  );
  return {
    play,
    sustain,
    /** One picture of a running game with these events. */
    sounds: (events: readonly SimEvent[]) => {
      frame({ events, state, screen: "playing" });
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

/** The sounds that the player played, in their order. */
function played(play: ReturnType<typeof setup>["play"]) {
  return play.mock.calls.map(([sound]) => sound);
}

describe("the sounds of the game", () => {
  it("plays the chosen candidate of the sound of an event, with the variation", () => {
    const settings: SoundSettings = {
      candidates: { ...DEFAULT_SOUND_SETTINGS.candidates, spit: "c" },
      varied: false,
    };
    const { play, sounds } = setup(settings);
    sounds([{ type: "seed-shot" }]);
    expect(play).toHaveBeenCalledExactlyOnceWith(SOUNDS.spit.c, { times: 1, varied: false });
  });

  it("plays candidate A of a sound without a choice, and the default choices at the start", () => {
    const { play, sounds } = setup({ candidates: {}, varied: true });
    sounds([{ type: "enemy-hit", id: 1, kind: "ant" }]);
    expect(play).toHaveBeenLastCalledWith(SOUNDS.hit.a, { times: 1, varied: true });
    expect(candidateIn(DEFAULT_SOUND_SETTINGS, "bossDied")).toBe("c");
    expect(candidateIn(DEFAULT_SOUND_SETTINGS, "spit")).toBe("a");
  });

  it("gives each event its sound: a rocket explodes, a caterpillar bursts", () => {
    const { play, sounds, wait } = setup({ candidates: {}, varied: true });
    sounds([
      { type: "enemy-hit", id: 1, kind: "ant" },
      { type: "enemy-died", id: 2, kind: "ant", x: 0, y: 0 },
      { type: "loot-collected", x: 0, y: 0, grains: 3 },
      { type: "rocket-burst", x: 0, y: 0 },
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
      SOUNDS.bossDied.a,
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

  it("keeps the wings, the gas and the beam while they last, and the swarm louder with more enemies", () => {
    const { sustain, frame, choose, state } = setup({ candidates: {}, varied: true });
    state.enemies = state.enemies.slice(0, 6);
    frame({ events: [], state, screen: "playing" });
    expect(sustain.mock.calls).toEqual([
      [SOUNDS.sevenWings.a, 1],
      [SOUNDS.swarmWings.a, 0.58],
      [SOUNDS.gasLoop.a, 0],
      [SOUNDS.beamLoop.a, 0],
    ]);
    sustain.mockClear();
    state.player.gauges.spray.active = true;
    state.beam = { x: 0, fromY: 0, toY: 100 } as Beam;
    state.enemies = [...state.enemies, ...createState().enemies];
    frame({ events: [], state, screen: "playing" });
    expect(sustain.mock.calls).toEqual([
      [SOUNDS.sevenWings.a, 1],
      [SOUNDS.swarmWings.a, 1],
      [SOUNDS.gasLoop.a, 1],
      [SOUNDS.beamLoop.a, 1],
    ]);
    // In the pause, all is silent.
    sustain.mockClear();
    frame({ events: [], state, screen: "paused" });
    expect(sustain.mock.calls.map(([, level]) => level)).toEqual([0, 0, 0, 0]);
    // Another choice silences the wings that played before. Without enemies, the swarm is silent.
    sustain.mockClear();
    state.enemies = [];
    choose({ candidates: { sevenWings: "b" }, varied: true });
    frame({ events: [], state, screen: "playing" });
    expect(sustain.mock.calls.slice(0, 3)).toEqual([
      [SOUNDS.sevenWings.a, 0],
      [SOUNDS.sevenWings.b, 1],
      [SOUNDS.swarmWings.a, 0],
    ]);
  });

  it("plays the sounds that the watcher finds in the state", () => {
    const { play, frame, state } = setup({ candidates: {}, varied: true });
    frame({ events: [], state, screen: "playing" });
    frame({ events: [], state, screen: "paused" });
    expect(play).toHaveBeenLastCalledWith(SOUNDS.uiPause.a, { times: 1, varied: true });
  });

  it("hears the wings of an ant, not of a caterpillar", () => {
    expect(hasWings("ant")).toBe(true);
    expect(hasWings("caterpillar")).toBe(false);
  });

  it("changes the candidate of one sound and keeps the others", () => {
    const next = withCandidate(DEFAULT_SOUND_SETTINGS, "hit", "c");
    expect(candidateIn(next, "hit")).toBe("c");
    expect(candidateIn(next, "bossDied")).toBe("c");
    expect(next.varied).toBe(true);
  });
});
