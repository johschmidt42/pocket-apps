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
