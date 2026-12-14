import { Group } from "three";
import { CELLAR_SPIDER } from "../content/longlegs.ts";
import { clamp, ease } from "../models/pose.ts";
import { heightOfSpider } from "../sim/cellarspiders.ts";
import { ticksOf, type Point } from "../sim/enemy-helpers.ts";
import { FIELD, TICK_SECONDS } from "../sim/field.ts";
import { lightAt } from "../sim/lamps.ts";
import { loopNow, ropeAt, ropeHurts, SLACK_TICKS } from "../sim/silk-loops.ts";
import type { CellarSpider, GameState, SilkLoop, SilkRope } from "../sim/state.ts";
import { between } from "./between.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { LAYER } from "./stage.ts";
import { createWaterLines, type LinePoint, type Tint } from "./water-lines.ts";

/**
 * The silk of the cellar spiders: their untidy webs on the floor, the thread on which they come down, the blur of their
 * whirl, the loops that they throw, and the skipping rope. Silk that hurts soon gets pink. The bodies are figures
 * (`models/cellarspider.ts`).
 */
export type CellarSpidersView = {
  /** The webs and the shadows, on the floor under the enemies. */
  floor: Group;
  /** The loops, the rope, the threads and the whirls, over the enemies and under the shots. */
  object: Group;
  update: (state: GameState, alpha: number, seconds: number) => void;
  reset: () => void;
  dispose: () => void;
};

const OVER = 140;
const { lasso, rope: ROPE, whirl } = CELLAR_SPIDER;

const SILK: Tint = [0.86, 0.9, 1, 1];
const PINK: Tint = [1.5, 0.05, 0.32, 1];
const DARK: Tint = [0.02, 0.01, 0.03, 1];
const GOLD: Tint = [1.15, 0.72, 0.16, 1];
/** The body of the spider, as a smear of its whirl. */
const SMEAR: Tint = [0.74, 0.58, 0.38, 1];

const clear = ([red, green, blue, full]: Tint, part: number): Tint => [
  red,
  green,
  blue,
  full * clamp(part, 0, 1),
];
const mix = (one: Tint, other: Tint, part: number): Tint => [
  one[0] + (other[0] - one[0]) * part,
  one[1] + (other[1] - one[1]) * part,
  one[2] + (other[2] - one[2]) * part,
  one[3] + (other[3] - one[3]) * part,
];

/** A web: threads between points around its middle, as a cellar spider spins them: loose, crossed, with no order. */
type Thread = { from: Point; to: Point; sag: number; phase: number };
type Web = {
  id: number;
  x: number;
  y: number;
  threads: Thread[];
  age: number;
  left: number | null;
};

/** The half widths of the layers of the pink light around a silk that hurts. */
const GLOW_LAYERS = [25, 22, 19, 16.5, 14, 11.5, 9, 7];

/** An old web sinks together and fades in this time. */
const FADE_SECONDS = 1.1;
/** A new one grows in this time. */
const SPIN_SECONDS = 0.55;

function newWeb(id: number, x: number, y: number): Web {
  const random = cosmeticRandom(Math.round(id * 971 + x * 7 + y * 13));
  const ring = (count: number, near: number, far: number): Point[] =>
    Array.from({ length: count }, (_, index) => {
      const angle = ((index + random() * 0.7) / count) * 2 * Math.PI;
      const radius = near + (far - near) * random();
      return { x: Math.cos(angle) * radius, y: Math.sin(angle) * radius * 0.92 };
    });
  const outer = ring(10, 138, 190);
  const inner = ring(6, 34, 98);
  const pick = (list: Point[]) => list[Math.floor(random() * list.length)] ?? { x: 0, y: 0 };
  const thread = (from: Point, to: Point): Thread => ({
    from,
    to,
    sag: (random() - 0.5) * 22,
    phase: random() * 7,
  });
  return {
    id,
    x,
    y,
    age: 0,
    left: null,
    threads: [
      ...outer.map((point) => thread(point, pick(inner))),
      ...outer.filter((_, index) => index % 2 === 0).map((point) => thread(point, pick(inner))),
      ...inner.map((point) => thread(point, pick(inner))),
      ...outer.slice(0, 5).map((point) => thread(point, pick(outer))),
    ],
  };
}

export function createCellarSpidersView(): CellarSpidersView {
  const floor = new Group();
  floor.name = "cellarspider-floor";
  floor.position.z = LAYER.mark + 6;
  const object = new Group();
  object.name = "cellarspider-silk";
  object.position.z = OVER;
  const under = createWaterLines("cellarspider-webs", 2600);
  const over = createWaterLines("cellarspider-threads", 3200);
  floor.add(under.object);
  object.add(over.object);

  let time = 0;
  const webs = new Map<number, Web>();
  let old: Web[] = [];

  /** A soft dark spot on the floor: the shadow of a thing over it. */
  const shadow = (x: number, y: number, wide: number, high: number, strength: number) => {
    for (const [size, part] of [
      [1, 0.45],
      [0.68, 0.6],
    ] as const) {
      const points: LinePoint[] = [];
      for (let step = 0; step <= 10; step++) {
        const across = (step / 10) * 2 - 1;
        points.push({
          x: x + across * wide * size,
          y,
          half: high * size * Math.sqrt(Math.max(1 - across ** 2, 0)),
          color: clear(DARK, strength * part),
        });
      }
      under.line(points);
    }
  };

  const drawWeb = (state: GameState, web: Web, shake: number) => {
    const grown = ease(web.age / SPIN_SECONDS);
    const fading = web.left === null ? 1 : clamp(web.left / FADE_SECONDS, 0, 1);
    const dark =
      state.wave.lamps === undefined
        ? 0
        : state.wave.lamps.dark * (1 - lightAt(state, web.x, web.y));
    web.threads.forEach(({ from, to, sag, phase }, index) => {
      const own = clamp(grown * 1.6 - (index / web.threads.length) * 0.6, 0, 1);
      if (own <= 0) return;
      const dx = to.x - from.x;
      const dy = to.y - from.y;
      const long = Math.max(Math.hypot(dx, dy), 1);
      // A glint runs along each thread: in the dark, this shimmer is all that the player sees of it.
      const glint = ((time * 0.22 + phase) % 1.7) / 1.7;
      const points: LinePoint[] = [];
      for (let step = 0; step <= 6; step++) {
        const part = (step / 6) * own;
        const out =
          Math.sin(part * Math.PI) *
          (sag * (2 - fading) + shake * 5 * Math.sin(time * 55 + phase + part * 8));
        const shine = Math.max(1 - Math.abs(part - glint * 1.2) * 5, 0);
        points.push({
          x: web.x + (from.x + dx * part) * (0.7 + 0.3 * fading) - (dy / long) * out,
          y: web.y + (from.y + dy * part) * (0.7 + 0.3 * fading) + (dx / long) * out,
          half: 0.75 + 0.55 * shine,
          color: clear(SILK, (0.2 - 0.05 * dark + shine * (0.4 + 0.3 * dark)) * fading),
        });
      }
      under.line(points);
    });
  };

  /** Its thread from the vault while it comes down. Right after its landing, the thread flies up. */
  const drawDescent = (spider: CellarSpider, at: Point, ticks: number) => {
    if (spider.state !== "lowering") return;
    const high = heightOfSpider(spider, ticks);
    const top = FIELD.height / 2 + 40;
    const points: LinePoint[] = [];
    for (let step = 0; step <= 8; step++) {
      const part = step / 8;
      points.push({
        x: at.x + Math.sin(time * 5 + part * 3) * 4 * part * (1 - part) * 4,
        y: at.y + (top - at.y) * part,
        half: 0.9 + 0.8 * part,
        color: clear(SILK, 0.7 * (1 - 0.6 * part)),
      });
    }
    over.line(points);
    // High up, its shadow is large and faint.
    const near = 1 - high;
    shadow(at.x + 60 * high, at.y - 90 * high, 74 - 34 * near, 60 - 28 * near, 0.12 + 0.4 * near);
  };

  /** A part of a ring that gets thin to its end, as a smear of something fast. */
  const arc = (
    at: Point,
    radius: number,
    start: number,
    long: number,
    half: number,
    color: Tint,
  ) => {
    const steps = 14;
    const points: LinePoint[] = [];
    for (let step = 0; step <= steps; step++) {
      const part = step / steps;
      const angle = start + long * part;
      points.push({
        x: at.x + Math.cos(angle) * radius,
        y: at.y + Math.sin(angle) * radius,
        half: half * Math.sin(Math.PI * Math.min(part * 0.5 + 0.06, 1)),
        color: clear(color, part ** 1.3),
      });
    }
    over.line(points);
  };

  const drawWhirl = (at: Point, ticks: number) => {
    const t = ticks * TICK_SECONDS;
    const full = Math.min(ease(t / 0.12), ease((whirl.seconds - t) / 0.2));
    const angle = t * whirl.turnsPerSecond * 2 * Math.PI;
    // The smear of its body: a full soft ring, and a bright tail behind the body.
    const ring: LinePoint[] = Array.from({ length: 37 }, (_, step) => ({
      x: at.x + Math.cos((step / 36) * 2 * Math.PI) * 30 * full,
      y: at.y + Math.sin((step / 36) * 2 * Math.PI) * 30 * full,
      half: 14 * full,
      color: clear(SMEAR, 0.42),
    }));
    over.line(ring);
    arc(at, 30 * full, angle - 4.8, 4.8, 14 * full, clear(SMEAR, 0.75));
    arc(at, 31 * full, angle - 2.6, 2.6, 8 * full, clear(SILK, 0.5));
    // Two bright rims at its reach: here the stones fly off.
    for (const side of [0, Math.PI])
      arc(
        at,
        whirl.reach * (0.9 + 0.1 * full),
        angle * 0.8 + side,
        2.5,
        3.2 * full,
        clear(SILK, 0.9),
      );
    shadow(at.x, at.y - 8, 52 * full, 44 * full, 0.35);
  };

  /** Three small gold stars go round over its head: now each hit counts more. */
  const drawDizzy = (at: Point, ticks: number) => {
    const t = ticks * TICK_SECONDS;
    const shown = Math.min(ease(t / 0.15), ease((whirl.dizzySeconds - t) / 0.2));
    for (let star = 0; star < 3; star++) {
      const angle = t * 4.2 + (star / 3) * 2 * Math.PI;
      const x = at.x + Math.cos(angle) * 46;
      const y = at.y + 14 + Math.sin(angle) * 17;
      const size = (Math.sin(angle) < 0 ? 17 : 13) * shown;
      for (const [turn, part] of [
        [t * 2, 1],
        [t * 2 + Math.PI / 2, 1],
        [t * 2 + Math.PI / 4, 0.55],
        [t * 2 - Math.PI / 4, 0.55],
      ] as const) {
        const wayX = Math.cos(turn) * size * part;
        const wayY = Math.sin(turn) * size * part;
        over.line([
          { x: x - wayX, y: y - wayY, half: 0, color: GOLD },
          { x, y, half: size * 0.26, color: GOLD },
          { x: x + wayX, y: y + wayY, half: 0, color: GOLD },
        ]);
      }
    }
  };

  /** A ring of silk out of two twisted strands. `hot`: how pink it is. `loose`: how far it fell apart. */
  const drawRing = (
    { x, y }: Point,
    radius: number,
    hot: number,
    { turn = 0, loose = 0, squash = 1, full = 1, thick = 1 },
  ) => {
    const steps = Math.round(clamp(radius * 0.5, 40, 56));
    const circle = (half: number, color: Tint, twist: number) => {
      const points: LinePoint[] = [];
      for (let step = 0; step <= steps; step++) {
        const angle = (step / steps) * 2 * Math.PI;
        const wave =
          Math.sin(angle * Math.round(clamp(radius / 9, 5, 12)) + twist * Math.PI) *
          2.6 *
          Math.abs(twist);
        const away = radius + wave + loose * 26 * Math.sin(angle * 5 + x) * Math.sin(angle * 2 + y);
        const own = angle + turn;
        points.push({
          x: x + Math.cos(own) * away,
          y: y + Math.sin(own) * away * squash,
          half,
          color,
        });
      }
      over.line(points);
    };
    // A soft pink light: many thin layers, so that it has no hard edge.
    if (hot > 0)
      for (const wide of GLOW_LAYERS)
        circle(wide * (0.6 + 0.4 * hot) * thick, clear(PINK, 0.062 * hot * full), 0);
    circle(5.8 * thick, clear(DARK, 0.6 * full), 0);
    const strand = mix(SILK, PINK, hot * 0.62);
    circle(2.3 * thick, clear(strand, full), 1);
    circle(2.3 * thick, clear(mix(strand, SILK, 0.35), full), 2);
  };

  /** A thread between two points, with a dark rim: the player can see it on each floor. */
  const thread = (from: Point, to: Point, sag: number, full: number) => {
    for (const [half, color] of [
      [2.5, clear(DARK, 0.4 * full)],
      [1.15, clear(SILK, 0.9 * full)],
    ] as const) {
      const points: LinePoint[] = [];
      for (let step = 0; step <= 12; step++) {
        const part = step / 12;
        points.push({
          x: from.x + (to.x - from.x) * part,
          y: from.y + (to.y - from.y) * part + Math.sin(part * Math.PI) * sag,
          half,
          color,
        });
      }
      over.line(points);
    }
  };

  /** The loop over its head before the throw: it whirls faster and faster and gets pink. */
  const drawWind = (spider: CellarSpider, at: Point, ticks: number) => {
    const t = ticks * TICK_SECONDS;
    if (t >= lasso.windSeconds) return;
    const part = t / lasso.windSeconds;
    const angle = (3 * t + 6 * t * t) * 2 * Math.PI;
    const aim = Math.atan2(spider.aimY, spider.aimX);
    const hand = { x: at.x + Math.cos(aim) * 70, y: at.y + Math.sin(aim) * 70 };
    const size = 14 + 26 * ease(part * 1.6);
    const ring = { x: hand.x + Math.cos(angle) * 20, y: hand.y + Math.sin(angle) * 12 };
    thread(at, hand, 0, ease(t / 0.1));
    drawRing(ring, size, part, { turn: angle, squash: 0.78, full: ease(t / 0.12), thick: 0.8 });
  };

  const drawLoop = (state: GameState, loop: SilkLoop, alpha: number) => {
    const slack = loop.slackTicks;
    const now = loopNow(loop, loop.ticks + (slack === null ? alpha : 0));
    if (slack !== null) {
      const part = slack / SLACK_TICKS;
      drawRing(now, now.radius * (1 + 0.1 * part), 0, { loose: part, full: 1 - part });
      return;
    }
    const owner = state.enemies.find(({ id }) => id === loop.owner);
    const hand = owner === undefined ? { x: loop.fromX, y: loop.fromY } : between(owner, alpha);
    const way = Math.max(Math.hypot(hand.x - now.x, hand.y - now.y), 1);
    const knot = {
      x: now.x + ((hand.x - now.x) / way) * now.radius,
      y: now.y + ((hand.y - now.y) / way) * now.radius,
    };
    switch (now.phase) {
      case "flying": {
        // Its shadow waits on its place: the player sees where it will lie.
        const land = ease(now.part);
        thread(hand, knot, 30 * (1 - land), 0.8);
        drawRing({ x: loop.x, y: loop.y }, lasso.radius, 0, {
          full: 0.16 + 0.3 * land,
          thick: 0.7,
        });
        drawRing(now, now.radius, 0.5, { turn: time * 13, squash: 0.72 + 0.28 * land });
        return;
      }
      case "open": {
        // It trembles and pulls tight: the thread is straight now.
        const beat = 0.5 + 0.5 * Math.sin(now.part * Math.PI * 5);
        const pop = 1 + 0.07 * Math.max(1 - now.part * 5, 0);
        thread(hand, knot, 14 * (1 - now.part), 1);
        drawRing(now, now.radius * pop, 0.55 + 0.45 * beat, { turn: time * 0.6, thick: 1.15 });
        return;
      }
      case "closing":
        thread(hand, knot, 0, 1);
        drawRing(now, now.radius, 1, { turn: now.part * 2.4, thick: 1.45 });
        return;
      case "back":
        thread(hand, now, 0, 1 - 0.6 * now.part);
        drawRing(now, now.radius, 0, { full: 1 - 0.6 * now.part, thick: 0.9 });
    }
  };

  const ROPE_STEPS = 46;
  const drawRope = (rope: SilkRope, alpha: number) => {
    if (rope.phase === "walking") return;
    const fade = rope.phase === "falling" ? 1 - clamp(rope.ticks / SLACK_TICKS, 0, 1) : 1;
    const spun =
      rope.phase === "stretching" ? ease(rope.ticks / ticksOf(ROPE.stretchSeconds * 0.55)) : 1;
    const turn =
      rope.turn +
      (rope.phase === "swinging" ? ((alpha - 1) * 2 * Math.PI) / ticksOf(ROPE.turnSeconds) : 0);
    const now: SilkRope = { ...rope, turn };
    const places = Array.from({ length: ROPE_STEPS + 1 }, (_, step) => {
      // While it stretches, both ends fly to the middle.
      const half = (step / ROPE_STEPS) * 2 - 1;
      const point = ropeAt(now, (half + 1) / 2);
      const shown = Math.abs(half) >= 1 - spun;
      const tremble =
        rope.phase === "stretching" ? Math.sin(time * 48 + half * 9) * 5 * (1 - half ** 2) : 0;
      const loose = rope.phase === "falling" ? Math.sin(half * 11) * 24 * (1 - fade) : 0;
      return { ...point, y: point.y + tremble + loose, shown };
    }).filter(({ shown }) => shown);
    const lifted = (high: number) => high * 0.34;
    const line = (points: LinePoint[]) => {
      // Two pieces while the ends are not together yet.
      const left = points.filter(({ x }) => x < 0);
      const right = points.filter(({ x }) => x >= 0);
      if (spun < 1) {
        if (left.length > 1) over.line(left);
        if (right.length > 1) over.line(right);
      } else over.line(points);
    };
    // Its shadow lies on the floor, where it will hurt.
    under.line(
      places.map(({ x, y, high }) => ({
        x,
        y,
        half: 5 + high * 0.02,
        color: clear(DARK, (0.5 - high * 0.0011) * fade),
      })),
    );
    const heat = places.map((point) =>
      rope.phase === "swinging" ? clamp(1 - (point.high - ROPE.harms) / 90, 0, 1) : 0,
    );
    const layer = (half: (high: number, hot: number) => number, color: (hot: number) => Tint) => {
      line(
        places.map((point, index) => ({
          x: point.x,
          y: point.y + lifted(point.high),
          half: half(point.high, heat[index] ?? 0),
          color: color(heat[index] ?? 0),
        })),
      );
    };
    for (const wide of GLOW_LAYERS)
      layer(
        (_, hot) => wide * (0.4 + 0.6 * hot),
        (hot) => clear(PINK, 0.065 * hot * fade),
      );
    // High over the field, it is nearer to the camera: thicker, and the player looks through it.
    layer(
      (high) => 5.2 + high * 0.012,
      (hot) => clear(DARK, (0.4 + 0.3 * hot) * fade),
    );
    layer(
      (high, hot) => 2.6 + high * 0.01 + hot * 1.2,
      (hot) => clear(mix(SILK, PINK, hot * 0.7), (0.72 + 0.28 * hot) * fade),
    );
    if (places.some((point) => ropeHurts(now, point))) {
      // Dust from the floor, where it sweeps.
      for (const point of places.filter((_, index) => index % 5 === 2)) {
        if (!ropeHurts(now, point)) continue;
        over.line([
          { x: point.x - 9, y: point.y - 7, half: 0, color: clear(SILK, 0.5) },
          { x: point.x, y: point.y - 10, half: 2.4, color: clear(SILK, 0.5) },
          { x: point.x + 9, y: point.y - 7, half: 0, color: clear(SILK, 0.5) },
        ]);
      }
    }
  };

  return {
    floor,
    object,
    update(state, alpha, seconds) {
      time += seconds;
      under.begin();
      over.begin();
      const spiders = state.enemies.filter((enemy) => enemy.kind === "cellarspider");
      for (const spider of spiders) {
        const last = webs.get(spider.id);
        const there = spider.state !== "waiting" && spider.state !== "lowering";
        if (!there || (last?.x === spider.webX && last.y === spider.webY)) continue;
        if (last !== undefined) old.push({ ...last, left: FADE_SECONDS });
        webs.set(spider.id, newWeb(spider.id, spider.webX, spider.webY));
      }
      for (const [id, web] of webs) {
        const spider = spiders.find((one) => one.id === id);
        if (spider === undefined) {
          webs.delete(id);
          old.push({ ...web, left: FADE_SECONDS });
          continue;
        }
        web.age += seconds;
        const near = Math.hypot(spider.x - web.x, spider.y - web.y) < 30;
        drawWeb(state, web, near && spider.state === "whirling" ? 1 : 0);
      }
      old = old.filter((web) => {
        web.left = (web.left ?? 0) - seconds;
        if (web.left <= 0) return false;
        drawWeb(state, web, 0);
        return true;
      });

      for (const spider of spiders) {
        if (spider.state === "waiting") continue;
        const at = between(spider, alpha);
        const ticks = spider.stateTicks + alpha;
        if (spider.state !== "lowering" && spider.state !== "whirling")
          shadow(at.x + 4, at.y - 12, 34, 30, 0.34);
        drawDescent(spider, at, ticks);
        if (spider.state === "whirling") drawWhirl(at, ticks);
        if (spider.state === "dizzy") drawDizzy(at, ticks);
        if (spider.state === "winding") drawWind(spider, at, ticks);
      }
      const { loops, rope } = state.attacks.cellarspider;
      for (const loop of loops) drawLoop(state, loop, alpha);
      if (rope !== null) drawRope(rope, alpha);
      under.end();
      over.end();
    },
    reset() {
      webs.clear();
      old = [];
    },
    dispose() {
      under.dispose();
      over.dispose();
    },
  };
}
