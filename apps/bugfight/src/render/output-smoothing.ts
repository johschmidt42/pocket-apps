import { type Texture, Vector2 } from "three";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { FXAAShader } from "three/addons/shaders/FXAAShader.js";

/** The line of `FXAAShader` that reads one pixel of the picture. */
const READ = "return texture( tex2D, uv );";
/** The same line with the light of the glow on top, in sRGB. */
const LIT_READ = "return sRGBTransferOETF( texture( tex2D, uv ) + light );";

/** The start of the function that reads one pixel: the glow and its light at this pixel go in front of it. */
const READ_START = "vec4 Sample(";
/** The line of `main` of `FXAAShader` that gives the color: the shader reads the glow in front of it. */
const MAIN = "gl_FragColor = ApplyFXAA(";

/** The end of `FXAAShader`: it moves the place of the pixel along the edge and reads the picture there. */
const LAST_READ =
  /if \(edge\.isHorizontal\) \{\s*uv\.y \+= edge\.pixelStep \* finalBlend;\s*\} else \{\s*uv\.x \+= edge\.pixelStep \* finalBlend;\s*\}\s*return Sample\( tex2D, uv \);/;

/**
 * The two pixels of the last read, each in sRGB, then mixed. The graphics chip would mix the linear colors between the
 * two pixels, and the smoothed edges of the dark outlines would get lighter than after an `OutputPass`.
 */
const SRGB_MIX = `vec2 neighbour = edge.isHorizontal ? vec2( 0.0, edge.pixelStep ) : vec2( edge.pixelStep, 0.0 );
			return mix( Sample( tex2D, uv ), Sample( tex2D, uv + neighbour ), finalBlend );`;

/**
 * The smoothing of the edges (FXAA) that also converts the colors for the screen: from linear colors to sRGB, as the
 * `OutputPass` of three.js does without tone mapping. FXAA reads each pixel through one function: there, each pixel
 * gets its sRGB color. Thus FXAA works on the same colors as after an `OutputPass`, but the picture goes through one
 * full pass less. On the tablet, each full pass reads and writes about 12 MB (2360 × 1326 pixels, 4 bytes each).
 *
 * It also adds the glow (`glow-pass.ts`): again one full pass less. The glow is soft: the shader reads it one time for each
 * pixel and takes the same light for the neighbors.
 */
export const OUTPUT_SMOOTHING_SHADER = {
  ...FXAAShader,
  name: "OutputSmoothingShader",
  uniforms: { ...FXAAShader.uniforms, glow: { value: null } },
  fragmentShader: FXAAShader.fragmentShader
    .replace(READ_START, `uniform sampler2D glow;\n\t\tvec4 light;\n\n\t\t${READ_START}`)
    .replace(READ, LIT_READ)
    .replace(LAST_READ, SRGB_MIX)
    .replace(MAIN, `light = vec4( texture( glow, vUv ).rgb, 0.0 );\n\t\t\t${MAIN}`),
};

/** The last pass on a sharp screen: the glow, the colors for the screen and the smoothing of the edges in one pass. */
export class OutputSmoothingPass extends ShaderPass {
  /** The size of one pixel, as a part of the width and of the height of the picture. */
  private readonly pixel = new Vector2(1, 1);

  constructor() {
    super(OUTPUT_SMOOTHING_SHADER);
    this.uniforms.resolution = { value: this.pixel };
  }

  /** Sets the glow that the pass adds (`GlowPass.light`). Null adds no light: three.js then gives a black picture. */
  setGlow(light: Texture | null) {
    this.uniforms.glow = { value: light };
  }

  override setSize(width: number, height: number) {
    this.pixel.set(1 / width, 1 / height);
  }
}
