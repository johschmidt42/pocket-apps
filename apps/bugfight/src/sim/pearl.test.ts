import { describe, expect, test } from "vitest";
import { PEARL, type PearlGiftName, type PearlPicture } from "../content/pearl.ts";
import { createBot } from "./bot.ts";
import { playPearl } from "./bot-pearl.ts";
import { TICKS_PER_SECOND } from "./field.ts";
import { NO_INPUT } from "./input.ts";
import { lessonHint } from "./lesson.ts";
import { EDGE } from "./pearl-physics.ts";
import { currentPull, isPearlPlaying, pearlPart, pearlsOf } from "./pearl.ts";
import { isBreakable, tilesOf } from "./pearl-plants.ts";
import { pearlGame, playOn, playToPicture, throwPearl } from "./pearl-testing.ts";
import type { GameState } from "./state.ts";

const typesOf = (events: { type: string }[]) => events.map(({ type }) => type);
/** Some duckweed in the top left corner: the picture is not cleared, and no last plant pulls the pearl. */
const CORNER = { rows: ["ddddd"] };

/** A game in which the picture with this name comes. */
function hintGame(name: PearlPicture["name"]): GameState {
  const state = pearlGame({ ...CORNER, name });
  playOn(state, 0.1);
  return state;
}

/** A gift sinks into Seven. */
function give(state: GameState, gift: PearlGiftName) {
  const { x, y } = state.player;
  state.attacks.pearl.gifts.push({ gift, x, y, prevX: x, prevY: y, homeX: x, ticks: 0 });
  return playOn(state, 0.02);
}

/** A stone meets the pearl from this place under it. */
function shoot(state: GameState, x: number, y: number) {
  state.seeds.push({
    ...{ x, y, prevX: x, prevY: y - 5, speedX: 0, speedY: 1700 },
    ...{ radius: 7, damage: 13, kind: "stone", pierce: 0, hit: [], finale: false },
  });
}

describe("the pearl", () => {
  test("lies on its leaf first, from the side that is far from Seven, and then rolls off up into the field", () => {
    const state = pearlGame(CORNER);
    state.player.x = 300;
    const events = playOn(state, 3, () => pearlsOf(state)[0]?.state === "rolling");
    expect(typesOf(events)).toContain("pond-current");
    expect(lessonHint(state)).toBe("pearl");
    expect(lessonHint(hintGame("lotus"))).toBe("nudge");
    const [pearl] = pearlsOf(state);
    expect(pearl?.side).toBe(-1);
    expect(typesOf(playOn(state, 2))).toContain("pearl-roll");
    expect(pearl?.state).toBe("bouncing");
    expect(pearl?.speedX).toBeGreaterThan(0);
  });

  test("bounces off the edges and never flies flat, for a long time", () => {
    const state = pearlGame(CORNER);
    playToPicture(state);
    const pearl = throwPearl(state, { x: 0, y: 100, speedX: 400, speedY: 3 });
    let lowest = 1;
    playOn(state, 0.02);
    const events = playOn(state, 2.2, () => {
      // It lives in the upper half here: no Seven, no bottom.
      if (pearl.y < -100) pearl.speedY = Math.abs(pearl.speedY);
      lowest = Math.min(lowest, Math.abs(pearl.speedY) / Math.hypot(pearl.speedX, pearl.speedY));
      return false;
    });
    expect(typesOf(events)).toContain("pearl-edge");
    expect(Math.abs(pearl.x)).toBeLessThanOrEqual(EDGE.side + 8);
    expect(lowest).toBeGreaterThan(PEARL.ball.steep * 0.95);
  });

  test("turns by chance when it hits nothing for a long time", () => {
    const state = pearlGame(CORNER);
    playToPicture(state);
    const pearl = throwPearl(state, { x: 300, y: 100, speedX: 0, speedY: 400 });
    pearl.idle = PEARL.ball.endless;
    playOn(state, 0.02);
    expect(pearl.idle).toBe(0);
    expect(Math.abs(pearl.speedX)).toBeGreaterThan(50);
  });

  test("bounces off the back of Seven: its way depends on the place of the touch", () => {
    const wayAt = (aside: number) => {
      const state = pearlGame(CORNER);
      playToPicture(state);
      const pearl = throwPearl(state, {
        ...{ x: state.player.x + aside, y: state.player.y + 90 },
        ...{ speedX: 0, speedY: -450 },
      });
      const before = pearl.cruise;
      const events = playOn(state, 0.2);
      expect(typesOf(events)).toContain("pearl-back");
      expect(pearl.speedY).toBeGreaterThan(0);
      // It gets faster with each touch.
      expect(pearl.cruise).toBeGreaterThan(before + PEARL.ball.perTouch * 0.9);
      return pearl.speedX;
    };
    expect(Math.abs(wayAt(0))).toBeLessThan(20);
    expect(wayAt(25)).toBeGreaterThan(80);
    expect(wayAt(50)).toBeGreaterThan(wayAt(25));
    expect(wayAt(-50)).toBeCloseTo(-wayAt(50), 0);
  });

  test("bounces off a Seven that a fast mouse moves through it in one tick", () => {
    const state = pearlGame(CORNER);
    playToPicture(state);
    const y = state.player.y + 50;
    throwPearl(state, { x: 250, y, speedX: 0, speedY: -300 });
    const events = playOn(
      state,
      0.01,
      () => false,
      () => ({ ...NO_INPUT, moveX: 600 }),
    );
    expect(typesOf(events)).toContain("pearl-back");
  });

  test("gets a push from a stone: some stones turn a pearl that falls", () => {
    const state = pearlGame(CORNER);
    playToPicture(state);
    const pearl = throwPearl(state, { x: 400, y: 0, speedX: 0, speedY: -400 });
    const types = Array.from({ length: 8 }, () => {
      shoot(state, pearl.x - 4, pearl.y - 20);
      return typesOf(playOn(state, 0.04));
    });
    expect(types[0]).toContain("pearl-push");
    expect(pearl.speedY).toBeGreaterThan(0);
    // The stone came from the left of its middle.
    expect(pearl.speedX).toBeGreaterThan(0);
    expect(state.seeds).toHaveLength(0);
  });

  test("breaks a plant: its pollen falls, and the number of the row goes up until Seven touches it again", () => {
    const state = pearlGame({
      rows: ["", "", ".......d.......", ".......d......."],
      pollen: { plants: 2, clear: 4 },
    });
    playToPicture(state);
    throwPearl(state, { x: 0, y: 20, speedX: 0, speedY: 420 });
    const [first] = playOn(state, 1, () => tilesOf(state).length === 1).filter(
      ({ type }) => type === "plant-broken",
    );
    expect(first).toMatchObject({ plant: "duckweed", row: 1 });
    expect(state.loot.length).toBeGreaterThan(0);
    const pearl = throwPearl(state, { x: 0, y: 120, speedX: 0, speedY: 420 });
    const rest = playOn(state, 1, () => state.attacks.pearl.cleared > 0);
    expect(rest).toContainEqual(expect.objectContaining({ type: "plant-broken", row: 2 }));
    expect(rest).toContainEqual(expect.objectContaining({ type: "picture-cleared" }));
    expect(state.attacks.pearl.cleared).toBe(1);
    expect(pearl.speedY).toBeLessThan(0);
  });

  test("flies faster off a pad, and turns a little to the last plants", () => {
    const pad = { x: 0, y: 60, reach: 0, seconds: 4, phase: 0 };
    const state = pearlGame({ rows: ["d"], pads: [pad] });
    playToPicture(state);
    const pearl = throwPearl(state, { x: 0, y: 140, speedX: 0, speedY: -420 });
    const events = playOn(state, 0.3, () => pearl.speedY > 0);
    expect(events).toContainEqual(expect.objectContaining({ type: "plant-hit", plant: "pad" }));
    expect(pearl.speedY).toBeGreaterThan(480);
    playOn(state, 0.4);
    // The only plant is at the top left.
    expect(pearl.speedX).toBeLessThan(-40);
  });
});

describe("a pearl that falls out", () => {
  test("bursts. The last one costs a spot, and then a new one comes", () => {
    const state = pearlGame(CORNER);
    playToPicture(state);
    const spots = state.player.spots;
    const pearl = throwPearl(state, { x: 600, y: -380, speedX: 0, speedY: -400 });
    state.enemies.push({ ...pearl, id: 900, x: 500, y: 100, prevX: 500, prevY: 100 });
    const one = playOn(state, 0.4, () => pearlsOf(state).length === 1);
    expect(one).toContainEqual(expect.objectContaining({ type: "pearl-burst", last: false }));
    expect(state.player.spots).toBe(spots);
    throwPearl(state, { x: 600, y: -380, speedX: 0, speedY: -400 });
    const two = playOn(state, 0.4, () => state.player.spots < spots);
    expect(two).toContainEqual(expect.objectContaining({ type: "pearl-burst", last: true }));
    expect(state.player.spots).toBe(spots - 1);
    playOn(state, 0.1);
    expect(pearlsOf(state).map(({ state: now }) => now)).toEqual(["rolling"]);
  });

  test("is safe between two pictures: it bounces off the bottom", () => {
    const state = pearlGame(CORNER);
    playOn(state, 1);
    const pearl = throwPearl(state, { x: 600, y: -380, speedX: 0, speedY: -400 });
    const events = playOn(state, 0.3);
    expect(typesOf(events)).toContain("water-ring");
    expect(pearl.speedY).toBeGreaterThan(0);
  });
});

describe("the gifts", () => {
  test("sink in their bubbles, and one that Seven does not catch is gone", () => {
    const state = pearlGame({ rows: ["d......d"], gifts: ["net"] });
    playToPicture(state);
    const tile = tilesOf(state).find(({ gifts }) => gifts.length > 0);
    if (tile === undefined) throw new Error("No gift.");
    throwPearl(state, { x: tile.x, y: tile.y - 80, speedX: 0, speedY: 420 });
    playOn(state, 0.5, () => state.attacks.pearl.gifts.length > 0);
    const [gift] = state.attacks.pearl.gifts;
    expect(gift).toMatchObject({ gift: "net", homeX: tile.x });
    throwPearl(state, { x: 700, y: 300, speedX: 0, speedY: 420 });
    playOn(state, 0.5);
    expect(gift?.y).toBeLessThan(tile.y - 10);
    if (gift !== undefined) gift.y = -505;
    playOn(state, 0.5);
    expect(state.attacks.pearl.gifts).toEqual([]);
    expect(state.attacks.pearl.net).toBe(false);
  });

  test("split: one pearl becomes three, and all fly up. There are never too many", () => {
    const state = pearlGame(CORNER);
    playToPicture(state);
    throwPearl(state, { x: 500, y: 0, speedX: 60, speedY: -420 });
    expect(give(state, "split")).toContainEqual(
      expect.objectContaining({ type: "pearl-gift", gift: "split" }),
    );
    expect(pearlsOf(state)).toHaveLength(3);
    expect(pearlsOf(state).filter(({ speedY }) => speedY > 0)).toHaveLength(2);
    give(state, "split");
    give(state, "split");
    expect(pearlsOf(state)).toHaveLength(PEARL.mostPearls);
  });

  test("steel: the pearl flies through all plants", () => {
    const state = pearlGame({ rows: ["d", "", ".......b.......", ".......b......."] });
    playToPicture(state);
    const pearl = throwPearl(state, { x: 0, y: 40, speedX: 0, speedY: 420 });
    give(state, "steel");
    const events = playOn(state, 0.7, () => tilesOf(state).length === 1);
    expect(events.filter(({ type }) => type === "plant-broken")).toHaveLength(2);
    expect(pearl.speedY).toBeGreaterThan(0);
  });

  test("tray: the back of Seven is much wider", () => {
    const missed = (tray: boolean) => {
      const state = pearlGame(CORNER);
      playToPicture(state);
      if (tray) give(state, "tray");
      const { x, y } = state.player;
      throwPearl(state, { x: x + 120, y: y + 70, speedX: 0, speedY: -450 });
      return !typesOf(playOn(state, 0.3)).includes("pearl-back");
    };
    expect(missed(false)).toBe(true);
    expect(missed(true)).toBe(false);
  });

  test("net: it saves one pearl, and tears", () => {
    const state = pearlGame(CORNER);
    playToPicture(state);
    give(state, "net");
    expect(state.attacks.pearl.net).toBe(true);
    const pearl = throwPearl(state, { x: 600, y: -360, speedX: 50, speedY: -420 });
    expect(typesOf(playOn(state, 0.2))).toContain("pearl-net");
    expect(pearl.speedY).toBeGreaterThan(0);
    expect(state.attacks.pearl.net).toBe(false);
  });
});

describe("the level", () => {
  test("goes on after the time of a picture, and warns before that", () => {
    const state = pearlGame({ ...CORNER, seconds: 6 }, { ...CORNER, name: "snails" });
    expect(currentPull(state)).toBe(0);
    playToPicture(state);
    throwPearl(state, { x: 700, y: 0, speedX: 0, speedY: 420 });
    playOn(state, 1);
    const early = currentPull(state);
    playOn(state, 4.4, () => {
      for (const pearl of pearlsOf(state)) if (pearl.y < 0) pearl.speedY = Math.abs(pearl.speedY);
      return false;
    });
    expect(currentPull(state)).toBeGreaterThan(early + 0.2);
    const half = pearlPart(state);
    expect(half).toBeGreaterThan(0.4);
    playOn(state, 3, () => state.attacks.pearl.picture === 1);
    expect(tilesOf(state)).toHaveLength(5);
    expect(state.attacks.pearl.cleared).toBe(0);
    expect(lessonHint(state)).toBe("snails");
    expect(pearlPart(state)).toBeGreaterThanOrEqual(0.5);
  });

  test("ends when the great water lily opens: its pollen flies to Seven, and he wins", () => {
    const ring = { count: 3, radius: 112, layers: 1, turn: 0 };
    const state = pearlGame({ name: "lily", rings: [ring], pollen: { plants: 3, clear: 12 } });
    playToPicture(state);
    expect(lessonHint(state)).toBe("lily");
    throwPearl(state, { x: 700, y: 100, speedX: 0, speedY: 300 });
    state.enemies = state.enemies.filter(
      (enemy) => enemy.kind !== "pondtile" || !isBreakable(enemy),
    );
    const events = playOn(state, 12, () => state.over !== null);
    expect(typesOf(events)).toContain("lily-open");
    expect(state.over).toBe("won");
    expect(state.score).toBe(12);
    expect(isPearlPlaying(state)).toBe(false);
    expect(pearlPart(state)).toBe(1);
  });
});

describe("the bot", () => {
  test("flies under the pearl that falls, and out of the way of a midge", () => {
    const state = pearlGame(CORNER);
    playToPicture(state);
    expect(playPearl(state, 700)).toBeDefined();
    throwPearl(state, { x: 500, y: 100, speedX: 0, speedY: -400 });
    const bot = createBot();
    const events = playOn(state, 1.6, undefined, bot);
    expect(typesOf(events)).toContain("pearl-back");
    throwPearl(state, { x: state.player.x, y: 300, speedX: 0, speedY: 400 });
    const { x, y } = state.player;
    state.enemies.push({
      ...{ id: 901, kind: "dancemidge", x: x - 20, y: y + 50, prevX: x - 20, prevY: y + 50 },
      ...{ hitPoints: 20, state: "sinking", stateTicks: 0, delayTicks: 0, gasTicks: 0 },
      ...{ homeX: x, homeY: 0, side: 1, seat: 0 },
    });
    expect(playPearl(state, 700)?.x).toBeGreaterThan(x + 50);
  });

  test("has nothing to say in other levels", () => {
    const state = pearlGame();
    state.wave = {};
    expect(playPearl(state, 700)).toBeUndefined();
    expect(isPearlPlaying(state)).toBe(false);
    expect(pearlPart(state)).toBe(0);
    expect(state.tick).toBeLessThan(TICKS_PER_SECOND);
  });
});
