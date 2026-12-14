import { BackSide, Color, ShaderMaterial, Vector2, Vector3 } from "three";
import { FIELD } from "../sim/field.ts";
import { SCENE_SCALE } from "./background.ts";
import { CAMERA, DEPTH, FLIGHT } from "./bottle-shapes.ts";
import { HAZE_OF } from "./glsl.ts";

/**
 * The glass of the bottle run: a cartoon look with three steps of light as the figures have, and on top what makes glass:
 * a rim that is bright where the light goes through it, hard glints of the lanterns and of the evening sky, and the dark
 * wine inside. The camera looks down with a perspective (`bottle-shapes.ts`): the glints slide over a bottle while Seven
 * flies by.
 */

const PROJECT = `
  uniform float camera;
  uniform float flight;
  uniform vec2 scene;
  varying float vLift;
  varying vec2 vScene;
  // The place of a point over the table in the picture. Its depth is its height: the camera looks straight down.
  vec4 seen(vec3 place) {
    vec2 at = place.xy * (camera - flight) / (camera - place.z);
    vLift = place.z;
    vScene = at / scene + 0.5;
    float depth = place.z > ${DEPTH.over.toFixed(1)}
      ? ${DEPTH.overZ.toFixed(1)} + (place.z - ${DEPTH.over.toFixed(1)}) * ${DEPTH.overSlope.toFixed(2)}
      : ${DEPTH.foot.toFixed(1)} + place.z * ${DEPTH.slope.toFixed(2)};
    return vec4(at, depth, 1.0);
  }
`;

const VERTEX = `
  ${PROJECT}
  attribute vec3 color;
  attribute float stuff;
  attribute vec2 turn;
  attribute vec2 state;
  varying vec3 vColor;
  varying vec3 vNormal;
  varying vec3 vEye;
  varying float vStuff;
  varying vec2 vTurn;
  varying vec2 vLocal;
  varying vec2 vState;
  void main() {
    vec4 place = instanceMatrix * vec4(position, 1.0);
    vNormal = normalize(mat3(instanceMatrix) * normal);
    vEye = normalize(vec3(0.0, 0.0, camera) - place.xyz);
    vColor = color * (stuff > 0.5 && stuff < 1.5 ? instanceColor : vec3(1.0));
    vStuff = stuff;
    vTurn = turn;
    vLocal = position.xy;
    vState = state;
    gl_Position = projectionMatrix * viewMatrix * seen(place.xyz);
  }
`;

const FRAGMENT = `
  uniform vec3 light;
  uniform vec3 hazeColor;
  uniform float clear;
  uniform float time;
  varying float vLift;
  varying vec2 vScene;
  varying vec3 vColor;
  varying vec3 vNormal;
  varying vec3 vEye;
  varying float vStuff;
  varying vec2 vTurn;
  varying vec2 vLocal;
  varying vec2 vState;
  ${HAZE_OF}

  // The checks of the cloth over a jar: blue and cream.
  vec3 cloth(vec2 at) {
    vec2 check = step(0.5, fract(at / 23.0 + 0.25));
    return mix(vec3(0.82, 0.86, 0.84), vec3(0.11, 0.22, 0.42), 0.5 * (check.x + check.y));
  }

  // The label of a bottle: a frame, a dark round picture and two lines.
  vec3 label(vec3 paper, vec2 at) {
    vec2 p = vec2(at.x / 1.1, (at.y - 80.0) / 42.0);
    float frame = step(0.82, max(abs(p.x), abs(p.y))) * step(max(abs(p.x), abs(p.y)), 0.9);
    float seal = step(length(vec2(p.x * 1.45, p.y - 0.28)), 0.36);
    float lines = step(abs(p.x), 0.55) * (step(abs(p.y + 0.35), 0.05) + step(abs(p.y + 0.58), 0.05));
    return mix(paper, vec3(0.2, 0.1, 0.12), clamp(frame + seal + lines, 0.0, 1.0) * 0.85);
  }

  void main() {
    vec3 n = normalize(vNormal);
    vec3 v = normalize(vEye);
    float facing = clamp(dot(n, v), 0.0, 1.0);
    float sun = dot(n, light);
    float level = sun > 0.62 ? 1.0 : sun > 0.12 ? 0.74 : 0.5;
    bool glass = vStuff > 0.5 && vStuff < 1.5;
    bool foil = vStuff > 1.5 && vStuff < 2.5;
    vec3 base = vColor;
    if (vStuff > 2.5 && vStuff < 3.5) base = cloth(vLocal);
    if (vStuff > 3.5) base = label(vColor, vTurn);
    // The shade is cool, as on the figures.
    vec3 paint = base * level * mix(vec3(0.8, 0.86, 1.2), vec3(1.0), level);
    float alpha = 1.0;
    vec3 mirror = reflect(-v, n);
    float glint = dot(mirror, light);
    if (glass) {
      float rim = pow(1.0 - facing, 3.0);
      // Dark wine stands in the glass. At its edge, the light goes through: there the glass shines in its own color.
      float edge = smoothstep(0.35, 0.95, 1.0 - facing);
      paint = base * (clear > 0.5 ? 1.0 : mix(0.5, 1.75, edge)) * mix(0.82, 1.0, level);
      paint += base * 1.6 * smoothstep(0.3, 0.75, -sun) * edge;
      // A long light of the sky on the side to the moon, with a gap, as on a drawn bottle. It slides as the bottle turns.
      float side = dot(normalize(n.xy + vec2(0.0001)), normalize(light.xy));
      float upright = 1.0 - smoothstep(0.35, 0.6, abs(n.z));
      float gap = smoothstep(0.0, 3.0, abs(vTurn.y - 128.0) - 5.0);
      float streak = smoothstep(0.93, 0.95, side) * upright * gap * smoothstep(14.0, 18.0, vTurn.y);
      paint += vec3(0.62, 0.76, 0.86) * 0.5 * streak * (1.0 - step(0.5, clear));
      // The hard spot of the moon on the shoulder, and a small warm one on the other side: the lanterns.
      paint += vec3(0.95, 0.98, 1.0) * 0.95 * smoothstep(0.955, 0.965, glint);
      paint += vec3(1.0, 0.66, 0.32) * 0.6 * smoothstep(0.965, 0.975, dot(mirror, normalize(vec3(0.75, -0.5, 0.62))));
      // The circle at the height of Seven: a fine bright line around the shoulder. It is what is solid.
      paint += vec3(0.55, 0.72, 0.78) * 0.5 * (1.0 - smoothstep(1.5, 3.5, abs(vLift - ${FLIGHT.toFixed(1)} - 2.0)));
      if (clear > 0.5) {
        alpha = 0.07 + 0.6 * rim + 0.85 * smoothstep(0.955, 0.965, glint) + 0.4 * streak;
        alpha = clamp(alpha, 0.0, 0.92);
      }
    } else if (foil) {
      paint = base * (sun > 0.55 ? 1.0 : sun > 0.0 ? 0.72 : 0.45);
      paint += vec3(1.0, 0.95, 0.75) * 0.75 * smoothstep(0.86, 0.9, glint + 0.05 * sin(vTurn.x * 21.0 + vTurn.y * 0.21));
      // It blinks softly: here a stone does something. It shakes with its foam.
      paint *= 1.0 + 0.22 * sin(time * 5.0) + vState.x * 0.5;
    } else {
      paint += vec3(1.0) * 0.18 * smoothstep(0.93, 0.95, glint);
    }
    // The warm light of a candle from inside and from below.
    // It makes the own color of a thing warmer, and the edge of the glass burns.
    paint += base * vec3(1.5, 0.85, 0.45) * vState.y * 0.7;
    if (glass) paint += vec3(1.0, 0.5, 0.14) * vState.y * 0.55 * smoothstep(0.55, 1.0, 1.0 - facing);
    paint = min(paint, vec3(0.97));
    float haze = hazeOf(vScene) * (1.0 - smoothstep(0.0, 210.0, vLift));
    gl_FragColor = vec4(paint * (1.0 - haze) + hazeColor * haze, alpha);
    #include <colorspace_fragment>
  }
`;

const HULL_VERTEX = `
  ${PROJECT}
  uniform float width;
  void main() {
    vec4 place = instanceMatrix * vec4(position, 1.0);
    vec3 out3 = normalize(mat3(instanceMatrix) * normal);
    vec4 at = seen(place.xyz);
    at.xy += out3.xy * width;
    at.z -= 1.5;
    gl_Position = projectionMatrix * viewMatrix * at;
  }
`;

const HULL_FRAGMENT = `
  uniform vec3 color;
  void main() {
    gl_FragColor = vec4(color, 1.0);
    #include <colorspace_fragment>
  }
`;

function viewUniforms() {
  return {
    camera: { value: CAMERA },
    flight: { value: FLIGHT },
    scene: { value: new Vector2(FIELD.width, FIELD.height).multiplyScalar(SCENE_SCALE) },
  };
}

/** The paint of the things: `clear` for thin glass that shows what is behind it. */
export function bottleMaterial(
  clear: boolean,
  time: { value: number },
  haze: Color,
): ShaderMaterial {
  return new ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    transparent: clear,
    depthWrite: !clear,
    uniforms: {
      ...viewUniforms(),
      light: { value: new Vector3(-0.6, 0.8, 1.15).normalize() },
      hazeColor: { value: haze },
      clear: { value: clear ? 1 : 0 },
      time,
    },
  });
}

/** The dark outline of the things, as wide as the one of the figures. */
export function bottleOutline(): ShaderMaterial {
  return new ShaderMaterial({
    vertexShader: HULL_VERTEX,
    fragmentShader: HULL_FRAGMENT,
    side: BackSide,
    uniforms: { ...viewUniforms(), width: { value: 2.6 }, color: { value: new Color("#1a0d10") } },
  });
}
