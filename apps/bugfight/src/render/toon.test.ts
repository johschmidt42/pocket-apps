import { MeshToonMaterial, ShaderLib, type WebGLProgramParametersWithUniforms } from "three";
import { expect, it } from "vitest";
import type { Shape } from "../models/model.ts";
import { DEFAULT_SHINE, isSoftToon, shineOf, toonMaterial, toonShine } from "./toon.ts";
import { DRUM } from "../models/seven.ts";

/** The toon shader of three.js after the patch of a toon material. */
function patchedShader(shine?: number) {
  const material = toonMaterial("#e0241b", shine === undefined ? {} : { shine });
  const toon = ShaderLib.toon!;
  const shader = {
    vertexShader: toon.vertexShader,
    fragmentShader: toon.fragmentShader,
    uniforms: {},
  };
  // The patch reads only the code and the uniforms: the other fields of the parameters do not matter here.
  material.onBeforeCompile(
    shader as unknown as WebGLProgramParametersWithUniforms,
    undefined as never,
  );
  return shader as typeof shader & { uniforms: Record<string, { value: unknown }> };
}

it("patches each part of the toon shader of three.js", () => {
  // A replace that finds nothing changes nothing and shows no error. After an update of three.js, this test fails
  // instead of a figure that silently loses its look.
  const { vertexShader, fragmentShader } = patchedShader();
  expect(vertexShader).toContain("vBrush = transformed");
  expect(fragmentShader).toContain("float brushStrokes(");
  expect(fragmentShader).toContain("brush = brushStrokes( vBrush );");
  expect(fragmentShader).toContain("float glint =");
  expect(fragmentShader).toContain("mix( vec3( 1.0 ), shadeColor, shade )");
  expect(fragmentShader).toContain("lit *= min( 1.0, 0.96");
  expect(fragmentShader).not.toContain("#include <lights_toon_pars_fragment>");
  expect(fragmentShader).not.toContain("#include <gradientmap_pars_fragment>");
  // In a batch of figures (`figure-batch.ts`): the frame of the instance, and the flash in the alpha of its color.
  expect(vertexShader).toContain("mat4 brushFrame = modelMatrix * batchingMatrix;");
  expect(fragmentShader).toContain("totalEmissiveRadiance += vec3( vColor.a );");
});

it("knows the shine and the surface of its materials, for a batch of figures", () => {
  const soft = toonMaterial("#fff", { soft: true, shine: 0.7 });
  expect(toonShine(soft)).toBe(0.7);
  expect(isSoftToon(soft)).toBe(true);
  expect(isSoftToon(toonMaterial("#fff"))).toBe(false);
  expect(toonShine(new MeshToonMaterial())).toBeUndefined();
  expect(toonMaterial("#fff", { batched: true }).defines).toEqual({ BATCH_FLASH: "" });
});

it("gives each material its own shine as a uniform, and all of them one program", () => {
  expect(patchedShader(0.8).uniforms.shine?.value).toBe(0.8);
  expect(patchedShader().uniforms.shine?.value).toBe(DEFAULT_SHINE);
  expect(toonMaterial("#fff").customProgramCacheKey()).toBe(
    toonMaterial("#000", { shine: 1 }).customProgramCacheKey(),
  );
});

it("makes small details and leaves matte, unless a part sets its own shine", () => {
  const ball: Shape = { kind: "sphere", size: [1, 1, 1] };
  const leaf: Shape = { kind: "leaf", length: 10, width: 3, fold: 0, curl: 0, bites: [] };
  expect(shineOf({ name: "shell", shape: ball })).toBe(DEFAULT_SHINE);
  expect(shineOf({ name: "spot", shape: ball, outline: false })).toBe(0);
  expect(shineOf({ name: "leaf", shape: leaf })).toBe(0);
  expect(shineOf({ name: "goggle", shape: ball, outline: false, shine: 0.8 })).toBe(0.8);
  expect(shineOf({ name: "paper", shape: ball, shine: 0 })).toBe(0);
});

it("gives a part without its own shine the shine of its figure, but keeps small details matte", () => {
  const ball: Shape = { kind: "sphere", size: [1, 1, 1] };
  expect(shineOf({ name: "cover", shape: ball }, 0.9)).toBe(0.9);
  expect(shineOf({ name: "spot", shape: ball, outline: false }, 0.9)).toBe(0);
  expect(shineOf({ name: "glass", shape: ball, shine: 0.2 }, 0.9)).toBe(0.2);
});

it("gives the flat face of the drum of the Kernspucker no glint: it flashed white and made a noise of white spots", () => {
  expect(shineOf(DRUM)).toBe(0);
  // The glint needs a shine: without it, the shader makes none.
  expect(patchedShader(0).uniforms.shine?.value).toBe(0);
});
