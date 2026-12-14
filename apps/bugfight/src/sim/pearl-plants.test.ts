import { describe, expect, test } from "vitest";
import { PEARL, PEARL_POLLEN, type PearlPicture } from "../content/pearl.ts";
import { currentSide, isBreakable, layersLeft, strikePlant, tilesOf } from "./pearl-plants.ts";
import { onLeaf, pearlGame, playOn, playToPicture } from "./pearl-testing.ts";
import { createState } from "./state.ts";
import { step } from "./step.ts";
import { NO_INPUT } from "./input.ts";

const countOf = ({ rows, rings }: PearlPicture) =>
  rows.join("").replaceAll(".", "").length + rings.reduce((sum, { count }) => sum + count, 0);

describe("the four pictures", () => {
  test("hide all their pollen and their gifts in plants that break, for each dice", () => {
    for (const picture of PEARL.pictures) {
      for (const seed of [1, 2, 3]) {
        const state = createState(seed, { pearl: { pictures: [picture] } });
        step(state, NO_INPUT);
        const tiles = tilesOf(state);
        expect(tiles.filter(isBreakable)).toHaveLength(countOf(picture));
        const grains = tiles.reduce((sum, tile) => sum + tile.grains, 0);
        expect(grains).toBe(picture.pollen.plants);
        expect(tiles.flatMap(({ gifts }) => gifts).toSorted()).toEqual(picture.gifts.toSorted());
        expect(tiles.every((tile) => tile.gifts.length < 2)).toBe(true);
        expect(tiles.every((tile) => isBreakable(tile) || tile.grains === 0)).toBe(true);
      }
    }
    expect(PEARL_POLLEN).toBe(110);
  });

  test("keep their plants in the field, and free water over Seven", () => {
    for (const picture of PEARL.pictures) {
      const state = pearlGame(picture);
      playToPicture(state);
      for (const { x, y } of tilesOf(state)) {
        expect(Math.abs(x)).toBeLessThan(760);
        expect(y).toBeGreaterThan(-60);
        expect(y).toBeLessThan(400);
      }
    }
  });
});

describe("a plant", () => {
  test("comes with the current from one side, and goes to the other side", () => {
    const state = pearlGame({ rows: ["d"], seconds: 2 }, { rows: ["d"] });
    step(state, NO_INPUT);
    const side = currentSide(state);
    expect((tilesOf(state)[0]?.x ?? 0) * side).toBeGreaterThan(800);
    playToPicture(state);
    const home = tilesOf(state)[0]?.homeX;
    expect(tilesOf(state)[0]?.x).toBe(home);
    const events = playOn(state, 3.2);
    expect(events).toContainEqual(expect.objectContaining({ type: "pond-current", away: true }));
    expect((tilesOf(state)[0]?.x ?? 0) * side).toBeLessThan(-700);
    // The next picture comes from the other side.
    playOn(state, 1, () => state.attacks.pearl.picture === 1);
    expect(currentSide(state)).toBe(-side);
  });

  test("loses one layer at each hit of the pearl, and all of them when the pearl is heavy", () => {
    const state = pearlGame({ rows: ["b.b.j"] });
    playToPicture(state);
    const [bud, other, jelly] = tilesOf(state);
    if (bud === undefined || other === undefined || jelly === undefined) throw new Error("Few.");
    expect(layersLeft(bud)).toBe(2);
    expect(strikePlant(bud, 1)).toBe(false);
    expect(layersLeft(bud)).toBe(1);
    expect(strikePlant(bud, 1)).toBe(true);
    // A stone took a part of a layer: the next hit takes the rest of it.
    other.hitPoints -= 50;
    expect(layersLeft(other)).toBe(2);
    expect(strikePlant(other, 1)).toBe(false);
    expect(other.hitPoints).toBe(PEARL.layer);
    expect(strikePlant(jelly, 9)).toBe(true);
  });

  test("never breaks if it is a pad or the closed heart of the lily", () => {
    const pad = { x: 0, y: 60, reach: 100, seconds: 4, phase: 0 };
    const ring = { count: 4, radius: 150, layers: 1, turn: 1 };
    const state = pearlGame({ pads: [pad], rings: [ring] });
    playToPicture(state);
    const pads = tilesOf(state).filter(({ plant }) => plant === "pad");
    const [petal] = tilesOf(state).filter(({ plant }) => plant === "petal");
    const [swimming] = pads;
    if (swimming === undefined || petal === undefined) throw new Error("No plant.");
    expect(strikePlant(swimming, 9)).toBe(false);
    expect(layersLeft(swimming)).toBe(0);
    const before = { pad: swimming.x, petal: petal.x };
    playOn(state, 0.5);
    // The pad swims, and the petal turns around the heart.
    expect(swimming.x).not.toBeCloseTo(before.pad, 0);
    expect(petal.x).not.toBeCloseTo(before.petal, 0);
    const far = Math.hypot(petal.x - PEARL.lily.x, petal.y - PEARL.lily.y);
    expect(far).toBeCloseTo(150, 0);
  });
});

describe("a water snail", () => {
  test("eats the duckweed in its row, keeps the pollen of it, and lays its eggs", () => {
    const state = pearlGame({
      rows: ["......s.ddd...."],
      ...{ gifts: ["net"], pollen: { plants: 5, clear: 0 } },
    });
    playToPicture(state);
    const snail = tilesOf(state).find(({ plant }) => plant === "snail");
    if (snail === undefined) throw new Error("No snail.");
    // It looks to the far side: with the dice of the test, it starts in the middle.
    snail.side = 1;
    expect(snail.grains).toBe(PEARL.snail.grains);
    const wait = onLeaf(state);
    const events = playOn(state, 12, () => wait() || snail.eaten === 3);
    expect(events.filter(({ type }) => type === "snail-bite")).toHaveLength(3);
    expect(snail.grains).toBe(5);
    expect(snail.gifts).toEqual(["net"]);
    expect(tilesOf(state).filter(({ plant }) => plant === "duckweed")).toHaveLength(0);
    expect(tilesOf(state).filter(({ plant }) => plant === "jelly")).toHaveLength(1);
  });

  test("turns at the edge and before its eggs, and hides after a hit", () => {
    const state = pearlGame({ rows: [".............s.", "......s.j......"] });
    playToPicture(state);
    const [edge, inner] = tilesOf(state).filter(({ plant }) => plant === "snail");
    if (edge === undefined || inner === undefined) throw new Error("No snail.");
    edge.side = 1;
    inner.side = 1;
    playOn(state, 4, onLeaf(state));
    expect(edge.side).toBe(-1);
    expect(inner.side).toBe(-1);
    strikePlant(inner, 1);
    const x = inner.x;
    playOn(state, 0.5, onLeaf(state));
    expect(inner.x).toBe(x);
    playOn(state, 1.5, onLeaf(state));
    expect(inner.x).toBeLessThan(x - 10);
  });
});
