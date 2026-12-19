import type { Vector2 } from "three";
import { FXAAShader } from "three/addons/shaders/FXAAShader.js";
import { describe, expect, it } from "vitest";
import { OUTPUT_SMOOTHING_SHADER, OutputSmoothingPass } from "./output-smoothing.ts";

describe("the colors for the screen and the smoothing of the edges in one pass", () => {
  it("converts each pixel that the smoothing reads to sRGB, and mixes two pixels only in sRGB", () => {
    const shader = OUTPUT_SMOOTHING_SHADER.fragmentShader;
    // A new version of three.js can change these lines of FXAAShader: then this test fails.
    expect(shader).toContain("return sRGBTransferOETF( texture( tex2D, uv ) );");
    expect(shader).not.toContain("return texture( tex2D, uv );");
    expect(shader).toContain(
      "return mix( Sample( tex2D, uv ), Sample( tex2D, uv + neighbour ), finalBlend );",
    );
    expect(shader).not.toContain("uv.y += edge.pixelStep * finalBlend;");
    expect(FXAAShader.fragmentShader).toContain("uv.y += edge.pixelStep * finalBlend;");
  });

  it("gives the smoothing the size of one pixel of the picture", () => {
    const pass = new OutputSmoothingPass();
    pass.setSize(2360, 1326);
    const pixel = pass.uniforms.resolution?.value as Vector2;
    expect(pixel.x).toBeCloseTo(1 / 2360, 9);
    expect(pixel.y).toBeCloseTo(1 / 1326, 9);
    pass.dispose();
  });
});
