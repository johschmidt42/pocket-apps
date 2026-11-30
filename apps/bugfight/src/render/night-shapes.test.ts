import { describe, expect, it } from "vitest";
import { FIELD } from "../sim/field.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import {
  beads,
  bladeRim,
  bloom,
  bud,
  dewOn,
  frond,
  lanternLight,
  leafRim,
  MOON,
  moonAt,
  orbWeb,
  postAngles,
  roof,
  stoneRow,
  type Lantern,
} from "./night-shapes.ts";
import { blade, leaf, type Point } from "./paint-shapes.ts";

const TILE = 1600;
const far = (from: Point, to: Point) => Math.hypot(to.x - from.x, to.y - from.y);

describe("the light of the moon", () => {
  it("comes from the top left", () => {
    expect(MOON.x).toBeLessThan(0);
    expect(MOON.y).toBeLessThan(0);
    expect(Math.hypot(MOON.x, MOON.y)).toBeCloseTo(1, 6);
  });

  it("has the same value at the top and at the bottom of the tile", () => {
    for (const x of [0, 430, 800, 1600]) {
      expect(moonAt(x, 0, TILE)).toBeCloseTo(moonAt(x, TILE, TILE), 6);
    }
  });

  it("gives each place a light from 0 to 1, more in the middle of the field than at the edges", () => {
    const column = (x: number) => {
      const values: number[] = [];
      for (let y = 0; y < TILE; y += 50) values.push(moonAt(x, y, TILE));
      return values;
    };
    const all = [0, 200, 400, 800, 1200, 1600].flatMap(column);
    expect(Math.min(...all)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...all)).toBeLessThanOrEqual(1);
    // The lawn has pools of full light and places in full shade.
    expect(Math.max(...all)).toBe(1);
    expect(Math.min(...all)).toBe(0);
    const mean = (values: number[]) => values.reduce((sum, one) => sum + one, 0) / values.length;
    const middle = mean([700, 800, 900].flatMap(column));
    expect(middle).toBeGreaterThan(mean([0, 60, 120].flatMap(column)) + 0.2);
    expect(middle).toBeGreaterThan(mean([1480, 1540, 1600].flatMap(column)) + 0.2);
  });
});

describe("the silver rim of a plant", () => {
  it("lies along the top edge of a blade that grows to the right", () => {
    // The blade is 100 long and 20 wide in its middle. Its left side (`outer`) is below, away from the moon.
    const shape = blade({ x: 0, y: 0 }, 0, 100, 10, 20, 0);
    const rim = bladeRim(shape, 0.5);
    // The rim starts and ends at the upper base corner, and it has the tip and the upper edge of the blade.
    expect(rim.left).toEqual(shape.right);
    expect(rim.right).toEqual(shape.right);
    expect(rim.tip).toEqual(shape.tip);
    expect(rim.outer).toEqual(shape.inner);
    // Its other edge is in the blade: nearer to the upper edge than to the lower edge.
    expect(rim.inner.x).toBeCloseTo(shape.inner.x, 6);
    expect(rim.inner.y).toBeGreaterThan(shape.inner.y);
    expect(rim.inner.y).toBeLessThan(0);
    // The blade faces the moon at half a right angle: the rim has 0.5 * 0.707 of the width.
    const width = (rim.inner.y - shape.inner.y) / (shape.outer.y - shape.inner.y);
    expect(width).toBeCloseTo(0.5 * Math.SQRT1_2, 6);
  });

  it("lies along the other edge of a blade that grows to the left", () => {
    const shape = blade({ x: 0, y: 0 }, Math.PI, 100, 10, 20, 0);
    const rim = bladeRim(shape, 0.5);
    // Now the left side of the blade is above.
    expect(rim.left).toEqual(shape.left);
    expect(rim.outer).toEqual(shape.outer);
    expect(shape.outer.y).toBeLessThan(0);
    expect(rim.inner.y).toBeGreaterThan(shape.outer.y);
    expect(rim.inner.y).toBeLessThan(0);
  });

  it("is nearly nothing on a blade that points at the moon, and nothing on a blade with no length", () => {
    const toMoon = blade({ x: 0, y: 0 }, -0.75 * Math.PI, 100, 10, 20, 0);
    const rim = bladeRim(toMoon, 0.5);
    expect(far(rim.inner, rim.outer)).toBeLessThan(1e-6);
    const point = { x: 5, y: 5 };
    const none = bladeRim(
      { left: point, outer: point, tip: point, inner: point, right: point },
      0.5,
    );
    expect(none.inner).toEqual(point);
  });

  it("lies along the edge of a broad leaf that faces the moon", () => {
    // A leaf that grows up: its edge at the left of the picture (`inner`) faces the moon.
    const up = leaf({ x: 0, y: 0 }, -Math.PI / 2, 100, 40, 0);
    const rim = leafRim(up, 0.4);
    expect(rim.base).toEqual(up.base);
    expect(rim.tip).toEqual(up.tip);
    expect(rim.outerNear).toEqual(up.innerNear);
    expect(rim.outerFar).toEqual(up.innerFar);
    expect(up.innerFar.x).toBeLessThan(0);
    // The other edge of the rim is in the leaf, near the lit edge.
    expect(rim.innerFar.x).toBeGreaterThan(up.innerFar.x);
    expect(rim.innerFar.x).toBeLessThan(0);
    expect(rim.innerNear.x).toBeGreaterThan(up.innerNear.x);
    // A leaf that grows down has its `outer` edge at the left of the picture: the rim keeps that edge.
    const down = leaf({ x: 0, y: 0 }, Math.PI / 2, 100, 40, 0);
    const other = leafRim(down, 0.4);
    expect(other.outerFar).toEqual(down.outerFar);
    expect(down.outerFar.x).toBeLessThan(0);
    expect(other.innerFar.x).toBeGreaterThan(down.outerFar.x);
    expect(other.innerFar.x).toBeLessThan(0);
  });
});

describe("a frond of a fern", () => {
  it("has a straight middle line and pairs of small leaves that are the same at the two sides", () => {
    const fern = frond({ x: 100, y: 200 }, 0, 300, 60, 0, 10);
    expect(fern.spine[0]).toEqual({ x: 100, y: 200 });
    expect(fern.spine.at(-1)!.x).toBeCloseTo(400, 6);
    expect(fern.spine.at(-1)!.y).toBeCloseTo(200, 6);
    expect(fern.pinnae).toHaveLength(20);
    for (let pair = 0; pair < 10; pair++) {
      const below = fern.pinnae[2 * pair]!;
      const above = fern.pinnae[2 * pair + 1]!;
      expect(above.tip.x).toBeCloseTo(below.tip.x, 6);
      expect(above.tip.y - 200).toBeCloseTo(200 - below.tip.y, 6);
      expect(below.tip.y).toBeGreaterThan(200);
      // Each small leaf leans to the tip of the frond.
      expect(below.tip.x).toBeGreaterThan((below.left.x + below.right.x) / 2);
    }
  });

  it("has its longest small leaves at about one third and its shortest at the tip", () => {
    const fern = frond({ x: 0, y: 0 }, 0, 300, 60, 0, 12);
    const lengths = Array.from({ length: 12 }, (_, pair) => {
      const one = fern.pinnae[2 * pair]!;
      return far({ x: (one.left.x + one.right.x) / 2, y: (one.left.y + one.right.y) / 2 }, one.tip);
    });
    const longest = lengths.indexOf(Math.max(...lengths));
    expect(longest).toBeGreaterThanOrEqual(2);
    expect(longest).toBeLessThanOrEqual(5);
    expect(Math.max(...lengths)).toBeGreaterThan(55);
    expect(Math.max(...lengths)).toBeLessThanOrEqual(60);
    expect(lengths.at(-1)).toBe(Math.min(...lengths));
    expect(lengths.at(-1)).toBeLessThan(12);
  });

  it("curves: the tip moves to the side, the base stays", () => {
    const fern = frond({ x: 0, y: 0 }, 0, 300, 60, 40, 8);
    expect(fern.spine[0]).toEqual({ x: 0, y: 0 });
    expect(fern.spine.at(-1)!.x).toBeCloseTo(300, 6);
    expect(fern.spine.at(-1)!.y).toBeCloseTo(40, 6);
    // In the middle of the frond, the curve moved the line by a quarter of the bend.
    expect(fern.spine[4]!.y).toBeCloseTo(10, 6);
  });
});

describe("the night flowers", () => {
  const center = { x: 50, y: 60 };

  it("makes a moonflower: nearly round, with a small point in the middle of each of its five petals", () => {
    const outline = bloom(center, 40, 5, 0, 0.1, 0.05, 50);
    expect(outline).toHaveLength(50);
    const distances = outline.map((point) => far(center, point));
    // The middle of the first petal is to the right. It is the farthest point, at the radius.
    expect(distances[0]).toBeCloseTo(40, 6);
    expect(outline[0]!.y).toBeCloseTo(60, 6);
    for (const distance of distances) expect(distance).toBeLessThanOrEqual(40 + 1e-9);
    // Between two petals (a tenth of a turn later), the outline goes in by a tenth of the radius.
    expect(distances[5]).toBeCloseTo((40 * 0.9) / 1.05, 6);
    // The next petal is a fifth of a turn later.
    expect(distances[10]).toBeCloseTo(40, 6);
  });

  it("makes an evening primrose: four petals with a dent in the middle of each", () => {
    const outline = bloom(center, 20, 4, 0, 0.26, -0.06, 40);
    const distances = outline.map((point) => far(center, point));
    // The dent: the middle of a petal is nearer than the places next to it.
    expect(distances[0]).toBeCloseTo(20 * 0.94, 6);
    expect(distances[1]).toBeGreaterThan(distances[0]!);
    expect(distances[5]).toBeCloseTo(20 * 0.74, 6);
    for (const distance of distances) expect(distance).toBeLessThanOrEqual(20);
  });

  it("turns a flower", () => {
    const outline = bloom(center, 40, 5, Math.PI / 2, 0.1, 0.05, 50);
    expect(outline[0]!.x).toBeCloseTo(50, 6);
    expect(outline[0]!.y).toBeCloseTo(100, 6);
  });

  it("closes a flower: all petals start at one place and end at one tip", () => {
    const petals = bud({ x: 0, y: 0 }, 0, 30, 12, 5);
    expect(petals).toHaveLength(5);
    for (const petal of petals) {
      expect(petal.tip.x).toBeCloseTo(30, 6);
      expect(petal.tip.y).toBeCloseTo(0, 6);
      expect(far({ x: 0, y: 0 }, petal.left)).toBeLessThan(2);
    }
    // The first petal curves to one side, the last petal to the other side, and the middle petal is straight.
    const middleOf = (index: number) => (petals[index]!.outer.y + petals[index]!.inner.y) / 4;
    expect(middleOf(0)).toBeCloseTo(-3, 6);
    expect(middleOf(2)).toBeCloseTo(0, 6);
    expect(middleOf(4)).toBeCloseTo(3, 6);
    // Together, the petals are about as wide as asked.
    const width = petals[4]!.outer.y / 2 - petals[0]!.inner.y / 2;
    expect(width).toBeGreaterThan(9);
    expect(width).toBeLessThan(12);
  });
});

describe("the spider web", () => {
  const center = { x: 0, y: 0 };
  const angles = [0, Math.PI / 2, Math.PI, 1.5 * Math.PI];

  it("has one straight thread for each direction, from its middle to its edge", () => {
    const web = orbWeb(center, 100, angles, 5);
    expect(web.spokes).toHaveLength(4);
    web.spokes.forEach((spoke, index) => {
      expect(spoke[0]).toEqual(center);
      expect(spoke[1]!.x).toBeCloseTo(100 * Math.cos(angles[index]!), 6);
      expect(spoke[1]!.y).toBeCloseTo(100 * Math.sin(angles[index]!), 6);
    });
  });

  it("has a spiral that crosses each spoke one time per ring, a little farther out each time", () => {
    const web = orbWeb(center, 100, angles, 5);
    // 5 rings of 4 crossings, the end on the first spoke, and one point between each two crossings.
    expect(web.spiral).toHaveLength(41);
    const crossings = web.spiral.filter((_, index) => index % 2 === 0);
    expect(far(center, crossings[0]!)).toBeCloseTo(20, 6);
    expect(far(center, crossings.at(-1)!)).toBeCloseTo(94, 6);
    crossings.forEach((place, index) => {
      const angle = angles[index % 4]!;
      const distance = far(center, place);
      expect(place.x).toBeCloseTo(distance * Math.cos(angle), 6);
      expect(place.y).toBeCloseTo(distance * Math.sin(angle), 6);
    });
    crossings.slice(1).forEach((place, index) => {
      expect(far(center, place)).toBeGreaterThan(far(center, crossings[index]!));
    });
  });

  it("lets the spiral hang to the middle of the web between two spokes", () => {
    const web = orbWeb(center, 100, angles, 5);
    for (let index = 1; index < web.spiral.length; index += 2) {
      const before = web.spiral[index - 1]!;
      const after = web.spiral[index + 1]!;
      const straight = { x: (before.x + after.x) / 2, y: (before.y + after.y) / 2 };
      expect(far(center, web.spiral[index]!)).toBeCloseTo(0.95 * far(center, straight), 6);
    }
  });

  it("puts drops on a thread with the same distance between them, also around a corner", () => {
    const drops = beads(
      [
        { x: 0, y: 0 },
        { x: 25, y: 0 },
        { x: 25, y: 30 },
      ],
      10,
    );
    expect(drops).toHaveLength(5);
    expect(drops[0]!.x).toBeCloseTo(10, 6);
    expect(drops[1]!.x).toBeCloseTo(20, 6);
    // The third drop is 30 units along the thread: 5 units after the corner.
    expect(drops[2]!.x).toBeCloseTo(25, 6);
    expect(drops[2]!.y).toBeCloseTo(5, 6);
    expect(drops[4]!.y).toBeCloseTo(25, 6);
    // A thread that is shorter than the distance has no drop.
    expect(beads([{ x: 0, y: 0 }], 10)).toEqual([]);
  });
});

describe("the lantern", () => {
  const lantern: Lantern = { center: { x: 1000, y: 100 }, reach: 300, posts: 6, turn: 0 };
  /** A place at a distance from the lantern, in the direction of an angle. */
  const at = (angle: number, distance: number): Point => ({
    x: 1000 + Math.cos(angle) * distance,
    y: 100 + Math.sin(angle) * distance,
  });
  /** The direction in the middle between the first two posts. */
  const open = Math.PI / 6;

  it("has its posts spread around it", () => {
    const angles = postAngles({ ...lantern, turn: 0.5 });
    expect(angles).toHaveLength(6);
    expect(angles[0]).toBeCloseTo(0.5, 6);
    expect(angles[3]).toBeCloseTo(0.5 + Math.PI, 6);
  });

  it("gives the most light near the lantern, less far from it, and none at its reach", () => {
    expect(lanternLight(at(open, 3), lantern, TILE)).toBeGreaterThan(0.99);
    const near = lanternLight(at(open, 100), lantern, TILE);
    const farther = lanternLight(at(open, 200), lantern, TILE);
    expect(near).toBeCloseTo((1 - 1 / 9) ** 2, 6);
    expect(farther).toBeLessThan(near);
    expect(farther).toBeGreaterThan(0);
    expect(lanternLight(at(open, 300), lantern, TILE)).toBe(0);
    expect(lanternLight(at(open, 500), lantern, TILE)).toBe(0);
  });

  it("is darker in the shade of a post", () => {
    const between = lanternLight(at(open, 100), lantern, TILE);
    for (const angle of postAngles(lantern)) {
      expect(lanternLight(at(angle, 100), lantern, TILE)).toBeCloseTo(0.55 * between, 6);
    }
  });

  it("lights the bottom of the tile too: the light goes around the seam", () => {
    // The lantern is 100 units below the top of the tile. A place 50 units above the bottom is 150 units away.
    const place = { x: 1000, y: TILE - 50 };
    expect(lanternLight(place, lantern, TILE)).toBeCloseTo(
      lanternLight({ x: 1000, y: -50 }, lantern, TILE),
      6,
    );
    expect(lanternLight(place, lantern, TILE)).toBeGreaterThan(0.2);
  });

  it("has a roof with one flat side between each two posts, and the side to the moon is the lightest", () => {
    const sides = roof(lantern.center, 30, 6, 0);
    expect(sides).toHaveLength(6);
    sides.forEach((side, index) => {
      expect(side.corners[0]).toEqual(lantern.center);
      expect(far(lantern.center, side.corners[1])).toBeCloseTo(30, 6);
      // A side ends where the next side starts.
      const next = sides[(index + 1) % 6]!;
      expect(side.corners[2].x).toBeCloseTo(next.corners[1].x, 6);
      expect(side.corners[2].y).toBeCloseTo(next.corners[1].y, 6);
      expect(side.lit).toBeGreaterThanOrEqual(0);
      expect(side.lit).toBeLessThanOrEqual(1);
    });
    // The sides 3 and 4 face the top left (180 to 300 degrees). The sides 0 and 1 face the bottom right.
    const lights = sides.map((side) => side.lit);
    expect(Math.max(...lights)).toBe(Math.max(lights[3]!, lights[4]!));
    expect(Math.min(...lights)).toBe(Math.min(lights[0]!, lights[1]!));
    // A roof with a side that faces the moon exactly: that side has the full light.
    const exact = roof(lantern.center, 30, 4, Math.PI);
    expect(exact[0]!.lit).toBeCloseTo(1, 6);
    expect(exact[2]!.lit).toBeCloseTo(0, 6);
  });
});

describe("the stones and the dew", () => {
  it("puts the row of stones in the right part of the field, and it fits at the seam", () => {
    expect(stoneRow(0, TILE)).toBeCloseTo(stoneRow(TILE, TILE), 6);
    for (let y = 0; y < TILE; y += 50) {
      const x = stoneRow(y, TILE);
      // The middle of the field stays free.
      expect(x).toBeGreaterThan(FIELD.width * 0.64);
      expect(x).toBeLessThan(FIELD.width * 0.84);
    }
  });

  it("puts the drops of dew on the middle part of a leaf", () => {
    const places = dewOn(cosmeticRandom(4), { x: 100, y: 200 }, 0, 80, 40, 30);
    expect(places).toHaveLength(30);
    for (const place of places) {
      expect(place.x).toBeGreaterThanOrEqual(120);
      expect(place.x).toBeLessThanOrEqual(160);
      expect(Math.abs(place.y - 200)).toBeLessThanOrEqual(10);
    }
    // The drops are not all at one place.
    const xs = places.map((place) => place.x);
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(20);
  });
});
