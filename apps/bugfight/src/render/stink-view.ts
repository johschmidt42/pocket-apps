import {
  Color,
  DynamicDrawUsage,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  PlaneGeometry,
  ShaderMaterial,
} from "three";
import { STINKBUG } from "../content/enemies.ts";
import type { GameState } from "../sim/state.ts";
import { LAYER } from "./stage.ts";

/** The picture of the stink: one murky cloud per stink cloud of the sim, and one wobbly glob per stink bomb. */
export type StinkView = {
  object: InstancedMesh;
  /** `alpha` says how far the time is between the last tick (0) and the next one (1). */
  update: (state: GameState, alpha: number, seconds: number) => void;
  dispose: () => void;
};

/** The picture shows at most this number of clouds and bombs together. */
const MOST = 96;
/**
 * The square of a cloud is this much larger than the radius of the cloud: the stink lines rise over the cloud. The
 * shader uses the same number.
 */
const ROOM = 1.45;
/** The square of a bomb is this much larger than its radius: room for its wobble and its aura. */
const BOMB_ROOM = 1.9;

const VERTEX = `
  attribute vec4 stink;
  varying vec2 vPlace;
  varying vec4 vStink;
  void main() {
    vPlace = position.xy;
    vStink = stink;
    gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
  }
`;

// A cloud: a lumpy shape that rolls slowly, a murky yellow-green body with dark swirls, a light spot at the top left
// and a dark rim, in hard steps as the figures have. Three wavy stink lines rise over it. A bomb: a small glob of
// the same stink that wobbles, with a faint aura. The colors differ from the pale lime and cyan gas of Seven.
const FRAGMENT = `
  uniform float time;
  uniform vec3 light;
  uniform vec3 body;
  uniform vec3 swirl;
  uniform vec3 rim;
  uniform vec3 glob;
  varying vec2 vPlace;
  varying vec4 vStink;

  // A wavy line that rises over the cloud. It returns how much of the line covers this point.
  float stinkLine(vec2 p, float x, float phase, float look) {
    float rise = fract(time * 0.4 + phase + look);
    float bottom = 0.5 + rise * 0.7;
    float top = bottom + 0.36;
    float wiggle = x + 0.08 * sin(p.y * 14.0 - time * 5.0 + phase * 20.0);
    float near = 1.0 - smoothstep(0.04, 0.065, abs(p.x - wiggle));
    float along = smoothstep(bottom, bottom + 0.06, p.y) * (1.0 - smoothstep(top - 0.06, top, p.y));
    return near * along * sin(rise * 3.1416);
  }

  void main() {
    float angle = atan(vPlace.y, vPlace.x);
    float look = vStink.y;
    if (vStink.z > 0.5) {
      // A stink bomb.
      vec2 p = vPlace * ${BOMB_ROOM.toFixed(2)};
      float edge = 1.0 + 0.1 * sin(angle * 3.0 + time * 13.0 + look * 6.0);
      float far = length(p) / edge;
      float aura = (1.0 - smoothstep(1.0, 1.8, far)) * 0.35;
      if (far > 1.0) {
        if (aura <= 0.0) discard;
        gl_FragColor = vec4(body, aura);
        #include <colorspace_fragment>
        return;
      }
      float lit = length(p - vec2(-0.35, 0.4));
      vec3 color = mix(light, glob, smoothstep(0.3, 0.36, lit));
      float bands = sin(angle * 2.0 + length(p) * 7.0 - time * 6.0);
      color = mix(color, swirl, smoothstep(0.55, 0.75, bands) * 0.6);
      color = mix(color, rim, smoothstep(0.78, 0.86, far));
      gl_FragColor = vec4(color, 1.0);
      #include <colorspace_fragment>
      return;
    }

    // A stink cloud.
    vec2 p = vPlace * ${ROOM.toFixed(2)};
    float age = vStink.x;
    float roll = time * 0.5 + look * 40.0;
    float edge = 0.88 + 0.055 * sin(angle * 5.0 + roll) + 0.035 * sin(angle * 8.0 - roll * 1.4)
      + 0.02 * sin(angle * 13.0 + roll * 2.1);
    float r = length(p);
    float far = r / edge;
    // A new cloud appears fast. An old cloud goes away slowly.
    float fade = smoothstep(0.0, 0.04, age) * (1.0 - smoothstep(0.85, 1.0, age));
    float lines = max(max(stinkLine(p, -0.38, 0.0, look), stinkLine(p, 0.04, 0.37, look)),
      stinkLine(p, 0.42, 0.71, look));
    if (far > 1.0) {
      if (lines <= 0.0) discard;
      gl_FragColor = vec4(rim, 0.85 * lines * fade);
      #include <colorspace_fragment>
      return;
    }
    float inside = 1.0 - smoothstep(0.95, 1.0, far);
    // The cloud is murky: darker to its edge.
    vec3 color = mix(body, rim, smoothstep(0.35, 0.85, far) * 0.45);
    // Thin dark swirls curl slowly in the cloud.
    float spiral = angle * 0.4775 + r * 2.2 - time * 0.18 + look * 3.0;
    float curl = abs(fract(spiral + 0.08 * sin(angle * 3.0 + time)) - 0.5);
    float dark = (1.0 - smoothstep(0.035, 0.07, curl)) * smoothstep(0.12, 0.3, r)
      * (1.0 - smoothstep(0.55, 0.75, far));
    color = mix(color, swirl, dark * 0.8);
    // A small light spot at the top left, in a hard step.
    float lit = length(p - vec2(-0.34, 0.36)) / edge;
    color = mix(light, color, smoothstep(0.17, 0.21, lit));
    float edgeLine = smoothstep(0.8, 0.86, far);
    color = mix(color, rim, edgeLine);
    color = mix(color, rim, lines);
    float alpha = mix(0.46, 0.85, max(edgeLine, lines)) * inside * fade;
    gl_FragColor = vec4(color, alpha);
    #include <colorspace_fragment>
  }
`;

export function createStinkView(): StinkView {
  // A square from -1 to 1. Its scale is the radius of the cloud times `ROOM`.
  const geometry = new PlaneGeometry(2, 2);
  const data = new InstancedBufferAttribute(new Float32Array(MOST * 4), 4);
  data.setUsage(DynamicDrawUsage);
  geometry.setAttribute("stink", data);
  const uniforms = { time: { value: 0 } };
  const material = new ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    transparent: true,
    depthWrite: false,
    uniforms: {
      ...uniforms,
      // A murky yellow green with dark olive and purple-gray swirls, and a dark olive rim.
      light: { value: new Color("#e9eb9a") },
      body: { value: new Color("#a9ab3e") },
      swirl: { value: new Color("#5e4d5c") },
      rim: { value: new Color("#45481c") },
      glob: { value: new Color("#c9d145") },
    },
  });
  const object = new InstancedMesh(geometry, material, MOST);
  object.name = "stink";
  object.instanceMatrix.setUsage(DynamicDrawUsage);
  // In front of the gas of Seven, behind the enemies and the shots: the stink never hides them.
  object.position.z = LAYER.gas + 40;
  object.frustumCulled = false;
  object.count = 0;

  const matrix = new Matrix4();
  let time = 0;
  return {
    object,
    update(state, alpha, seconds) {
      time += seconds;
      uniforms.time.value = time;
      let count = 0;
      const add = (x: number, y: number, scale: number, stink: [number, number, number]) => {
        if (count >= MOST) return;
        matrix.makeScale(scale, scale, 1);
        matrix.setPosition(x, y, 0);
        object.setMatrixAt(count, matrix);
        data.setXYZW(count, stink[0], stink[1], stink[2], 0);
        count += 1;
      };
      // The clouds first: the bombs are on top of them.
      for (const cloud of state.clouds) {
        add(
          cloud.prevX + (cloud.x - cloud.prevX) * alpha,
          cloud.prevY + (cloud.y - cloud.prevY) * alpha,
          cloud.radius * ROOM,
          [cloud.age / cloud.life, cloud.look, 0],
        );
      }
      state.stinkBombs.forEach((bomb, index) => {
        add(
          bomb.prevX + (bomb.x - bomb.prevX) * alpha,
          bomb.prevY + (bomb.y - bomb.prevY) * alpha,
          STINKBUG.bombRadius * BOMB_ROOM,
          [0, index * 0.37, 1],
        );
      });
      object.count = count;
      object.instanceMatrix.needsUpdate = true;
      data.needsUpdate = true;
    },
    dispose() {
      geometry.dispose();
      material.dispose();
      object.dispose();
    },
  };
}
