import { describe, expect, it } from "vitest";
import { CRY_BRIGHT, CRY_CANVAS, CRY_LIGHT, CRY_SCALE, paintCry } from "./cry-paint.ts";
import { cryPicture } from "./cry-shapes.ts";

/** A fake 2D context: jsdom has no canvas. It keeps the calls, and the shadow of each picture that it gets. */
function fakeContext() {
  const calls: string[] = [];
  const shadows: { color: string; blur: number; offset: number; alpha: number }[] = [];
  const canvas = { width: CRY_CANVAS.width, height: CRY_CANVAS.height };
  const context = {
    canvas,
    globalAlpha: 1,
    shadowColor: "transparent",
    shadowBlur: 0,
    shadowOffsetX: 0,
    fillStyle: "",
    strokeStyle: "",
    lineWidth: 1,
    setTransform: () => calls.push("setTransform"),
    clearRect: () => calls.push("clearRect"),
    beginPath: () => calls.push("beginPath"),
    arc: () => calls.push("arc"),
    stroke: () => calls.push("stroke"),
    moveTo: () => calls.push("moveTo"),
    lineTo: () => calls.push("lineTo"),
    closePath: () => calls.push("closePath"),
    fill: () => calls.push("fill"),
    drawImage(_image: unknown, x: number) {
      calls.push(`drawImage ${String(x)}`);
      shadows.push({
        color: context.shadowColor,
        blur: context.shadowBlur,
        offset: context.shadowOffsetX,
        alpha: context.globalAlpha,
      });
    },
  };
  return { context, calls, shadows, as2d: context as unknown as CanvasRenderingContext2D };
}

const count = (calls: string[], name: string) => calls.filter((call) => call === name).length;

describe("the soft light of a cry", () => {
  it("paints each layer sharp, then once blurred in its color, outside of the canvas as a shadow", () => {
    const target = fakeContext();
    const scratch = fakeContext();
    const cry = { seconds: 0.5, length: 1.8, x: 0, y: 240 };
    const picture = cryPicture(cry);
    expect(picture.rings).toHaveLength(2);
    paintCry(target.as2d, scratch.as2d, cry, picture);

    // The band and its core: two circles for each ring. The streaks and the spikes: one path for all of a ring.
    expect(count(scratch.calls, "arc")).toBe(4);
    expect(count(scratch.calls, "fill")).toBe(4);
    expect(count(scratch.calls, "moveTo")).toBe(2 * (64 + 18));
    expect(count(scratch.calls, "lineTo")).toBe(2 * (64 + 18) * 3);
    // One blur for each layer: the picture lies one width to the left, only its shadow lands in the canvas.
    expect(target.calls.filter((call) => call.startsWith("drawImage"))).toEqual(
      Array.from({ length: 4 }, () => `drawImage ${String(-CRY_CANVAS.width)}`),
    );
    expect(target.shadows.map(({ color, blur }) => [color, blur])).toEqual([
      [CRY_LIGHT, 16 * CRY_SCALE * 2],
      [CRY_BRIGHT, 5 * CRY_SCALE * 2],
      [CRY_LIGHT, 5 * CRY_SCALE * 2],
      [CRY_BRIGHT, 2.5 * CRY_SCALE * 2],
    ]);
    expect(target.shadows.every(({ offset }) => offset === CRY_CANVAS.width)).toBe(true);
    expect(target.shadows.every(({ alpha }) => alpha === picture.strength)).toBe(true);
    // The canvas has no shadow after the picture.
    expect(target.context).toMatchObject({ shadowBlur: 0, shadowOffsetX: 0, globalAlpha: 1 });
  });

  it("only clears the canvas when the cry has faded out", () => {
    const target = fakeContext();
    const scratch = fakeContext();
    const cry = { seconds: 1.8, length: 1.8, x: 0, y: 240 };
    paintCry(target.as2d, scratch.as2d, cry, cryPicture(cry));
    expect(target.calls).toEqual(["setTransform", "clearRect"]);
    expect(scratch.calls).toEqual([]);
  });

  it("only clears the canvas without rings", () => {
    const target = fakeContext();
    const scratch = fakeContext();
    paintCry(
      target.as2d,
      scratch.as2d,
      { seconds: 0.5, length: 1.8, x: 0, y: 0 },
      { strength: 1, rings: [] },
    );
    expect(target.calls).toEqual(["setTransform", "clearRect"]);
  });
});
