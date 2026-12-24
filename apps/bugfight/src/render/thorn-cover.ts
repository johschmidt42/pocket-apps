import {
  Box3,
  Color,
  CylinderGeometry,
  DoubleSide,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  PlaneGeometry,
  ShaderMaterial,
  Sphere,
  Vector3,
  Vector4,
  type BufferGeometry,
} from "three";
import type { ThornsPose, ThornsShape } from "../models/model.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { ONE_PASS } from "./stage.ts";
import { thornLeafTexture } from "./thornking-painter.ts";

/**
 * The spines and the leaves of the Thorn King (`models/thornking.ts`): two parts of his figure, each in one draw call.
 * - "spines": about 1,500 spines on a dome. They lie flat to his tail, or they stand up: all at once, or in a wave that goes
 *   over his back. As a ball, they stand all around it, and they roll with it. The larger spines at his forehead are his
 *   crown.
 * - "heap": the leaves that lie over him. When he breaks out, they fly away to all sides.
 *
 * The graphics chip does all the work: each spine and each leaf is an instance with a fixed seat, and the pose of the figure
 * changes only a few numbers (`ThornsPose`). All lengths are in units of the figure: his head is at -y.
 */

/** The half of his dome: to the side, along his body, and its height. The heap over him is a little larger. */
export const DOME = { x: 41, y: 49, z: 27 } as const;
/** The radius of his ball, and the height of its middle. */
export const THORN_BALL = { radius: 21, middle: 15 } as const;
const HEAP = { x: 63, y: 70, z: 41 } as const;

const COUNT = { spines: 1500, crown: 15, leaves: 520 } as const;

/** The waves outside of his body: no wave. */
const NO_WAVE = 9;

/** An even set of directions on a ball: each next one is a golden angle further. `from`: the lowest height. */
function seatsOnBall(count: number, from: number): [number, number, number][] {
  const golden = Math.PI * (3 - Math.sqrt(5));
  return Array.from({ length: count }, (_, index) => {
    const z = 1 - ((index + 0.5) / count) * (1 - from);
    const flat = Math.sqrt(Math.max(1 - z * z, 0));
    return [Math.cos(index * golden) * flat, Math.sin(index * golden) * flat, z];
  });
}

/** The geometry of all instances: the shape of one of them, and the attributes of each one. */
function instanced(
  base: BufferGeometry,
  count: number,
  attributes: Record<string, { size: number; values: number[] }>,
): InstancedBufferGeometry {
  const geometry = new InstancedBufferGeometry();
  geometry.setIndex(base.index);
  geometry.setAttribute("position", base.getAttribute("position"));
  geometry.setAttribute("uv", base.getAttribute("uv"));
  for (const [name, { size, values }] of Object.entries(attributes))
    geometry.setAttribute(name, new InstancedBufferAttribute(new Float32Array(values), size));
  geometry.instanceCount = count;
  return geometry;
}

/** One spine: a cone along y from 0 to 1, with a bulge in its middle. The shader gives it its length and its width. */
function spineBase(): BufferGeometry {
  const cone = new CylinderGeometry(0, 1, 1, 5, 3, true);
  cone.translate(0, 0.5, 0);
  return cone;
}

function spinesGeometry(): InstancedBufferGeometry {
  const random = cosmeticRandom(9107);
  const seats: number[] = [];
  const balls: number[] = [];
  const traits: number[] = [];
  const onBall = seatsOnBall(COUNT.spines, -1);
  seatsOnBall(COUNT.spines, -0.06).forEach((seat, index) => {
    seats.push(...seat);
    // On the ball, a spine has any seat: his skin pulls over his face.
    const ball = onBall[(index * 7 + 3) % COUNT.spines] ?? seat;
    balls.push(...ball);
    // Its length, two turns of its own, and 0: no spine of the crown.
    const broken = random() < 0.04 ? 0.5 : 1;
    traits.push((0.78 + 0.4 * random()) * broken, random() * 2 - 1, random() * 2 - 1, 0);
  });
  // His crown: long spines in a bow over his forehead, from ear to ear. The middle ones are the longest. Two are broken.
  for (let index = 0; index < COUNT.crown; index++) {
    const part = index / (COUNT.crown - 1) - 0.5;
    const angle = part * 3.3;
    seats.push(Math.sin(angle) * 0.44, -0.46 + 0.1 * Math.cos(angle), 1.12);
    balls.push(Math.sin(angle) * 0.7, -0.4, 0.6);
    const long = (1 - Math.abs(part) * 0.7) * (index % 2 === 0 ? 1 : 0.76);
    const broken = index === 3 || index === 10;
    traits.push(broken ? long * 0.45 : long, angle, random() * 2 - 1, 1);
  }
  return instanced(spineBase(), COUNT.spines + COUNT.crown, {
    seat: { size: 3, values: seats },
    ballSeat: { size: 3, values: balls },
    trait: { size: 4, values: traits },
  });
}

function heapGeometry(): InstancedBufferGeometry {
  const random = cosmeticRandom(9133);
  const seats: number[] = [];
  const traits: number[] = [];
  const tones: number[] = [];
  for (const seat of seatsOnBall(COUNT.leaves, -0.04)) {
    seats.push(...seat);
    traits.push(
      0.75 + 0.55 * random(),
      random() * Math.PI * 2,
      random() * 2 - 1,
      Math.floor(random() * 4),
    );
    tones.push(random(), 0.72 + 0.4 * random());
  }
  return instanced(new PlaneGeometry(1, 1), COUNT.leaves, {
    seat: { size: 3, values: seats },
    trait: { size: 4, values: traits },
    tone: { size: 2, values: tones },
  });
}

const SPINES_VERTEX = /* glsl */ `
  attribute vec3 seat;
  attribute vec3 ballSeat;
  attribute vec4 trait;
  uniform float time;
  uniform float quills;
  uniform float curl;
  uniform float roll;
  uniform float shiver;
  uniform float dug;
  uniform float cover;
  uniform vec4 waves;
  varying float vAlong;
  varying float vUp;
  varying float vLight;
  varying float vCrown;
  varying float vTone;

  float waveAt(vec2 place, float at, float turn) {
    // His head is at -y, his left side at +x.
    float over = dot(place, vec2(sin(turn), -cos(turn))) - at;
    float part = clamp(1.0 - abs(over) / 0.44, 0.0, 1.0);
    return part * part * (3.0 - 2.0 * part);
  }

  void main() {
    vec3 dome = vec3(${DOME.x.toFixed(1)}, ${DOME.y.toFixed(1)}, ${DOME.z.toFixed(1)});
    // He is wider behind than at his neck.
    vec3 place = seat * dome * vec3(1.0 + 0.1 * seat.y, 1.0, 1.0);
    vec3 normal_ = normalize(seat / dome);
    float crown = trait.w;

    // As a ball: the seat goes around with the roll.
    float c = cos(roll);
    float s = sin(roll);
    vec3 rolled = vec3(ballSeat.x, ballSeat.y * c - ballSeat.z * s, ballSeat.y * s + ballSeat.z * c);
    place = mix(place, rolled * ${THORN_BALL.radius.toFixed(1)} + vec3(0.0, 0.0, ${THORN_BALL.middle.toFixed(1)}), curl);
    normal_ = normalize(mix(normal_, rolled, curl));

    // How far it stands up: all spines, or the crest of a wave.
    float up = max(quills, max(waveAt(seat.xy, waves.x, waves.y), waveAt(seat.xy, waves.z, waves.w)) * (1.0 - curl));
    float shake = shiver * sin(time * 46.0 + trait.y * 9.0 + trait.z * 5.0);
    // The wind in the spines: a slow soft wave, also at rest.
    float breeze = 0.05 * sin(time * 1.7 - place.y * 0.09 + place.x * 0.05);
    up = clamp(up + breeze * (1.0 - up) + 0.16 * shake, 0.0, 1.0);

    // Flat: to his tail, along his skin, a little to the outside.
    vec3 back = vec3(0.42 * seat.x + 0.2 * trait.y, 1.0, 0.0);
    vec3 flat_ = normalize(back - normal_ * dot(back, normal_) + normal_ * 0.2);
    vec3 stand = normalize(normal_ + vec3(0.24 * trait.y + 0.05 * shake, 0.24 * trait.z, 0.12));
    vec3 way = normalize(mix(flat_, stand, up));
    float long_ = 15.5 * trait.x * (0.92 + 0.2 * up);
    float wide = 0.85;
    if (crown > 0.5) {
      // The crown stands around his forehead as the rays of a star: to his two sides and up over his back.
      vec3 ray = normalize(vec3(sin(trait.y), 0.8 * cos(trait.y) - 0.12, 0.35 + 0.3 * up));
      way = normalize(mix(ray + vec3(0.03 * shake), stand, curl));
      long_ = 31.0 * trait.x * (1.0 - 0.35 * curl) * (0.94 + 0.1 * up);
      wide = 2.5;
      up = max(up, 0.35);
      // In the hunt, only the crown sticks out of the leaves, as a fin: along his way, and high over them.
      place = mix(place, vec3(seat.x * 20.0, (abs(trait.y) - 0.9) * 20.0, 24.0), dug);
      way = normalize(mix(way, vec3(0.6 * sin(trait.y), 1.0, 0.45), dug));
      // Under the full heap, the leaves hide it.
      long_ *= 1.0 - 0.75 * cover * (1.0 - dug);
    } else {
      long_ *= 1.0 - dug;
      wide *= 1.0 - dug;
    }

    // The cone along its way: the two sides of the cone are any two directions across it.
    vec3 side = normalize(cross(way, abs(way.z) < 0.9 ? vec3(0.0, 0.0, 1.0) : vec3(1.0, 0.0, 0.0)));
    vec3 other = cross(side, way);
    float along = position.y;
    // Thin at its root, thick in its lower half, a sharp tip.
    float thick = wide * (along < 0.34 ? 0.62 + 1.1 * along : (1.0 - along) * 1.5);
    vec3 round_ = side * normalize(position.xz + 0.0001).x + other * normalize(position.xz + 0.0001).y;
    vec3 at = place + way * along * long_ + round_ * thick * step(along, 0.999);
    vec4 seen = modelViewMatrix * vec4(at, 1.0);
    gl_Position = projectionMatrix * seen;

    // The light comes from the top left, as in all painted scenes: on the whole dome, and on each spine.
    vec3 light = normalize(vec3(-0.5, 0.62, 0.6));
    vec3 bodyNormal = normalize(mat3(modelViewMatrix) * normal_);
    vec3 ownNormal = normalize(mat3(modelViewMatrix) * round_);
    vLight = 0.58 + 0.36 * dot(bodyNormal, light) + 0.22 * dot(ownNormal, light);
    vAlong = along;
    vUp = up;
    vCrown = crown;
    vTone = trait.z;
  }
`;

const SPINES_FRAGMENT = /* glsl */ `
  uniform vec3 root;
  uniform vec3 band;
  uniform vec3 dark;
  uniform vec3 tip;
  uniform vec3 alarm;
  uniform vec3 ember;
  uniform float glow;
  uniform float dug;
  uniform float flash;
  varying float vAlong;
  varying float vUp;
  varying float vLight;
  varying float vCrown;
  varying float vTone;
  void main() {
    // The bands of a spine: dark at its root, dull brown, a dark ring, a paler tip.
    vec3 color = mix(root, band, smoothstep(0.12, 0.42, vAlong));
    color = mix(color, dark, smoothstep(0.5, 0.62, vAlong) * (1.0 - smoothstep(0.74, 0.84, vAlong)));
    color = mix(color, tip, smoothstep(0.76, 0.92, vAlong));
    color *= 1.0 + 0.16 * vTone;
    // A spine that stands up warns: its upper half is red.
    float raised = smoothstep(0.3, 0.75, vUp) * (1.0 - vCrown);
    color = mix(color, alarm, raised * smoothstep(0.25, 0.8, vAlong) * 0.92);
    color *= mix(1.0, 0.62, raised * (1.0 - smoothstep(0.1, 0.5, vAlong)));
    // The shade is cooler, as on all figures.
    float light = clamp(vLight, 0.16, 1.15);
    color *= mix(vec3(0.72, 0.78, 1.12), vec3(1.0), smoothstep(0.2, 0.75, light)) * light;
    // The crown: old and dark. In his last rage it glows as an ember.
    if (vCrown > 0.5) {
      vec3 horn = mix(vec3(0.03, 0.018, 0.014), vec3(0.3, 0.2, 0.11), smoothstep(0.35, 1.0, vAlong)) * (0.35 + light);
      color = mix(horn, ember, max(glow, 0.8 * dug) * (0.25 + 0.75 * vAlong));
    }
    gl_FragColor = vec4(color + vec3(flash * 0.6), 1.0);
    #include <colorspace_fragment>
  }
`;

const HEAP_VERTEX = /* glsl */ `
  attribute vec3 seat;
  attribute vec4 trait;
  attribute vec2 tone;
  uniform float time;
  uniform float cover;
  uniform float dug;
  uniform float shiver;
  varying vec2 vUv;
  varying vec2 vTone;
  varying float vLight;
  void main() {
    vec3 heap = mix(vec3(${HEAP.x.toFixed(1)}, ${HEAP.y.toFixed(1)}, ${HEAP.z.toFixed(1)}), vec3(33.0, 36.0, 15.0), dug);
    vec3 place = seat * heap;
    // The rim is ragged: a heap has no clean edge.
    place.xy *= 1.0 + 0.14 * trait.z * (1.0 - seat.z);
    // Away with them: each leaf flies out in its own time, turns over and gets small.
    float gone = 1.0 - cover;
    vec2 out_ = normalize(seat.xy + 0.001 + 0.2 * trait.z);
    float fly = gone * (0.7 + 0.5 * trait.x);
    place.xy += out_ * fly * 135.0;
    place.z += 60.0 * sin(3.14159 * min(gone, 1.0)) * trait.x;
    float shake = shiver * sin(time * 39.0 + trait.y * 7.0);
    float turn = trait.y + 0.1 * sin(time * 1.3 + trait.y * 3.0) + 0.3 * shake + fly * 5.0 * trait.z;
    float size = 19.0 * trait.x * (1.0 - smoothstep(0.65, 1.0, gone)) * mix(1.0, 0.74, dug);
    // The leaf lies on the heap: its plane follows the dome.
    vec3 normal_ = normalize(mix(vec3(0.0, 0.0, 1.0), seat, 0.62) + 0.22 * vec3(cos(trait.y), sin(trait.y), 0.0));
    vec3 side = normalize(cross(vec3(0.0, 1.0, 0.0), normal_));
    vec3 other = cross(normal_, side);
    vec2 flat_ = position.xy * size;
    vec2 turned = vec2(flat_.x * cos(turn) - flat_.y * sin(turn), flat_.x * sin(turn) + flat_.y * cos(turn));
    float bent = 0.012 * dot(flat_, flat_) * sign(trait.z);
    vec3 at = place + side * turned.x + other * turned.y + normal_ * (bent + 1.5 * trait.z + 1.2 * shake);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(at, 1.0);
    vec3 light = normalize(vec3(-0.5, 0.62, 0.6));
    vLight = 0.5 + 0.55 * dot(normalize(mat3(modelViewMatrix) * normal_), light);
    vUv = vec2((uv.x + mod(trait.w, 2.0)) * 0.5, (uv.y + floor(trait.w * 0.5)) * 0.5);
    vTone = tone;
  }
`;

const HEAP_FRAGMENT = /* glsl */ `
  uniform sampler2D map;
  uniform float flash;
  varying vec2 vUv;
  varying vec2 vTone;
  varying float vLight;
  void main() {
    vec4 leaf = texture2D(map, vUv);
    if (leaf.a < 0.5) discard;
    // Its tone: from old brown to dull rust.
    vec3 color = leaf.rgb * mix(vec3(0.72, 0.66, 0.62), vec3(0.9, 0.8, 0.68), vTone.x) * vTone.y;
    float light = clamp(vLight, 0.2, 1.05);
    color *= mix(vec3(0.7, 0.78, 1.1), vec3(1.0), smoothstep(0.2, 0.7, light)) * light;
    gl_FragColor = vec4(color + vec3(flash * 0.25), 1.0);
    #include <colorspace_fragment>
  }
`;

const geometries = new Map<ThornsShape["part"], InstancedBufferGeometry>();

/** The geometry of a part: all figures share it. */
export function thornsGeometry(part: ThornsShape["part"]): InstancedBufferGeometry {
  let geometry = geometries.get(part);
  if (geometry === undefined) {
    geometry = part === "spines" ? spinesGeometry() : heapGeometry();
    // Its shape is only one spine or one leaf: three.js cannot know how large all of them are together.
    const reach = new Vector3(DOME.x, DOME.y, DOME.z);
    geometry.boundingBox = new Box3(reach.clone().negate(), reach);
    geometry.boundingSphere = new Sphere(new Vector3(), 240);
    geometries.set(part, geometry);
  }
  return geometry;
}

/** The material of a part for one figure, and how it shows a pose. */
export type ThornsLook = {
  material: ShaderMaterial;
  show: (pose: ThornsPose, flash: number) => void;
};

export function createThornsLook(part: ThornsShape["part"]): ThornsLook {
  const uniforms = {
    time: { value: 0 },
    quills: { value: 0 },
    curl: { value: 0 },
    roll: { value: 0 },
    shiver: { value: 0 },
    waves: { value: new Vector4(NO_WAVE, 0, NO_WAVE, 0) },
    cover: { value: 0 },
    dug: { value: 0 },
    glow: { value: 0 },
    flash: { value: 0 },
    root: { value: new Color("#2a1e18") },
    band: { value: new Color("#8a6d4c") },
    dark: { value: new Color("#33241b") },
    tip: { value: new Color("#b3966c") },
    alarm: { value: new Color("#c23a26") },
    ember: { value: new Color("#c8361c").multiplyScalar(1.7) },
    ...(part === "heap" ? { map: { value: thornLeafTexture() } } : {}),
  };
  const material = new ShaderMaterial({
    vertexShader: part === "spines" ? SPINES_VERTEX : HEAP_VERTEX,
    fragmentShader: part === "spines" ? SPINES_FRAGMENT : HEAP_FRAGMENT,
    uniforms,
    side: DoubleSide,
    ...ONE_PASS,
  });
  return {
    material,
    show(pose, flash) {
      const [first, second] = pose.waves;
      uniforms.time.value = pose.time;
      uniforms.quills.value = pose.quills;
      uniforms.curl.value = pose.curl;
      uniforms.roll.value = pose.roll;
      uniforms.shiver.value = pose.shiver;
      uniforms.waves.value.set(
        first?.at ?? NO_WAVE,
        first?.turn ?? 0,
        second?.at ?? NO_WAVE,
        second?.turn ?? 0,
      );
      uniforms.cover.value = pose.cover;
      uniforms.dug.value = pose.dug;
      uniforms.glow.value = pose.glow;
      uniforms.flash.value = flash;
    },
  };
}
