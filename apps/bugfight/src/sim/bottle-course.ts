import {
  BOTTLES,
  type BottlesGroup,
  type BottleSection,
  type BottleThing,
} from "../content/bottles.ts";
import { clamp } from "./curves.ts";

// The course of the bottle run: which thing stands where on the way. The dice of the game choose the order of the middle
// sections, mirror each section and move its gaps. Each section leaves one way free with a margin: `bottle-course.test.ts`
// searches a way through the courses of many seeds. The grains of pollen show the best way, and some lie in
// places where the player needs courage: close behind a bottle, or behind a glass that he must shoot.

/** A thing on the way: it passes the middle of the field when the run went `way` on from its start. */
export type CourseThing = {
  way: number;
  x: number;
  thing: BottleThing;
  /** A rolling bottle goes this far to the side on each unit of the way. 0 for a thing that stands. */
  slant: number;
  /** True for the two bottles of sparkling wine at the finish: their corks pop by themselves. */
  party: boolean;
};

/** A clump of pollen on the way. */
export type CourseGrains = { way: number; x: number; grains: number };

/** A troop of wasps comes from behind when the run went `way`. */
export type CourseTroop = { way: number; count: number };

export type Course = {
  things: CourseThing[];
  grains: CourseGrains[];
  troops: CourseTroop[];
  /** The way at which the run stands still again. */
  length: number;
  /** The sections in their order, with the way at which each one starts. */
  sections: { section: BottleSection; way: number }[];
};

type Random = () => number;

/** The first section starts this far over the middle of the field: out of the picture. */
const LEAD = 720;
/** The things can stand this far from the middle. */
const WIDE = 745;
/** Two bottles of a fence stand this far apart: a brave player fits between them. */
const FENCE = 172;

/** A section under construction: its own way starts at 0. `put` mirrors it. */
type Draft = {
  random: Random;
  put: (way: number, x: number, thing: BottleThing, more?: Partial<CourseThing>) => void;
  grain: (way: number, x: number, grains?: number) => void;
  troop: (way: number, count: number) => void;
};

/** A random number from `low` to `high`. */
const from = (random: Random, low: number, high: number) => low + (high - low) * random();

/** One of the thick things that stand, by chance: bottles most. */
function thick(random: Random): BottleThing {
  const dice = random();
  return dice < 0.5 ? "wine" : dice < 0.75 ? "light" : "jar";
}

/** A fence of thick things from x `start` to x `end`. A wide thing needs more room. */
function fence(draft: Draft, way: number, start: number, end: number): void {
  const side = Math.sign(end - start);
  let x = start;
  while (side * (end - x) >= 0) {
    const thing = x === start ? "wine" : thick(draft.random);
    draft.put(way + from(draft.random, -14, 14), x, thing);
    x += side * (FENCE + (thing === "jar" ? 22 : 0));
  }
}

/** The easy start: an open gate with grains between, then the first glass in the way. */
function start({ put, grain }: Draft): number {
  for (const side of [-1, 1]) {
    put(120, side * 210, "light");
    put(430, side * 250, "wine");
    put(740, side * 210, "light");
    put(470, side * 600, "jar");
  }
  for (const way of [120, 270, 430, 590]) grain(way, 0);
  // The first glass stands in the way, with grains behind it: a stone opens it.
  put(1330, 0, "glass");
  put(1330, -165, "wine");
  put(1330, 165, "wine");
  put(1300, -520, "jar");
  put(1380, 560, "light");
  grain(1450, 0, 2);
  return 2000;
}

/**
 * Two lanes with a row of wind lights between them: one is wide and right before Seven, one is at the side. In the lane at
 * the side, glasses stand in the way, and more grains lie there.
 */
function lanes({ random, put, grain }: Draft): number {
  for (const [block, at] of [0, 2050].entries()) {
    const flip = block === 0 ? 1 : -1;
    const row = (way: number, x: number, thing: BottleThing) => {
      put(at + way, flip * x, thing);
    };
    for (let way = 0; way <= 1400; way += 200) {
      const even = way % 400 === 0;
      row(way, 170, way === 0 ? "wine" : "light");
      row(way + 30, 620, even ? "wine" : "jar");
      row(way + 30, -330, even ? "jar" : "wine");
      if (way % 600 === 200) row(way, -570, thick(random));
      if (way % 600 === 400) row(way, -720, thick(random));
    }
    // The lane of the glasses: straight, but closed two times.
    for (const way of [420, 1030]) {
      for (const x of [306, 394, 482]) row(way, x, "glass");
      grain(at + way + 130, flip * 394);
    }
    grain(at + 1300, flip * 394);
    // The free lane: a bottle at the one side, then one at the other.
    row(420, 30, "wine");
    row(1010, -190, "wine");
    grain(at + 420, flip * -125);
    grain(at + 1010, flip * -20);
  }
  return 3950;
}

/** The way from one fence of the slalom to the next one: a little more than a second. */
const GATE_WAY = 590;

/** The slalom: a fence from the left, a fence from the right, and the grains close around their ends. */
function slalom(draft: Draft): number {
  const { random, put, grain } = draft;
  const gates = 7;
  // The line around which the slalom winds is not the middle of the field.
  const axis = from(random, 110, 200);
  for (let gate = 0; gate < gates; gate++) {
    const side = gate % 2 === 0 ? 1 : -1;
    const way = 100 + gate * GATE_WAY;
    const tip = axis + side * from(random, -25, 35);
    fence(draft, way, tip, -side * WIDE);
    // The grain lies close at the end of the fence: the short way around it is the risky one.
    grain(way, tip + side * 118);
    // The way around is not wide open.
    put(way + 60, clamp(tip + side * from(random, 400, 470), -WIDE, WIDE), thick(random));
    if (side < 0) put(way - 30, -from(random, 680, 730), thick(random));
  }
  for (const gate of [1, 3, 5]) grain(100 + gate * GATE_WAY + GATE_WAY / 2, axis);
  return 100 + gates * GATE_WAY;
}

/**
 * The gates: walls over the whole field, each with one gap. Three glasses close a second, shorter way. In some walls
 * stands a bottle of sparkling wine, and before some, a bottle rolls across the way.
 */
function gates({ random, put, grain }: Draft): number {
  const walls = 6;
  const apart = 800;
  let gap = from(random, -150, 150);
  for (let wall = 0; wall < walls; wall++) {
    const way = 150 + wall * apart;
    if (wall > 0) {
      // Not farther than the player flies in the time between two walls, and never the same place.
      const step = from(random, 230, 430) * (random() < 0.5 ? -1 : 1);
      gap = Math.abs(gap + step) > 520 ? gap - step : gap + step;
    }
    const glass = gap > 0 ? gap - from(random, 420, 520) : gap + from(random, 420, 520);
    const sparkling = wall % 2 === 1;
    let placed = false;
    for (let x = -WIDE; x <= WIDE; x += 149) {
      if (Math.abs(x - gap) < 188) continue;
      if (Math.abs(x - glass) < 140) continue;
      // The bottle with the golden foil stands next to the gap, where the player looks.
      const golden: boolean = sparkling && !placed && Math.abs(x - gap) < 320;
      placed ||= golden;
      const thing = golden ? "sparkling" : random() < 0.3 ? "light" : "wine";
      put(way + from(random, -12, 12), x, thing);
    }
    for (const dx of [-92, 0, 92]) put(way, glass + dx, "glass");
    grain(way, gap);
    if (wall % 3 === 1) grain(way + 150, glass, 2);
    if (wall === 2 || wall === 4) {
      // It rolls through the middle of the room between two walls.
      put(way + apart / 2, 0, "rolling", { slant: BOTTLES.slant * (random() < 0.5 ? -1 : 1) });
    }
  }
  return 150 + walls * apart - 250;
}

/** The forest: things everywhere, and one winding way through them. The grains lie in its curves. */
function forest(draft: Draft): number {
  const { random, put, grain } = draft;
  const length = 4400;
  const wind = from(random, 0, 2 * Math.PI);
  const wayAt = (way: number) =>
    250 * Math.sin((way / 1500) * 2 * Math.PI + wind) +
    130 * Math.sin((way / 820) * 2 * Math.PI + wind * 2);
  const rows = 20;
  for (let row = 0; row < rows; row++) {
    const way = 100 + (row * (length - 200)) / rows;
    for (let column = -3; column <= 3; column++) {
      const x = clamp(
        column * 248 + (row % 2 === 0 ? 0 : 124) + from(random, -38, 38),
        -WIDE,
        WIDE,
      );
      const thing = random() < 0.12 ? "glass" : random() < 0.08 ? "sparkling" : thick(random);
      const at = way + from(random, -40, 40);
      // The free way and its margin. The way is at a slant: the things just before and behind count too.
      const far = Math.min(...[-70, 0, 70].map((shift) => Math.abs(x - wayAt(at + shift))));
      if (far < BOTTLES.radius[thing] + 72) continue;
      put(at, x, thing);
    }
  }
  for (let count = 0; count < BOTTLES.pollen.forest; count++) {
    const way = 180 + (count * (length - 350)) / BOTTLES.pollen.forest;
    grain(way, wayAt(way));
  }
  return length;
}

/** The chase: two troops of wasps come from behind, one after the other, between pairs of things: he leads them into these. */
function chase({ random, put, grain, troop }: Draft): number {
  const [first = 0, second = 0] = BOTTLES.troops;
  troop(0, first);
  troop(2600, second);
  const posts = 13;
  for (let post = 0; post < posts; post++) {
    const way = 300 + post * 400;
    const side = post % 2 === 0 ? 1 : -1;
    const x = side * from(random, 40, 190);
    put(way, x, "wine");
    put(way + 40, x + side * 178, thick(random));
    put(way + 130, x - side * from(random, 440, 520), thick(random));
    put(way - 60, side * from(random, 600, 700), thick(random));
    if (post % 2 === 1) grain(way, x - side * 125);
  }
  return 300 + posts * 400;
}

/**
 * The finish: a narrow street of wind lights with the prize in its middle. The run brakes between two bottles of
 * sparkling wine, and their corks pop.
 */
function finish(draft: Draft): number {
  const { random, put, grain } = draft;
  const length = 2500;
  for (let way = 0; way <= length; way += 190) {
    const half = 330 - 165 * Math.min(way / 1500, 1);
    for (const side of [-1, 1]) {
      put(way, side * half, "light");
      if (way % 380 === 0) put(way + 60, side * (half + 220), thick(random));
      if (way % 570 === 0) put(way, side * 700, "wine");
    }
  }
  for (let count = 0; count < 4; count++) {
    grain(950 + count * 330, 55 * Math.sin(count * 1.7), BOTTLES.pollen.finish / 4);
  }
  const end = length + 420;
  put(end, -270, "sparkling", { party: true });
  put(end, 270, "sparkling", { party: true });
  return end - 70;
}

const SECTIONS: Record<BottleSection, (draft: Draft) => number> = {
  start,
  lanes,
  slalom,
  gates,
  forest,
  chase,
  finish,
};

/** The sections of a group in their order: the dice mix the sections of one list. */
function orderOf(group: BottlesGroup, random: Random): BottleSection[] {
  return group.sections.flatMap((entry) => {
    if (typeof entry === "string") return [entry];
    const left = [...entry];
    const order: BottleSection[] = [];
    while (left.length > 0) order.push(...left.splice(Math.floor(random() * left.length), 1));
    return order;
  });
}

/** The course of a run. `random` gives numbers from 0 to 1: the same numbers give the same course. */
export function courseOf(group: BottlesGroup, random: Random): Course {
  const things: CourseThing[] = [];
  const grains: CourseGrains[] = [];
  const troops: CourseTroop[] = [];
  const sections: Course["sections"] = [];
  let begin = LEAD;
  for (const section of orderOf(group, random)) {
    const at = begin;
    const mirror = random() < 0.5 ? -1 : 1;
    sections.push({ section, way: at });
    begin += SECTIONS[section]({
      random,
      put: (way, x, thing, more = {}) => {
        const slant = mirror * (more.slant ?? 0);
        things.push({ way: at + way, x: mirror * x, thing, party: more.party ?? false, slant });
      },
      grain: (way, x, count = 1) => grains.push({ way: at + way, x: mirror * x, grains: count }),
      troop: (way, count) => troops.push({ way: at + way, count }),
    });
  }
  things.sort((one, other) => one.way - other.way);
  grains.sort((one, other) => one.way - other.way);
  return { things, grains, troops, length: begin, sections };
}

/** The place of a thing to the side when the run went `travelled`: a rolling bottle crosses the way. */
export function sideOf(thing: CourseThing, travelled: number): number {
  return thing.x + thing.slant * (travelled - thing.way);
}
