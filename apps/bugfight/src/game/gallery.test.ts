import { describe, expect, it } from "vitest";
import { FIGURES } from "../models/figures.ts";
import {
  chooseFigure,
  chooseMotion,
  createGallery,
  figureOf,
  frontView,
  turnBy,
} from "./gallery.ts";

describe("the gallery of the figures", () => {
  it("starts with Seven, his base motion, half speed and the front view", () => {
    const gallery = createGallery();
    expect(gallery).toEqual({ figure: "seven", motion: "hover", speed: 0.5, turnX: 0, turnY: 0 });
    expect(figureOf(gallery).name).toBe("seven");
  });

  it("shows another figure with its base motion and the front view", () => {
    const turned = turnBy(chooseMotion(createGallery(), "spray"), 40, 20);
    const beetle = chooseFigure(turned, "beetle");
    expect(beetle).toMatchObject({ figure: "beetle", motion: "hover", turnX: 0, turnY: 0 });
    // An unknown figure changes nothing.
    expect(chooseFigure(beetle, "dragon")).toBe(beetle);
    // An unknown name in the gallery gives the first figure.
    expect(figureOf({ ...beetle, figure: "dragon" })).toBe(FIGURES[0]);
  });

  it("plays only the motions of the figure", () => {
    const beetle = chooseFigure(createGallery(), "beetle");
    expect(chooseMotion(beetle, "ram").motion).toBe("ram");
    // The beetle cannot spray: that is a motion of Seven.
    expect(chooseMotion(beetle, "spray")).toBe(beetle);
  });

  it("turns the figure with the mouse, but never on its head, and back to the front view", () => {
    const turned = turnBy(createGallery(), 100, 50);
    expect(turned.turnY).toBeCloseTo(1, 5);
    expect(turned.turnX).toBeCloseTo(0.5, 5);
    expect(turnBy(turned, 0, 1000).turnX).toBeCloseTo(1.3, 5);
    expect(turnBy(turned, 0, -1000).turnX).toBeCloseTo(-1.3, 5);
    expect(frontView(turned)).toMatchObject({ turnX: 0, turnY: 0 });
  });

  it("has each figure of the game with at least one motion", () => {
    for (const figure of FIGURES) {
      const gallery = chooseFigure(createGallery(), figure.name);
      expect(gallery.figure).toBe(figure.name);
      expect(gallery.motion).toBe(figure.motions[0]?.name);
    }
  });
});
