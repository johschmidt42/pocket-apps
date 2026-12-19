import { type Texture, Vector2 } from "three";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";

/** How strong the glow is, how wide it is, and how bright a color must be to glow: only colors over white (1) glow. */
const STRENGTH = 0.55;
const RADIUS = 0.5;
const THRESHOLD = 1;

/**
 * The radius of the blur on each of the five levels, in pixels of the picture of the level. three.js has 6, 10, 14, 18
 * and 22, on pictures of the double size: on the screen, the glow is as wide as with them.
 */
export const BLUR_RADII = [3, 5, 7, 9, 11];

/**
 * Takes the bright colors of the picture into a picture with a quarter of the width and the height. One pixel there
 * stands for 4 × 4 pixels. Each of the four reads lies between four pixels and gives their mean: thus all 16 pixels
 * count, and a small spark does not flicker when it moves. `pixel` is the size of one pixel of the picture.
 */
export const BRIGHT_FRAGMENT = `
  uniform sampler2D tDiffuse;
  uniform float luminosityThreshold;
  uniform float smoothWidth;
  uniform vec2 pixel;
  varying vec2 vUv;
  vec3 brightAt(vec2 at) {
    vec3 color = texture2D(tDiffuse, at).rgb;
    return color * smoothstep(luminosityThreshold, luminosityThreshold + smoothWidth, luminance(color));
  }
  void main() {
    vec2 other = vec2(pixel.x, -pixel.y);
    vec3 sum = brightAt(vUv + pixel) + brightAt(vUv - pixel) + brightAt(vUv + other) + brightAt(vUv - other);
    gl_FragColor = vec4(sum * 0.25, 1.0);
  }
`;

/**
 * The weights of a soft blur (a Gauss curve) with this radius, as the shader of `UnrealBloomPass` wants them: the weight
 * of the pixel itself, and pairs of its neighbors. One read between two neighbors gives both of them: `offsets` are the
 * places of these reads, `weights` are their weights.
 */
export function blurKernel(radius: number): {
  center: number;
  offsets: number[];
  weights: number[];
} {
  const sigma = radius / 3;
  const weight = (distance: number) =>
    distance < radius
      ? Math.exp((-0.5 * distance ** 2) / sigma ** 2) / (sigma * Math.sqrt(2 * Math.PI))
      : 0;
  const offsets: number[] = [];
  const weights: number[] = [];
  for (let near = 1; near < radius; near += 2) {
    const far = near + 1;
    const sum = weight(near) + weight(far);
    offsets.push((near * weight(near) + far * weight(far)) / sum);
    weights.push(sum);
  }
  return { center: weight(0), offsets, weights };
}

/**
 * The glow around all that is brighter than white. It looks like the `UnrealBloomPass` of three.js, but it works on
 * pictures with half the width and the height, and with half the radius. On a sharp screen, the pass of three.js took
 * half the time of the graphics chip for a frame (measured 2026-12-19 on an M3 Pro: about 1.0 of 2.05 ms). This one
 * takes about 0.25 ms, and fewer than 0.2 % of the pixels of a picture change by more than 2 of 255 steps.
 *
 * With `addsItself` false, the pass does not add the glow to the picture: the last pass reads `light` and adds it
 * (`output-smoothing.ts`). That saves one more pass that reads and writes the full picture.
 */
export class GlowPass extends UnrealBloomPass {
  /** The size of one pixel, as a part of the width and of the height of the picture. */
  private readonly pixel = new Vector2(1, 1);

  constructor(addsItself: boolean) {
    super(new Vector2(1, 1), STRENGTH, RADIUS, THRESHOLD);
    this.materialHighPassFilter.fragmentShader = BRIGHT_FRAGMENT;
    this.materialHighPassFilter.uniforms.pixel = { value: this.pixel };
    BLUR_RADII.forEach((radius, level) => {
      const material = this.separableBlurMaterials[level];
      if (material === undefined) return;
      const { center, offsets, weights } = blurKernel(radius);
      material.defines.KERNEL_PAIRS = offsets.length;
      material.uniforms.centerWeight = { value: center };
      material.uniforms.gaussianOffsets = { value: offsets };
      material.uniforms.gaussianWeights = { value: weights };
    });
    // three.js draws nothing with a hidden material: then the full picture is not read and written again.
    this.blendMaterial.visible = addsItself;
  }

  /** The finished glow: a small picture that adds light to the full one. */
  get light(): Texture | null {
    return this.renderTargetsHorizontal[0]?.texture ?? null;
  }

  override setSize(width: number, height: number) {
    super.setSize(width / 2, height / 2);
    this.pixel.set(1 / width, 1 / height);
  }
}
