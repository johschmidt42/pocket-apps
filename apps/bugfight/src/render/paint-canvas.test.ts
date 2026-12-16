import { describe, expect, it, vi } from "vitest";
import { fillStrokes, type Sheet, type Stroke } from "./paint-canvas.ts";

/** A sheet with a context that only counts the paths and the ovals. */
function countingSheet() {
  const context = {
    fillStyle: "",
    beginPath: vi.fn(),
    fill: vi.fn(),
    moveTo: vi.fn(),
    ellipse: vi.fn(),
  };
  const sheet = { canvas: null, context, tile: 3200 } as unknown as Sheet;
  return { sheet, context };
}

function strokes(count: number): Stroke[] {
  return Array.from({ length: count }, (_, index) => ({
    center: { x: 100 + (index % 50), y: 1000 + index / 10 },
    length: 8,
    width: 3,
    angle: index,
  }));
}

describe("the strokes of a brush", () => {
  it("paints many strokes in paths of at most 500: one path with thousands of ovals is five times slower", () => {
    const { sheet, context } = countingSheet();
    fillStrokes(sheet, strokes(1200), "#000");
    // Each stroke is in the middle of the tile: one oval each.
    expect(context.ellipse).toHaveBeenCalledTimes(1200);
    expect(context.beginPath).toHaveBeenCalledTimes(3);
    expect(context.fill).toHaveBeenCalledTimes(3);
  });

  it("paints a stroke at the edge of the tile at the two edges", () => {
    const { sheet, context } = countingSheet();
    fillStrokes(sheet, [{ center: { x: 100, y: 2 }, length: 8, width: 3, angle: 0 }], "#000");
    expect(context.ellipse).toHaveBeenCalledTimes(2);
    expect(context.fill).toHaveBeenCalledTimes(1);
  });
});
