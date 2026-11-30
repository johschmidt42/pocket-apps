import {
  DynamicDrawUsage,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  PlaneGeometry,
  Vector3,
  ShaderMaterial,
} from "three";
import type { Fluff } from "../sim/state.ts";
import { LAYER } from "./stage.ts";

/** The picture of the seeds of the "Pusteblume": one small parachute of hairs on a seed per seed of the sim. */
export type FluffView = {
  object: InstancedMesh;
  /** `alpha` says how far the time is between the last tick (0) and the next one (1). */
  update: (fluffs: Fluff[], alpha: number, seconds: number) => void;
  dispose: () => void;
};

/** The picture shows at most this number of seeds. A full clock has 30, and a few puffs fly at the same time. */
const MOST_FLUFFS = 200;
/** The half size of the square of one seed, in field units. */
const SIZE = 14;

const VERTEX = `
  attribute vec2 fluff;
  varying vec2 vPlace;
  varying vec2 vFluff;
  void main() {
    vPlace = position.xy;
    vFluff = fluff;
    gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
  }
`;

// Each seed is a square, turned so that +y points along its flight. The shader paints, from the front to the back:
// a small brown seed, a thin stalk, and at the back a round parachute of fine white hairs that spread from one point.
// The hairs move a little, as in the air. A new seed appears fast, an old one fades.
const FRAGMENT = `
  uniform float time;
  varying vec2 vPlace;
  varying vec2 vFluff;
  void main() {
    float age = vFluff.x;
    float look = vFluff.y;
    vec2 p = vPlace;
    // The seed at the front.
    float seed = 1.0 - smoothstep(0.1, 0.16, length((p - vec2(0.0, 0.62)) * vec2(1.6, 0.8)));
    // The thin stalk from the seed to the parachute.
    float stalk = (1.0 - smoothstep(0.02, 0.05, abs(p.x))) * step(-0.2, p.y) * step(p.y, 0.55);
    // The parachute: hairs that spread from a point behind the stalk, in a half circle.
    vec2 q = p - vec2(0.0, -0.2);
    float r = length(q);
    float a = atan(q.x, -q.y);
    float sway = 0.25 * sin(time * 5.0 + look * 6.28);
    float hairs = smoothstep(0.75, 1.0, cos((a + sway * 0.2) * 22.0)) * step(r, 0.78);
    float fan = step(abs(a), 1.55);
    float tips = (1.0 - smoothstep(0.05, 0.12, abs(r - 0.74))) * fan;
    float haze = (1.0 - smoothstep(0.0, 0.8, r)) * 0.25 * fan;
    float hair = max(max(hairs * fan * step(0.05, r), tips), haze);
    float alpha = max(max(seed, stalk * 0.9), hair * 0.95);
    if (alpha < 0.02) discard;
    vec3 white = vec3(0.98, 0.97, 0.92);
    vec3 brown = vec3(0.42, 0.28, 0.16);
    vec3 color = mix(white, brown, max(seed, stalk * 0.6));
    float fade = smoothstep(0.0, 0.04, age) * (1.0 - smoothstep(0.75, 1.0, age));
    gl_FragColor = vec4(color, alpha * fade);
    #include <colorspace_fragment>
  }
`;

export function createFluffView(): FluffView {
  // A square from -1 to 1. Its size and turn are in the matrix of each seed.
  const geometry = new PlaneGeometry(2, 2);
  const fluffData = new InstancedBufferAttribute(new Float32Array(MOST_FLUFFS * 2), 2);
  fluffData.setUsage(DynamicDrawUsage);
  geometry.setAttribute("fluff", fluffData);
  const uniforms = { time: { value: 0 } };
  const material = new ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    transparent: true,
    depthWrite: false,
    uniforms,
  });
  const object = new InstancedMesh(geometry, material, MOST_FLUFFS);
  object.name = "fluffs";
  object.instanceMatrix.setUsage(DynamicDrawUsage);
  // Over the enemies and their shots, as the stones of the "Kernspucker".
  object.position.z = LAYER.shots + 10;
  object.frustumCulled = false;
  object.count = 0;

  const matrix = new Matrix4();
  const size = new Vector3(SIZE, SIZE, 1);
  let time = 0;
  return {
    object,
    update(fluffs, alpha, seconds) {
      time += seconds;
      uniforms.time.value = time;
      let count = 0;
      for (const fluff of fluffs) {
        if (count >= MOST_FLUFFS) break;
        const index = count;
        count += 1;
        // The square turns to the flight: +y along the speed.
        const angle = Math.atan2(fluff.speedY, fluff.speedX) - Math.PI / 2;
        matrix.makeRotationZ(angle);
        matrix.scale(size);
        matrix.setPosition(
          fluff.prevX + (fluff.x - fluff.prevX) * alpha,
          fluff.prevY + (fluff.y - fluff.prevY) * alpha,
          0,
        );
        object.setMatrixAt(index, matrix);
        fluffData.setXY(index, fluff.age / fluff.life, fluff.look);
      }
      object.count = count;
      object.instanceMatrix.needsUpdate = true;
      fluffData.needsUpdate = true;
    },
    dispose() {
      geometry.dispose();
      material.dispose();
      object.dispose();
    },
  };
}
