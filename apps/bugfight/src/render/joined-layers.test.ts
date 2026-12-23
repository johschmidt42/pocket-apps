import { PlaneGeometry, ShaderMaterial, Vector2, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { createJoinedLayers, type JoinedPart } from "./joined-layers.ts";

const paint = (sways = false): JoinedPart => ({
  kind: "paint",
  material: new ShaderMaterial({
    uniforms: {
      map: { value: null },
      scroll: { value: new Vector2() },
      opacity: { value: 1 },
      ...(sways && { sway: { value: new Vector2() }, wave: { value: new Vector3() } }),
    },
  }),
});
const haze: JoinedPart = {
  kind: "haze",
  material: new ShaderMaterial({ uniforms: { dark: { value: null } } }),
};

describe("the joined layers of the ground", () => {
  it("mix the layers from far to near, and share the values of each layer", () => {
    const parts = [paint(), haze, paint(true)];
    const { material } = createJoinedLayers(parts, new PlaneGeometry(), "", false);
    const code = material.fragmentShader;
    const places = ["texture2D(map0", "hazeOf(vScreen)", "texture2D(map2"].map((part) =>
      code.indexOf(part, code.indexOf("void main")),
    );
    expect(places.every((place) => place > 0)).toBe(true);
    expect(places).toEqual([...places].sort((one, other) => one - other));
    // Only a layer that sways has the code for it.
    expect(code).toContain("swayOf(vUv, sway2, wave2)");
    expect(code).not.toContain("sway0");
    // A layer that moves also moves in the joined layers.
    expect(material.uniforms.scroll2).toBe(parts[2]!.material.uniforms.scroll);
    expect(material.transparent).toBe(true);
    expect(createJoinedLayers(parts, new PlaneGeometry(), "", true).material).toMatchObject({
      transparent: false,
      depthWrite: true,
    });
  });
});
