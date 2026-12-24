import { Mesh, type MeshBasicMaterial } from "three";
import { expect, it, vi } from "vitest";
import { FIRST_ANTS } from "../content/waves.ts";
import { createState } from "../sim/state.ts";
import { createTriggerView } from "./trigger-view.ts";

/** The view with a pen that paints nothing, and what it shows. */
function setup() {
  const gradient = () => ({ addColorStop: vi.fn() });
  const pen = Object.fromEntries(
    ["translate", "rotate", "beginPath", "moveTo", "quadraticCurveTo", "fill", "fillRect"].map(
      (name) => [name, vi.fn()],
    ),
  );
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
    ...pen,
    createRadialGradient: gradient,
    createLinearGradient: gradient,
  } as never);
  const state = createState(1, { ants: FIRST_ANTS });
  Object.assign(state.player, { primary: "seeds", weapon: "seeds" });
  const view = createTriggerView();
  const [glow, star] = view.object.children.filter((child) => child instanceof Mesh) as [
    Mesh,
    Mesh,
  ];
  const opacity = () => (glow.material as MeshBasicMaterial).opacity;
  return { state, player: state.player, view, glow, star, opacity };
}

it("shows a warm glow that grows with the rapid fire, and no star", () => {
  const { state, player, view, glow, star, opacity } = setup();
  player.trigger = "rapid";
  player.triggerPull = 0.1;
  view.update(state, 0.016);
  expect(view.object.visible).toBe(false);
  player.triggerPull = 0.4;
  view.update(state, 0.016);
  expect(view.object.visible).toBe(true);
  const [size, light] = [glow.scale.x, opacity()];
  player.triggerPull = 1;
  view.update(state, 0.016);
  expect(glow.scale.x).toBeGreaterThan(size);
  expect(opacity()).toBeGreaterThan(light);
  expect(star.visible).toBe(false);
  view.dispose();
});

it("shows a star at the muzzle when the big stone is ready, and nothing after the shot", () => {
  const { state, player, view, star } = setup();
  player.trigger = "drawn";
  player.triggerPull = 0.5;
  view.update(state, 0.016);
  expect(view.object.visible).toBe(true);
  expect(star.visible).toBe(false);
  player.triggerPull = 1;
  for (let picture = 0; picture < 20; picture++) view.update(state, 0.016);
  expect(star.visible).toBe(true);
  expect(star.scale.x).toBeGreaterThan(40);
  player.triggerPull = 0;
  view.update(state, 0.016);
  expect(view.object.visible).toBe(false);
});

it("shows nothing with the plain trigger, with another weapon and after the fight", () => {
  const { state, player, view } = setup();
  view.update(state, 0.016);
  expect(view.object.visible).toBe(false);
  Object.assign(player, { trigger: "drawn", triggerPull: 1 });
  view.update(state, 0.016);
  expect(view.object.visible).toBe(true);
  player.weapon = "spray";
  view.update(state, 0.016);
  expect(view.object.visible).toBe(false);
  player.weapon = "seeds";
  state.over = "won";
  view.update(state, 0.016);
  expect(view.object.visible).toBe(false);
});
