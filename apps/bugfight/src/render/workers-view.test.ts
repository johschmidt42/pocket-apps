import { Matrix4, Quaternion, Vector3, type ShaderMaterial, type Texture } from "three";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { FIELD } from "../sim/field.ts";
import { LAYER } from "./stage.ts";
import { trailAlong, type Workers } from "./workers.ts";
import {
  createWorkersView,
  BEETLE_SIZE,
  SHRIMP_SIZE,
  WASP_SIZE,
  WORKER_SIZE,
} from "./workers-view.ts";

/** jsdom has no 2D canvas. The sheet of the workers paints into this fake. */
function fakeCanvas() {
  const context = {
    save: vi.fn(),
    restore: vi.fn(),
    translate: vi.fn(),
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    closePath: vi.fn(),
    lineTo: vi.fn(),
    quadraticCurveTo: vi.fn(),
    bezierCurveTo: vi.fn(),
    ellipse: vi.fn(),
    fill: vi.fn(),
    stroke: vi.fn(),
    createRadialGradient: vi.fn(() => ({ addColorStop: vi.fn() })),
    filter: "none",
  };
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation((() => context) as never);
  return context;
}

/**
 * Two trails: one in the field at the start (the floor shows its part from 700 to 1600 at the top and the bottom
 * edge), and one out of it.
 */
function testWorkers(): Workers {
  const look = {
    gap: 6,
    ends: "turn" as const,
    speed: 10,
    opacity: 0.5,
    spacing: { least: 10, most: 20 },
    carriers: 1,
    load: "brood" as const,
    carried: "out" as const,
    walker: "ant" as const,
    gait: null,
  };
  const inField = trailAlong(
    [
      { x: 400, y: 1000 },
      { x: 600, y: 1000 },
    ],
    look,
  );
  const outOfField = trailAlong(
    [
      { x: 400, y: 200 },
      { x: 600, y: 200 },
    ],
    look,
  );
  return {
    tile: 1600,
    trails: [inField, outOfField],
    workers: [
      // In the hole at the start of the trail: not drawn.
      { trail: 0, start: 0, phase: 0.2, carries: true },
      // On the out lane, with a load.
      { trail: 0, start: 50, phase: 0.4, carries: true },
      // On the back lane, with no load.
      { trail: 0, start: 300, phase: 0.6, carries: true },
      { trail: 1, start: 50, phase: 0.8, carries: false },
      // A worker of a trail that is not there.
      { trail: 7, start: 50, phase: 0.8, carries: false },
    ],
  };
}

describe("the walking workers", () => {
  let context: ReturnType<typeof fakeCanvas>;
  beforeEach(() => {
    context = fakeCanvas();
  });

  it("draws all workers in one mesh, on the floor, under the walls and all figures", () => {
    const view = createWorkersView(testWorkers(), 26);
    expect(view.object.isInstancedMesh).toBe(true);
    expect(view.object.position.z).toBe(LAYER.workers);
    expect(LAYER.workers).toBeGreaterThan(LAYER.plants);
    expect(LAYER.workers).toBeLessThan(LAYER.nearPlants);
    expect(view.object.count).toBe(0);
    // A worker is much smaller on the screen than its picture: the picture has smaller copies.
    const material = view.object.material as ShaderMaterial;
    const texture = material.uniforms.map!.value as Texture;
    expect(texture.generateMipmaps).toBe(true);
    // The sheet has the legs of a worker in two steps, each with no load, a grain, brood and a piece of a leaf, the
    // legs of a small spider in two steps, a water strider that stands and rows, and the legs of a small wasp, of a
    // beetle and of a shrimp in two steps: 18 pictures.
    expect(context.translate).toHaveBeenCalledTimes(18);
    expect(context.filter).toBe("none");
    view.dispose();
  });

  it("puts each worker in the field on its trail, moves it with the floor, and hides the others", () => {
    const view = createWorkersView(testWorkers(), 26);
    view.update(0, 0);
    const mesh = view.object;
    // The worker in the hole, the worker out of the field and the worker with no trail are not drawn.
    expect(mesh.count).toBe(2);
    const matrix = new Matrix4();
    const place = new Vector3();
    const turn = new Quaternion();
    const size = new Vector3();
    mesh.getMatrixAt(0, matrix);
    matrix.decompose(place, turn, size);
    // The trail is at 1000 on the floor: 150 in the field at the start.
    expect(place.x).toBeCloseTo(-FIELD.width / 2 + 450, 0);
    expect(place.y).toBeGreaterThan(150);
    expect(place.y).toBeLessThan(156);
    expect(size.x).toBeCloseTo(WORKER_SIZE, 6);
    // It carries brood (pictures 4 and 5), and the other worker walks back with no load (pictures 0 and 1).
    const cells = mesh.geometry.getAttribute("cell");
    expect([4, 5]).toContain(cells.getX(0));
    expect([0, 1]).toContain(cells.getX(1));
    expect(mesh.geometry.getAttribute("opacity").getX(0)).toBe(0.5);

    // One second later, the worker walked 10 units to the right and the floor moved 26 units down. The worker in the
    // hole came out of it.
    view.update(1, 1);
    expect(mesh.count).toBe(3);
    const placesNow = () =>
      Array.from({ length: mesh.count }, (_, index) => {
        const later = new Vector3();
        mesh.getMatrixAt(index, matrix);
        matrix.decompose(later, turn, size);
        return later;
      });
    const movedBy = (right: number, down: number) =>
      placesNow().filter(
        (later) =>
          Math.abs(later.x - place.x - right) < 0.6 && Math.abs(place.y - later.y - down) < 0.6,
      );
    expect(movedBy(10, 26)).toHaveLength(1);

    // In the arena of a boss, the floor stops: one more second, and the worker walked 10 units more, but the floor
    // did not move.
    view.update(2, 1);
    expect(movedBy(20, 26)).toHaveLength(1);
    view.dispose();
  });

  it("shows the leafcutter ants with their leaves, larger than the other workers", () => {
    const workers = testWorkers();
    const trails = workers.trails.map((trail) => ({ ...trail, load: "leaf" as const, size: 1.5 }));
    const view = createWorkersView({ ...workers, trails }, 26);
    view.update(0, 0);
    const cells = view.object.geometry.getAttribute("cell");
    expect([10, 11]).toContain(cells.getX(0));
    const matrix = new Matrix4();
    const size = new Vector3();
    view.object.getMatrixAt(0, matrix);
    matrix.decompose(new Vector3(), new Quaternion(), size);
    expect(size.x).toBeCloseTo(1.5 * WORKER_SIZE, 4);
    view.dispose();
  });

  it.each([
    { walker: "beetle", cells: [14, 15], side: BEETLE_SIZE },
    { walker: "shrimp", cells: [16, 17], side: SHRIMP_SIZE },
  ] as const)("shows the $walker of the cave in its own size", ({ walker, cells, side }) => {
    const workers = testWorkers();
    const trails = workers.trails.map((trail) => ({ ...trail, walker }));
    const view = createWorkersView({ ...workers, trails }, 26);
    view.update(0, 0);
    expect(cells).toContain(view.object.geometry.getAttribute("cell").getX(0));
    const matrix = new Matrix4();
    const size = new Vector3();
    view.object.getMatrixAt(0, matrix);
    matrix.decompose(new Vector3(), new Quaternion(), size);
    expect(size.x).toBeCloseTo(side, 4);
    view.dispose();
  });

  it("shows the small wasps of the nest of paper, larger than the ants", () => {
    const workers = testWorkers();
    const trails = workers.trails.map((trail) => ({ ...trail, walker: "wasp" as const }));
    const view = createWorkersView({ ...workers, trails }, 26);
    view.update(0, 0);
    const cells = view.object.geometry.getAttribute("cell");
    expect([12, 13]).toContain(cells.getX(0));
    const matrix = new Matrix4();
    const size = new Vector3();
    view.object.getMatrixAt(0, matrix);
    matrix.decompose(new Vector3(), new Quaternion(), size);
    expect(size.x).toBeCloseTo(WASP_SIZE, 4);
    expect(WASP_SIZE).toBeGreaterThan(WORKER_SIZE);
    view.dispose();
  });

  it("frees its picture, its shape and its material", () => {
    const view = createWorkersView(testWorkers(), 26);
    const material = view.object.material as ShaderMaterial;
    const texture = material.uniforms.map!.value as Texture;
    const disposals = [texture, view.object.geometry, material].map((thing) =>
      vi.spyOn(thing, "dispose"),
    );
    view.dispose();
    for (const dispose of disposals) expect(dispose).toHaveBeenCalledOnce();
  });
});
