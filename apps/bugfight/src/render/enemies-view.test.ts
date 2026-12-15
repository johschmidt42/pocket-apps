import { Mesh, ShaderMaterial, type Material } from "three";
import { describe, expect, it } from "vitest";
import { ANT_QUEEN } from "../content/enemies.ts";
import { BOSS_WAVES, WAVES } from "../content/waves.ts";
import { newStagBranch } from "../sim/stagbranches.ts";
import type { SimEvent } from "../sim/events.ts";
import {
  createState,
  type AntQueen,
  type Centipede,
  type CentipedeSegment,
  type StagBeetle,
} from "../sim/state.ts";
import { runUntil } from "../sim/testing.ts";
import { createEnemiesView } from "./enemies-view.ts";
import { outOfTheDark } from "./enemy-looks.ts";
import { REMAINS_LOOK } from "./remains.ts";

describe("the figures of the enemies", () => {
  it("draws the queen of the ants at her full size in her fight, and smaller while she comes up out of her tunnel", () => {
    const state = createState(1, BOSS_WAVES.antqueen);
    state.player.immortal = true;
    const queen = state.enemies.find((enemy): enemy is AntQueen => enemy.kind === "antqueen")!;
    runUntil(state, () => queen.state === "roaring");
    const view = createEnemiesView();
    view.update(state, 1, 0.016, []);
    const figure = view.object.children[0]!;
    const full = figure.scale.x;
    // A boss grows in its pose: her figure is bigger than 1.
    expect(full).toBeGreaterThan(1);
    view.update(state, 1, 0.016, []);
    expect(figure.scale.x).toBeCloseTo(full, 5);
    queen.rise = 0.5;
    view.update(state, 1, 0.016, []);
    expect(figure.scale.x).toBeCloseTo(full / 2, 5);
  });
});

describe("an enemy that leaves the field without a death", () => {
  it("takes its figure with it", () => {
    const state = createState(1, BOSS_WAVES.stagbeetle);
    const stag = state.enemies.find((enemy): enemy is StagBeetle => enemy.kind === "stagbeetle")!;
    stag.state = "walking";
    const view = createEnemiesView();
    view.update(state, 1, 0.016, []);
    expect(view.object.children).toHaveLength(1);
    state.enemies = [];
    view.update(state, 1, 0.016, []);
    expect(view.object.children).toHaveLength(0);
  });
});

describe("the figure of the stag beetle", () => {
  it("wears the plates that he has left, and loses a fork of his antlers in phase 5", () => {
    const state = createState(1, BOSS_WAVES.stagbeetle);
    const stag = state.enemies.find((enemy): enemy is StagBeetle => enemy.kind === "stagbeetle")!;
    Object.assign(stag, { state: "walking", plates: 2, phase: 2, x: 0, y: 200 });
    state.enemies.push(newStagBranch(99, stag, state.player));
    const view = createEnemiesView();
    view.update(state, 1, 0.016, []);
    const sizeOf = (name: string) => view.object.getObjectByName(name)!.scale.x;
    expect([sizeOf("plate-left"), sizeOf("plate-right"), sizeOf("plate-neck")]).toEqual([0, 1, 1]);
    expect(sizeOf("antler-tip-left")).toBeGreaterThan(0);
    // Phase 5: no armor, and the raw place of the broken fork.
    Object.assign(stag, { plates: 0, phase: 5 });
    view.update(state, 1, 0.016, []);
    expect([sizeOf("plate-neck"), sizeOf("antler-tip-left")]).toEqual([0, 0]);
    expect(sizeOf("antler-tip-right")).toBeGreaterThan(0);
    view.dispose();
  });
});

describe("the figures of the giant centipede", () => {
  /** A fight with three segments on the floor. */
  function fight() {
    const state = createState(1, BOSS_WAVES.centipede);
    const boss = state.enemies.find((enemy): enemy is Centipede => enemy.kind === "centipede")!;
    const body = state.enemies
      .filter((enemy): enemy is CentipedeSegment => enemy.kind === "centipedesegment")
      .slice(0, 3);
    Object.assign(boss, { state: "crawling" });
    for (const segment of body) Object.assign(segment, { state: "crawling" });
    const view = createEnemiesView();
    view.update(state, 1, 0.016, []);
    return { state, boss, body, view };
  }

  it("lie over each other as the tiles of a roof, the head on top. Under the leaves, a segment is out of sight", () => {
    const { state, body, view } = fight();
    const heights = view.object.children.map(({ position }) => position.z);
    expect(heights).toEqual([...heights].sort((a, b) => b - a));
    body[1]!.state = "waiting";
    view.update(state, 1, 0.016, []);
    expect(view.object.children.map(({ visible }) => visible)).toEqual([true, true, false, true]);
    body[1]!.state = "crawling";
    view.update(state, 1, 0.016, []);
    expect(view.object.children[2]!.visible).toBe(true);
    view.dispose();
  });

  it("at its death, its body lies stiff, then one segment bursts after the other, from its tail to its head", () => {
    const { state, boss, body, view } = fight();
    const events: SimEvent[] = [boss, ...body].map(({ id, kind }) => ({
      type: "enemy-died",
      id,
      kind,
      x: 0,
      y: 0,
    }));
    state.enemies = [];
    view.update(state, 1, 0.016, events);
    expect(view.object.children).toHaveLength(4);
    const left: number[] = [];
    for (let picture = 0; picture < 70; picture++) {
      view.update(state, 1, 0.016, []);
      left.push(view.object.children.length);
    }
    expect(left[35]).toBe(4);
    // Only its head still dies.
    expect([...new Set(left)]).toEqual([4, 3, 2, 1]);
    view.dispose();
  });
});

describe("the queen of the ants out of the dark of her tunnel", () => {
  it("is a faint veil deep in it, clearer as she comes up, and clear from the foot of the ramp on", () => {
    const { riseFrom, crawl } = ANT_QUEEN.hall;
    expect(outOfTheDark(0)).toBeLessThan(0.2);
    expect(outOfTheDark(riseFrom)).toBeLessThan(0.2);
    expect(outOfTheDark((riseFrom + crawl.rise) / 2)).toBeGreaterThan(outOfTheDark(riseFrom));
    expect(outOfTheDark(crawl.rise)).toBe(1);
    expect(outOfTheDark(1)).toBe(1);
  });

  it("fades her whole figure, her dark outline too, and makes it clear again", () => {
    const state = createState(1, BOSS_WAVES.antqueen);
    state.player.immortal = true;
    const queen = state.enemies.find((enemy): enemy is AntQueen => enemy.kind === "antqueen")!;
    runUntil(state, () => queen.state === "roaring");
    const view = createEnemiesView();
    const opacities = () => {
      const all: number[] = [];
      view.object.children[0]!.traverse((part) => {
        if (!(part instanceof Mesh)) return;
        const material = part.material as Material;
        all.push(
          material instanceof ShaderMaterial && material.uniforms.opacity !== undefined
            ? (material.uniforms.opacity.value as number)
            : material.opacity,
        );
      });
      return all;
    };
    queen.rise = ANT_QUEEN.hall.riseFrom;
    view.update(state, 1, 0.016, []);
    expect(Math.max(...opacities())).toBeLessThan(0.2);
    queen.rise = 1;
    view.update(state, 1, 0.016, []);
    expect(Math.min(...opacities().filter((opacity) => opacity !== 0.42))).toBe(1);
    view.dispose();
  });
});

describe("the remains of the enemies", () => {
  /** A fire ant in the field, and a view that collects the parts that come off. */
  function oneFireAnt() {
    const state = createState(1, WAVES.fireants);
    runUntil(state, () => state.enemies.some((enemy) => enemy.state !== "waiting"));
    const ant = state.enemies.find((enemy) => enemy.state !== "waiting")!;
    state.enemies = [ant];
    const shed: { part: string; size: number }[] = [];
    const measured: number[] = [];
    const view = createEnemiesView(
      {
        shed: (_figure, part, place) => shed.push({ part, size: place.size }),
        measured: (_id, size) => measured.push(size),
      },
      0,
    );
    view.update(state, 1, 0.016, []);
    return { state, ant, shed, measured, view };
  }

  it("tears a wing off a fire ant that a hit did not kill, and its figure does not show it", () => {
    const { state, ant, shed, measured, view } = oneFireAnt();
    view.update(state, 1, 0.016, [{ type: "enemy-hit", id: ant.id, kind: "fireant" }]);
    expect(shed.length).toBeLessThanOrEqual(1);
    // Two hits that it lives through tear off at most two parts.
    for (let hit = 0; hit < 6; hit += 1)
      view.update(state, 1, 0.016, [{ type: "enemy-hit", id: ant.id, kind: "fireant" }]);
    expect(shed.length).toBeGreaterThan(0);
    expect(shed.length).toBeLessThanOrEqual(REMAINS_LOOK.hitParts);
    for (const { part, size } of shed) {
      expect(view.object.getObjectByName(part)!.visible).toBe(false);
      expect(size).toBeGreaterThan(0);
    }
    // Its death tears off more parts, and none of them a second time.
    const { x, y } = ant;
    state.enemies = [];
    view.update(state, 1, 0.016, [{ type: "enemy-died", id: ant.id, kind: "fireant", x, y }]);
    expect(new Set(shed.map(({ part }) => part)).size).toBe(shed.length);
    expect(shed.length).toBeGreaterThan(REMAINS_LOOK.hitParts - 1);
    // Its stain gets as large as it looked: about as large as its body with the wings, which are not its legs.
    expect(measured).toHaveLength(1);
    expect(measured[0]).toBeGreaterThan(30);
    expect(measured[0]).toBeLessThan(70);
    view.dispose();
  });

  it("tears nothing off a kind that leaves no remains, and nothing in a view without remains", () => {
    const { state, ant, view } = oneFireAnt();
    const plain = createEnemiesView();
    plain.update(state, 1, 0.016, []);
    plain.update(state, 1, 0.016, [{ type: "enemy-hit", id: ant.id, kind: "fireant" }]);
    const wings = plain.object.getObjectByName("wing-right")!;
    plain.update(state, 1, 0.016, []);
    expect(wings.visible).toBe(true);
    plain.dispose();
    view.dispose();
  });
});

describe("the remains of a kind with no parts to lose", () => {
  it("keeps the turn of the pose of a caterpillar after a hit", () => {
    const state = createState(1, WAVES.caterpillars);
    runUntil(state, () => state.enemies.some((enemy) => enemy.state !== "waiting"));
    const caterpillar = state.enemies.find((enemy) => enemy.state !== "waiting")!;
    state.enemies = [caterpillar];
    const shed: string[] = [];
    const view = createEnemiesView(
      { shed: (_figure, part) => shed.push(part), measured: () => undefined },
      0,
    );
    const plain = createEnemiesView();
    for (let frame = 0; frame < 5; frame += 1) {
      const hits: SimEvent[] = [{ type: "enemy-hit", id: caterpillar.id, kind: "caterpillar" }];
      view.update(state, 1, 0.016, hits);
      plain.update(state, 1, 0.016, hits);
    }
    expect(shed).toEqual([]);
    expect(
      view.object.children[0]!.quaternion.angleTo(plain.object.children[0]!.quaternion),
    ).toBeCloseTo(0, 6);
    view.dispose();
    plain.dispose();
  });
});
