import { Group, PlaneGeometry } from "three";
import { GREAT_WEAVER as BOSS } from "../content/greatweaver.ts";
import { clamp, smooth } from "../sim/curves.ts";
import { TICK_SECONDS } from "../sim/field.ts";
import {
  hasWeaverStopped,
  rushIn,
  soarSeconds,
  weaverLandsIn,
  weaverPoint,
  weaverRise,
} from "../sim/greatweaver-body.ts";
import { meetsIn, pulsesOf } from "../sim/greatweaver-strings.ts";
import { greatWeaverOf, knotOf, webPlace } from "../sim/greatweaver-web.ts";
import type { GameState, GreatWeaver } from "../sim/state.ts";
import { between } from "./between.ts";
import { createInstances, MARK_VERTEX, type Instances } from "./mark-instances.ts";
import { LAYER } from "./stage.ts";

/**
 * The marks of the Great Weaver (`sim/greatweaver.ts`), in three draw calls:
 * - under her web: the holes, her shadow on the depth, and in her entrance the dark of the shaft with her eyes in it;
 * - on her web: the knots of the panels, the lane of a rush, her shadow and the place of a landing, and the pulses of a ring;
 * - over the fight: the pearls of glue, all her shots.
 */
export type GreatWeaverMarksView = {
  object: Group;
  update: (state: GameState, seconds: number, alpha: number) => void;
  dispose: () => void;
};

/** The marks of the shader, by their number in `look.x`. */
const MARK = {
  shadow: 0,
  lane: 1,
  landing: 2,
  knot: 3,
  pulse: 4,
  target: 5,
  eye: 6,
  hole: 7,
} as const;

const MOST = { under: 60, floor: 60, pearls: 360 } as const;

/**
 * The marks. `vLook`: the kind, how clear it is, a part from 0 to 1 (how far the warning is), and a flash. `vSize`: its size
 * in field units.
 */
const FLOOR_FRAGMENT = /* glsl */ `
  uniform float time;
  varying vec2 vUv;
  varying vec4 vLook;
  varying vec2 vSize;
  const vec3 PINK = vec3(1.0, 0.07, 0.33);
  const vec3 PALE = vec3(1.0, 0.72, 0.84);
  float ring(float far, float at, float wide) {
    return 1.0 - smoothstep(0.0, wide, abs(far - at));
  }
  void main() {
    vec2 at = (vUv - 0.5) * vSize;
    float far = length((vUv - 0.5) * 2.0);
    float angle = atan(at.y, at.x);
    float clear = vLook.y;
    float part = vLook.z;
    float flash = vLook.w;
    vec4 color;
    if (vLook.x < 0.5) {
      // A shadow: an oval with a soft edge.
      color = vec4(0.004, 0.006, 0.007, (1.0 - smoothstep(0.35, 1.0, far)) * clear);
    } else if (vLook.x < 1.5) {
      // Her lane: a dark band with a torn pink edge, and the prints of her claws run along it in pairs.
      float across = abs(at.y) / (vSize.y * 0.5);
      float wild = 0.05 * sin(at.x * 0.09 + time * 5.0) + 0.03 * sin(at.x * 0.23 - time * 8.0);
      float edge = 1.0 - smoothstep(0.0, 0.1, abs(across - 0.82 - wild));
      float body = 1.0 - smoothstep(0.76, 0.98, across + wild);
      float run = fract((at.x - time * 700.0) / 105.0) - 0.5;
      float side = abs(across - 0.42);
      float print = (1.0 - smoothstep(0.1, 0.2, side)) * (1.0 - smoothstep(0.1, 0.26, abs(run + side * 0.9)));
      float ends = smoothstep(0.0, 0.06, vUv.x) * (1.0 - smoothstep(0.93, 1.0, vUv.x));
      float glow = edge * (0.5 + 0.5 * part) + print * (0.22 + 0.4 * part) + flash * body * 0.34;
      vec3 light = mix(PINK, PALE, flash * 0.5);
      color = vec4(mix(vec3(0.09, 0.015, 0.045), light, clamp(glow * 1.5, 0.0, 1.0)),
        ends * clear * clamp(body * 0.4 + glow, 0.0, 0.92));
    } else if (vLook.x < 2.5) {
      // The place of a landing: eight claws close around it.
      float claws = pow(abs(cos(angle * 4.0)), 9.0);
      float tip = mix(0.96, 0.4, part);
      float claw = claws * smoothstep(tip - 0.03, tip + 0.05, far) * (1.0 - smoothstep(0.93, 1.0, far));
      float edge = ring(far, 0.88, 0.05);
      float close = ring(far, mix(0.88, 0.14, part), 0.05) * step(0.01, part);
      float fill = (1.0 - smoothstep(0.82, 0.9, far)) * (0.1 + 0.32 * part);
      color = vec4(mix(PINK, PALE, part * 0.35), clear * clamp(edge * 0.8 + claw + close * 0.8 + fill, 0.0, 0.95));
    } else if (vLook.x < 3.5) {
      // A knot of the web: a tight lump of silk, wound around and around, with threads that go off into the web. After a hit,
      // an arc around it shows what is left of its strength. Hot: it answers a landing.
      float wild = 0.05 * sin(angle * 3.0 + 1.3) + 0.03 * sin(angle * 7.0);
      float edge = far + wild;
      float wound = 0.5 + 0.5 * sin(edge * 30.0 + angle * 2.0 + 0.8 * sin(angle * 3.0));
      float ball = 1.0 - smoothstep(0.4, 0.47, edge);
      float light = clamp(0.5 - 1.6 * dot(at / vSize.y, vec2(0.55, -0.8)), 0.0, 1.0);
      vec3 silk = mix(vec3(0.05, 0.07, 0.062), vec3(0.37, 0.45, 0.405), light * light) * (0.66 + 0.5 * wound);
      silk *= 1.0 - 0.6 * smoothstep(0.24, 0.45, edge);
      float glint = (1.0 - smoothstep(0.03, 0.12, length(at / vSize.y - vec2(-0.08, 0.1)))) * 0.5;
      float strands = pow(abs(cos(angle * 4.0 + 0.4)), 22.0) * (1.0 - smoothstep(0.42, 0.92, far));
      float turn = angle / 6.28318 + 0.5;
      float left = 1.0 - smoothstep(part - 0.01, part + 0.01, turn);
      float rim = ring(far, 0.7, 0.06) * smoothstep(1.0, 0.97, part);
      float shade = 1.0 - smoothstep(0.4, 0.95, far);
      float halo = pow(max(1.0 - far, 0.0), 1.5) * flash;
      vec3 paint = mix(vec3(0.01, 0.015, 0.014), silk + glint * vec3(0.5, 0.62, 0.55), ball);
      paint = mix(paint, vec3(0.3, 0.36, 0.33), strands * (1.0 - ball) * 0.8);
      paint = mix(paint, mix(vec3(0.06, 0.08, 0.07), vec3(0.5, 0.72, 0.6), left), rim * 0.9);
      paint = mix(paint, mix(PINK, PALE, ball * 0.5), clamp(flash * (ball + halo * 1.5), 0.0, 1.0));
      color = vec4(paint, clear * clamp(max(max(max(ball, rim * 0.85), strands * 0.7), max(shade * 0.6, halo)), 0.0, 1.0));
    } else if (vLook.x < 4.5) {
      // A pulse of a ring: a hot ball with a tail.
      float core = 1.0 - smoothstep(0.24, 0.36, far);
      float halo = pow(max(1.0 - far, 0.0), 1.7);
      color = vec4(mix(PINK, vec3(1.0, 0.86, 0.92), core), clear * max(core, halo * 0.9));
    } else if (vLook.x < 5.5) {
      // Where the two pulses meet: a star that gets tight.
      float rays = 0.72 + 0.2 * cos(angle * 10.0 + time * 2.0);
      float line = ring(far, mix(rays, rays * 0.45, part), 0.06);
      float fill = (1.0 - smoothstep(0.2, 0.75, far)) * 0.24 * part;
      color = vec4(mix(PINK, PALE, part * 0.4), clear * clamp(line * 0.85 + fill, 0.0, 0.9));
    } else if (vLook.x < 6.5) {
      // Her eyes, deep in the shaft: dull red, with a dark slit.
      float slit = smoothstep(0.03, 0.13, abs(at.x / vSize.x));
      float core = (1.0 - smoothstep(0.26, 0.4, far)) * mix(1.0, slit, part);
      float halo = pow(max(1.0 - far, 0.0), 2.2);
      color = vec4(mix(vec3(0.75, 0.05, 0.02), vec3(1.0, 0.42, 0.2), core), clear * clamp(core + halo * 0.6, 0.0, 1.0));
    } else {
      // A hole of the web: the depth looks out of it.
      float wild = 0.07 * sin(angle * 5.0 + part * 9.0) + 0.05 * sin(angle * 9.0 - part * 7.0);
      color = vec4(0.002, 0.005, 0.006, clear * (1.0 - smoothstep(0.42, 0.96, far + wild)));
    }
    gl_FragColor = color;
    #include <colorspace_fragment>
  }
`;

/** A pearl of glue: a hot pink drop with a bright heart and a glint. `vLook`: free, how clear, and a number of its own. */
const PEARL_FRAGMENT = /* glsl */ `
  uniform float time;
  varying vec2 vUv;
  varying vec4 vLook;
  void main() {
    vec2 at = (vUv - 0.5) * 2.0;
    // A tail behind it: the drop is long.
    float far = length(vec2(at.x, at.y > 0.0 ? at.y : at.y * 0.62));
    far *= 1.0 + 0.05 * sin(time * 13.0 + vLook.z);
    float body = 1.0 - smoothstep(0.42, 0.5, far);
    float heart = 1.0 - smoothstep(0.1, 0.34, far);
    float glint = 1.0 - smoothstep(0.05, 0.12, length(at - vec2(-0.14, 0.16)));
    float halo = pow(max(1.0 - far, 0.0), 1.6);
    vec3 color = mix(vec3(1.0, 0.03, 0.27), vec3(1.0, 0.62, 0.78), heart * 0.7);
    color = mix(color, vec3(1.0, 0.95, 0.97), glint);
    gl_FragColor = vec4(color, max(body, halo * 0.8) * vLook.y);
    #include <colorspace_fragment>
  }
`;

type Parts = { plane: PlaneGeometry; under: Instances; floor: Instances; pearls: Instances };

function createParts(object: Group, time: { value: number }): Parts {
  const plane = new PlaneGeometry(1, 1);
  const under = createInstances(plane, MOST.under, MARK_VERTEX, FLOOR_FRAGMENT, time);
  under.mesh.position.z = LAYER.mark - 38;
  const floor = createInstances(plane, MOST.floor, MARK_VERTEX, FLOOR_FRAGMENT, time);
  floor.mesh.position.z = LAYER.mark;
  const pearls = createInstances(plane, MOST.pearls, MARK_VERTEX, PEARL_FRAGMENT, time);
  pearls.mesh.position.z = LAYER.shots;
  object.add(under.mesh, floor.mesh, pearls.mesh);
  return { plane, under, floor, pearls };
}

/** Her eyes in the figure: along her axis and across it, and their size. */
const EYES = [
  { along: 87, across: 16, size: 30 },
  { along: 87, across: -16, size: 30 },
  { along: 79, across: 33, size: 13 },
  { along: 79, across: -33, size: 13 },
  { along: 64, across: 27, size: 11 },
  { along: 64, across: -27, size: 11 },
] as const;

/** Her entrance: the dark of the shaft, and her eyes that shine in it. They come up with her. */
function addDepth(under: Instances, state: GameState, boss: GreatWeaver, time: number): void {
  if (boss.state !== "entering") return;
  const { trembles, risen } = weaverRise(state, boss);
  if (trembles <= 0) return;
  const size = 0.5 + 0.5 * risen ** 0.8;
  const dark = 0.75 * smooth(trembles / 0.5) * (1 - smooth((risen - 0.35) / 0.6));
  under.add([boss.x, boss.y, 720, 560], 0, [MARK.shadow, dark, 0, 0]);
  // They open, they blink one time, and they grow dim when her figure is there.
  const blink = Math.abs(trembles - 0.72) < 0.045 ? 0.1 : 1;
  const clear = smooth((trembles - 0.28) / 0.35) * (1 - smooth((risen - 0.55) / 0.4));
  const sway = 7 * Math.sin(time * 2.1) * (1 - risen);
  // Deep down, only her eyes show: they stand wide apart. They come to their places as she comes up.
  const spread = 1 + 1.5 * (1 - smooth(risen / 0.5));
  for (const eye of EYES) {
    const at = weaverPoint(boss, eye.along * size, eye.across * size * spread);
    const wide = eye.size * (1.35 + 0.5 * size);
    under.add([at.x + sway, at.y, wide, wide * blink], 0, [
      ...([MARK.eye, clear, eye.size > 20 ? 1 : 0, 0] as const),
    ]);
  }
}

/** The holes: the depth is black there. */
function addHoles(under: Instances, boss: GreatWeaver): void {
  boss.panels.forEach(({ state, ticks }, number) => {
    if (state === "whole") return;
    const knot = knotOf(boss.hub, number);
    const inner = number < BOSS.panels.sectors;
    const turn = Math.atan2(knot.y - boss.hub, knot.x);
    const open = smooth((ticks * TICK_SECONDS) / 0.3);
    under.add(inner ? [knot.x, knot.y, 290, 230] : [knot.x, knot.y, 330, 330], turn, [
      MARK.hole,
      0.78 * open,
      number * 0.31,
      0,
    ]);
  });
}

/** Her shadow: on the web while she climbs and falls, and faint in the depth while she stands. */
function addShadow({ under, floor }: Parts, boss: GreatWeaver, alpha: number): void {
  if (boss.up < 1) return;
  const at = between(boss, alpha);
  const { aimX, aimY, air } = boss;
  const high = air > 0.05;
  const marks = high ? floor : under;
  // On the web, the shadow is far down in the shaft: soft and moved to the bottom right.
  const off = high ? { x: 0, y: 0 } : { x: 34, y: -46 };
  const clear = high ? 0.5 + 0.3 * air : 0.55;
  const oval = (along: number, long: number, wide: number) => {
    marks.add(
      [at.x + aimX * along + off.x, at.y + aimY * along + off.y, long, wide],
      Math.atan2(aimY, aimX),
      [MARK.shadow, clear, 0, 0],
    );
  };
  oval(-60, 250, 190);
  oval(52, 150, 120);
  if (!high) return;
  for (const foot of boss.feet) {
    const dx = foot.x - at.x;
    const dy = foot.y - at.y;
    const far = Math.hypot(dx, dy);
    marks.add([at.x + dx * 0.55, at.y + dy * 0.55, far * 1.05, 26], Math.atan2(dy, dx), [
      ...([MARK.shadow, clear * 0.8, 0, 0] as const),
    ]);
  }
}

/** The lane of her rush. */
function addLane(floor: Instances, boss: GreatWeaver): void {
  const { lane } = boss;
  const left = rushIn(boss);
  if (lane === null || left === null) return;
  const runs = boss.state === "rushing";
  const seconds = boss.stateTicks * TICK_SECONDS;
  const all = BOSS.phases[boss.phase].braceSeconds;
  const lock = BOSS.rush.lockSeconds;
  const flash = !runs && left < lock ? clamp(1 - (lock - left) / 0.14, 0, 1) : 0;
  const clear = runs ? 1 - smooth(seconds / 0.3) : smooth(seconds / 0.16);
  const long = lane.long + 130;
  floor.add(
    [lane.x + (lane.aimX * long) / 2, lane.y + (lane.aimY * long) / 2, long, 2.3 * BOSS.rush.width],
    Math.atan2(lane.aimY, lane.aimX),
    [MARK.lane, clear, left < lock ? 1 : 0.35 * (1 - left / all), flash],
  );
}

/** The place of her landing: faint while her shadow hunts, then the claws close. */
function addLanding(floor: Instances, boss: GreatWeaver): void {
  const left = weaverLandsIn(boss);
  if (left === null) return;
  const size = 2.26 * BOSS.climb.radius;
  if (!hasWeaverStopped(boss)) {
    const hunts = smooth((soarSeconds(boss) - left - 0.25) / 0.4);
    floor.add([boss.x, boss.y, size, size], 0, [MARK.landing, 0.34 * hunts, 0, 0]);
    return;
  }
  const part = 1 - left / BOSS.climb.stopSeconds;
  floor.add([boss.x, boss.y, size, size], 0, [
    ...([MARK.landing, 0.34 + 0.66 * smooth(part / 0.18), part, 0] as const),
  ]);
}

/** The knots: the player sees what is left of each one. A knot that answers a landing shines. */
function addKnots(floor: Instances, boss: GreatWeaver, time: number): void {
  boss.panels.forEach(({ state, strength, shakeTicks, ticks }, number) => {
    if (state !== "whole") return;
    const knot = knotOf(boss.hub, number);
    const answer = boss.answers.find(({ panel }) => panel === number);
    const hot =
      answer === undefined
        ? 0
        : clamp((answer.ticks * TICK_SECONDS) / BOSS.answer.warnSeconds, 0, 1);
    const shake = shakeTicks > 0 ? 4 : 0;
    // A new knot grows: she just made it.
    const size = 88 * (0.3 + 0.7 * smooth((ticks * TICK_SECONDS) / 0.5)) * (1 + 0.35 * hot);
    const hurt = shakeTicks > 0 ? 1.12 : 1;
    floor.add(
      [
        knot.x + shake * Math.sin(time * 90),
        knot.y + shake * Math.sin(time * 77),
        size * hurt,
        size * hurt,
      ],
      number,
      [MARK.knot, 1, strength / BOSS.panels.strength, hot],
    );
  });
}

/** The pulses of her rings, and the place where they meet. */
function addRings(floor: Instances, boss: GreatWeaver): void {
  for (const ring of boss.rings) {
    const pulses = pulsesOf(boss, ring);
    if (pulses.length === 0) continue;
    const part = 1 - clamp(meetsIn(ring) / BOSS.ring.seconds, 0, 1);
    const { x, y } = webPlace(boss.hub, ring.angle, ring.part);
    floor.add([x, y, 150, 150], 0, [MARK.target, smooth(part / 0.2), part, 0]);
    for (const pulse of pulses) floor.add([pulse.x, pulse.y, 96, 96], 0, [MARK.pulse, 1, 0, 0]);
  }
}

export function createGreatWeaverMarksView(): GreatWeaverMarksView {
  const object = new Group();
  object.name = "greatweaver-marks";
  object.visible = false;
  const time = { value: 0 };
  let parts: Parts | null = null;

  return {
    object,
    update(state, seconds, alpha) {
      const found = greatWeaverOf(state);
      // Behind the menus the fight waits.
      const boss = found?.state === "waiting" ? undefined : found;
      const pearls = state.drops.filter(({ look }) => look === "weaverpearl");
      object.visible = boss !== undefined || pearls.length > 0;
      if (!object.visible) return;
      parts ??= createParts(object, time);
      time.value += seconds;
      const { under, floor, pearls: shots } = parts;
      under.clear();
      floor.clear();
      shots.clear();
      if (boss !== undefined) {
        addHoles(under, boss);
        addDepth(under, state, boss, time.value);
        addShadow(parts, boss, alpha);
        addLane(floor, boss);
        addKnots(floor, boss, time.value);
        addLanding(floor, boss);
        addRings(floor, boss);
      }
      for (const drop of pearls) {
        const at = between(drop, alpha);
        shots.add(
          [at.x, at.y, drop.radius * 4.2, drop.radius * 4.2],
          Math.atan2(drop.speedY, drop.speedX) - Math.PI / 2,
          [0, 1, (at.x + at.y * 3) * 0.01, 0],
        );
      }
      for (const each of [under, floor, shots]) each.done();
    },
    dispose() {
      if (parts === null) return;
      for (const each of [parts.under, parts.floor, parts.pearls]) each.dispose();
      parts.plane.dispose();
    },
  };
}
