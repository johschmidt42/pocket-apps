import { Mesh, type MeshBasicMaterial } from "three";
import { expect, it, vi } from "vitest";
import { FIRST_ANTS } from "../content/waves.ts";
import { SEED_SHOOTER } from "../content/weapons.ts";
import { TICKS_PER_SECOND } from "../sim/field.ts";
import { SLIP_SECONDS } from "../sim/sight.ts";
import { createState } from "../sim/state.ts";
import { createSightView } from "./sight-view.ts";

it("shows a light behind a marked enemy, larger with more marks, and a puff for one that slips", () => {
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
    createRadialGradient: () => ({ addColorStop: vi.fn() }),
    fillRect: vi.fn(),
  } as never);
  const state = createState(1, { ants: FIRST_ANTS });
  const [first, second] = [state.enemies[0]!, state.enemies[1]!];
  const view = createSightView();
  const shown = () =>
    view.object.children.filter((child): child is Mesh => child instanceof Mesh && child.visible);
  const mark = { id: first.id, hits: 1, ticks: 60, slips: false };
  state.sighted = [mark, { id: 9999, hits: 1, ticks: 60, slips: false }];
  view.update(state, 0, 0.016);
  expect(shown()).toHaveLength(1);
  const small = shown()[0]!.scale.x;
  mark.hits = SEED_SHOOTER.sight.most;
  view.update(state, 0, 0.016);
  expect(shown()[0]!.scale.x).toBeGreaterThan(small);
  // The puff of a slip is short: then it shows nothing until the mark is gone.
  state.sighted = [
    { id: second.id, hits: 0, ticks: SLIP_SECONDS * TICKS_PER_SECOND - 2, slips: true },
  ];
  view.update(state, 0, 0.016);
  expect(shown()).toHaveLength(1);
  expect((shown()[0]!.material as MeshBasicMaterial).opacity).toBeGreaterThan(0);
  state.sighted[0]!.ticks = 2;
  view.update(state, 0, 0.016);
  expect(shown()).toEqual([]);
  view.dispose();
});
