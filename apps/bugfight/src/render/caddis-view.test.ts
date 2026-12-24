import { InstancedMesh, type Mesh, type PlaneGeometry } from "three";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { BOSS_DEATH } from "../content/boss-death.ts";
import { CADDIS as BOSS, type CaddisAttack } from "../content/caddis.ts";
import { BOSS_WAVES, FIRST_WAVE } from "../content/waves.ts";
import { caddisOf, fitPiece, setHouse } from "../sim/caddis-house.ts";
import type { SimEvent } from "../sim/events.ts";
import { hurt } from "../sim/hits.ts";
import { createState, type Caddis, type GameState } from "../sim/state.ts";
import { runUntil } from "../sim/testing.ts";
import { caddisMarks } from "./caddis-marks.ts";
import { BIG, bigFrameOf, frameOf, paintSheet, SMALL } from "./caddis-painter.ts";
import { caddisHeadTurn, caddisSize } from "./caddis-pose.ts";
import type { createParryMark } from "./parry-mark.ts";
import { bandOfRow, createCaddisView, upright, type CaddisView } from "./caddis-view.ts";

beforeEach(() => {
  // jsdom has no 2D canvas.
  const gradient = { addColorStop: vi.fn() };
  const context = new Proxy({}, { get: () => vi.fn(() => gradient), set: () => true });
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(context as never);
});

/** The fight in a phase. Its next attack is this one. */
function attacking(phase: 1 | 2 | 3, attack: CaddisAttack) {
  const state = createState(1, BOSS_WAVES.caddis, { again: true });
  state.player.immortal = true;
  Object.assign(state.player, { x: 0, y: -250 });
  const boss = caddisOf(state)!;
  fitPiece(boss, 1, "button", 1);
  const attacks: readonly CaddisAttack[] = BOSS.phases[phase].attacks;
  Object.assign(boss, {
    ...{ state: phase === 3 ? "swimming" : "crawling", stateTicks: 1, out: 1, phase },
    ...{ attacks: attacks.indexOf(attack), attackTicks: 1 },
    hitPoints: BOSS.hitPoints * (BOSS.phases[phase].from - 0.01),
  });
  setHouse(boss, { x: 0, y: 190 });
  return { state, boss };
}

/** One picture: the number of the sprites in each batch (an empty batch has 1). */
function picture(view: CaddisView, state: GameState, events: SimEvent[] = [], seconds = 0.016) {
  view.update(state, { alpha: 0.5, seconds, events });
  const count = (name: string) => {
    const mesh = view.object.getObjectByName(`caddis-${name}`);
    return mesh instanceof InstancedMesh ? mesh.count : 0;
  };
  return {
    ...{ marks: count("marks"), low: count("low"), net: count("net") },
    ...{ high: count("high"), top: count("top") },
  };
}

/** Runs the fight until the boss is in this state for some ticks. */
function until(now: { state: GameState; boss: Caddis }, state: Caddis["state"], ticks = 20) {
  return runUntil(now.state, () => now.boss.state === state && now.boss.stateTicks >= ticks);
}

describe("the pictures of the Master Builder", () => {
  test("paints each picture one time, and only when the boss comes", () => {
    const view = createCaddisView();
    view.update(createState(1, FIRST_WAVE), { alpha: 0, seconds: 0.016, events: [] });
    expect(view.object.children).toHaveLength(0);
    const { state } = attacking(1, "skip");
    picture(view, state);
    expect(view.object.children).toHaveLength(6);
    expect(paintSheet(SMALL, 10).width).toBe(10 * SMALL.length);
    expect(frameOf("glass")).toBe(SMALL.indexOf("glass"));
    expect(bigFrameOf("cocoon")).toBe(BIG.indexOf("cocoon"));
    view.dispose();
  });

  test("draws the pieces of the house; a hole shows the soft body, and the piece lies in the water", () => {
    const now = attacking(1, "skip");
    const { state, boss } = now;
    boss.attackTicks = 1e6;
    const view = createCaddisView();
    runUntil(state, () => state.tick > 10);
    const full = picture(view, state);
    expect(full.low + full.high).toBeGreaterThan(BOSS.house.columns * 2);
    const part = state.enemies.find((enemy) => enemy.kind === "caddispart")!;
    hurt(state, part, 20, []);
    picture(view, state);
    hurt(state, part, 500, []);
    runUntil(state, () => state.enemies.some((enemy) => enemy.kind === "caddisthing"), 1);
    expect(picture(view, state)).not.toEqual(full);
    view.reset();
    view.dispose();
  });

  test("shows the marks of each attack before it comes", () => {
    const warnings: [1 | 2 | 3, CaddisAttack, Caddis["state"]][] = [
      [1, "skip", "winding"],
      [1, "log", "tucking"],
      [2, "button", "winding"],
      [2, "marble", "winding"],
      [3, "dart", "coiling"],
      [3, "gravel", "backing"],
      [3, "top", "shelling"],
    ];
    for (const [phase, attack, warns] of warnings) {
      const now = attacking(phase, attack);
      until(now, warns, 40);
      expect(caddisMarks(now.state, now.boss).length).toBeGreaterThan(0);
    }
    const calm = attacking(1, "skip");
    expect(caddisMarks(calm.state, calm.boss)).toHaveLength(0);
  });

  test("draws each attack: the thing in its claws, the things in the air, the nets and the hats", () => {
    const moments: [1 | 2 | 3, CaddisAttack, Caddis["state"]][] = [
      [1, "skip", "throwing"],
      [1, "log", "rolling"],
      [1, "log", "knocking"],
      [2, "net", "spinning"],
      [2, "net", "building"],
      [2, "button", "winding"],
      [2, "button", "throwing"],
      [2, "marble", "throwing"],
      [2, "wreck", "winding"],
      [2, "wreck", "wrecking"],
      [3, "dart", "darting"],
      [3, "cap", "capping"],
      [3, "cap", "hiding"],
      [3, "cap", "winding"],
      [3, "top", "shelling"],
      [3, "top", "whirling"],
      [3, "top", "dizzy"],
    ];
    const view = createCaddisView();
    for (const [phase, attack, when] of moments) {
      const now = attacking(phase, attack);
      until(now, when, 12);
      const counts = picture(view, now.state);
      expect(counts.low + counts.high + counts.top + counts.net).toBeGreaterThan(3);
    }
    view.dispose();
  });

  test("its cap and its spinning shell show the mark that throws the shots back, brighter at a hit", () => {
    const view = createCaddisView();
    const mark = () => {
      const mesh = view.object.getObjectByName("caddis-mirror") as Mesh<
        PlaneGeometry,
        ReturnType<typeof createParryMark>["material"]
      >;
      const { set, flash } = mesh.material.uniforms;
      return { shows: mesh.visible, x: mesh.position.x, set, flash };
    };
    const now = attacking(3, "top");
    picture(view, now.state);
    // The first picture draws it far away, for the graphics card.
    expect(mark()).toMatchObject({ shows: true, x: 9000 });
    picture(view, now.state);
    expect(mark().shows).toBe(false);
    until(now, "whirling");
    picture(view, now.state);
    expect(mark()).toMatchObject({ shows: true, set: { value: 1 }, flash: { value: 0 } });
    hurt(now.state, now.boss, 0, []);
    picture(view, now.state);
    expect(mark().flash).toEqual({ value: 1 });
    until(now, "dizzy");
    picture(view, now.state);
    expect(mark().shows).toBe(false);
    view.dispose();
  });

  test("a net flashes at a hit; in the water, the arc of the lead has marks", () => {
    const view = createCaddisView();
    const net = attacking(2, "net");
    until(net, "building");
    const still = picture(view, net.state);
    expect(still.net).toBeGreaterThan(3);
    hurt(
      net.state,
      net.state.enemies.find((enemy) => enemy.kind === "caddisnet")!,
      10,
      [],
    );
    expect(picture(view, net.state).net).toBe(still.net);
    const wreck = attacking(2, "wreck");
    const lead = () => wreck.state.enemies.find((enemy) => enemy.kind === "caddisthing");
    const seen = new Set<string>();
    let fewest = Infinity;
    runUntil(
      wreck.state,
      () => {
        const now = lead()?.state;
        if (now === undefined) return false;
        seen.add(now);
        // Near the end of a sweep, only the last dots of the arc are there.
        if (now === "hanging")
          fewest = Math.min(fewest, caddisMarks(wreck.state, wreck.boss).length);
        picture(view, wreck.state);
        return now === "flung";
      },
      12,
    );
    expect(fewest).toBeGreaterThan(10);
    expect(seen).toEqual(new Set(["hanging", "sweeping", "flung"]));
    view.dispose();
  });

  test("its house bursts: the pieces fly through the picture and are gone", () => {
    const now = attacking(2, "net");
    const { state, boss } = now;
    const view = createCaddisView();
    runUntil(state, () => state.tick > 5);
    picture(view, state);
    boss.hitPoints = BOSS.hitPoints * BOSS.phases[3].from + 1;
    const events: SimEvent[] = [];
    hurt(state, boss, 100, events);
    const bang = picture(view, state, events);
    const later = picture(view, state, [], 3);
    expect(bang.top + bang.high).toBeGreaterThan(later.top + later.high + 15);
    view.dispose();
  });

  test("at its end a cocoon wraps it, and a small caddisfly comes out, looks at Seven and flies off", () => {
    const now = attacking(3, "dart");
    const view = createCaddisView();
    picture(view, now.state);
    now.state.enemies = [];
    const died = { type: "enemy-died", id: 1, kind: "caddis", x: 50, y: 100 } as const;
    expect(picture(view, now.state, [died], 0.5).top).toBe(1);
    const cocoon = view.object.getObjectByName("caddis-top") as InstancedMesh;
    const wide = () => Math.hypot(...cocoon.instanceMatrix.array.slice(0, 2));
    const large = wide();
    expect(large).toBeGreaterThan(60);
    picture(view, now.state, [], BOSS_DEATH.blastSeconds);
    expect(wide()).toBeLessThan(large);
    picture(view, now.state, [], 1);
    expect(wide()).toBeGreaterThan(0);
    picture(view, now.state, [], 5);
    expect(wide()).toBe(0);
    view.dispose();
  });
});

describe("how it stands in the picture", () => {
  test("a picture never stands on its head", () => {
    for (const angle of [0, 1, 2, 3, 4, 5, 6, -2])
      expect(Math.abs(upright(angle))).toBeLessThanOrEqual(Math.PI / 2 + 0.001);
  });

  test("a row in front is a broad band, a row behind is not there", () => {
    expect(bandOfRow(0)!.middle).toBeCloseTo(0);
    expect(bandOfRow(0)!.half).toBeGreaterThan(0.4);
    expect(bandOfRow(Math.PI)).toBeNull();
  });

  test("its face looks down to Seven, but straight ahead on a dart; in its shell, nobody sees it", () => {
    const { boss } = attacking(1, "skip");
    expect(caddisHeadTurn(boss)).toBeLessThan(-0.8);
    expect(caddisSize(boss)).toBe(1);
    boss.out = 0;
    expect(caddisSize(boss)).toBe(0);
    Object.assign(boss, { phase: 3 });
    expect(Math.abs(caddisHeadTurn(boss))).toBeLessThan(1);
    expect(caddisSize(boss)).toBe(1);
    boss.state = "darting";
    expect(caddisHeadTurn(boss)).toBe(0);
    Object.assign(boss, { hat: "shell", state: "shelling", stateTicks: 30 });
    expect(caddisSize(boss)).toBeLessThan(1);
    boss.state = "whirling";
    expect(caddisSize(boss)).toBe(0);
    boss.state = "dizzy";
    expect(caddisSize(boss)).toBeGreaterThan(0.5);
  });
});
