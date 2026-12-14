import { Color, Matrix4, Vector3, type Material } from "three";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { FIELD } from "../sim/field.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { createSparksView, fireflyAt, makeSparks, sparkAt } from "./sparks-view.ts";
import { LAYER } from "./stage.ts";

const LOOK = { count: 12, color: "#ff5a1c", strength: 0.75 };

describe("the sparks of the grill", () => {
  beforeEach(() => {
    const context = {
      fillRect: vi.fn(),
      createRadialGradient: () => ({ addColorStop: vi.fn() }),
    };
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(
      (() => context) as never,
    );
  });

  it("rise, glow and go out, and start again at another place", () => {
    for (const spark of makeSparks(cosmeticRandom(5), 8)) {
      const born = (1 - spark.phase) * spark.life;
      const young = sparkAt(spark, born + 0.01);
      const middle = sparkAt(spark, born + spark.life * 0.4);
      const old = sparkAt(spark, born + spark.life * 0.95);
      expect(young.bright).toBeLessThan(0.1);
      expect(middle.bright).toBeGreaterThan(0.4);
      expect(old.bright).toBeCloseTo(0);
      expect(middle.y).toBeGreaterThan(young.y);
      expect(old.size).toBeLessThan(young.size);
      const next = sparkAt(spark, born + spark.life + 0.01);
      expect(Math.abs(next.x - young.x)).toBeGreaterThan(100);
    }
  });

  it("start in the field and stay small: they do not look like pollen", () => {
    for (const { x, y, size } of makeSparks(cosmeticRandom(6), 40)) {
      expect(Math.abs(x)).toBeLessThanOrEqual(FIELD.width / 2);
      expect(Math.abs(y)).toBeLessThanOrEqual(FIELD.height / 2);
      expect(size).toBeLessThan(12);
    }
  });

  it("are one mesh behind all figures, and move with the time", () => {
    const view = createSparksView(cosmeticRandom(5), LOOK);
    expect(view.object.count).toBe(12);
    expect(view.object.position.z).toBe(LAYER.dust);
    const placeOf = (index: number) => {
      const matrix = new Matrix4();
      view.object.getMatrixAt(index, matrix);
      return new Vector3().setFromMatrixPosition(matrix);
    };
    const before = placeOf(0);
    view.update(0.5);
    expect(placeOf(0).distanceTo(before)).toBeGreaterThan(5);
    // Never brighter than its strength.
    const color = new Color();
    const most = new Color(LOOK.color).r * LOOK.strength;
    for (let index = 0; index < LOOK.count; index++) {
      view.object.getColorAt(index, color);
      expect(color.r).toBeLessThanOrEqual(most + 1e-6);
    }
    const frees = [view.object.geometry, view.object.material as Material].map((thing) =>
      vi.spyOn(thing, "dispose"),
    );
    view.dispose();
    for (const free of frees) expect(free).toHaveBeenCalledOnce();
  });

  it("wander as fireflies: they do not rise, they light up softly and stay dark for a while", () => {
    const poses = makeSparks(cosmeticRandom(5), 30).map((spark) => {
      const times = Array.from({ length: 80 }, (_, step) => step * 0.1);
      return times.map((time) => fireflyAt(spark, time));
    });
    const all = poses.flat();
    const dark = all.filter(({ bright }) => bright < 0.02).length / all.length;
    expect(dark).toBeGreaterThan(0.4);
    expect(Math.max(...all.map(({ bright }) => bright))).toBeGreaterThan(0.95);
    // Most of them are at the sides.
    const sides = all.filter(({ x }) => Math.abs(x) > FIELD.width / 4).length / all.length;
    expect(sides).toBeGreaterThan(0.6);
    for (const flight of poses) {
      flight.slice(1).forEach((pose, index) => {
        const before = flight[index]!;
        // Its light changes in small steps. It goes to another place only in the dark.
        expect(Math.abs(pose.bright - before.bright)).toBeLessThan(0.45);
        const jumps = Math.hypot(pose.x - before.x, pose.y - before.y) > 30;
        expect(jumps && before.bright > 0.02).toBe(false);
      });
    }
    const view = createSparksView(cosmeticRandom(5), { ...LOOK, flight: "wander" });
    expect(view.object.count).toBe(12);
    view.dispose();
  });
});
