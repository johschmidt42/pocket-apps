import { BatchedMesh, type BufferGeometry, type Material, ShaderChunk } from "three";

/**
 * A batch that draws all copies of a shape with one draw. A `BatchedMesh` of three.js is one call of WebGL, but the
 * browser still makes one draw for each part: a wave of ants has about 1,900 parts, but only 200 shapes. In WebKit,
 * the draws cost most of the time of the figures, and the triangles almost nothing (measured 2026-12-19).
 *
 * three.js puts the parts of a picture into a list of ids (a texture), and draw `i` of the batch takes the id `i`. Here,
 * the parts with the same shape are next to each other in the list. The end of the list says where the parts of each
 * shape begin: the last place is for the first shape, the one before it for the second shape. Copy `n` of shape `i`
 * takes the id at `begin of i + n`.
 */

/** The word in the code of a shader that reads the list in this way. */
const TOGETHER = "SHAPES_TOGETHER";

// Only a material with the word above uses the new lines: all other batches of three.js work as before.
const READS_ID = "int x = i % size;\n\t\tint y = i / size;";
ShaderChunk.batching_pars_vertex = ShaderChunk.batching_pars_vertex.replace(
  READS_ID,
  /* glsl */ `
    int at = i;
    #ifdef ${TOGETHER}
      int place = size * size - 1 - i;
      at = int( texelFetch( batchingIdTexture, ivec2( place % size, place / size ), 0 ).r ) + gl_InstanceID;
    #endif
    int x = at % size;
    int y = at / size;`,
);

/** Tells a material of a batch if its parts come together. Its program changes with the next picture. */
export function drawTogether(material: Material, together: boolean): void {
  const { [TOGETHER]: before, ...defines } = material.defines ?? {};
  if ((before !== undefined) === together) return;
  material.defines = together ? { ...defines, [TOGETHER]: "" } : defines;
  material.needsUpdate = true;
}

function isTogether(material: Material): boolean {
  return material.defines?.[TOGETHER] !== undefined;
}

export class ShapeBatch extends BatchedMesh {
  // What three.js keeps for the draws of a picture. Its types do not have them.
  declare _multiDrawStarts: Int32Array;
  declare _multiDrawCounts: Int32Array;
  declare _multiDrawCount: number;
  declare _indirectTexture: { image: { data: Uint32Array } };

  /** The draws of this picture: for each shape its first byte, its corners, and its number of copies. */
  private starts = new Int32Array(0);
  private corners = new Int32Array(0);
  private copies = new Int32Array(0);
  private shapes = 0;
  /** The number of each shape in this picture, by its first byte. */
  private readonly numbers = new Map<number, number>();
  /** The next place in the list for a part of each shape. */
  private next = new Int32Array(0);
  private ids = new Uint32Array(0);
  private extension: WEBGL_multi_draw | null = null;

  /** Makes the list long enough for all parts, and for the begin of each of the `shapes`. */
  makeRoom(shapes: number): void {
    const needed = this.instanceCount + shapes;
    if (needed <= this.maxInstanceCount) return;
    this.setInstanceCount(Math.max(needed, this.maxInstanceCount * 2));
  }

  override onBeforeRender(...args: Parameters<BatchedMesh["onBeforeRender"]>): void {
    super.onBeforeRender(...args);
    this.shapes = 0;
    if (isTogether(args[4])) this.sortByShape();
  }

  /** The program and the points are still in place after three.js drew this object: the own draw uses them. */
  override onAfterRender(...args: Parameters<BatchedMesh["onAfterRender"]>): void {
    if (this.shapes === 0) return;
    const [renderer, , , geometry] = args;
    const context = renderer.getContext();
    this.extension ??= context.getExtension("WEBGL_multi_draw");
    this.extension?.multiDrawElementsInstancedWEBGL(
      context.TRIANGLES,
      this.corners,
      0,
      indexType(geometry, context),
      this.starts,
      0,
      this.copies,
      0,
      this.shapes,
    );
  }

  private sortByShape(): void {
    const parts = this._multiDrawCount;
    const list = this._indirectTexture.image.data;
    if (this.starts.length < parts) {
      this.starts = new Int32Array(this.maxInstanceCount);
      this.corners = new Int32Array(this.maxInstanceCount);
      this.copies = new Int32Array(this.maxInstanceCount);
      this.next = new Int32Array(this.maxInstanceCount);
      this.ids = new Uint32Array(this.maxInstanceCount);
    }
    const { numbers, starts, corners, copies, next, ids } = this;
    numbers.clear();
    for (let part = 0; part < parts; part++) {
      const start = this._multiDrawStarts[part] ?? 0;
      let shape = numbers.get(start);
      if (shape === undefined) {
        shape = numbers.size;
        numbers.set(start, shape);
        starts[shape] = start;
        corners[shape] = this._multiDrawCounts[part] ?? 0;
        copies[shape] = 0;
      }
      copies[shape] = (copies[shape] ?? 0) + 1;
      ids[part] = list[part] ?? 0;
    }
    let begin = 0;
    for (let shape = 0; shape < numbers.size; shape++) {
      next[shape] = begin;
      list[list.length - 1 - shape] = begin;
      begin += copies[shape] ?? 0;
    }
    for (let part = 0; part < parts; part++) {
      const shape = numbers.get(this._multiDrawStarts[part] ?? 0) ?? 0;
      const place = next[shape] ?? 0;
      list[place] = ids[part] ?? 0;
      next[shape] = place + 1;
    }
    this.shapes = numbers.size;
    // three.js draws nothing: `onAfterRender` does it. The next picture counts the parts again.
    this._multiDrawCount = 0;
  }
}

function indexType(
  geometry: BufferGeometry,
  context: WebGL2RenderingContext | WebGLRenderingContext,
) {
  return geometry.index?.array instanceof Uint32Array
    ? context.UNSIGNED_INT
    : context.UNSIGNED_SHORT;
}
