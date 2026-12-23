import { type IUniform, Mesh, type PlaneGeometry, ShaderMaterial } from "three";
import { HAZE_OF, TO_LINEAR } from "./glsl.ts";

/**
 * Several painted layers of the ground as one: the shader reads all the paintings and mixes them for each pixel. The
 * picture is the same, but the graphics chip fills the screen once and not once for each layer. On the iPad, the ground
 * was the limit of the pictures per second (2026-12-19). Nothing can lie between joined layers: see `setBetween` in
 * `background.ts`.
 */

/** One layer of them: the material that draws it alone. The joined layers share its values, so that they move with it. */
export type JoinedPart = { kind: "paint" | "haze"; material: ShaderMaterial };

/** The place of a layer in its painting. With a sway, two waves that run in two directions bend the picture. */
const PLACE = `
  vec2 placeOf(vec2 uv, vec2 scroll) {
    return vec2(uv.x, uv.y * scroll.x + scroll.y);
  }
  vec2 swayOf(vec2 uv, vec2 sway, vec3 wave) {
    vec2 turn = uv * wave.xy;
    return sway * vec2(
      sin(turn.y + 0.35 * turn.x + wave.z) + 0.5 * sin(1.9 * turn.y - 0.8 * turn.x - 1.3 * wave.z),
      sin(turn.x - 0.3 * turn.y - 0.9 * wave.z) + 0.5 * sin(1.7 * turn.x + 0.9 * turn.y + 1.2 * wave.z)
    );
  }
`;

/**
 * The color of a layer, multiplied by its alpha. The picture has its colors multiplied by its alpha (as the canvas
 * keeps them). Thus the soft edge of a shape has no dark line. The shader divides, converts the color and multiplies
 * again.
 */
const PAINT = `
  ${TO_LINEAR}
  vec4 paintOf(vec4 paint, float opacity) {
    float alpha = paint.a * opacity;
    return vec4(toLinear(paint.rgb / max(paint.a, 0.001)) * alpha, alpha);
  }
`;

/** The code and the values of some layers, from far to near. `at` is the number of a layer in the names of its values. */
export function layerCode(parts: readonly JoinedPart[]) {
  const uniforms: Record<string, IUniform> = {};
  const names: string[] = [];
  const steps: string[] = [];
  parts.forEach(({ kind, material }, at) => {
    const types: Record<string, string> =
      kind === "haze"
        ? { dark: "vec3" }
        : { map: "sampler2D", scroll: "vec2", opacity: "float", sway: "vec2", wave: "vec3" };
    for (const [name, type] of Object.entries(types)) {
      const value = material.uniforms[name];
      if (value === undefined) continue;
      uniforms[`${name}${String(at)}`] = value;
      names.push(`uniform ${type} ${name}${String(at)};`);
    }
    const sways = material.uniforms.sway !== undefined;
    const number = String(at);
    steps.push(
      kind === "haze"
        ? `one = vec4(dark${number}, 1.0) * hazeOf(vScreen);`
        : `one = paintOf(texture2D(map${number}, placeOf(vUv, scroll${number})${
            sways ? ` + swayOf(vUv, sway${number}, wave${number})` : ""
          }), opacity${number});`,
      "all = one + all * (1.0 - one.a);",
    );
  });
  const fragment = `
    ${names.join("\n")}
    varying vec2 vUv;
    varying vec2 vScreen;
    ${PLACE}
    ${PAINT}
    ${HAZE_OF}
    void main() {
      vec4 one;
      vec4 all = vec4(0.0);
      ${steps.join("\n")}
      gl_FragColor = all;
      #include <colorspace_fragment>
    }
  `;
  return { uniforms, fragment };
}

/** The joined layers as one mesh. `covers`: the first layer is the floor, which hides all that is behind it. */
export function createJoinedLayers(
  parts: readonly JoinedPart[],
  geometry: PlaneGeometry,
  vertexShader: string,
  covers: boolean,
): Mesh<PlaneGeometry, ShaderMaterial> {
  const { uniforms, fragment } = layerCode(parts);
  return new Mesh(
    geometry,
    new ShaderMaterial({
      vertexShader,
      fragmentShader: fragment,
      uniforms,
      transparent: !covers,
      premultipliedAlpha: true,
      depthWrite: covers,
    }),
  );
}
