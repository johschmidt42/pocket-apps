// The shaders of the marks of the Count (`count-marks-view.ts`). All positions are in field units.

/** A part of a picture with several ones side by side. `vLook`: the number of the part, its light, unused, its alpha. */
export const COUNT_STONE_FRAGMENT = (states: number) => /* glsl */ `
  uniform sampler2D map;
  varying vec2 vUv;
  varying vec4 vLook;
  void main() {
    vec4 color = texture2D(map, vec2((vUv.x + vLook.x) / ${states.toFixed(1)}, vUv.y));
    if (color.a < 0.01) discard;
    color.rgb *= vLook.y;
    color.a *= vLook.w;
    gl_FragColor = color;
    #include <colorspace_fragment>
  }
`;

/**
 * A soft bat: the shadow of the Count on the floor, or a bat of the flight at his death. `vLook`: his open wings (0),
 * his closed cape (1) or a small bat (2), how clear its edge is (pink; grey for a small bat, which does no harm), its light (0 is a shadow), its alpha.
 */
export const COUNT_SHADE_FRAGMENT = /* glsl */ `
  uniform sampler2D map;
  varying vec2 vUv;
  varying vec4 vLook;
  void main() {
    float body = texture2D(map, vec2((vUv.x + vLook.x) / 3.0, vUv.y)).a;
    float edge = smoothstep(0.02, 0.35, body) * (1.0 - smoothstep(0.35, 0.9, body));
    vec3 dark = mix(vec3(0.012, 0.006, 0.02), vec3(0.05, 0.032, 0.045), vLook.z);
    vec3 rim = mix(vec3(1.0, 0.1, 0.36), vec3(0.4, 0.33, 0.4), step(1.5, vLook.x));
    vec3 color = mix(dark, rim, edge * vLook.y);
    float alpha = max(body, edge * vLook.y) * vLook.w;
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(color, alpha);
    #include <colorspace_fragment>
  }
`;

/**
 * A ring of sound: three soft waves behind each other. The strip comes from `ringStrip()`, its vertex shader is the one of the
 * Diva. `turn` (`vKind`): how clear the ring is. `look`: the angles and the half widths of its two gaps. It does no harm: it
 * is pale lilac, not pink. Its ends beside a gap fade and curl in.
 */
export const COUNT_RING_FRAGMENT = /* glsl */ `
  uniform float time;
  varying vec2 vAt;
  varying vec4 vLook;
  varying float vRadius;
  varying float vKind;
  float offFrom(float middle) {
    float off = vAt.x - middle;
    return abs(atan(sin(off), cos(off)));
  }
  void main() {
    float way = 1000.0;
    if (vLook.y > 0.0) way = min(way, (offFrom(vLook.x) - vLook.y) * vRadius);
    if (vLook.w > 0.0) way = min(way, (offFrom(vLook.z) - vLook.w) * vRadius);
    float solid = smoothstep(-4.0, 34.0, way);
    // The waves tremble a little along the ring, as sound in the air.
    float at = vAt.y + 0.07 * sin(vAt.x * 14.0 - time * 9.0);
    float front = exp(-pow((at - 0.66) * 7.0, 2.0));
    float second = exp(-pow((at - 0.1) * 8.0, 2.0));
    float third = exp(-pow((at + 0.42) * 9.0, 2.0));
    float veil = smoothstep(-1.0, 0.6, at) * (1.0 - smoothstep(0.6, 0.9, at));
    float alpha = (front * 0.82 + second * 0.46 + third * 0.24 + veil * 0.1) * solid * vKind;
    if (alpha < 0.01) discard;
    vec3 color = mix(vec3(0.42, 0.3, 0.62), vec3(0.86, 0.78, 0.98), front);
    gl_FragColor = vec4(color, alpha);
    #include <colorspace_fragment>
  }
`;

/**
 * The signs on the floor. `vLook.x` is the kind:
 * - 0: the echo of Seven, or the mark of the dust (`vLook.z` 1: orange). A ring closes in on it (`vLook.y` from 0 to 1).
 * - 1: a lane of the colony (`vLook.y`: how near the bats are). Small bats run along it.
 * - 2: the dust of a moth: a warm cloud that turns (`vLook.y`: a number of its own).
 * `vLook.w` is the alpha.
 */
export const COUNT_SIGN_FRAGMENT = /* glsl */ `
  uniform float time;
  uniform sampler2D map;
  varying vec2 vUv;
  varying vec4 vLook;
  varying vec2 vSize;
  void main() {
    vec2 at = (vUv - 0.5) * 2.0;
    vec3 pink = vec3(1.0, 0.1, 0.36);
    vec3 color = pink;
    float alpha = 0.0;
    if (vLook.x < 0.5) {
      float far = length(at);
      float angle = atan(at.y, at.x);
      color = mix(pink, vec3(1.0, 0.5, 0.16), vLook.z);
      float near = 0.42 + 0.5 * (1.0 - vLook.y);
      float closing = exp(-pow((far - near) * 17.0, 2.0)) * (0.35 + 0.65 * smoothstep(0.1, 0.5, abs(fract(angle * 0.955 + time * 0.5) - 0.5) * 2.0));
      float rim = exp(-pow((far - 0.42) * 22.0, 2.0));
      float ground = (1.0 - smoothstep(0.1, 0.44, far)) * (0.16 + 0.26 * vLook.y);
      // Echoes run out of the middle.
      float echo = exp(-pow((far - fract(time * 2.4) * 0.42) * 26.0, 2.0)) * 0.4;
      alpha = max(max(closing, rim * 0.75), max(ground, echo));
      color = mix(color, vec3(1.0, 0.82, 0.86), closing * vLook.y * 0.6);
    } else if (vLook.x < 1.5) {
      float across = abs(at.y);
      float inside = 1.0 - smoothstep(0.72, 1.0, across);
      float rim = exp(-pow((across - 0.84) * 13.0, 2.0));
      // Shadows of bats fly along the lane, in two rows. Their heads point ahead.
      float row = floor(vUv.y * 2.0);
      float along = vUv.x * vSize.x / (vSize.y * 0.5) - time * 3.2 + (row > 0.5 ? 0.5 : 0.0);
      vec2 local = vec2(fract(vUv.y * 2.0) - 0.5, fract(along) - 0.5) * vec2(1.2, 2.1);
      local.x *= 1.0 + 0.3 * sin(time * 26.0 + floor(along) * 2.1);
      vec2 clipped_ = step(abs(local), vec2(0.5));
      float bats = texture2D(map, vec2((clamp(local.x + 0.5, 0.0, 1.0) + 2.0) / 3.0, clamp(local.y + 0.5, 0.0, 1.0))).a;
      bats = smoothstep(0.35, 0.7, bats) * clipped_.x * clipped_.y;
      alpha = inside * (0.07 + 0.1 * vLook.y) + rim * (0.2 + 0.3 * vLook.y) + bats * inside * (0.22 + 0.42 * vLook.y);
      alpha *= smoothstep(0.0, 0.05, vUv.x) * (1.0 - smoothstep(0.95, 1.0, vUv.x));
      color = mix(pink * 0.8, vec3(1.0, 0.45, 0.6), rim);
    } else {
      float far = length(at);
      float angle = atan(at.y, at.x) + time * 0.35 + vLook.y;
      float lobes = 0.86 + 0.05 * sin(angle * 5.0) + 0.05 * sin(angle * 9.0 - time * 0.9);
      float cloud = 1.0 - smoothstep(lobes - 0.62, lobes, far);
      float swirl = 0.5 + 0.5 * sin(angle * 2.0 + far * 7.0 - time * 1.4);
      vec2 grid = floor((at + 0.04 * vec2(sin(time), cos(time * 0.8))) * 17.0);
      float seed = fract(sin(dot(grid, vec2(12.9898, 78.233))) * 43758.5453);
      vec2 dot_ = fract((at + 0.04 * vec2(sin(time), cos(time * 0.8))) * 17.0) - 0.5;
      float scale_ = step(0.76, seed) * (1.0 - smoothstep(0.12, 0.3, length(dot_)));
      color = mix(vec3(0.42, 0.16, 0.07), vec3(0.72, 0.36, 0.18), swirl);
      color = mix(color, vec3(0.98, 0.72, 0.5), scale_ * (0.5 + 0.5 * sin(time * 3.0 + seed * 40.0)));
      alpha = cloud * (0.44 + 0.2 * swirl + 0.3 * scale_);
    }
    alpha *= vLook.w;
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(color, min(alpha, 1.0));
    #include <colorspace_fragment>
  }
`;

/**
 * The way of a swoop or of a lunge. `uv.x`: along it, `uv.y`: across. `way`: how far the warning is (0 to 1), how sure it is
 * (1: fixed), how clear it is.
 */
export const COUNT_WAY_FRAGMENT = /* glsl */ `
  uniform float time;
  uniform vec3 way;
  varying vec2 vUv;
  void main() {
    float across = abs(vUv.y - 0.5) * 2.0;
    float body = 1.0 - smoothstep(0.35, 1.0, across);
    float reach = 1.0 - smoothstep(way.x - 0.08, way.x, vUv.x);
    float claws = exp(-pow((abs(across - 0.0)) * 7.0, 2.0)) + exp(-pow((across - 0.46) * 9.0, 2.0));
    float run = 0.6 + 0.4 * sin(vUv.x * 44.0 - time * 17.0);
    float alpha = (body * (0.15 + 0.12 * way.y) + claws * run * (0.26 + 0.34 * way.y)) * reach * way.z;
    alpha *= smoothstep(0.0, 0.08, vUv.x) * (1.0 - smoothstep(0.9, 1.0, vUv.x));
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(mix(vec3(1.0, 0.1, 0.36), vec3(1.0, 0.62, 0.72), claws * way.y * 0.6), alpha);
    #include <colorspace_fragment>
  }
`;
