import { expect, it, vi } from "vitest";
import { startLesson } from "../sim/lesson.ts";
import { createState } from "../sim/state.ts";
import { createLessonView } from "./lesson-view.ts";

it("shows the flowers of a lesson only in a game that runs, not on the title or the map", () => {
  // jsdom has no 2D canvas: the glow paints into this fake.
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
    createRadialGradient: () => ({ addColorStop: vi.fn() }),
    fillRect: vi.fn(),
  } as never);
  const view = createLessonView();
  const state = createState(1, {});
  startLesson(state, [{ kind: "fly", flowers: [{ x: 0, y: 0 }] }]);
  // The game of the level waits at its first tick: no flower yet.
  view.update(state, 0.016);
  expect(view.object.children).toHaveLength(0);
  state.tick = 1;
  view.update(state, 0.016);
  // A flower and its glow.
  expect(view.object.children).toHaveLength(2);
  // A new game: the flowers go.
  view.reset();
  expect(view.object.children).toHaveLength(0);
  view.dispose();
});
