import { Vector2 } from "three";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { describe, expect, it } from "vitest";
import { BLUR_RADII, blurKernel, BRIGHT_FRAGMENT, GlowPass } from "./glow-pass.ts";

describe("the weights of the blur", () => {
  it.each(BLUR_RADII)("keeps the brightness with the radius %i", (radius) => {
    const { center, offsets, weights } = blurKernel(radius);
    const sum = weights.reduce((all, weight) => all + 2 * weight, center);
    expect(sum).toBeGreaterThan(0.98);
    expect(sum).toBeLessThan(1.01);
    expect(offsets).toHaveLength(weights.length);
  });

  it("reads between two neighbors, nearer to the one that counts more", () => {
    const [first] = blurKernel(3).offsets;
    expect(first).toBeGreaterThan(1);
    expect(first).toBeLessThan(1.5);
  });

  it("gives the same weights as three.js for its own radius", () => {
    const pass = new UnrealBloomPass(new Vector2(1, 1), 1, 1, 1);
    const uniforms = pass.separableBlurMaterials[0]?.uniforms;
    const { center, offsets, weights } = blurKernel(6);
    expect(center).toBeCloseTo(uniforms?.centerWeight?.value as number, 5);
    (uniforms?.gaussianOffsets?.value as number[]).forEach((offset, index) => {
      expect(offsets[index]).toBeCloseTo(offset, 5);
    });
    (uniforms?.gaussianWeights?.value as number[]).forEach((weight, index) => {
      expect(weights[index]).toBeCloseTo(weight, 5);
    });
    pass.dispose();
  });
});

describe("the glow pass", () => {
  it("works on pictures with a quarter of the width and less", () => {
    const pass = new GlowPass(true);
    pass.setSize(2360, 1326);
    expect(pass.renderTargetBright.width).toBe(590);
    expect(pass.renderTargetsVertical.map((target) => target.width)).toEqual([
      590, 295, 148, 74, 37,
    ]);
    const pixel = pass.materialHighPassFilter.uniforms.pixel?.value as Vector2;
    expect(pixel.x).toBeCloseTo(1 / 2360, 9);
    expect(pixel.y).toBeCloseTo(1 / 1326, 9);
    pass.dispose();
  });

  it("gives its own radius to each level of three.js", () => {
    // A new version of three.js can change the levels or the names in its shaders: then this test fails.
    const pass = new GlowPass(true);
    expect(pass.separableBlurMaterials).toHaveLength(BLUR_RADII.length);
    for (const material of pass.separableBlurMaterials) {
      const offsets = material.uniforms.gaussianOffsets?.value as number[];
      expect(material.defines.KERNEL_PAIRS).toBe(offsets.length);
      expect(material.fragmentShader).toContain("gaussianOffsets[KERNEL_PAIRS]");
      expect(material.fragmentShader).toContain("gaussianWeights[KERNEL_PAIRS]");
      expect(material.fragmentShader).toContain("centerWeight");
    }
    for (const name of ["tDiffuse", "luminosityThreshold", "smoothWidth", "pixel"]) {
      expect(BRIGHT_FRAGMENT).toContain(name);
      expect(pass.materialHighPassFilter.uniforms).toHaveProperty(name);
    }
    pass.dispose();
  });

  it("adds the glow itself, or leaves it to the last pass", () => {
    const own = new GlowPass(true);
    const left = new GlowPass(false);
    expect(own.blendMaterial.visible).toBe(true);
    expect(left.blendMaterial.visible).toBe(false);
    expect(left.light).toBe(left.renderTargetsHorizontal[0]?.texture);
    own.dispose();
    left.dispose();
  });
});
