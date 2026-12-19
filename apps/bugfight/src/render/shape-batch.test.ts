import {
  BoxGeometry,
  Matrix4,
  MeshBasicMaterial,
  OrthographicCamera,
  PlaneGeometry,
  Scene,
  ShaderChunk,
  type WebGLRenderer,
} from "three";
import { describe, expect, it, vi } from "vitest";
import { drawTogether, ShapeBatch } from "./shape-batch.ts";

type Call = { corners: number[]; type: number; starts: number[]; copies: number[] };

const GL = { TRIANGLES: 4, UNSIGNED_SHORT: 5123, UNSIGNED_INT: 5125 };

/** A renderer that notes the draws of the batch. */
function fakeRenderer(multiDraw = true) {
  const calls: Call[] = [];
  const extension = {
    multiDrawElementsInstancedWEBGL: (
      _mode: number,
      corners: Int32Array,
      _c: number,
      type: number,
      starts: Int32Array,
      _s: number,
      copies: Int32Array,
      _n: number,
      draws: number,
    ) => {
      const first = (values: Int32Array) => [...values.subarray(0, draws)];
      calls.push({ corners: first(corners), type, starts: first(starts), copies: first(copies) });
    },
  };
  const getExtension = vi.fn(() => (multiDraw ? extension : null));
  const renderer = { getContext: () => ({ ...GL, getExtension }) } as unknown as WebGLRenderer;
  return { renderer, calls };
}

function draw(batch: ShapeBatch, renderer: WebGLRenderer) {
  const camera = new OrthographicCamera(-50, 50, 50, -50, 0.1, 100);
  camera.position.z = 50;
  camera.updateMatrixWorld();
  const material = batch.material as MeshBasicMaterial;
  const args = [renderer, new Scene(), camera, batch.geometry, material, null] as const;
  batch.onBeforeRender(...(args as unknown as Parameters<ShapeBatch["onBeforeRender"]>));
  const left = batch._multiDrawCount;
  batch.onAfterRender(...(args as unknown as Parameters<ShapeBatch["onAfterRender"]>));
  return left;
}

/** A batch with two shapes: box, plane, box, box, plane. One more box is outside of the picture. */
function setup(vertices = 100) {
  const material = new MeshBasicMaterial();
  const batch = new ShapeBatch(8, vertices, 200, material);
  const box = batch.addGeometry(new BoxGeometry());
  const plane = batch.addGeometry(new PlaneGeometry());
  const ids = [box, plane, box, box, plane, box].map((shape) => batch.addInstance(shape));
  ids.forEach((id, index) => {
    batch.setMatrixAt(id, new Matrix4().makeTranslation(index === 5 ? 1000 : index, 0, 0));
  });
  return { batch, material };
}

describe("a batch that draws the copies of a shape together", () => {
  it("makes one draw for each shape, and lists the parts by their shape", () => {
    const { batch, material } = setup();
    drawTogether(material, true);
    const { renderer, calls } = fakeRenderer();
    for (let picture = 1; picture <= 2; picture++) {
      // three.js itself has nothing left to draw.
      expect(draw(batch, renderer)).toBe(0);
      expect(calls).toHaveLength(picture);
      expect(calls.at(-1)).toEqual({
        corners: [36, 6],
        type: GL.UNSIGNED_SHORT,
        starts: [0, 72],
        copies: [3, 2],
      });
      const { data } = batch._indirectTexture.image;
      expect([...data.subarray(0, 5)]).toEqual([0, 2, 3, 1, 4]);
      // The last place: where the boxes begin. The one before it: where the planes begin.
      expect([data.at(-1), data.at(-2)]).toEqual([0, 3]);
    }
  });

  it("leaves the parts to three.js without the word in the material", () => {
    const { batch, material } = setup();
    const { renderer, calls } = fakeRenderer();
    expect(draw(batch, renderer)).toBe(5);
    expect(calls).toHaveLength(0);
    drawTogether(material, true);
    expect(draw(batch, renderer)).toBe(0);
    drawTogether(material, false);
    expect(draw(batch, renderer)).toBe(5);
    expect(calls).toHaveLength(1);
  });

  it("knows the long numbers of a batch with many points, and does not fail without the extension", () => {
    const { batch, material } = setup(70_000);
    drawTogether(material, true);
    const { renderer, calls } = fakeRenderer();
    draw(batch, renderer);
    expect(calls[0]).toMatchObject({ type: GL.UNSIGNED_INT, starts: [0, 144] });
    const other = setup();
    drawTogether(other.material, true);
    expect(() => draw(other.batch, fakeRenderer(false).renderer)).not.toThrow();
  });

  it("makes room in its list for the begin of each shape", () => {
    const { batch } = setup();
    batch.makeRoom(2);
    expect(batch.maxInstanceCount).toBe(8);
    batch.makeRoom(3);
    expect(batch.maxInstanceCount).toBe(16);
  });

  it("changes the code of three.js that reads the list, and a material only when it must", () => {
    expect(ShaderChunk.batching_pars_vertex).toContain("gl_InstanceID");
    const material = new MeshBasicMaterial();
    material.defines = { OTHER: "" };
    drawTogether(material, true);
    drawTogether(material, true);
    expect(material.version).toBe(1);
    expect(material.defines).toEqual({ OTHER: "", SHAPES_TOGETHER: "" });
    drawTogether(material, false);
    expect(material.version).toBe(2);
    expect(material.defines).toEqual({ OTHER: "" });
  });
});
