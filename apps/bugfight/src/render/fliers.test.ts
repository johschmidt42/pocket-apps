import { describe, expect, it } from "vitest";
import { FIELD } from "../sim/field.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import {
  BUMBLEBEE_PLAN,
  butterflies,
  dragonflyFlight,
  dungFlies,
  flowerRoute,
  gnatColumn,
  lampFlies,
  stopFliers,
  flierAt,
  flierInField,
  FLIER_MARKS,
  FLIER_TONES,
  lampMoths,
  LAMP_SPREAD,
  mothAt,
  nearestInField,
  pondDragonflies,
  shadowOf,
  SUN_REACH,
  type Stopper,
  type FlierPose,
  type Moth,
  type Patrol,
} from "./fliers.ts";
import { curveAt, flightAt, PIVOT_SECONDS, turnBetween } from "./flight-paths.ts";
import { looksGolden, looksPink, type Point } from "./paint-shapes.ts";

const far = (from: Point, to: Point) => Math.hypot(to.x - from.x, to.y - from.y);

const PATROL: Patrol = { home: { x: 300, y: 500 }, reach: { x: 200, y: 160 }, stops: 9 };

function testDragonfly(seed = 7): Stopper {
  const flight = dragonflyFlight(cosmeticRandom(seed), PATROL);
  return { kind: "stops", look: "darter", flight, offset: 0 };
}

function testMoth(): Moth {
  return {
    kind: "moth",
    look: "pale-moth",
    lamp: { x: 1300, y: 600 },
    radius: 80,
    turns: 0.3,
    phases: [0.1, 0.2, 0.3, 0.4, 0.5, 0.6],
  };
}

describe("the colors of the fliers", () => {
  it("makes each flier dull and pale: no pink of the enemy shots, no gold of the pollen, no bright blue", () => {
    for (const tone of Object.values(FLIER_TONES)) {
      expect(looksPink(tone)).toBe(false);
      expect(looksGolden(tone)).toBe(false);
      expect(tone.saturation).toBeLessThanOrEqual(25);
      // Pale: never as light as the cream white seeds of Seven or a grain of pollen (about 70 %).
      expect(tone.lightness).toBeLessThanOrEqual(64);
    }
    // The marks are as dull: the band of a red admiral is a muted rust, the band of a bumblebee a muted ochre.
    for (const tone of Object.values(FLIER_MARKS).flat()) {
      expect(looksPink(tone)).toBe(false);
      expect(looksGolden(tone)).toBe(false);
      expect(tone.saturation).toBeLessThanOrEqual(35);
      expect(tone.lightness).toBeLessThanOrEqual(60);
    }
    // The blue of the chaser is a dull gray blue: the weapon capsule has a saturation above 90 %.
    expect(FLIER_TONES.chaser.saturation).toBeLessThanOrEqual(20);
  });

  it("makes a bumblebee dark with dull bands: not black and bright yellow as a wasp", () => {
    expect(FLIER_TONES.bumblebee.lightness).toBeLessThanOrEqual(20);
    for (const band of FLIER_MARKS.bumblebee) expect(band.saturation).toBeLessThanOrEqual(30);
  });
});

describe("the turns", () => {
  it("takes the shorter way from one direction to another", () => {
    expect(turnBetween(0, 1)).toBeCloseTo(1, 9);
    expect(turnBetween(1, 0)).toBeCloseTo(-1, 9);
    // From just below a half turn to just above it: a small turn, not nearly a full turn back.
    expect(turnBetween(3, -3)).toBeCloseTo(2 * Math.PI - 6, 9);
    expect(turnBetween(0.5, 0.5 + 4 * Math.PI)).toBeCloseTo(0, 9);
  });

  it("goes from the start over the bend to the end of a curve", () => {
    const from = { x: 0, y: 0 };
    const bend = { x: 50, y: 100 };
    const to = { x: 100, y: 0 };
    expect(curveAt(from, bend, to, 0)).toEqual(from);
    expect(curveAt(from, bend, to, 1)).toEqual(to);
    expect(curveAt(from, bend, to, 0.5)).toEqual({ x: 50, y: 50 });
  });
});

describe("the flight of a dragonfly", () => {
  it("hovers at each place and then darts or glides to the next one, in a closed round", () => {
    const { flight } = testDragonfly();
    expect(flight.legs).toHaveLength(PATROL.stops * 2);
    expect(flight.legs.map((leg) => (leg.kind === "hover" ? "hover" : "move"))).toEqual(
      Array.from({ length: PATROL.stops }, () => ["hover", "move"]).flat(),
    );
    flight.legs.forEach((leg, index) => {
      // The parts follow each other in time and in place.
      const next = flight.legs[(index + 1) % flight.legs.length]!;
      expect(next.from).toEqual(leg.to);
      expect(next.start).toBeCloseTo(
        index + 1 < flight.legs.length ? leg.start + leg.seconds : 0,
        9,
      );
      // Each place is in the patrol.
      expect(Math.abs(leg.from.x - PATROL.home.x)).toBeLessThanOrEqual(PATROL.reach.x);
      expect(Math.abs(leg.from.y - PATROL.home.y)).toBeLessThanOrEqual(PATROL.reach.y);
    });
    const last = flight.legs.at(-1)!;
    expect(last.start + last.seconds).toBeCloseTo(flight.seconds, 9);
    // Two places in a row are apart: a move is never a tiny step.
    for (const leg of flight.legs.filter((one) => one.kind !== "hover")) {
      expect(far(leg.from, leg.to)).toBeGreaterThanOrEqual(70);
    }
  });

  it("darts very fast and straight, and glides slower in a curve", () => {
    const legs = [1, 2, 3, 4, 5].flatMap((seed) => testDragonfly(seed).flight.legs);
    const darts = legs.filter((leg) => leg.kind === "dart");
    const glides = legs.filter((leg) => leg.kind === "glide");
    expect(darts.length).toBeGreaterThan(glides.length);
    expect(glides.length).toBeGreaterThan(0);
    for (const dart of darts) {
      expect(far(dart.from, dart.to) / dart.seconds).toBeGreaterThanOrEqual(500);
      expect(dart.angles.from).toBeCloseTo(dart.angles.to, 9);
    }
    for (const glide of glides) {
      expect(far(glide.from, glide.to) / glide.seconds).toBeLessThan(250);
      expect(Math.abs(turnBetween(glide.angles.from, glide.angles.to))).toBeGreaterThan(0.3);
    }
    // It hovers for a while: from 0.6 to 2.8 seconds.
    for (const hover of legs.filter((leg) => leg.kind === "hover")) {
      expect(hover.seconds).toBeGreaterThanOrEqual(0.6);
      expect(hover.seconds).toBeLessThanOrEqual(2.8);
    }
  });

  it("moves without jumps over the whole round, also where the round starts again", () => {
    const dragonfly = testDragonfly();
    const step = 1 / 120;
    let before = flightAt(dragonfly.flight, 0);
    for (let time = step; time <= dragonfly.flight.seconds + 1; time += step) {
      const now = flightAt(dragonfly.flight, time);
      // The fastest dart is 760 units per second, eased: at most about 1.6 times as fast at its middle.
      expect(far(before.at, now.at)).toBeLessThan(760 * 1.6 * step + 1);
      expect(Math.abs(now.height - before.height)).toBeLessThan(0.05);
      expect(now.height).toBeGreaterThan(0.4);
      expect(now.height).toBeLessThan(1.1);
      before = now;
    }
    // The round repeats.
    const later = flightAt(dragonfly.flight, 3 + dragonfly.flight.seconds);
    const now = flightAt(dragonfly.flight, 3);
    expect(later.at.x).toBeCloseTo(now.at.x, 6);
    expect(later.at.y).toBeCloseTo(now.at.y, 6);
  });

  it("holds its place while it hovers, and turns sharply on the spot to the next place", () => {
    const dragonfly = testDragonfly();
    const hover = dragonfly.flight.legs[2]!;
    const dart = dragonfly.flight.legs[3]!;
    const start = flightAt(dragonfly.flight, hover.start);
    const turned = flightAt(dragonfly.flight, hover.start + PIVOT_SECONDS);
    const end = flightAt(dragonfly.flight, hover.start + hover.seconds - 0.01);
    for (const pose of [start, turned, end]) expect(far(pose.at, hover.from)).toBeLessThan(2);
    expect(start.angle).toBeCloseTo(hover.angles.from, 6);
    // After the short turn, its head points to the way of the next move.
    expect(turnBetween(turned.angle, dart.angles.from)).toBeCloseTo(0, 6);
    expect(turnBetween(end.angle, dart.angles.from)).toBeCloseTo(0, 6);
  });

  it("flies with its head first while it darts or glides", () => {
    const dragonfly = testDragonfly();
    for (const leg of dragonfly.flight.legs.filter((one) => one.kind !== "hover")) {
      const time = leg.start + leg.seconds / 2;
      const here = flightAt(dragonfly.flight, time);
      const ahead = flightAt(dragonfly.flight, time + 0.005);
      const way = Math.atan2(ahead.at.y - here.at.y, ahead.at.x - here.at.x);
      expect(Math.abs(turnBetween(here.angle, way))).toBeLessThan(0.1);
      // Its wings are a soft blur: nearly fully spread.
      expect(here.flap).toBeGreaterThanOrEqual(0.9);
    }
  });

  it("stands still at its place if its patrol has room for one place only", () => {
    const flight = dragonflyFlight(cosmeticRandom(3), {
      home: { x: 100, y: 100 },
      reach: { x: 10, y: 10 },
      stops: 3,
    });
    const dragonfly: Stopper = { kind: "stops", look: "chaser", flight, offset: 0 };
    expect(flight.legs).toHaveLength(2);
    expect(far(flightAt(dragonfly.flight, 0.3).at, flight.legs[0]!.from)).toBeLessThan(2);
  });

  it("is at a place, also with no flight", () => {
    const dragonfly: Stopper = {
      kind: "stops",
      look: "darter",
      flight: { legs: [], seconds: 1 },
      offset: 0,
    };
    expect(flightAt(dragonfly.flight, 0.5).at).toEqual({ x: 0, y: 0 });
  });
});

describe("the moths at the lamp", () => {
  it("flutter around the lamp: near it, but never on its roof", () => {
    const moth = testMoth();
    let around = 0;
    let before = mothAt(moth, 0);
    for (let time = 0.01; time < 20; time += 0.01) {
      const now = mothAt(moth, time);
      const distance = far(now.at, moth.lamp);
      expect(distance).toBeGreaterThan(moth.radius * 0.35);
      expect(distance).toBeLessThan(moth.radius * 1.6);
      around += turnBetween(
        Math.atan2(before.at.y - moth.lamp.y, before.at.x - moth.lamp.x),
        Math.atan2(now.at.y - moth.lamp.y, now.at.x - moth.lamp.x),
      );
      before = now;
    }
    // In 20 seconds, about 0.3 turns per second: about 6 turns around the lamp.
    expect(around / (2 * Math.PI)).toBeGreaterThan(4);
    expect(around / (2 * Math.PI)).toBeLessThan(8);
  });

  it("beat their wings fast, and fly with the head first", () => {
    const moth = testMoth();
    const flaps = Array.from({ length: 30 }, (_, index) => mothAt(moth, index / 120).flap);
    expect(Math.min(...flaps)).toBeLessThan(0.6);
    expect(Math.max(...flaps)).toBeGreaterThan(0.9);
    for (const flap of flaps) expect(flap).toBeGreaterThanOrEqual(0.45);
    const here = mothAt(moth, 2);
    const ahead = mothAt(moth, 2.04);
    expect(here.angle).toBeCloseTo(Math.atan2(ahead.at.y - here.at.y, ahead.at.x - here.at.x), 9);
  });

  it("go around the other way with a negative pace", () => {
    const moth = { ...testMoth(), turns: -0.3, phases: [] };
    const angleAt = (time: number) => {
      const { at } = mothAt(moth, time);
      return Math.atan2(at.y - moth.lamp.y, at.x - moth.lamp.x);
    };
    let around = 0;
    for (let time = 0; time < 10; time += 0.01)
      around += turnBetween(angleAt(time), angleAt(time + 0.01));
    expect(around).toBeLessThan(-2 * Math.PI);
  });
});

describe("the shadows", () => {
  it("falls to the bottom right in the sun, farther from a higher flier", () => {
    const at = { x: 100, y: 100 };
    expect(shadowOf(at, 0, { kind: "sun" })).toEqual(at);
    const low = shadowOf(at, 0.5, { kind: "sun" });
    const high = shadowOf(at, 1, { kind: "sun" });
    // The floor has its y down: the bottom right is a larger x and a larger y.
    expect(high.x).toBeGreaterThan(at.x);
    expect(high.y).toBeGreaterThan(at.y);
    expect(far(at, high)).toBeCloseTo(SUN_REACH, 6);
    expect(far(at, low)).toBeCloseTo(SUN_REACH / 2, 6);
  });

  it("falls away from a lamp", () => {
    const lamp = { x: 1000, y: 500 };
    const shadow = shadowOf({ x: 1080, y: 500 }, 1, { kind: "lamp", at: lamp });
    expect(shadow.x).toBeCloseTo(1000 + 80 * (1 + LAMP_SPREAD), 6);
    expect(shadow.y).toBeCloseTo(500, 6);
    expect(shadowOf({ x: 1000, y: 440 }, 0, { kind: "lamp", at: lamp })).toEqual({
      x: 1000,
      y: 440,
    });
  });

  it("belongs to each flier", () => {
    const dragonfly = flierAt(testDragonfly(), 1, { kind: "sun" });
    expect(dragonfly.shadow).toEqual(shadowOf(dragonfly.at, dragonfly.height, { kind: "sun" }));
    const light = { kind: "lamp" as const, at: testMoth().lamp };
    const moth = flierAt(testMoth(), 1, light);
    expect(moth.shadow).toEqual(shadowOf(moth.at, moth.height, light));
  });
});

describe("the fliers in the field", () => {
  const FLOOR = { speed: 50, tile: 1600, lift: 0.3 };
  const pose = (at: Point, height: number): FlierPose => ({
    at,
    height,
    angle: 0,
    flap: 1,
    shadow: shadowOf(at, height, { kind: "sun" }),
    look: "darter",
  });

  it("takes the copy of a place on the floor that is nearest to the middle of the field", () => {
    for (let time = 0; time < 64; time += 0.25) {
      for (const y of [0, 10, 800, 1590]) {
        const place = nearestInField({ x: 800, y }, time, FLOOR.speed, FLOOR.tile);
        expect(place.x).toBeCloseTo(0, 9);
        expect(Math.abs(place.y)).toBeLessThanOrEqual(FLOOR.tile / 2);
      }
    }
    // The floor moves down at its speed.
    const now = nearestInField({ x: 0, y: 700 }, 1, FLOOR.speed, FLOOR.tile);
    const later = nearestInField({ x: 0, y: 700 }, 2, FLOOR.speed, FLOOR.tile);
    expect(now.y - later.y).toBeCloseTo(FLOOR.speed, 6);
    expect(now.x).toBeCloseTo(-FIELD.width / 2, 9);
  });

  it("moves a flier faster down the screen than its shadow", () => {
    const flier = pose({ x: 800, y: 0 }, 1);
    const step = 0.5;
    const before = flierInField(flier, 10, FLOOR);
    const after = flierInField(flier, 10 + step, FLOOR);
    // Its shadow moves at the speed of the floor, the flier at the height 1 30 % faster.
    expect(before.shadow.y - after.shadow.y).toBeCloseTo(FLOOR.speed * step, 6);
    expect(before.body.y - after.body.y).toBeCloseTo(FLOOR.speed * step * 1.3, 6);
    // On the floor (the height 0), a flier is on its shadow.
    const landed = flierInField(pose({ x: 500, y: 300 }, 0), 3, FLOOR);
    expect(landed.body).toEqual(landed.shadow);
  });

  it("keeps the shadow below the flier and to its right in all of the field, nearest at the bottom edge", () => {
    for (const height of [0.3, 0.6, 1]) {
      const flier = pose({ x: 800, y: 0 }, height);
      for (let time = 0; time < 32; time += 0.1) {
        const { body, shadow } = flierInField(flier, time, FLOOR);
        if (Math.abs(body.y) > FIELD.height / 2) continue;
        // The field has its y up: the bottom right is a larger x and a smaller y.
        expect(shadow.x).toBeGreaterThan(body.x);
        expect(shadow.y).toBeLessThan(body.y);
      }
    }
    // At the bottom edge, the shadow is only the reach of the sun away. Higher in the field, it is farther.
    const flier = pose({ x: 800, y: 0 }, 1);
    // At the time 32, the place on the floor is at the bottom edge of the field; at the time 23, in the middle.
    const bottom = flierInField(flier, 32, FLOOR);
    const middle = flierInField(flier, 23, FLOOR);
    expect(bottom.body.y).toBeCloseTo(-FIELD.height / 2, 6);
    expect(far(bottom.body, bottom.shadow)).toBeCloseTo(SUN_REACH, 6);
    expect(far(middle.body, middle.shadow)).toBeGreaterThan(SUN_REACH);
  });

  it("keeps the shadow next to its flier at the seam of the floor", () => {
    // The flier is just above the seam, its shadow just below it: one tile apart on the floor.
    const flier = pose({ x: 800, y: 1595 }, 1);
    for (let time = 0; time < 40; time += 0.5) {
      const { body, shadow } = flierInField(flier, time, FLOOR);
      if (Math.abs(body.y) > FIELD.height / 2 + 100) continue;
      expect(Math.abs(shadow.y - body.y)).toBeLessThan(FIELD.height * 0.3 + SUN_REACH);
    }
  });
});

describe("the fliers of the scenes", () => {
  it("gives the dragonflies of a pond two looks and their own times in their rounds", () => {
    const dragonflies = pondDragonflies(cosmeticRandom(1), [PATROL, PATROL, PATROL]);
    expect(dragonflies.map((one) => one.look)).toEqual(["darter", "chaser", "darter"]);
    for (const dragonfly of dragonflies) {
      expect(dragonfly.offset).toBeGreaterThanOrEqual(0);
      expect(dragonfly.offset).toBeLessThan(dragonfly.flight.seconds);
    }
  });

  it("puts moths of two looks around a lamp, at their own distances and paces", () => {
    const lamp = { x: 1330, y: 560 };
    const moths = lampMoths(cosmeticRandom(2), lamp, 6);
    expect(moths).toHaveLength(6);
    expect(new Set(moths.map((moth) => moth.look))).toEqual(new Set(["pale-moth", "brown-moth"]));
    expect(new Set(moths.map((moth) => moth.radius)).size).toBe(6);
    for (const moth of moths) {
      expect(moth.lamp).toEqual(lamp);
      expect(moth.phases).toHaveLength(6);
      expect(Math.abs(moth.turns)).toBeGreaterThanOrEqual(0.18);
    }
  });
});

describe("the new kinds of fliers", () => {
  const FLOOR = { speed: 30, tile: 1600, lift: 0.12 };

  it("gives each butterfly its own loop at its home, and a partner where two chase each other", () => {
    const flock = butterflies(cosmeticRandom(8), "cabbage-white", [
      { center: { x: 200, y: 400 }, reach: 200, pair: true },
      { center: { x: 1400, y: 1200 }, reach: 220, pair: false },
    ]);
    expect(flock.map((one) => one.chase === null)).toEqual([true, false, true]);
    expect(flock[1]!.wander).toBe(flock[0]!.wander);
    for (const butterfly of flock) {
      const pose = flierAt(butterfly, 3, { kind: "sun" });
      expect(pose.look).toBe("cabbage-white");
      expect(pose.height).toBeGreaterThan(0.3);
    }
  });

  it("lets the flies on a pile sit on it, exactly on the floor, and buzz close over it", () => {
    const dung = { kind: "pellets" as const, center: { x: 300, y: 600 }, angle: 0 };
    const flies = dungFlies(cosmeticRandom(9), dung, 3);
    expect(flies).toHaveLength(3);
    for (const fly of flies) {
      expect(fly.look).toBe("house-fly");
      for (let time = 0; time < 30; time += 0.1) {
        const pose = flierAt(fly, time, { kind: "sun" });
        expect(Math.hypot(pose.at.x - 300, pose.at.y - 600)).toBeLessThan(60);
        if (pose.height > 0) continue;
        // A fly that sits moves exactly with the floor: it is on its shadow, at the place of the floor.
        const { body, shadow } = flierInField(pose, time, FLOOR);
        expect(body).toEqual(shadow);
        expect(body).toEqual(nearestInField(pose.at, time, FLOOR.speed, FLOOR.tile));
      }
    }
  });

  it("lets bumblebees fly from flower to flower on their routes", () => {
    const route = [
      { x: 140, y: 100 },
      { x: 420, y: 300 },
      { x: 160, y: 500 },
    ];
    const [bee] = stopFliers(cosmeticRandom(10), "bumblebee", BUMBLEBEE_PLAN, [route]);
    const seated = bee!.flight.legs.filter((leg) => leg.kind === "land").map((leg) => leg.from);
    expect(seated).toEqual(route);
    expect(flierAt(bee!, 0, { kind: "sun" }).look).toBe("bumblebee");
  });

  it("visits the flowers near a place in a round, also over the seam, and lands on each flower", () => {
    const flowers = [
      { center: { x: 140, y: 1550 }, radius: 140 },
      { center: { x: 420, y: 200 }, radius: 50 },
      { center: { x: 140, y: 350 }, radius: 140 },
      { center: { x: 1460, y: 300 }, radius: 140 },
    ];
    const route = flowerRoute(cosmeticRandom(13), flowers, { x: 260, y: 150 }, 420, 1600);
    // The flower at the right side is too far. The flower at 1550 is near over the seam: its copy at -50.
    expect(route).toHaveLength(3);
    const landed = route.map((at) =>
      flowers.find(
        (flower) =>
          Math.hypot(at.x - flower.center.x, at.y - flower.center.y) <= flower.radius * 0.4 ||
          Math.hypot(at.x - flower.center.x, at.y + 1600 - flower.center.y) <= flower.radius * 0.4,
      ),
    );
    expect(landed.every((flower) => flower !== undefined)).toBe(true);
    expect(route.some((at) => at.y < 0)).toBe(true);
  });

  it("lets house flies circle around a lamp on corners near it", () => {
    const lamp = { x: 670, y: 820 };
    const flies = lampFlies(cosmeticRandom(11), lamp, 3);
    expect(flies).toHaveLength(3);
    for (const fly of flies) {
      expect(fly.circuit.corners.length).toBeGreaterThanOrEqual(5);
      for (const corner of fly.circuit.corners) {
        expect(Math.hypot(corner.x - lamp.x, corner.y - lamp.y)).toBeLessThanOrEqual(130);
      }
      const pose = flierAt(fly, 2, { kind: "lamp", at: lamp });
      expect(Math.hypot(pose.shadow.x - lamp.x, pose.shadow.y - lamp.y)).toBeGreaterThan(
        Math.hypot(pose.at.x - lamp.x, pose.at.y - lamp.y),
      );
    }
  });

  it("puts a loose column of gnats around a place", () => {
    const gnats = gnatColumn(cosmeticRandom(12), { x: 500, y: 700 }, 14);
    expect(gnats).toHaveLength(14);
    for (const gnat of gnats) {
      const pose = flierAt(gnat, 4, { kind: "sun" });
      expect(Math.hypot(pose.at.x - 500, pose.at.y - 700)).toBeLessThan(45);
      expect(pose.look).toBe("gnat");
    }
  });
});
