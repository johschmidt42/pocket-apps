import {
  BoxGeometry,
  Color,
  Mesh,
  MeshLambertMaterial,
  ShaderLib,
  type WebGLProgramParametersWithUniforms,
  type WebGLRenderer,
} from "three";
import { describe, expect, it } from "vitest";
import {
  CAMERA_HEIGHT,
  drawnInFront,
  FRONT_Z,
  GROUND_Z,
  liftScale,
  withPerspective,
} from "./tree-perspective.ts";

describe("the view of a tall thing", () => {
  it("shows a thing larger the higher it is: on the ground at its size, half way to the camera twice as large", () => {
    expect(liftScale(0)).toBe(1);
    expect(liftScale(CAMERA_HEIGHT / 2)).toBe(2);
  });

  it("draws a mesh in front of the haze, but keeps its shape on the ground", () => {
    const mesh = drawnInFront(new Mesh(new BoxGeometry(10, 10, 10)));
    mesh.geometry.computeBoundingBox();
    const bottom = mesh.geometry.boundingBox!.min.z + mesh.position.z;
    expect(mesh.position.z).toBe(FRONT_Z - GROUND_Z);
    expect(bottom).toBeCloseTo(-5, 6);
  });

  it("gives the shader the perspective, the haze of the ground and the clear foot", () => {
    const haze = new Color(0.1, 0.2, 0.3);
    const material = withPerspective(new MeshLambertMaterial(), haze, 40);
    const shader = {
      uniforms: {},
      vertexShader: ShaderLib.lambert.vertexShader,
      fragmentShader: ShaderLib.lambert.fragmentShader,
    } as unknown as WebGLProgramParametersWithUniforms;
    material.onBeforeCompile(shader, {} as WebGLRenderer);
    expect(shader.vertexShader).toContain("worldPoint.xy *= k");
    expect(shader.vertexShader).not.toContain("#include <project_vertex>");
    expect(shader.fragmentShader).toContain("float hazeOf(vec2 uv)");
    expect(shader.fragmentShader).toContain("uFootFade");
    expect(shader.uniforms.uHazeColor!.value).toBe(haze);
    expect(shader.uniforms.uFootFade!.value).toBe(40);
    expect(material.customProgramCacheKey()).toBe("bugfight-shop-tree");
  });
});
