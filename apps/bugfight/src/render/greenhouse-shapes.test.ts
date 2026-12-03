import { describe, expect, it } from "vitest";
import { cosmeticRandom } from "./cosmetic-random.ts";
import {
  boardGap,
  chiliPod,
  dropTrack,
  EDGE,
  greenhouseTrails,
  LANES,
  OPEN_BAND,
  PATH,
  laneJoints,
  leaflet,
  LEAF_GREENS,
  paneDrops,
  RIPE_TONES,
  TERRACOTTA_TONES,
  tomatoLeaf,
  trayCells,
  tomatoPlants,
} from "./greenhouse-shapes.ts";
import { looksGolden, looksPink, type Point } from "./paint-shapes.ts";

const far = (from: Point, to: Point) => Math.hypot(to.x - from.x, to.y - from.y);

describe("the colors of the greenhouse", () => {
  it("gives the clay pots a dull terracotta that is darker than the red brown ants", () => {
    // The flying ant is #b04a2b: about 14, 61 %, 43 %. The fire ant and the leafcutter ant are lighter.
    const ant = { hue: 14, saturation: 61, lightness: 43 };
    expect(TERRACOTTA_TONES.length).toBeGreaterThanOrEqual(4);
    for (const tone of TERRACOTTA_TONES) {
      expect(looksPink(tone)).toBe(false);
      expect(looksGolden(tone)).toBe(false);
      expect(tone.hue).toBeGreaterThanOrEqual(12);
      expect(tone.hue).toBeLessThanOrEqual(26);
      // Less color than the ant, and darker: the painter makes the lit side of a pot 4 % lighter.
      expect(tone.saturation).toBeLessThan(ant.saturation - 15);
      expect(tone.lightness + 4).toBeLessThan(ant.lightness);
    }
  });

  it("gives the leaves a deep green that is much darker and bluer than a falling leaf of a leafcutter ant", () => {
    // The leaves that the leafcutter ants drop are #5f9e3a: about 97, 46 %, 42 %.
    const falling = { hue: 97, saturation: 46, lightness: 42 };
    for (const tone of LEAF_GREENS) {
      expect(looksGolden(tone)).toBe(false);
      expect(tone.hue).toBeGreaterThanOrEqual(falling.hue + 20);
      expect(tone.hue).toBeLessThanOrEqual(155);
      // The painter makes a leaf in the sun up to 5 % lighter, and the vein 7 % more, at half of its strength.
      expect(tone.lightness + 5).toBeLessThan(falling.lightness - 14);
      expect(tone.saturation).toBeLessThan(falling.saturation);
    }
  });

  it("keeps the ripe fruits a true red or an orange red, never pink and never golden", () => {
    for (const tone of RIPE_TONES) {
      expect(tone.hue).toBeLessThanOrEqual(16);
      // The light side of a fruit is 6 % lighter: still no pink.
      expect(looksPink({ ...tone, lightness: tone.lightness + 6 })).toBe(false);
      expect(looksGolden(tone)).toBe(false);
      expect(tone.lightness).toBeLessThanOrEqual(40);
    }
  });
});

describe("the joints of the boards in a lane", () => {
  it("puts the joints in the tile, in order, with boards of about the same length that fill the tile", () => {
    const tile = 1600;
    const joints = laneJoints(cosmeticRandom(3), tile, 420, 820);
    expect(joints).toHaveLength(Math.round((2 * tile) / (420 + 820)));
    expect(joints).toEqual([...joints].sort((one, other) => one - other));
    for (const joint of joints) {
      expect(joint).toBeGreaterThanOrEqual(0);
      expect(joint).toBeLessThan(tile);
    }
    // The boards between the joints, and the board over the seam, fill the tile exactly.
    const boards = joints.map((joint, index) => (joints[index + 1] ?? joints[0]! + tile) - joint);
    expect(boards.reduce((sum, board) => sum + board, 0)).toBeCloseTo(tile, 6);
    for (const board of boards) {
      expect(board).toBeGreaterThan(300);
      expect(board).toBeLessThan(1100);
    }
  });

  it("gives two lanes their joints at different places, and has at least one joint in a short tile", () => {
    const random = cosmeticRandom(8);
    const first = laneJoints(random, 1600, 420, 820);
    const second = laneJoints(random, 1600, 420, 820);
    expect(first[0]).not.toBeCloseTo(second[0]!, 0);
    expect(laneJoints(cosmeticRandom(1), 100, 420, 820)).toHaveLength(1);
  });
});

describe("the leaves and the fruits", () => {
  it("makes a small toothed leaf from its base to its tip, not wider than its width", () => {
    const base = { x: 10, y: 20 };
    const outline = leaflet(cosmeticRandom(4), base, 0, 60, 24, 4);
    expect(outline[0]).toEqual(base);
    // The tip is in the middle of the list, at the full length in the direction of the leaf.
    const tip = outline[outline.length / 2]!;
    expect(tip.x).toBeCloseTo(70, 6);
    expect(tip.y).toBeCloseTo(20, 6);
    for (const point of outline) {
      expect(Math.abs(point.y - 20)).toBeLessThanOrEqual(12 + 1e-9);
      expect(point.x).toBeGreaterThanOrEqual(10 - 1e-9);
    }
    // The teeth: in the middle of a side, the point of the cut is nearer to the middle of the leaf than the points of
    // the two teeth next to it. Without cuts, the edge is smooth.
    const side = outline.slice(1, outline.length / 2);
    const toothed = side.map((point) => Math.abs(point.y - 20));
    expect(toothed[3]!).toBeLessThan(toothed[2]!);
    expect(toothed[3]!).toBeLessThan(toothed[4]!);
    const smooth = leaflet(cosmeticRandom(4), base, 0, 60, 24, 4, 0)
      .slice(1, outline.length / 2)
      .map((point) => Math.abs(point.y - 20));
    expect(smooth[3]!).toBeGreaterThan(smooth[2]! * 0.93);
  });

  it("makes the leaf of a tomato plant: a stalk with pairs of small leaves, smaller to the end", () => {
    const base = { x: 0, y: 0 };
    const shape = tomatoLeaf(cosmeticRandom(6), base, 0, 150, 3, 0);
    expect(shape.stalk).toHaveLength(7);
    expect(shape.stalk[0]).toEqual(base);
    expect(shape.stalk.at(-1)!.x).toBeCloseTo(150, 6);
    // Three pairs and one small leaf at the end of the stalk.
    expect(shape.leaflets).toHaveLength(7);
    for (const outline of shape.leaflets) {
      // Each small leaf grows from the stalk.
      expect(outline[0]!.y).toBeCloseTo(0, 6);
    }
    const length = (outline: Point[]) => far(outline[0]!, outline[outline.length / 2]!);
    expect(length(shape.leaflets[4]!)).toBeLessThan(length(shape.leaflets[0]!));
    expect(shape.leaflets[6]![0]!.x).toBeCloseTo(150, 6);
    // The bend moves the end of the stalk to the side.
    const bent = tomatoLeaf(cosmeticRandom(6), base, 0, 150, 3, 20);
    expect(bent.stalk.at(-1)!.y).toBeCloseTo(20, 6);
  });

  it("makes a chili pod that is widest near its cap and ends in a point", () => {
    const base = { x: 0, y: 0 };
    const outline = chiliPod(base, 0, 60, 10, 0, 6);
    expect(outline).toHaveLength(14);
    // The first side goes from the cap to the point, the other side comes back.
    const point = outline[6]!;
    expect(point.x).toBeCloseTo(60, 6);
    expect(point.y).toBeCloseTo(0, 6);
    const widths = outline.slice(0, 7).map((corner) => corner.y);
    expect(Math.max(...widths)).toBeLessThanOrEqual(5 + 1e-9);
    expect(widths[1]!).toBeGreaterThan(widths[5]!);
    // The curl bends the pod.
    expect(chiliPod(base, 0, 60, 10, 0.6, 6)[6]!.y).toBeGreaterThan(5);
  });
});

describe("the seed tray and the glass", () => {
  it("puts the cells of a seed tray in rows inside the tray, with a wall between them", () => {
    const tray = { left: -70, top: -100, width: 140, height: 200 };
    const cells = trayCells(tray, 4, 6, 4);
    expect(cells).toHaveLength(24);
    expect(cells[0]).toMatchObject({ left: -66, top: -96 });
    const last = cells.at(-1)!;
    expect(last.left + last.width).toBeCloseTo(66, 6);
    expect(last.top + last.height).toBeCloseTo(96, 6);
    // The next cell in the row starts after the wall.
    expect(cells[1]!.left - (cells[0]!.left + cells[0]!.width)).toBeCloseTo(4, 6);
    expect(cells[4]!.top - (cells[0]!.top + cells[0]!.height)).toBeCloseTo(4, 6);
  });

  it("puts drops of different sizes on a pane: inside the pane, and never on top of each other", () => {
    const pane = { left: 100, top: 50, width: 160, height: 300 };
    const drops = paneDrops(cosmeticRandom(9), pane, 40, 3, 10);
    expect(drops.length).toBeGreaterThan(20);
    expect(drops.length).toBeLessThanOrEqual(40);
    for (const drop of drops) {
      expect(drop.radius).toBeGreaterThanOrEqual(3);
      expect(drop.radius).toBeLessThanOrEqual(10);
      expect(drop.center.x - drop.radius).toBeGreaterThanOrEqual(100);
      expect(drop.center.x + drop.radius).toBeLessThanOrEqual(260);
      expect(drop.center.y - drop.radius).toBeGreaterThanOrEqual(50);
      expect(drop.center.y + drop.radius).toBeLessThanOrEqual(350);
    }
    drops.forEach((drop, index) => {
      for (const other of drops.slice(index + 1)) {
        expect(far(drop.center, other.center)).toBeGreaterThan(drop.radius + other.radius);
      }
    });
    // A small pane has no room for many drops: it gets fewer.
    const small = paneDrops(
      cosmeticRandom(9),
      { left: 0, top: 0, width: 24, height: 24 },
      40,
      3,
      10,
    );
    expect(small.length).toBeLessThan(10);
  });

  it("makes the track of a drop that ran down the glass, in parts of the same length", () => {
    const start = { x: 5, y: 5 };
    const track = dropTrack(cosmeticRandom(2), start, Math.PI / 2, 100, 5);
    expect(track).toHaveLength(6);
    expect(track[0]).toEqual(start);
    track.slice(1).forEach((point, index) => {
      expect(far(track[index]!, point)).toBeCloseTo(20, 6);
    });
    // It runs down: the turns are small.
    expect(track.at(-1)!.y).toBeGreaterThan(5 + 100 * Math.cos(0.18));
  });
});

describe("the ants on the path of the greenhouse", () => {
  it("finds the gaps between the boards", () => {
    const lane = (PATH.right - PATH.left - 2 * EDGE) / LANES;
    expect(boardGap(0)).toBeCloseTo(PATH.left + EDGE + lane, 6);
    expect(boardGap(LANES - 2)).toBeCloseTo(PATH.right - EDGE - lane, 6);
  });

  it("walk along a gap in the middle of the path, where no leaf of a tomato plant reaches", () => {
    const trails = greenhouseTrails(cosmeticRandom(5));
    expect(trails).toHaveLength(2);
    for (const trail of trails) {
      expect(trail.walker).toBe("ant");
      expect(trail.holes).toHaveLength(2);
      for (const point of trail.loop) {
        expect(point.x).toBeGreaterThan(OPEN_BAND.left);
        expect(point.x).toBeLessThan(OPEN_BAND.right);
      }
    }
  });
});

describe("the tomato plants", () => {
  it("stand in a row in each bed, 385 to 410 units from the wall, and the same seed gives the same plants", () => {
    const plants = tomatoPlants(cosmeticRandom(9), 1600);
    expect(plants.length).toBeGreaterThanOrEqual(8);
    for (const plant of plants) {
      const fromWall = Math.min(plant.x, 1600 - plant.x);
      expect(fromWall).toBeGreaterThanOrEqual(385);
      expect(fromWall).toBeLessThanOrEqual(410);
      expect(plant.y).toBeGreaterThanOrEqual(0);
      expect(plant.y).toBeLessThan(1600);
    }
    expect(plants.filter((plant) => plant.x < 800).length).toBe(plants.length / 2);
    expect(tomatoPlants(cosmeticRandom(9), 1600)).toEqual(plants);
  });
});
