/**
 * Parts of the shaders that several views share, as GLSL text.
 */

/**
 * `toLinear(color)`: converts a color of a painted picture (sRGB) to linear light, as three.js expects it. The painted
 * layers, the walkers and the fliers all use it, so that their colors match.
 */
export const TO_LINEAR = `
  vec3 toLinear(vec3 color) {
    vec3 low = color / 12.92;
    vec3 high = pow((color + 0.055) / 1.055, vec3(2.4));
    return mix(low, high, step(0.04045, color));
  }
`;

/**
 * The GLSL function `hazeOf(uv)`: how much the haze and the frame darken the scene at this place of it (0 to 1, `uv` is
 * 0 to 1 over the scene). The haze of `background.ts` uses it, and a tall thing (`tree-perspective.ts`): its foot
 * gets the same haze as the ground around it.
 */
export const HAZE_OF = `
  float hazeOf(vec2 uv) {
    float haze = uv.y > 0.4 ? mix(0.22, 0.3, (uv.y - 0.4) / 0.6) : mix(0.12, 0.22, uv.y / 0.4);
    float frame = 0.72 * clamp((distance(uv, vec2(0.5)) - 0.225) / 0.35, 0.0, 1.0);
    float topLeft = 0.4 * clamp(1.0 - distance(uv, vec2(0.0, 1.0)) / 0.34, 0.0, 1.0);
    float bottomLeft = 0.45 * clamp(1.0 - distance(uv, vec2(0.0)) / 0.4, 0.0, 1.0);
    return 1.0 - (1.0 - haze) * (1.0 - frame) * (1.0 - topLeft) * (1.0 - bottomLeft);
  }
`;
