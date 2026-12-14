import { Color, Group, Mesh, PlaneGeometry, ShaderMaterial, type IUniform } from "three";
import { HARVESTMAN, HARVESTMAN_FOOT } from "../content/harvestman.ts";
import { TICK_SECONDS } from "../sim/field.ts";
import { plungeMark } from "../sim/harvestman.ts";
import { LEG_COUNT, lostMoment, stampMarks, sweepParts } from "../sim/harvestman-legs.ts";
import {
  PLAYER_HIT_RADIUS,
  type GameState,
  type Harvestman,
  type HarvestmanLeg,
  type HarvestmanSweep,
} from "../sim/state.ts";
import { GLOW, LAYER } from "./stage.ts";

/**
 * The marks of the harvestman (`sim/harvestman.ts`) on the ground, under the enemies:
 * - a ring at each place where a foot comes down, or where its body drops: a dashed ring follows Seven, a full one is
 *   fixed. A second ring closes on it: when they meet, the foot is there. Then a ring of dust runs out;
 * - a thin ring around each foot that stands in the field;
 * - the band of a sweep, with arrows that run in its direction;
 * - the next place of a lost leg, while it trembles before its jerk.
 */
export type HarvestmanMarksView = {
  object: Group;
  update: (state: GameState) => void;
  dispose: () => void;
};

const VERTEX = /* glsl */ `
  uniform float reach;
  varying vec2 vPlace;
  void main() {
    vPlace = position.xy * reach;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position.xy * reach, 0.0, 1.0);
  }
`;
const END = /* glsl */ `
    if (color.a < 0.01) discard;
    gl_FragColor = color;
    #include <colorspace_fragment>
  }
`;

// `part`: the part of the warning that is over. `still`: 1 for a mark that does not move any more. `dust`: the part of
// the way of the ring of dust, or -1. `foot`: 1 for the thin ring of a standing foot.
const RING_FRAGMENT = /* glsl */ `
  uniform float radius;
  uniform float part;
  uniform float still;
  uniform float dust;
  uniform float foot;
  uniform float time;
  uniform vec3 hot;
  varying vec2 vPlace;

  float line(float far, float at, float wide) {
    return 1.0 - smoothstep(wide * 0.55, wide, abs(far - at));
  }

  void main() {
    float far = length(vPlace);
    float angle = atan(vPlace.y, vPlace.x);
    vec4 color = vec4(0.0);
    if (dust >= 0.0) {
      // Uneven puffs of dust run out on the ground.
      float uneven = 1.0 + 0.07 * sin(angle * 9.0 + radius) + 0.05 * sin(angle * 17.0);
      float at = radius * (0.55 + 0.85 * (1.0 - (1.0 - dust) * (1.0 - dust))) * uneven;
      float puff = 1.0 - smoothstep(0.0, radius * 0.24, abs(far - at));
      color = vec4(vec3(0.86, 0.74, 0.58), puff * 0.75 * (1.0 - dust));
    } else if (foot > 0.5) {
      float shade = 1.0 - smoothstep(radius * 0.2, radius, far);
      float rim = line(far, radius, 3.4);
      color = mix(vec4(0.05, 0.01, 0.03, shade * 0.5), vec4(hot * 0.5, 0.62), rim);
    } else {
      float inside = 1.0 - smoothstep(radius - 2.0, radius, far);
      float shade = inside * (0.28 + 0.3 * part);
      float pulse = 0.5 + 0.5 * sin(time * 26.0);
      color = vec4(mix(vec3(0.05, 0.01, 0.03), hot * 0.3, still * (0.35 + 0.35 * pulse)), shade);
      float dashes = mix(step(0.38, fract(angle * 12.0 / 6.28318 + time * 0.9)), 1.0, still);
      float rim = line(far, radius - 3.0, mix(5.0, 7.5, still)) * dashes;
      color = mix(color, vec4(hot * mix(0.75, 1.1 + 0.4 * pulse, still), 1.0), rim);
      float closing = line(far, radius * mix(1.75, 1.0, part), 4.0) * smoothstep(0.0, 0.2, part);
      color = mix(color, vec4(hot * 0.9, 0.85), closing * (1.0 - rim));
    }
${END}`;

// `start`: the angle of the start of the sweep, `side`: the direction of its turn, `way`: the whole angle of it. `swept`
// of it is over.
const BAND_FRAGMENT = /* glsl */ `
  uniform float inner;
  uniform float outer;
  uniform float start;
  uniform float side;
  uniform float way;
  uniform float warned;
  uniform float swept;
  uniform float time;
  uniform vec3 hot;
  varying vec2 vPlace;

  void main() {
    float far = length(vPlace);
    float mid = (inner + outer) * 0.5;
    float across = abs(far - mid) / ((outer - inner) * 0.5);
    if (across > 1.08) discard;
    float turned = mod(side * (atan(vPlace.y, vPlace.x) - start) + 0.4, 6.28318) - 0.4;
    float u = turned / way;
    // The band runs out from the leg. Behind the leg it goes.
    float shown = smoothstep(-0.01, 0.0, u) * (1.0 - smoothstep(0.99, 1.0, u))
      * (1.0 - smoothstep(warned * 2.6 - 0.08, warned * 2.6, u)) * smoothstep(swept - 0.03, swept, u);
    if (shown < 0.01) discard;
    float edge = 1.0 - smoothstep(0.03, 0.06, abs(across - 0.97));
    float along = turned * mid;
    float tip = fract((along + across * 34.0) / 92.0 - time * 1.9);
    float arrow = (1.0 - smoothstep(0.09, 0.14, abs(tip - 0.5))) * (1.0 - smoothstep(0.55, 0.7, across));
    float near = smoothstep(0.55, 1.0, warned);
    vec4 color = vec4(mix(vec3(0.05, 0.01, 0.03), hot * 0.28, near * 0.6), 0.42);
    color = mix(color, vec4(hot * (0.5 + 0.5 * near), 0.9), arrow * 0.85);
    color = mix(color, vec4(hot * (0.7 + 0.4 * near), 1.0), edge);
    color.a *= shown;
${END}`;

// A lying bar along x: the next place of a lost leg.
const BAR_FRAGMENT = /* glsl */ `
  uniform float halfLength;
  uniform float thick;
  uniform float part;
  uniform vec3 hot;
  varying vec2 vPlace;

  void main() {
    float far = length(vec2(max(abs(vPlace.x) - halfLength, 0.0), vPlace.y));
    if (far > thick) discard;
    float rim = smoothstep(thick - 6.0, thick - 3.0, far);
    float dashes = step(0.35, fract(vPlace.x / 26.0));
    vec4 color = vec4(0.05, 0.01, 0.03, 0.4 * part);
    color = mix(color, vec4(hot * 0.8, part), rim * dashes);
${END}`;

type Mark = {
  mesh: Mesh<PlaneGeometry, ShaderMaterial>;
  /** Shows it at a place with these values of its shader. `reach`: half the size of its plane. */
  show: (x: number, y: number, reach: number, values: Record<string, number>) => void;
};

/** The ring of dust of a foot that came down lasts this long. */
const DUST_SECONDS = 0.45;
/** One mark for each foot that comes down, one for each foot that stands or makes dust, and one for its body. */
const RINGS = LEG_COUNT * 2 + 1;
const SWEEPS = 2;
/** The radius in which a standing foot touches Seven. */
const FOOT_RING = HARVESTMAN_FOOT.radius * 0.8 + PLAYER_HIT_RADIUS;

export function createHarvestmanMarksView(): HarvestmanMarksView {
  const object = new Group();
  object.name = "harvestman-marks";
  object.visible = false;
  /** Most games have no harvestman: the marks are made when they show the first time. */
  let parts: ReturnType<typeof create> | null = null;

  const create = () => {
    const plane = new PlaneGeometry(2, 2);
    const mark = (fragmentShader: string, names: readonly string[], z: number): Mark => {
      const uniforms: Record<string, IUniform<number | Color>> = {
        hot: { value: new Color("#ff2e88").multiplyScalar(GLOW * 0.5) },
        reach: { value: 1 },
        ...Object.fromEntries(names.map((name) => [name, { value: 0 }])),
      };
      const material = new ShaderMaterial({
        vertexShader: VERTEX,
        fragmentShader,
        uniforms,
        transparent: true,
        depthWrite: false,
      });
      const mesh = new Mesh(plane, material);
      mesh.position.z = z;
      // The shader makes it larger: the old bounds do not count.
      mesh.frustumCulled = false;
      mesh.visible = false;
      object.add(mesh);
      return {
        mesh,
        show(x, y, reach, values) {
          mesh.visible = true;
          mesh.position.x = x;
          mesh.position.y = y;
          for (const [name, value] of Object.entries({ ...values, reach })) {
            const uniform = uniforms[name];
            if (uniform !== undefined) uniform.value = value;
          }
        },
      };
    };
    const bands = Array.from({ length: SWEEPS }, (_, index) =>
      mark(
        BAND_FRAGMENT,
        ["inner", "outer", "start", "side", "way", "warned", "swept", "time"],
        LAYER.mark + index * 0.2,
      ),
    );
    const bars = Array.from({ length: LEG_COUNT }, () =>
      mark(BAR_FRAGMENT, ["halfLength", "thick", "part"], LAYER.mark + 1),
    );
    const rings = Array.from({ length: RINGS }, (_, index) =>
      mark(
        RING_FRAGMENT,
        ["radius", "part", "still", "dust", "foot", "time"],
        LAYER.mark + 2 + index * 0.1,
      ),
    );
    return { plane, bands, bars, rings };
  };

  const showBand = (mark: Mark, sweep: HarvestmanSweep, time: number) => {
    const { warned, swept } = sweepParts(sweep);
    const { inner, outer, fromAngle, toAngle } = sweep;
    const side = Math.sign(toAngle - fromAngle);
    const way = Math.abs(toAngle - fromAngle);
    const values = { inner, outer, start: fromAngle, side, way, warned, swept, time };
    mark.show(sweep.x, sweep.y, outer * 1.05, values);
  };

  /** The ring of a foot that stands, or its dust when it came down just now. */
  const showFoot = (ring: Mark, dust: Mark, boss: Harvestman, leg: HarvestmanLeg) => {
    const seconds = leg.landedTicks * TICK_SECONDS;
    const y = leg.y + boss.arrival;
    if (leg.reach > 0 && seconds < DUST_SECONDS)
      dust.show(leg.x, y, leg.reach * 1.9, {
        radius: leg.reach,
        dust: seconds / DUST_SECONDS,
        foot: 0,
      });
    const stands = leg.lift < 0.12 && !boss.sweeps.some((sweep) => boss.legs[sweep.leg] === leg);
    const calm = ["entering", "noticing", "descending", "roaring", "raging"].includes(boss.state);
    if (stands && !calm)
      ring.show(leg.x, y, FOOT_RING * 1.2, { radius: FOOT_RING, dust: -1, foot: 1 });
  };

  return {
    object,
    update(state) {
      const boss = state.enemies.find((enemy): enemy is Harvestman => enemy.kind === "harvestman");
      object.visible = boss !== undefined && boss.state !== "waiting";
      if (boss === undefined || !object.visible) return;
      const first = parts === null;
      parts ??= create();
      const { bands, bars, rings } = parts;
      for (const { mesh } of [...bands, ...bars, ...rings]) mesh.visible = false;
      // In the first picture, each kind of mark shows with no size: else its shader costs time in the first attack.
      if (first) for (const mark of [bands[0], bars[0]]) mark?.show(0, 0, 1, {});
      const time = state.tick * TICK_SECONDS;
      bands.forEach((band, index) => {
        const sweep = boss.sweeps[index];
        if (sweep !== undefined) showBand(band, sweep, time);
      });
      let next = 0;
      const ring = () => rings[next++];
      const plunge = plungeMark(boss);
      const marks = [...(plunge === null ? [] : [plunge]), ...stampMarks(boss)];
      for (const { x, y, radius, part, fixed } of marks)
        ring()?.show(x, y, radius * 1.85, {
          radius,
          part,
          still: fixed ? 1 : 0,
          dust: -1,
          foot: 0,
          time,
        });
      boss.legs.forEach((leg, index) => {
        if (leg.lost === null) {
          const [own, dust] = [ring(), ring()];
          if (leg.step === null && own !== undefined && dust !== undefined)
            showFoot(own, dust, boss, leg);
          return;
        }
        const moment = lostMoment(leg.lost);
        const bar = bars[index];
        if (moment.doing !== "trembling" || bar === undefined) return;
        const { length, thick } = HARVESTMAN.lost;
        bar.show(leg.lost.toX, leg.lost.toY, length / 2 + 40, {
          halfLength: length / 2,
          thick: thick + 8,
          part: Math.min(moment.part * 3, 1),
        });
        bar.mesh.rotation.z = leg.lost.toAngle;
      });
    },
    dispose() {
      if (parts === null) return;
      parts.plane.dispose();
      for (const { mesh } of [...parts.bands, ...parts.bars, ...parts.rings])
        mesh.material.dispose();
    },
  };
}
