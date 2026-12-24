import { Group, PlaneGeometry } from "three";
import { ACORN_WEEVIL, WINTER_MOTH } from "../content/autumn-fliers.ts";
import { clamp, ease } from "../models/pose.ts";
import { heightOfWeevil, isOnAcorn, snoutIn } from "../sim/acornweevils.ts";
import { puffOf } from "../sim/admirals.ts";
import { TICKS_PER_SECOND } from "../sim/field.ts";
import { starGrown, starRadius, starWarning } from "../sim/ice-stars.ts";
import type { AcornWeevil, Admiral, GameState, WinterMothFemale } from "../sim/state.ts";
import type { IceStar } from "../sim/state-autumn-fliers.ts";
import { heightOfFemale } from "../sim/wintermoths.ts";
import { between } from "./between.ts";
import { createInstances, MARK_VERTEX } from "./mark-instances.ts";
import { LAYER } from "./stage.ts";

/**
 * What the red admirals, the acorn weevils and the winter moths have besides their figures, all in one draw call on the
 * floor: the shades, the stars of ice, the holes and the pink rings of the tops, the arrows of an acorn that rolls next, and
 * the scent of a female that calls.
 */
export type AutumnFliersView = {
  /** Under the enemies. */
  object: Group;
  update: (state: GameState, alpha: number, seconds: number) => void;
  dispose: () => void;
};

/** The most marks: a shade for each enemy, the stars, the rings and the arrows. */
const MOST = 260;

/** `look.x`: the kind of the mark. */
const SHADE = 0;
const STAR = 1;
const HOLE = 2;
const RING = 3;
const ARROW = 4;
const SCENT = 5;

/** The square of a star is this many times as wide as the star: room for its glow. */
const STAR_ROOM = 1.5;
/** The square of the ring of a top, in radii of the ring. */
const RING_ROOM = 1.25;

/**
 * `look`: its kind, and three values. STAR: how far it is grown, how near its burst is, its strength. HOLE: how deep the
 * snout is, how much the earth churns, its strength. RING: its heat, 1 if it has its gap (at the right), its strength.
 * ARROW: its place in the line, its age, its strength. SCENT: its age from 0 to 1, a number of its own, its strength. The
 * picture goes through the color space of the screen: `paint()` gives the color of the screen.
 */
const FRAGMENT = /* glsl */ `
  uniform float time;
  varying vec2 vUv;
  varying vec4 vLook;
  varying vec2 vSize;
  vec3 paint(vec3 color) { return pow(color, vec3(2.2)); }
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 cell = floor(p);
    vec2 part = fract(p);
    part = part * part * (3.0 - 2.0 * part);
    return mix(
      mix(hash(cell), hash(cell + vec2(1.0, 0.0)), part.x),
      mix(hash(cell + vec2(0.0, 1.0)), hash(cell + vec2(1.0, 1.0)), part.x),
      part.y);
  }
  /** The distance to a line from a to b. */
  float bar(vec2 p, vec2 a, vec2 b) {
    vec2 along = b - a;
    float part = clamp(dot(p - a, along) / dot(along, along), 0.0, 1.0);
    return length(p - a - along * part);
  }
  const vec3 PINK = vec3(0.98, 0.4, 0.6);
  void main() {
    vec2 at = (vUv - 0.5) * 2.0;
    float kind = vLook.x;
    float strength = vLook.w;
    if (kind < 0.5) {
      gl_FragColor = vec4(0.03, 0.022, 0.018, strength * smoothstep(1.0, 0.2, length(at)));
      return;
    }
    if (kind < 1.5) {
      // A crystal with six arms. All lengths are in radii of the star.
      vec2 p = at * ${STAR_ROOM.toFixed(1)};
      float grown = vLook.y;
      float heat = vLook.z;
      float far = length(p);
      float sector = 1.0471976;
      float angle = mod(atan(p.y, p.x) + sector * 0.5, sector) - sector * 0.5;
      vec2 q = far * vec2(cos(angle), abs(sin(angle)));
      // The arm, its two pairs of branches and the plate in the middle. A new star is only a plate with short arms.
      float arm = bar(q, vec2(0.0), vec2(0.94, 0.0)) - mix(0.09, 0.05, q.x);
      float inner = bar(q, vec2(0.4, 0.0), vec2(0.4, 0.0) + vec2(0.5, 0.866) * 0.27 * grown) - 0.045;
      float outer = bar(q, vec2(0.64, 0.0), vec2(0.64, 0.0) + vec2(0.5, 0.866) * 0.24 * grown) - 0.038;
      float plate = q.x - mix(0.42, 0.27, grown);
      float shape = min(min(arm, plate), min(inner, outer));
      float ice = smoothstep(0.035, -0.02, shape);
      float rim = smoothstep(0.1, 0.0, shape);
      float frost = noise(p * 7.0 + vSize.x);
      vec3 color = mix(vec3(0.45, 0.45, 0.43), vec3(0.7, 0.69, 0.64), smoothstep(0.01, -0.06, shape) * (0.55 + 0.45 * frost));
      // The facets of the plate.
      color *= 1.0 - 0.22 * smoothstep(0.03, 0.0, abs(q.x - 0.17)) * step(far, 0.32);
      float beat = 0.55 + 0.45 * sin(time * mix(16.0, 34.0, heat));
      color = mix(color, PINK, heat * (0.35 + 0.5 * beat));
      vec3 edge = mix(vec3(0.2, 0.2, 0.21), vec3(0.5, 0.1, 0.24), heat);
      float haze = smoothstep(1.35, 0.1, far) * (0.12 + 0.5 * heat * beat);
      vec3 mist = mix(vec3(0.55, 0.54, 0.51), PINK, heat);
      vec4 made = vec4(paint(mist), haze);
      made = mix(made, vec4(paint(edge), 0.8), rim * 0.85);
      made = mix(made, vec4(paint(color), 1.0), ice);
      gl_FragColor = vec4(made.rgb, made.a * strength);
      return;
    }
    if (kind < 2.5) {
      // The hole of the snout: a small heap of crumbs around a dark middle.
      float churn = vLook.z;
      float rough = length(at) + (noise(at * 4.0 + floor(time * 14.0) * churn) - 0.5) * 0.4;
      float heap = smoothstep(0.85, 0.5, rough);
      float dark = smoothstep(0.36, 0.2, length(at));
      vec3 earth = mix(vec3(0.24, 0.17, 0.12), vec3(0.45, 0.34, 0.24), noise(at * 7.0));
      earth *= 1.0 + 0.3 * (at.y - at.x) * 0.5;
      gl_FragColor = vec4(paint(mix(earth, vec3(0.07, 0.05, 0.04), dark)), heap * strength * vLook.y);
      return;
    }
    if (kind < 3.5) {
      // The ring of a top: pink, with a gap at the right. The gap shows where no drop flies.
      float far = length(at) * ${RING_ROOM.toFixed(2)};
      float heat = vLook.y;
      float angle = abs(atan(at.y, at.x));
      float gap = vLook.z * smoothstep(${(ACORN_WEEVIL.spin.gap + 0.1).toFixed(2)}, ${(ACORN_WEEVIL.spin.gap - 0.1).toFixed(2)}, angle);
      float line = smoothstep(0.09, 0.02, abs(far - 1.0));
      float glow = smoothstep(0.3, 0.0, abs(far - 1.0)) * 0.28;
      float pinkness = max(line * 0.75, glow) * heat * (1.0 - gap);
      // Two pale posts at the ends of the gap.
      float post = vLook.z * smoothstep(0.13, 0.05, abs(angle - ${ACORN_WEEVIL.spin.gap.toFixed(2)}) * far) * smoothstep(0.24, 0.12, abs(far - 1.0));
      vec3 color = mix(PINK, vec3(0.72, 0.74, 0.56), post);
      gl_FragColor = vec4(paint(color), max(pinkness, post * 0.85) * strength);
      return;
    }
    if (kind < 4.5) {
      float run = fract(vLook.y * 2.0 - time * 2.2);
      float light = smoothstep(0.0, 0.5, run) * smoothstep(1.0, 0.6, run);
      float arrow = abs(at.x + abs(at.y) * 0.8 - 0.35);
      float shape = smoothstep(0.42, 0.12, arrow) * smoothstep(0.95, 0.6, abs(at.y));
      float shown = smoothstep(vLook.y - 0.05, vLook.y + 0.12, vLook.z * 1.2);
      gl_FragColor = vec4(paint(PINK), strength * shape * shown * (0.4 + 0.6 * light));
      return;
    }
    // The scent of a female: dots on a ring that gets wide.
    float age = vLook.y;
    float far = length(at);
    float ring = smoothstep(0.1, 0.0, abs(far - age * 0.85 - 0.08));
    float dots = smoothstep(-0.1, 0.6, sin(atan(at.y, at.x) * 11.0 + vLook.z * 5.0 + time));
    gl_FragColor = vec4(paint(vec3(0.62, 0.66, 0.5)), ring * dots * (1.0 - age) * strength);
  }
`;

/** The shade of an enemy in the air lies this far to its bottom right, at its full height. */
const FAR = { x: 24, y: -36 };
/** The arrows of the line of an acorn. */
const LINE = { arrows: 9, step: 42, size: 34 };
/** The rings of the scent of a female. */
const SCENTS = 3;

export function createAutumnFliersView(): AutumnFliersView {
  const object = new Group();
  object.name = "autumn-fliers";
  object.position.z = LAYER.mark - 3;
  const plane = new PlaneGeometry(1, 1);
  const time = { value: 0 };
  const marks = createInstances(plane, MOST, MARK_VERTEX, FRAGMENT, time);
  object.add(marks.mesh);

  const addShade = (
    x: number,
    y: number,
    size: readonly [number, number],
    turn: number,
    high: number,
    strength: number,
  ) => {
    marks.add([x + 5 + FAR.x * high, y - 8 + FAR.y * high, size[0], size[1]], turn, [
      SHADE,
      0,
      0,
      strength * (1 - 0.35 * high),
    ]);
  };

  const addAdmiral = (admiral: Admiral, x: number, y: number, alpha: number) => {
    const puff = puffOf(admiral, admiral.stateTicks + alpha);
    addShade(x, y, [104 + 20 * puff, 84 + 14 * puff], 0, 0.75, 0.46);
  };

  const addWeevil = (weevil: AcornWeevil, x: number, y: number, alpha: number) => {
    const ticks = weevil.stateTicks + alpha;
    const turn = Math.atan2(weevil.aimY, weevil.aimX);
    const rides = isOnAcorn(weevil);
    addShade(x, y, rides ? [92, 124] : [84, 78], turn, heightOfWeevil(weevil, ticks), 0.6);
    if (weevil.state === "aiming") {
      const age = (ticks / (ACORN_WEEVIL.acorn.charge.warnSeconds * TICKS_PER_SECOND)) * 1.7;
      for (let index = 1; index <= LINE.arrows; index++) {
        const way = ACORN_WEEVIL.acorn.radius + index * LINE.step;
        marks.add([x + weevil.aimX * way, y + weevil.aimY * way, LINE.size, LINE.size], turn, [
          ARROW,
          index / (LINE.arrows + 1),
          age,
          0.9,
        ]);
      }
      return;
    }
    const deep = snoutIn(weevil, ticks);
    if (deep <= 0) return;
    const spins = weevil.state === "spinning";
    marks.add([weevil.tipX, weevil.tipY, 46, 46], 0, [HOLE, deep, spins ? 1 : 0, 0.95]);
    if (weevil.state === "stuck") return;
    const radius = ACORN_WEEVIL.bore.snout + 34;
    // The ring closes around the top while it bores. Then it opens at its gap.
    const size = 2 * radius * RING_ROOM * (spins ? 1 : 1.35 - 0.35 * deep);
    const shown = spins ? ease(ticks / 20) : 0;
    marks.add([weevil.tipX, weevil.tipY, size, size], spins ? weevil.gap : 0, [
      RING,
      spins ? 0.75 - 0.35 * shown : 0.75 * deep,
      shown,
      0.9,
    ]);
  };

  const addMoth = (x: number, y: number) => {
    addShade(x, y, [100, 74], 0, 0.8, 0.4);
  };

  const addFemale = (moth: WinterMothFemale, x: number, y: number, alpha: number) => {
    addShade(x, y, [60, 60], 0, heightOfFemale(moth, moth.stateTicks + alpha) * 0.8, 0.56);
    if (moth.callTicks <= 0) return;
    const age =
      1 - (moth.callTicks - alpha) / (WINTER_MOTH.female.call.showSeconds * TICKS_PER_SECOND);
    for (let index = 0; index < SCENTS; index++) {
      const own = age * 1.6 - index * 0.3;
      if (own <= 0 || own >= 1) continue;
      marks.add([x, y, 230, 230], 0, [SCENT, own, index, 0.85]);
    }
  };

  const addStar = (star: IceStar, alpha: number) => {
    const { x, y } = between(star, alpha);
    const age = star.age + alpha;
    const heat = starWarning(star, age);
    // It trembles before it bursts, and it swells a little.
    const shake = heat * Math.sin(age * 0.9) * 2.2;
    const size = 2 * starRadius(star, age) * STAR_ROOM * (1 + 0.14 * heat);
    marks.add([x + shake, y, size, size], star.turn, [
      STAR,
      starGrown(star, age),
      heat,
      clamp(age / 26, 0, 1),
    ]);
  };

  return {
    object,
    update(state, alpha, seconds) {
      time.value += seconds;
      marks.clear();
      for (const enemy of state.enemies) {
        if (enemy.state === "waiting") continue;
        const { x, y } = between(enemy, alpha);
        if (enemy.kind === "admiral") addAdmiral(enemy, x, y, alpha);
        else if (enemy.kind === "acornweevil") addWeevil(enemy, x, y, alpha);
        else if (enemy.kind === "wintermoth") addMoth(x, y);
        else if (enemy.kind === "wintermothfemale") addFemale(enemy, x, y, alpha);
      }
      for (const star of state.attacks.wintermoth.stars) addStar(star, alpha);
      marks.done();
      object.visible = marks.mesh.geometry.instanceCount > 0;
    },
    dispose() {
      marks.dispose();
      plane.dispose();
    },
  };
}
