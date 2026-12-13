import type { MeshBasicMaterial } from "three";
import { expect, test, vi } from "vitest";
import { NO_INPUT } from "../sim/input.ts";
import { createState } from "../sim/state.ts";
import { step } from "../sim/step.ts";
import { createRollersView } from "./rollers-view.ts";

/** jsdom has no canvas: a fake one that counts its spots. */
const fakeCanvas = () => {
  const spots: number[] = [];
  const context = {
    clearRect: () => spots.splice(0),
    createRadialGradient: () => ({ addColorStop: () => undefined }),
    beginPath: () => undefined,
    arc: () => undefined,
    fill: () => undefined,
    drawImage: (_spot: unknown, x: number) => spots.push(x),
  };
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation((() => context) as never);
  return spots;
};

test("the shades and the tracks of the balls show only in the level of the ball rollers", () => {
  const spots = fakeCanvas();
  const view = createRollersView();
  view.update(createState(1), 1, 0.1);
  expect(view.object.visible).toBe(false);
  const { material } = view.object;
  // Nothing is painted before the first level with balls.
  expect((material as MeshBasicMaterial).map).toBeNull();
  const state = createState(1, {
    rollers: { balls: [{ at: 0, size: "middle", x: 0, to: 0 }], pins: null },
  });
  for (let frame = 0; frame < 60; frame++) {
    for (let tick = 0; tick < 4; tick++) step(state, NO_INPUT);
    view.update(state, 0.5, 1 / 30);
  }
  expect(view.object.visible).toBe(true);
  // The shade of the ball, the light of the beetle and some parts of the track.
  expect(spots.length).toBeGreaterThan(6);
  expect((material as MeshBasicMaterial).map).not.toBeNull();
  view.reset();
  view.update(createState(1), 1, 0.1);
  expect(view.object.visible).toBe(false);
  view.dispose();
});
