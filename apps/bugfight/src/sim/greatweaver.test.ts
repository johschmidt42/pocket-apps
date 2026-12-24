import { describe, expect, it } from "vitest";
import { GREAT_WEAVER as BOSS, WEAVERLING } from "../content/greatweaver.ts";
import { FIRST_WAVE } from "../content/waves.ts";
import type { SimEvent } from "./events.ts";
import {
  greatWeaverBodies,
  greatWeaverCry,
  greatWeaverDamage,
  greatWeaverLine,
  isWeaverHarmless,
  isWeaverUntouchable,
  weaverSunk,
} from "./greatweaver-body.ts";
import { throwCocoon, throwNet, youngOf } from "./greatweaver-prey.ts";
import {
  greatWeaverAttack,
  greatWeaverFight,
  greatWeaverPhase,
  hurtWeaverTo,
  type GreatWeaverFight,
} from "./greatweaver-testing.ts";
import { cutWeaverWeb, greatWeaverOf, holeAt, knotOf, tearPanel } from "./greatweaver-web.ts";
import { wayOver } from "./greatweaver.ts";
import { hurt } from "./hits.ts";
import { createState, type GreatWeaver } from "./state.ts";
import { runUntil } from "./testing.ts";

const typesOf = (events: SimEvent[]) => events.map(({ type }) => type);

/** Runs until she is in this state. */
const until = ({ state, boss }: GreatWeaverFight, name: GreatWeaver["state"], seconds = 30) =>
  runUntil(state, () => boss.state === name, seconds);

/** Runs for some seconds. */
function run({ state }: GreatWeaverFight, seconds: number): SimEvent[] {
  let left = Math.round(seconds * 120);
  return runUntil(state, () => left-- <= 0, seconds + 1);
}

describe("the entrance of the Great Weaver", () => {
  it("her empty web trembles, she climbs up out of the shaft, sees Seven, and cries", () => {
    const fight = greatWeaverFight();
    const { state, boss } = fight;
    expect(typesOf(run(fight, 4))).not.toContain("greatweaver-tremble");
    expect(boss.up).toBe(0);
    const events = typesOf(until(fight, "standing"));
    const order = ["greatweaver-tremble", "greatweaver-rise", "greatweaver-notice", "boss-roar"];
    expect(events.filter((type) => order.includes(type))).toEqual(order);
    expect(boss.up).toBe(1);
    expect(state.enemies).toHaveLength(1);
  });

  it("nothing hurts her or her web until her fight starts", () => {
    const { state, boss } = greatWeaverFight();
    runUntil(state, () => boss.state === "roaring");
    expect(greatWeaverCry(boss)).toBe(BOSS.roarSeconds);
    expect(isWeaverUntouchable(boss)).toBe(true);
    expect(greatWeaverDamage(boss, 10)).toBe(0);
    const shot = { ...knotOf(boss.hub, 3), radius: 8, damage: 9999 };
    expect(cutWeaverWeb(state, shot, [])).toBe(false);
    expect(cutWeaverWeb(createState(1, FIRST_WAVE), shot, [])).toBe(false);
  });

  it("in a new try she is there in about one second", () => {
    const { state, boss } = greatWeaverFight();
    state.round.again = true;
    runUntil(state, () => boss.state === "roaring", 2);
    expect(boss.up).toBe(1);
  });
});

describe("her web", () => {
  it("stones on a knot tear its panel, and a hole takes no more stones", () => {
    const { state, boss } = greatWeaverPhase(1);
    const shot = { ...knotOf(boss.hub, 5), radius: 8, damage: BOSS.panels.strength - 1 };
    const events: SimEvent[] = [];
    expect(cutWeaverWeb(state, { ...shot, x: shot.x + 90 }, events)).toBe(false);
    expect(cutWeaverWeb(state, shot, events)).toBe(true);
    expect(boss.panels[5]?.state).toBe("whole");
    expect(cutWeaverWeb(state, shot, events)).toBe(true);
    expect(boss.panels[5]?.state).toBe("open");
    expect(typesOf(events)).toEqual(["greatweaver-knot", "greatweaver-tear"]);
    expect(cutWeaverWeb(state, shot, events)).toBe(false);
    expect(holeAt(boss, shot)).toBe(5);
    // A hole does not tear again, but it can tear for good.
    tearPanel(boss, 5, events);
    expect(events).toHaveLength(2);
    tearPanel(boss, 5, events, true);
    expect(boss.panels[5]?.state).toBe("gone");
    tearPanel(boss, 99, events);
    expect(events).toHaveLength(3);
  });

  it("she breaks in where a panel is gone: she hangs there, and a hit does much more damage", () => {
    const fight = greatWeaverAttack(1, "rush");
    const { boss } = fight;
    boss.panels.forEach((_, panel) => {
      tearPanel(boss, panel, []);
    });
    const events = typesOf(until(fight, "hanging"));
    expect(events).toContain("greatweaver-break");
    expect(greatWeaverDamage(boss, 10)).toBeCloseTo(10 * BOSS.damage.weak);
    expect(isWeaverHarmless(boss)).toBe(true);
    run(fight, 1);
    expect(weaverSunk(boss)).toBe(1);
    // The same hole lets her go.
    until(fight, "walking");
    expect(boss.state).toBe("walking");
    expect(weaverSunk(boss)).toBe(0);
  });

  it("she mends an old hole before her next attack", () => {
    const fight = greatWeaverPhase(1);
    const { boss } = fight;
    tearPanel(boss, 2, []);
    boss.panels[2]!.ticks = 120 * BOSS.panels.openSeconds;
    boss.x = 0;
    until(fight, "mending");
    expect(greatWeaverDamage(boss, 10)).toBeCloseTo(10 * BOSS.damage.tired);
    const events = typesOf(runUntil(fight.state, () => boss.state !== "mending"));
    expect(events).toContain("greatweaver-mend");
    expect(boss.panels[2]).toMatchObject({ state: "whole", strength: BOSS.panels.strength });
  });

  it("she walks around a hole: over the strong threads and the hub", () => {
    const { boss } = greatWeaverPhase(1);
    Object.assign(boss, { x: -250, y: boss.hub });
    const to = { x: 250, y: boss.hub - 40 };
    expect(wayOver(boss, to)).toEqual([to]);
    boss.panels.forEach((_, panel) => {
      tearPanel(boss, panel, []);
    });
    Object.assign(boss, { x: -250, y: boss.hub - 60 });
    expect(wayOver(boss, to)).toHaveLength(3);
  });
});

describe("her attacks", () => {
  it("harp: a wave runs along the thread at Seven, and then the thread strikes him", () => {
    const fight = greatWeaverAttack(1, "harp");
    const { state, boss } = fight;
    until(fight, "plucking");
    Object.assign(state.player, { x: 0, y: -200, immortal: false });
    const { spots } = state.player;
    runUntil(state, () => boss.strings.length > 0);
    // During the wave, the thread does not hurt.
    run(fight, BOSS.phases[1].waveSeconds - 0.05);
    expect(state.player.spots).toBe(spots);
    const events = typesOf(run(fight, 0.2));
    expect(events).toContain("greatweaver-string");
    expect(state.player.spots).toBe(spots - 1);
  });

  it("harp: from phase 3 on, a thread that strikes throws off pearls", () => {
    const fight = greatWeaverAttack(3, "harp");
    const { state } = fight;
    runUntil(state, () => state.drops.some(({ look }) => look === "weaverpearl"));
    expect(state.drops.length).toBeGreaterThanOrEqual(4);
  });

  it("ring: two pulses meet at Seven, and a star bursts there", () => {
    const fight = greatWeaverAttack(1, "ring");
    const { state, boss } = fight;
    until(fight, "ringing");
    const events = typesOf(runUntil(state, () => state.drops.length > 0));
    expect(events).toEqual(expect.arrayContaining(["greatweaver-ring", "greatweaver-star"]));
    expect(state.drops).toHaveLength(BOSS.phases[1].star);
    expect(boss.rings).toEqual([]);
  });

  it("ring: a hole in the web stops both pulses, and no star comes", () => {
    const fight = greatWeaverAttack(1, "ring");
    const { state, boss } = fight;
    boss.panels.forEach((_, panel) => {
      if (panel % 2 === 0) tearPanel(boss, panel, []);
    });
    boss.caught = 0;
    runUntil(state, () => boss.rings.length > 0);
    const events = typesOf(runUntil(state, () => boss.rings.length === 0));
    expect(events).not.toContain("greatweaver-star");
    expect(state.drops).toEqual([]);
  });

  it("rush: her lane follows Seven, then it is fixed, and she runs along it past him", () => {
    const fight = greatWeaverAttack(1, "rush");
    const { state, boss } = fight;
    until(fight, "bracing");
    expect(isWeaverHarmless(boss)).toBe(true);
    const warned = typesOf(until(fight, "rushing"));
    expect(warned).toContain("greatweaver-lock");
    const lane = boss.lane!;
    expect(greatWeaverLine(boss)).not.toBeNull();
    expect(greatWeaverBodies(boss).length).toBeGreaterThan(BOSS.body.length);
    state.player.x = 500;
    until(fight, "braking");
    expect(Math.hypot(boss.x - lane.x, boss.y - lane.y)).toBeGreaterThan(lane.long - 20);
    expect(isWeaverHarmless(boss)).toBe(true);
  });

  it("rush: her hunt of phase 5 has several rushes in a row, and then she has no breath left", () => {
    const fight = greatWeaverAttack(5, "rush");
    const { state, boss } = fight;
    let rushes = 0;
    runUntil(state, () => {
      if (boss.state === "rushing" && boss.stateTicks === 1) rushes += 1;
      return boss.state === "panting" || boss.state === "hanging";
    });
    expect(rushes).toBeGreaterThan(1);
    expect(greatWeaverDamage(boss, 10)).toBeGreaterThan(10);
  });

  it("nets: they stay on the web, stop the stones, and fade away", () => {
    const fight = greatWeaverAttack(2, "nets");
    const { state } = fight;
    const nets = () => state.enemies.filter(({ kind }) => kind === "weavernet");
    runUntil(state, () => nets().length === BOSS.phases[2].nets);
    const events = typesOf(runUntil(state, () => nets().every((net) => net.state === "lying")));
    expect(events).toContain("greatweaver-net");
    runUntil(state, () => nets().length === 0, 12);
  });

  it("cocoons: they get ripe, and her young come out, hunt Seven and leave", () => {
    const fight = greatWeaverAttack(2, "cocoons");
    const { state } = fight;
    const events = typesOf(runUntil(state, () => youngOf(state).length > 0));
    expect(events).toContain("greatweaver-hatch");
    expect(youngOf(state)).toHaveLength(5);
    runUntil(state, () => youngOf(state).every((young) => young.state === "hunting"), 2);
    runUntil(state, () => youngOf(state).some((young) => young.state === "leaving"), 6);
    // They run out of the field.
    const first = youngOf(state)[0]!;
    runUntil(state, () => !state.enemies.includes(first), 9);
  });

  it("climb: nothing reaches her up there, her shadow stops, and her landing makes the web answer", () => {
    const fight = greatWeaverAttack(3, "climb");
    const { state, boss } = fight;
    until(fight, "soaring");
    run(fight, 0.8);
    expect(boss.air).toBe(1);
    expect(greatWeaverDamage(boss, 10)).toBe(0);
    state.player.x = 300;
    const events = typesOf(until(fight, "landed"));
    expect(events).toContain("greatweaver-stop");
    expect(boss.answers.length).toBeGreaterThan(5);
    expect(greatWeaverBodies(boss).at(-1)?.radius).toBe(BOSS.climb.radius);
    expect(typesOf(run(fight, 1.2))).toContain("greatweaver-answer");
    // She drops again.
    until(fight, "soaring", 4);
  });

  it("climb: over a dead hole her shadow stays on the strong thread beside it", () => {
    const fight = greatWeaverAttack(5, "climb");
    const { state, boss } = fight;
    const knot = knotOf(boss.hub, 12);
    until(fight, "soaring");
    Object.assign(state.player, knot);
    until(fight, "landed");
    expect(holeAt(boss, boss)).toBe(-1);
  });

  it.each([0, 1])("pour: her young run over the web in a pattern (%i)", (turn) => {
    const fight = greatWeaverAttack(4, "pour");
    const { state, boss } = fight;
    if (turn === 1) boss.side = boss.side === 1 ? -1 : 1;
    runUntil(state, () => youngOf(state).length > 0);
    expect(youngOf(state).length).toBeGreaterThan(20);
    expect(youngOf(state).length).toBeLessThanOrEqual(WEAVERLING.most);
    // Her back is bare: she takes the whole damage.
    expect(greatWeaverDamage(boss, 10)).toBe(10);
    until(fight, "standing");
    runUntil(state, () => youngOf(state).length === 0, 9);
  });

  it("throws nothing out of the field", () => {
    const { state, boss } = greatWeaverPhase(2);
    Object.assign(state.player, { x: 780, y: -430 });
    for (const number of [0, 1, 2]) {
      throwNet(state, boss, number, []);
      throwCocoon(state, boss, number, []);
    }
    const thrown = state.enemies.filter(
      (enemy) => enemy.kind === "weavernet" || enemy.kind === "weavercocoon",
    );
    expect(thrown).toHaveLength(6);
    for (const { toX, toY } of thrown) {
      expect(Math.abs(toX)).toBeLessThan(760);
      expect(Math.abs(toY)).toBeLessThan(410);
    }
  });
});

describe("her phases", () => {
  it("a new phase stops her attack and her harp: she goes to her hub and cries", () => {
    const fight = greatWeaverAttack(1, "harp");
    const { state, boss } = fight;
    runUntil(state, () => boss.strings.length > 0);
    hurtWeaverTo(fight, BOSS.phases[2].from - 0.001);
    expect(boss).toMatchObject({ phase: 2, state: "raging", strings: [], left: 0 });
    expect(greatWeaverCry(boss)).toBe(BOSS.rageSeconds);
    until(fight, "standing");
    expect(boss.x).toBeCloseTo(0);
  });

  it("in phase 4 her young sit on her back and take a part of the damage", () => {
    const { boss } = greatWeaverPhase(4);
    expect(greatWeaverDamage(boss, 10)).toBeCloseTo(10 * BOSS.damage.young);
  });

  it("in phase 5 parts of her web tear for good", () => {
    const { boss } = greatWeaverPhase(5);
    const gone = boss.panels.flatMap(({ state }, panel) => (state === "gone" ? [panel] : []));
    expect(gone).toEqual(BOSS.lastTear);
  });

  it("her death brings a shower of pollen", () => {
    const fight = greatWeaverPhase(5);
    const { state, boss } = fight;
    const events: SimEvent[] = [];
    hurt(state, boss, boss.hitPoints + 1, events);
    expect(boss.hitPoints).toBeLessThanOrEqual(0);
    expect(state.showers).toMatchObject([{ clumps: BOSS.lootClumps }]);
    state.enemies = [];
    expect(greatWeaverOf(state)).toBeUndefined();
  });
});

describe("her legs", () => {
  it("each foot stands still on its thread while she walks, and some step at the same time", () => {
    const fight = greatWeaverAttack(1, "harp");
    const { state, boss } = fight;
    until(fight, "walking", 4);
    let most = 0;
    let least = 8;
    runUntil(state, () => {
      const lifted = boss.feet.filter(({ step }) => step !== null).length;
      if (boss.stateTicks > 20) {
        most = Math.max(most, lifted);
        least = Math.min(least, lifted);
      }
      return boss.state !== "walking";
    });
    expect(most).toBeGreaterThan(1);
    expect(least).toBeLessThan(8);
    run(fight, 0.3);
    for (const foot of boss.feet) {
      const far = Math.hypot(foot.x - boss.x, foot.y - boss.y);
      expect(far).toBeGreaterThan(90);
      expect(far).toBeLessThan(430);
    }
  });
});
