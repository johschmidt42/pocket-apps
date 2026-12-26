import type { Object3D } from "three";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { TALISMAN } from "../content/talismans.ts";
import { PLAYER } from "../content/tuning.ts";
import { TOUCH_ME_NOT } from "../content/weapons.ts";
import { TICKS_PER_SECOND } from "../sim/field.ts";
import { OPEN_TICKS, openPods, STAY_TICKS } from "../sim/pods.ts";
import { POD_TICKS } from "../sim/specials.ts";
import { createState } from "../sim/state.ts";
import { BALSAM_LOOK } from "./balsam-look.ts";
import { CORK_LOOK } from "./cork-look.ts";
import { createPodsView, tensionOf } from "./pods-view.ts";
import { createResinView } from "./resin-view.ts";
import { createSeedsView } from "./seeds-view.ts";
import { isShopEvent, shopEffects, type ShopEvent } from "./shop-effects.ts";
import { createTalismansView } from "./talismans-view.ts";
import { Group, type InstancedMesh } from "three";

/** jsdom has no canvas: a fake one that takes each call and each property. */
beforeEach(() => {
  const gradient = { addColorStop: () => undefined };
  const context = new Proxy<Record<string, unknown>>(
    {},
    {
      get: (_target, name) =>
        String(name).startsWith("create") ? () => gradient : () => undefined,
      set: () => true,
    },
  );
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation((() => context) as never);
});

const named = (object: Object3D, name: string) => object.getObjectByName(name)!;

describe("the pods of the touch-me-not in the picture", () => {
  it("hang while they wait, swell before they burst, and fling shells and seeds", () => {
    const view = createPodsView();
    const state = createState();
    openPods(state, { kind: "balsam", x: 0, y: 0, size: 1, power: 1 });
    for (const pod of state.pods) pod.age = OPEN_TICKS;
    view.update(state, [], 0, 0.05);
    const groups = view.object.children.filter((child) => child instanceof Group);
    expect(groups.filter(({ visible }) => visible)).toHaveLength(TOUCH_ME_NOT.places.length);
    expect(tensionOf(state.pods[0]!)).toBe(0);
    expect(tensionOf({ age: OPEN_TICKS + STAY_TICKS })).toBe(1);
    state.pods = [];
    view.update(state, [{ type: "pod-burst", x: 0, y: 0, size: 1 }], 0, 0.05);
    expect(groups.some(({ visible }) => visible)).toBe(false);
    const seeds = named(view.object, "pod-seeds") as InstancedMesh;
    expect(seeds.count).toBeGreaterThan(10);
    view.update(state, [], 0, 0.5);
    view.update(state, [], 0, 0.05);
    expect(seeds.count).toBe(0);
    // More bursts than the picture has room for: the rest of them shows nothing.
    const many = Array.from({ length: 30 }, () => ({
      ...({ type: "pod-burst", x: 0, y: 0, size: 1 } as const),
    }));
    view.update(state, many, 0, 0.05);
    expect(seeds.count).toBe(seeds.instanceMatrix.count);
    view.reset();
    view.update(state, [], 0, 0.05);
    expect(seeds.count).toBe(0);
    view.dispose();
  });

  it("come out of a pod that tumbles in an arc over its shadow", () => {
    const flight = BALSAM_LOOK.flight();
    const [holder, spin] = [new Group(), new Group()];
    const move = flight.dress(holder, spin);
    const shot = { age: POD_TICKS / 2 } as Parameters<typeof move>[0];
    move(shot, 0, 0.2);
    const high = spin.scale.x;
    expect(named(holder, "shadow").position.y).toBeLessThan(0);
    move({ ...shot, age: POD_TICKS }, 0, 0.4);
    expect(spin.scale.x).toBeLessThan(high);
    flight.dispose();
    const burst = BALSAM_LOOK.burst();
    const picture = burst.add(5, 6);
    expect(picture.move(0.1)).toBe(true);
    expect(picture.move(1)).toBe(false);
    picture.dispose();
    burst.dispose();
  });
});

describe("the champagne cork in the picture", () => {
  it("tumbles with a streak behind it, and ends in a cloud of foam", () => {
    const flight = CORK_LOOK.flight();
    const [holder, spin] = [new Group(), new Group()];
    const move = flight.dress(holder, spin);
    const shot = { speedY: 0, cork: { speedX: -900 } } as Parameters<typeof move>[0];
    move(shot, 0, 0.01);
    const streak = named(holder, "streak");
    const short = streak.scale.x;
    const turned = spin.rotation.z;
    move(shot, 0, 1);
    // The cork flies to the left: the streak turns with it.
    expect(Math.abs(streak.rotation.z)).toBeCloseTo(Math.PI);
    expect(streak.scale.x).toBeGreaterThan(short);
    expect(spin.rotation.z).not.toBe(turned);
    flight.dispose();
    const burst = CORK_LOOK.burst();
    const picture = burst.add(5, 6);
    expect(picture.move(0.1)).toBe(true);
    expect(picture.move(1)).toBe(false);
    picture.dispose();
    burst.dispose();
  });
});

describe("the resin in the picture", () => {
  it("splashes as wide as its circle, and lies under each enemy that sticks", () => {
    const view = createResinView();
    const state = createState();
    const [ant] = state.enemies;
    const shown = () => view.object.children.filter(({ visible }) => visible);
    view.update(state, [{ type: "seed-stick", x: 10, y: 20, radius: 100 }], 1, 0.1);
    expect(shown()).toHaveLength(1);
    const small = shown()[0]!.scale.x;
    view.update(state, [], 1, 0.1);
    expect(shown()[0]!.scale.x).toBeGreaterThan(small);
    view.update(state, [], 1, 0.5);
    expect(shown()).toHaveLength(0);
    state.sticky = [
      { id: ant!.id, ticks: 100, carry: 0, hits: 0 },
      { id: -1, ticks: 100, carry: 0, hits: 0 },
    ];
    view.update(state, [], 1, 0.1);
    expect(shown()).toHaveLength(1);
    const wet = shown()[0]!.scale.x;
    state.sticky = [{ id: ant!.id, ticks: 2, carry: 0, hits: 0 }];
    view.update(state, [], 1, 0.1);
    expect(shown()[0]!.scale.x).toBeLessThan(wet);
    // The hard resin closes over the enemy, until it moves again.
    const under = shown()[0]!.position.z;
    state.sticky = [];
    state.stiff = [
      { id: ant!.id, ticks: 9, settleTicks: 9 },
      { id: -1, ticks: 9, settleTicks: 9 },
    ];
    view.update(state, [], 1, 0.1);
    expect(shown()).toHaveLength(1);
    expect(shown()[0]!.position.z).toBeGreaterThan(under);
    state.stiff = [{ id: ant!.id, ticks: 0, settleTicks: 9 }];
    view.update(state, [], 1, 0.1);
    expect(shown()).toHaveLength(0);
    view.update(state, [{ type: "seed-stick", x: 10, y: 20, radius: 100 }], 1, 0.1);
    view.reset();
    view.update(state, [], 1, 0.1);
    expect(shown()).toHaveLength(0);
    view.dispose();
  });
});

describe("the talismans of chapter 4 in the picture", () => {
  it("give each slow shot in the still water of the river pearl a shell of water, and show no circle", () => {
    const view = createTalismansView();
    const state = createState();
    const shells = named(view.object, "pearl");
    const counts = () => shells.children.map((mesh) => (mesh as InstancedMesh).count);
    const shot = (y: number) => ({
      x: 0,
      y,
      prevX: 0,
      prevY: y,
      speedX: 0,
      speedY: -300,
      radius: 8,
    });
    state.player.x = 0;
    state.player.y = 0;
    state.drops = [shot(60), shot(TALISMAN.pearl.radius + 40)];
    view.update(state, [], 0.1);
    expect([shells.visible, counts()]).toEqual([false, [0, 0]]);
    state.player.talismans = ["pearl"];
    view.update(state, [], 0.1);
    expect([shells.visible, counts()]).toEqual([true, [1, 1]]);
    state.over = "lost";
    view.update(state, [], 0.1);
    expect([shells.visible, counts()]).toEqual([false, [0, 0]]);
    view.dispose();
  });

  it("wrap him in the bubble after a hit, and show the air of its burst", () => {
    const view = createTalismansView();
    const state = createState();
    const { player } = state;
    const bell = named(view.object, "airbell");
    const push = named(view.object, "airbell-push");
    player.inAirbell = true;
    player.safeTicks = PLAYER.safeSeconds * TALISMAN.airbell.safe * TICKS_PER_SECOND;
    view.update(state, [], 0.1);
    expect(bell.visible).toBe(true);
    const small = bell.scale.x;
    player.safeTicks /= 2;
    view.update(state, [], 0.1);
    expect(bell.scale.x).toBeGreaterThan(small);
    player.inAirbell = false;
    view.update(state, [{ type: "airbell-burst", x: 30, y: 40 }], 0.1);
    expect([bell.visible, push.visible]).toEqual([false, true]);
    expect(push.position.x).toBe(30);
    view.update(state, [], 0.4);
    view.update(state, [], 0.1);
    expect(push.visible).toBe(false);
    view.update(state, [{ type: "airbell-burst", x: 30, y: 40 }], 0.1);
    view.reset();
    expect(push.visible).toBe(false);
    view.dispose();
  });

  it("show a stone that the rubber ring sent back smaller, and without the flame of the chili", () => {
    const view = createSeedsView();
    const stone = {
      ...{ x: 0, y: 0, prevX: 0, prevY: 0, speedX: 0, speedY: 1700, radius: 7, damage: 8 },
      ...{ pierce: 0, finale: false, hit: [] },
      ...({ kind: "stone", coat: "chili" } as const),
    };
    view.update([stone, { ...stone, speedY: -1700, back: true }], 1);
    const [first, back] = view.object.children;
    expect(back!.scale.x).toBeLessThan(first!.scale.x);
    expect([first, back].map((picture) => picture!.children[3]!.visible)).toEqual([true, false]);
    view.dispose();
  });
});

describe("the effects of the things of the chapters 4 and 5", () => {
  it("know their events, and each one has particles", () => {
    expect(isShopEvent({ type: "player-hit" })).toBe(false);
    const events: ShopEvent[] = [
      { type: "fire-flare", x: 1, y: 2 },
      { type: "resin-hard", x: 1, y: 2 },
      { type: "airbell-burst", x: 1, y: 2 },
      { type: "scarab-saved", x: 1, y: 2 },
      { type: "pod-burst", x: 1, y: 2, size: 1 },
      { type: "cork-bounce", x: 1, y: 2, hit: true },
      { type: "cork-bounce", x: 1, y: 2, hit: false },
      { type: "rubber-bounce", x: 1, y: 2 },
    ];
    for (const event of events) {
      expect(isShopEvent(event)).toBe(true);
      const burst = vi.fn();
      const shake = shopEffects(event, { burst } as never);
      expect(burst).toHaveBeenCalled();
      expect(shake).toBeLessThan(0.25);
    }
  });
});
