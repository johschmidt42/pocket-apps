import {
  DataTexture,
  MeshToonMaterial,
  NearestFilter,
  RedFormat,
  type ColorRepresentation,
} from "three";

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
 * A material with hard steps of light, as in a cartoon. `soft` gives it more steps (the surface "soft"). With
 * `vertexColors`, the colors of the points of the shape multiply its color (a painted leaf).
 */
export function toonMaterial(
  color: ColorRepresentation,
  options: { soft?: boolean; vertexColors?: boolean } = {},
): MeshToonMaterial {
  return new MeshToonMaterial({
    color,
    gradientMap: options.soft === true ? softLightSteps() : lightSteps(),
    vertexColors: options.vertexColors === true,
  });
}
