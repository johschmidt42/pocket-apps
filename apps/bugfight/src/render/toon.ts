import type { Part } from "../models/model.ts";
import {
  Color,
  DataTexture,
  MeshToonMaterial,
  NearestFilter,
  RedFormat,
  type ColorRepresentation,
  type Material,
} from "three";

/** The shine of a part that does not set its own: a little glint, as on the shell of most insects. */
export const DEFAULT_SHINE = 0.3;

/**
 * The glint of a part (`Part.shine`). Without its own value, a small detail with no outline (a spot) and a leaf are
 * matte, and all other parts get the shine of their figure (`ModelSpec.shine`), else `DEFAULT_SHINE`.
 */
export function shineOf(part: Part, figure = DEFAULT_SHINE): number {
  const matte = part.outline === false || part.shape?.kind === "leaf";
  return part.shine ?? (matte ? 0 : figure);
}

/**
 * The light on a surface stays below this value. The glow effect (bloom in `stage.ts`) shines around all that is
 * brighter than white (1), and a glint must not glow.
 */
const BELOW_WHITE = 0.96;

/** The shine of each material that `toonMaterial` made. A batch of figures (`figure-batch.ts`) reads it. */
const shines = new WeakMap<Material, number>();

/** The shine of a material from `toonMaterial`, or `undefined` for another material. */
export function toonShine(material: Material): number | undefined {
  return shines.get(material);
}

let steps: DataTexture | undefined;
let softSteps: DataTexture | undefined;

/**
 * The three steps of light of the cartoon look: shade, middle, light. All toon materials share them.
 * The picture has 4 parts, and the shade has two of them: a surface that looks away from the light is in the shade,
 * one that looks at the light at an angle is in the middle, and the rest is light.
 */
function lightSteps(): DataTexture {
  if (steps === undefined) {
    steps = new DataTexture(new Uint8Array([110, 110, 190, 255]), 4, 1, RedFormat);
    steps.minFilter = NearestFilter;
    steps.magFilter = NearestFilter;
    steps.needsUpdate = true;
  }
  return steps;
}

/**
 * The six steps of light of the surface "soft": a deep shade, three middle steps and two lights. A large figure gets
 * round and heavy with them, and it still looks like a cartoon.
 */
function softLightSteps(): DataTexture {
  if (softSteps === undefined) {
    softSteps = new DataTexture(new Uint8Array([62, 92, 128, 168, 212, 255]), 6, 1, RedFormat);
    softSteps.minFilter = NearestFilter;
    softSteps.magFilter = NearestFilter;
    softSteps.needsUpdate = true;
  }
  return softSteps;
}

/**
 * The color of the shade. A painter does not only darken a color in the shade: the shade gets cooler (more blue and
 * violet), and the light stays warm. A red gets a deep crimson in the shade, not a brown.
 */
const SHADE = new Color(0.78, 0.8, 1.18);

/**
 * The brush texture. The figures are 3D, the backgrounds are painted: the strokes bring the figures closer to the
 * backgrounds. `edge` frays the edge between light and shade, `grain` makes the color a little uneven.
 */
const BRUSH = { edge: 0.45, grain: 0.14 };
/** The size of one stroke in field units: its length and its width. */
const STROKE = { along: 7, across: 1.6 };

/**
 * The shader code of the cartoon look. It changes the toon shader of three.js:
 * - the steps of light get the cool color of the shade;
 * - each light from one direction makes a hard glint (`shine`): a white spot as on a lacquered shell;
 * - the strokes of a brush fray the edge between light and shade and make the color a little uneven.
 *
 * A rim light on the edges was tested and removed: at the size of the game nobody saw it, and on wide, flat parts
 * (the honey of the queen, the paper of the nest) it covered the whole part.
 */
function patch(
  shader: {
    vertexShader: string;
    fragmentShader: string;
    uniforms: Record<string, { value: unknown }>;
  },
  shine: number,
) {
  shader.uniforms.shine = { value: shine };
  shader.uniforms.shadeColor = { value: SHADE };
  shader.vertexShader = shader.vertexShader
    .replace("#include <common>", "#include <common>\nvarying vec3 vBrush;")
    .replace(
      "#include <begin_vertex>",
      /* glsl */ `
#include <begin_vertex>
// The point on the surface in field units, in the frame of the part: the strokes stay on the part when it moves and
// turns. When a parent part grows (the squash and stretch of Seven), the strokes shift a little on the surface.
// In a batch (figure-batch.ts), the frame of the part is in the matrix of its instance.
#ifdef USE_BATCHING
  mat4 brushFrame = modelMatrix * batchingMatrix;
#else
  mat4 brushFrame = modelMatrix;
#endif
vBrush = transformed * vec3( length( brushFrame[ 0 ].xyz ), length( brushFrame[ 1 ].xyz ), length( brushFrame[ 2 ].xyz ) );
`,
    );
  shader.fragmentShader = shader.fragmentShader
    .replace(
      "#include <gradientmap_pars_fragment>",
      /* glsl */ `
uniform float shine;
uniform vec3 shadeColor;
varying vec3 vBrush;
#ifdef USE_GRADIENTMAP
  uniform sampler2D gradientMap;
#endif
float brushHash( vec3 p ) {
  p = fract( p * 0.3183099 + 0.1 );
  p *= 17.0;
  return fract( p.x * p.y * p.z * ( p.x + p.y + p.z ) );
}
float brushNoise( vec3 x ) {
  vec3 i = floor( x );
  vec3 f = fract( x );
  f = f * f * ( 3.0 - 2.0 * f );
  return mix(
    mix( mix( brushHash( i ), brushHash( i + vec3( 1, 0, 0 ) ), f.x ),
         mix( brushHash( i + vec3( 0, 1, 0 ) ), brushHash( i + vec3( 1, 1, 0 ) ), f.x ), f.y ),
    mix( mix( brushHash( i + vec3( 0, 0, 1 ) ), brushHash( i + vec3( 1, 0, 1 ) ), f.x ),
         mix( brushHash( i + vec3( 0, 1, 1 ) ), brushHash( i + vec3( 1, 1, 1 ) ), f.x ), f.y ),
    f.z );
}
// The strokes of the brush: a noise that is long in one direction and narrow in the others, from -0.5 to 0.5.
// The main code sets it once for each point, before the light.
float brush = 0.0;
float brushStrokes( vec3 p ) {
  // The strokes go at a slant, as the hand of a painter does.
  vec3 q = vec3( p.x * 0.8 + p.y * 0.6, p.y * 0.8 - p.x * 0.6, p.z );
  vec3 stretch = vec3( ${String(STROKE.across)}, ${String(STROKE.along)}, ${String(STROKE.across)} );
  return 0.65 * brushNoise( q / stretch ) + 0.35 * brushNoise( q / stretch * 2.3 + 7.1 ) - 0.5;
}
vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
  // The strokes move the edge between light and shade: it gets frayed, as if painted.
  float dotNL = dot( normal, lightDirection ) + brush * ${String(BRUSH.edge)};
  float level = texture2D( gradientMap, vec2( dotNL * 0.5 + 0.5, 0.0 ) ).r;
  // The darker the step, the more of the cool shade color it gets.
  float shade = clamp( ( 1.0 - level ) / 0.6, 0.0, 1.0 );
  return level * mix( vec3( 1.0 ), shadeColor, shade );
}
`,
    )
    .replace(
      "#include <lights_toon_pars_fragment>",
      /* glsl */ `
varying vec3 vViewPosition;
struct ToonMaterial { vec3 diffuseColor; };
void RE_Direct_Toon( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
  vec3 irradiance = getGradientIrradiance( geometryNormal, directLight.direction ) * directLight.color;
  reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
  // The glint: a hard spot where the surface mirrors the light to the eye. More shine gives a bigger spot.
  vec3 halfway = normalize( directLight.direction + geometryViewDir );
  float dotNH = dot( geometryNormal, halfway );
  float edge = 1.0 - 0.006 - 0.03 * shine + brush * 0.006;
  float width = fwidth( dotNH ) * 0.75;
  float glint = smoothstep( edge - width, edge + width, dotNH ) * step( 0.001, shine );
  // A matte stuff also has a weaker glint. From the default shine up, the glint has its full strength.
  float strength = 0.45 * min( 1.0, 0.25 + 2.5 * shine );
  reflectedLight.directSpecular += directLight.color * glint * strength;
}
void RE_IndirectDiffuse_Toon( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
  reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct RE_Direct_Toon
#define RE_IndirectDiffuse RE_IndirectDiffuse_Toon
`,
    )
    .replace(
      "#include <emissivemap_fragment>",
      /* glsl */ `
#include <emissivemap_fragment>
// In a batch, the flash of a hit is the alpha of the color of the instance: the material is opaque. three.js defines
// USE_BATCHING_COLOR only in the vertex shader: thus the batch has its own name for it.
#ifdef BATCH_FLASH
  totalEmissiveRadiance += vec3( vColor.a );
#endif
`,
    )
    .replace(
      "#include <normal_fragment_begin>",
      /* glsl */ `
#include <normal_fragment_begin>
brush = brushStrokes( vBrush );
// The strokes also change the color a little: the paint is not even.
diffuseColor.rgb *= 1.0 + brush * ${String(BRUSH.grain)};
`,
    )
    .replace(
      "vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;",
      // A glint must not glow: only the flash of a hit and real lights do. Thus the light on the surface stays just
      // below white (`BELOW_WHITE`). A color that is too bright gets darker as a whole: it keeps its hue (gold stays
      // gold, cream stays cream). Only the glint goes up to the limit itself, as a white that does not glow.
      /* glsl */ `
vec3 lit = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
lit *= min( 1.0, ${String(BELOW_WHITE)} / max( max( lit.r, lit.g ), max( lit.b, 0.0001 ) ) );
vec3 outgoingLight = min( lit + reflectedLight.directSpecular, vec3( ${String(BELOW_WHITE)} ) ) + totalEmissiveRadiance;
`,
    );
}

/**
 * A material with hard steps of light, as in a cartoon. `soft` gives it more steps (the surface "soft"). With
 * `vertexColors`, the colors of the points of the shape multiply its color (a painted leaf). `shine` is the glint:
 * 0 is matte, 1 is a lacquered shell. `batched` is for a batch of figures (`figure-batch.ts`): the alpha of the color
 * of each instance is its flash.
 */
export function toonMaterial(
  color: ColorRepresentation,
  options: { soft?: boolean; vertexColors?: boolean; shine?: number; batched?: boolean } = {},
): MeshToonMaterial {
  const shine = options.shine ?? DEFAULT_SHINE;
  const material = new MeshToonMaterial({
    color,
    gradientMap: options.soft === true ? softLightSteps() : lightSteps(),
    vertexColors: options.vertexColors === true,
  });
  if (options.batched === true) material.defines = { BATCH_FLASH: "" };
  material.onBeforeCompile = (shader) => {
    patch(shader, shine);
  };
  // All toon materials share one program: `shine` is a uniform, not a part of the code.
  material.customProgramCacheKey = () => "bugfight-toon";
  shines.set(material, shine);
  return material;
}

/** True for a material of the surface "soft" from `toonMaterial`: it has six steps of light. */
export function isSoftToon(material: MeshToonMaterial): boolean {
  return softSteps !== undefined && material.gradientMap === softSteps;
}
