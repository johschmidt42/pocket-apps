import { Group, PlaneGeometry } from "three";
import { POTATO_BEETLE } from "../content/pests.ts";
import { TICKS_PER_SECOND } from "../sim/field.ts";
import { heightOfTomato, ripenessOf, sizeOfTomato } from "../sim/potatobeetles.ts";
import type { GameState } from "../sim/state.ts";
import { between } from "./between.ts";
import { createInstances, MARK_VERTEX } from "./mark-instances.ts";
import { LAYER } from "./stage.ts";

/**
 * The tomatoes of the potato beetles (`sim/potatobeetles.ts`), over the enemies: a glossy ball with a green star, which turns from
 * green over orange to red, and grows when it flies high. Their marks, shades and stains lie on the floor: `pests-view.ts`.
 */
export type TomatoesView = {
  object: Group;
  update: (state: GameState, alpha: number, seconds: number) => void;
  dispose: () => void;
};

/** The most tomatoes in the air at one time: one for each team. */
const MOST = 12;

/**
 * `look`: how ripe it is (0 to 1); the angle of its spin; 1 while it is dangerous (a smash); how high it is. The light comes from
 * the top left and does not turn with the ball.
 */
const FRAGMENT = /* glsl */ `
  uniform float time;
  varying vec2 vUv;
  varying vec4 vLook;
  vec3 paint(vec3 color) { return pow(color, vec3(2.2)); }
  void main() {
    vec2 at = (vUv - 0.5) * 2.6;
    float edge = length(at);
    float danger = vLook.z;
    // The pink glow of a smash.
    float glow = danger * smoothstep(1.3, 0.85, edge) * (0.55 + 0.2 * sin(time * 30.0));
    if (edge > 1.0) {
      gl_FragColor = vec4(paint(vec3(1.0, 0.42, 0.62)), glow);
      return;
    }
    vec3 normal = vec3(at, sqrt(max(1.0 - edge * edge, 0.0)));
    // The ball rolls around an axis that lies in the picture: the star of leaves moves over it.
    float spin = vLook.y;
    vec3 body = vec3(
      normal.x,
      normal.y * cos(spin) - normal.z * sin(spin),
      normal.y * sin(spin) + normal.z * cos(spin)
    );
    float ripe = vLook.x;
    vec3 green = vec3(0.5, 0.62, 0.22);
    vec3 orange = vec3(0.91, 0.52, 0.16);
    vec3 red = vec3(0.8, 0.16, 0.11);
    vec3 color = ripe < 0.5 ? mix(green, orange, ripe * 2.0) : mix(orange, red, ripe * 2.0 - 1.0);
    // The soft ribs from the stalk to the tip.
    float around = atan(body.y, body.x);
    color *= 0.95 + 0.05 * cos(around * 6.0);
    // The star of the calyx with its stalk.
    float far = acos(clamp(body.z, -1.0, 1.0));
    float ray = 0.3 + 0.52 * pow(abs(cos(around * 2.5)), 2.6);
    float star = smoothstep(ray + 0.06, ray - 0.04, far);
    color = mix(color, color * 0.72, smoothstep(ray + 0.26, ray, far) * (1.0 - star));
    color = mix(color, vec3(0.3, 0.44, 0.16), star);
    color = mix(color, vec3(0.45, 0.36, 0.2), smoothstep(0.13, 0.08, far));
    // The light: soft volume, a warm shade at the bottom right, and a glint.
    float lit = dot(normal, normalize(vec3(-0.55, 0.6, 0.65)));
    color *= 0.52 + 0.58 * smoothstep(-0.35, 0.9, lit);
    color = mix(color, color * vec3(0.72, 0.5, 0.55), smoothstep(0.1, -0.6, lit));
    float glint = smoothstep(0.34, 0.12, length((at - vec2(-0.36, 0.42)) * vec2(1.0, 1.35)));
    color = mix(color, vec3(1.0, 0.96, 0.88), glint * 0.75);
    color = mix(color, vec3(0.16, 0.08, 0.06), smoothstep(0.88, 1.0, edge) * 0.65);
    gl_FragColor = vec4(paint(color), 1.0);
  }
`;

/** The half side of the picture, as a part of the radius: the glow needs the space. */
const SPACE = 1.3;

export function createTomatoesView(): TomatoesView {
  const object = new Group();
  object.name = "tomatoes";
  object.position.z = LAYER.shots - 12;
  const plane = new PlaneGeometry(1, 1);
  const time = { value: 0 };
  const balls = createInstances(plane, MOST, MARK_VERTEX, FRAGMENT, time);
  object.add(balls.mesh);
  return {
    object,
    update(state, alpha, seconds) {
      time.value += seconds;
      balls.clear();
      for (const tomato of state.attacks.potatobeetle.tomatoes) {
        const { x, y } = between(tomato, alpha);
        const high = heightOfTomato(tomato);
        const radius =
          POTATO_BEETLE.tomato.radius * sizeOfTomato(tomato) * (1 + 0.65 * high) * SPACE;
        const fast = tomato.state === "smashed" || tomato.state === "returned";
        const flown = tomato.ticks / TICKS_PER_SECOND;
        // In the rally, it rocks: its green star stays in the picture. A smash spins it.
        const spin = fast ? 0.4 + flown * 22 : 0.45 + 0.75 * Math.sin(flown * 7);
        // In its high set, it already glows a little: the smash comes.
        const danger = tomato.state === "smashed" ? 1 : tomato.state === "set" ? 0.45 : 0;
        // It lifts off the floor to the top left: its shade goes to the bottom right.
        balls.add([x - 6 * high, y + 16 * high, radius * 2, radius * 2], 0, [
          ripenessOf(tomato),
          spin,
          danger,
          high,
        ]);
      }
      balls.done();
      object.visible = balls.mesh.geometry.instanceCount > 0;
    },
    dispose() {
      balls.dispose();
      plane.dispose();
    },
  };
}
