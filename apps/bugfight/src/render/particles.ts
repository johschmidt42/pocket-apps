import {
  Color,
  DynamicDrawUsage,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  PlaneGeometry,
  ShaderMaterial,
} from "three";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { LAYER } from "./stage.ts";

/**
 * The form of a particle. The particles are painted, as the backgrounds are:
 * - "spark": a stroke of light, long in the direction of its flight, with a thick head and a thin tail;
 * - "chip": a solid piece with a ragged edge and a dark outline, light on one side, that turns as it flies;
 * - "puff": a soft cloud with a ragged edge that grows while it fades;
 * - "star": a flash with eight spikes that pops up and fades fast (the death of an enemy);
 * - "dot": a soft, round dot (pollen).
 */
export type ParticleLook = "spark" | "chip" | "puff" | "star" | "dot";

/** The number of each look in the shader. */
const LOOK_NUMBERS: Record<ParticleLook, number> = { dot: 0, spark: 1, chip: 2, puff: 3, star: 4 };

/** What one burst of particles looks like. All lengths are in field units, all times in seconds. */
export type Burst = {
  count: number;
  /** Each particle gets one of these colors. A color over white glows. */
  colors: Color[];
  /** The speed of a particle is between these two values. The direction is random. */
  slowest: number;
  fastest: number;
  /** The radius at the start. The particle gets smaller until it is gone. */
  size: number;
  /** The length of the life of a particle. */
  seconds: number;
  /** A fall in field units per second, per second. 0 for a spark, a positive value for a splinter. */
  fall?: number;
  /** The form of the particles. Without it, `particleLookOf()` chooses it. */
  look?: ParticleLook;
};

/**
 * The form of the particles of a burst without its own `look`: what rises is a puff (steam, smoke, stink), what
 * glows in all its colors is a spark, and all else is a chip (splinters, leaves, paper, silk).
 */
export function particleLookOf(burst: Burst): ParticleLook {
  if (burst.look !== undefined) return burst.look;
  if ((burst.fall ?? 0) < 0) return "puff";
  const glows = burst.colors.every((color) => Math.max(color.r, color.g, color.b) > 1);
  return glows ? "spark" : "chip";
}

/**
 * The number of puffs from `time` to `time + seconds`, at this rate per second. The count comes from the time, not
 * from the frames: the same number per second at each frame rate.
 */
export function puffsIn(time: number, seconds: number, perSecond: number): number {
  return Math.floor((time + seconds) * perSecond) - Math.floor(time * perSecond);
}

/** Sparks and splinters. They are cosmetic: the sim does not know them. */
export type Particles = {
  object: InstancedMesh;
  burst: (x: number, y: number, burst: Burst) => void;
  update: (seconds: number) => void;
  /** Removes all particles. For a new game. */
  reset: () => void;
  dispose: () => void;
};

const MOST = 1500;
/** How fast a particle becomes slower. */
const DRAG = 3;
/** A spark gets longer with its speed: at this speed, it is two times as long as wide. */
const SPARK_STRETCH_SPEED = 260;
/** The longest spark, as a multiple of its size. */
const SPARK_LONGEST = 3.5;
/** The fastest turn of a chip, in radians per second. */
const CHIP_SPIN = 9;

type Particle = {
  x: number;
  y: number;
  speedX: number;
  speedY: number;
  fall: number;
  size: number;
  age: number;
  life: number;
  color: Color;
  look: ParticleLook;
  /** The turn of a chip, a puff or a star, in radians. A spark turns to its flight. */
  angle: number;
  spin: number;
  /** A random number from 0 to 1: each chip and each puff gets another ragged edge. */
  seed: number;
};

const VERTEX = `
  attribute float fade;
  attribute float look;
  attribute float seed;
  varying vec2 vPlace;
  varying vec3 vColor;
  varying float vFade;
  varying float vLook;
  varying float vSeed;
  void main() {
    vPlace = position.xy;
    vColor = instanceColor;
    vFade = fade;
    vLook = look;
    vSeed = seed;
    gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
  }
`;

const FRAGMENT = `
  varying vec2 vPlace;
  varying vec3 vColor;
  varying float vFade;
  varying float vLook;
  varying float vSeed;

  // A ragged edge: the radius of the edge at the angle a, different for each seed.
  float ragged(float a, float seed, float amount) {
    return amount * (sin(3.0 * a + seed * 6.283) + 0.5 * sin(5.0 * a + seed * 17.0) + 0.3 * sin(9.0 * a + seed * 31.0));
  }

  void main() {
    vec2 p = vPlace;
    float r = length(p);
    float a = atan(p.y, p.x);
    vec3 color = vColor;
    float alpha;
    int look = int(vLook + 0.5);
    // The light comes from the top left, as on the figures.
    float lit = dot(p, vec2(-0.6, 0.8));
    if (look == 1) {
      // A spark: the head is at +x, the tail at -x. The tail gets thin, and the middle is brighter.
      float head = clamp((p.x + 1.0) * 0.5, 0.0, 1.0);
      float width = mix(0.18, 1.0, head);
      float d = length(vec2(p.x, p.y / width));
      alpha = 1.0 - smoothstep(0.7, 1.0, d);
      color *= 1.0 + 0.3 * (1.0 - smoothstep(0.0, 0.7, abs(p.y) / width));
    } else if (look == 2) {
      // A chip: a solid piece with a ragged edge, two tones of light, and a dark outline.
      float edge = 0.8 + ragged(a, vSeed, 0.09);
      float w = fwidth(r);
      alpha = 1.0 - smoothstep(edge - w, edge + w, r);
      color *= lit + (vSeed - 0.5) * 0.4 > 0.0 ? 1.15 : 0.75;
      float rim = smoothstep(edge - 0.24 - w, edge - 0.24 + w, r);
      color = mix(color, color * 0.22, rim);
    } else if (look == 3) {
      // A puff: a soft cloud with a ragged edge, a little lighter on the side of the light.
      float edge = 0.9 + ragged(a, vSeed, 0.07);
      alpha = (1.0 - smoothstep(edge - 0.45, edge, r)) * 0.9;
      color *= 1.0 + 0.18 * lit;
    } else if (look == 4) {
      // A star: eight spikes of two lengths around a bright middle.
      float spikes = pow(abs(cos(a * 4.0)), 3.0);
      // The spikes take turns: a long one, a short one.
      float longer = cos(a * 4.0) > 0.0 ? 1.0 : 0.62;
      float edge = mix(0.38, longer, spikes);
      alpha = 1.0 - smoothstep(edge - 0.06, edge, r);
      color *= 1.0 + 0.25 * (1.0 - smoothstep(0.0, 0.5, r));
    } else {
      alpha = 1.0 - smoothstep(0.7, 1.0, r);
    }
    if (alpha <= 0.0) discard;
    gl_FragColor = vec4(color, alpha * vFade);
    #include <colorspace_fragment>
  }
`;

/** The size of a particle at this part of its life (0 at the start, 1 at the end), as a part of its first size. */
function sizeAt(look: ParticleLook, progress: number): number {
  switch (look) {
    case "puff":
      // A cloud spreads.
      return 0.7 + 0.7 * progress;
    case "star":
      // A flash pops up at once.
      return 0.55 + 0.65 * Math.min(progress * 4, 1);
    case "spark":
    case "chip":
    case "dot":
      return 0.35 + 0.65 * (1 - progress);
  }
}

export function createParticles(seed: number): Particles {
  const random = cosmeticRandom(seed);
  const geometry = new PlaneGeometry(2, 2);
  const attribute = () => {
    const values = new InstancedBufferAttribute(new Float32Array(MOST), 1);
    values.setUsage(DynamicDrawUsage);
    return values;
  };
  const fade = attribute();
  const looks = attribute();
  const seeds = attribute();
  geometry.setAttribute("fade", fade);
  geometry.setAttribute("look", looks);
  geometry.setAttribute("seed", seeds);
  const material = new ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    transparent: true,
    // The depth test stays on: Seven is nearer to the camera and covers the particles.
    depthWrite: false,
  });
  const object = new InstancedMesh(geometry, material, MOST);
  object.instanceMatrix.setUsage(DynamicDrawUsage);
  object.position.z = LAYER.particles;
  object.frustumCulled = false;
  object.count = 0;
  // The first color creates the list of colors of the mesh. The shader needs it.
  object.setColorAt(0, new Color("#ffffff"));

  let particles: Particle[] = [];
  const matrix = new Matrix4();
  const scale = new Matrix4();

  return {
    object,
    burst(x, y, burst) {
      const look = particleLookOf(burst);
      for (let index = 0; index < burst.count && particles.length < MOST; index++) {
        const angle = random() * 2 * Math.PI;
        const speed = burst.slowest + random() * (burst.fastest - burst.slowest);
        const color = burst.colors[Math.floor(random() * burst.colors.length)];
        if (color === undefined) return;
        particles.push({
          x,
          y,
          speedX: Math.cos(angle) * speed,
          speedY: Math.sin(angle) * speed,
          fall: burst.fall ?? 0,
          size: burst.size * (0.6 + random() * 0.8),
          age: 0,
          life: burst.seconds * (0.7 + random() * 0.6),
          color,
          look,
          angle: random() * 2 * Math.PI,
          spin: look === "chip" ? (random() * 2 - 1) * CHIP_SPIN : 0,
          seed: random(),
        });
      }
    },
    update(seconds) {
      const slower = Math.exp(-DRAG * seconds);
      particles = particles.filter((particle) => {
        particle.age += seconds;
        if (particle.age >= particle.life) return false;
        particle.x += particle.speedX * seconds;
        particle.y += particle.speedY * seconds;
        particle.speedX *= slower;
        particle.speedY = particle.speedY * slower - particle.fall * seconds;
        particle.angle += particle.spin * seconds;
        return true;
      });
      particles.forEach((particle, index) => {
        const progress = particle.age / particle.life;
        const size = particle.size * sizeAt(particle.look, progress);
        if (particle.look === "spark") {
          // A spark points in the direction of its flight and gets long with its speed.
          const speed = Math.hypot(particle.speedX, particle.speedY);
          const length = Math.min(1 + speed / SPARK_STRETCH_SPEED, SPARK_LONGEST);
          matrix.makeRotationZ(Math.atan2(particle.speedY, particle.speedX));
          matrix.multiply(scale.makeScale(size * length, size * 0.6, 1));
        } else {
          matrix.makeRotationZ(particle.angle);
          matrix.multiply(scale.makeScale(size, size, 1));
        }
        matrix.setPosition(particle.x, particle.y, 0);
        object.setMatrixAt(index, matrix);
        object.setColorAt(index, particle.color);
        fade.setX(index, Math.min((1 - progress) * 2.5, 1));
        looks.setX(index, LOOK_NUMBERS[particle.look]);
        seeds.setX(index, particle.seed);
      });
      object.count = particles.length;
      object.instanceMatrix.needsUpdate = true;
      if (object.instanceColor !== null) object.instanceColor.needsUpdate = true;
      fade.needsUpdate = true;
      looks.needsUpdate = true;
      seeds.needsUpdate = true;
    },
    reset() {
      particles = [];
      object.count = 0;
    },
    dispose() {
      geometry.dispose();
      material.dispose();
      object.dispose();
    },
  };
}
