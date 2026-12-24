import { describe, expect, test } from "vitest";
import { CADDIS as BOSS, type CaddisAttack } from "../content/caddis.ts";
import { BOSS_WAVES } from "../content/waves.ts";
import { cryLengthOf } from "./boss-bar.ts";
import { isCoatProof } from "./boss.ts";
import {
  caddisDamage,
  caddisRadius,
  isCaddisHarmless,
  isCaddisOpen,
  isCaddisUntouchable,
  windPart,
} from "./caddis.ts";
import {
  caddisOf,
  fitPiece,
  frontRow,
  houseOf,
  PIECES,
  placeOf,
  setHouse,
} from "./caddis-house.ts";
import { netsOf } from "./caddis-nets.ts";
import { partDamage, partTarget, partTube } from "./caddis-parts.ts";
import type { SimEvent } from "./events.ts";
import { FIELD } from "./field.ts";
import { wrap } from "./cocoons.ts";
import { hurt } from "./hits.ts";
import { createState, type CaddisPart, type CaddisThing } from "./state.ts";
import { runUntil } from "./testing.ts";

const PHASE_NUMBERS = [1, 2, 3] as const;
type Phase = (typeof PHASE_NUMBERS)[number];

/** The boss fight. Nothing can hurt Seven. `again`: a new try, with the short entrance. */
function fight(again = false) {
  const state = createState(1, BOSS_WAVES.caddis, { again });
  state.player.immortal = true;
  Object.assign(state.player, { x: 0, y: -250 });
  const boss = caddisOf(state)!;
  const parts = () =>
    state.enemies.filter((enemy): enemy is CaddisPart => enemy.kind === "caddispart");
  const things = () =>
    state.enemies.filter((enemy): enemy is CaddisThing => enemy.kind === "caddisthing");
  return { state, boss, parts, things };
}

/** The fight in a phase: it crawls (or swims), and its next attack is this one. */
function attacking(phase: Phase, attack: CaddisAttack) {
  const now = fight(true);
  const { boss } = now;
  fitPiece(boss, 1, "button", 1);
  const attacks: readonly CaddisAttack[] = BOSS.phases[phase].attacks;
  Object.assign(boss, {
    ...{ state: phase === 3 ? "swimming" : "crawling", stateTicks: 1, out: 1, phase },
    ...{ attacks: attacks.indexOf(attack), attackTicks: 1 },
    hitPoints: BOSS.hitPoints * (BOSS.phases[phase].from - 0.01),
  });
  setHouse(boss, { x: 0, y: 190 });
  if (phase === 3) Object.assign(boss, { x: 0, y: 190 });
  return now;
}

const countOf = (events: readonly SimEvent[], type: SimEvent["type"]) =>
  events.filter((event) => event.type === type).length;

/** It is in this state. */
const isIn = (now: ReturnType<typeof fight>, state: string) => () => now.boss.state === state;

test("no attack comes two times in a row, also from the end of an order to its start", () => {
  for (const phase of PHASE_NUMBERS) {
    const attacks: readonly CaddisAttack[] = BOSS.phases[phase].attacks;
    attacks.forEach((attack, index) => {
      expect(attack).not.toBe(attacks[(index + 1) % attacks.length]);
    });
  }
});

describe("the entrance of the Master Builder", () => {
  test("it fits its last piece, sees Seven and cries out: nothing hurts it or Seven before", () => {
    const now = fight();
    const { state, boss } = now;
    expect(boss.pieces.filter(({ look }) => look === null)).toHaveLength(1);
    const events = runUntil(state, isIn(now, "roaring"));
    expect(countOf(events, "caddis-peek")).toBe(1);
    expect(countOf(events, "caddis-clack")).toBe(1);
    expect(boss.pieces.every(({ look }) => look !== null)).toBe(true);
    expect(cryLengthOf(boss)).toBe(BOSS.roarSeconds);
    expect(isCaddisUntouchable(boss)).toBe(true);
    expect(isCaddisHarmless(boss)).toBe(true);
    expect(caddisDamage(boss, 10)).toBe(0);
    const [part] = now.parts();
    expect(part!.state).toBe("calm");
    expect(partDamage(part!, "stone", 10)).toBe(0);
    runUntil(state, isIn(now, "crawling"));
    expect(cryLengthOf(boss)).toBeNull();
    expect(isCaddisHarmless(boss)).toBe(false);
  });

  test("a new try has a short entrance", () => {
    const seconds = (again: boolean) => {
      const now = fight(again);
      runUntil(now.state, isIn(now, "crawling"));
      return now.state.tick / 120;
    };
    expect(seconds(true)).toBeLessThan(seconds(false) - 2);
  });
});

describe("the house of the Master Builder takes the shots", () => {
  test("a piece breaks off and floats in the water; only its hole costs the boss life", () => {
    const { state, boss, parts, things } = attacking(1, "skip");
    boss.attackTicks = 1e6;
    runUntil(state, () => parts()[2]!.state === "piece");
    const part = parts()[2]!;
    const full = boss.hitPoints;
    const events: SimEvent[] = [];
    const piece = boss.pieces[placeOf(frontRow(boss), 2)]!;
    const target = partTarget(part);
    hurt(state, part, piece.hitPoints - 1, events);
    expect(piece.look).not.toBeNull();
    hurt(state, part, 5, events);
    expect(piece.look).toBeNull();
    expect(boss.hitPoints).toBe(full);
    expect(countOf(events, "caddis-off")).toBe(1);
    runUntil(state, () => things()[0]?.state === "drifting");
    expect(part.state).toBe("hole");
    expect(partTarget(part)).toBeGreaterThan(target);
    expect(partTube(part)).toHaveLength(1);
    hurt(state, part, 100, events);
    expect(boss.hitPoints).toBeCloseTo(full - 100 * BOSS.damage.hole);
    // A blast is weaker, and a weak moment makes it stronger.
    expect(partDamage(part, "blast", 10)).toBeLessThan(partDamage(part, "stone", 10));
    part.open = true;
    expect(partDamage(part, "stone", 10)).toBe(10 * BOSS.damage.open);
    expect(isCoatProof("caddispart")).toBe(true);
    expect(isCoatProof("mosquitodouble")).toBe(true);
    expect(isCoatProof("ant")).toBe(false);
  });

  test("its head is hard with a house, and soft without one", () => {
    const { boss } = attacking(1, "skip");
    expect(caddisDamage(boss, 10)).toBeCloseTo(10 * BOSS.damage.head);
    boss.phase = 3;
    expect(caddisDamage(boss, 10)).toBeCloseTo(10 * BOSS.damage.naked);
    boss.state = "dizzy";
    expect(caddisDamage(boss, 10)).toBeCloseTo(10 * BOSS.damage.open);
  });

  test("it turns a torn row away from Seven, and pulls loose pieces back into its holes", () => {
    const now = attacking(1, "skip");
    const { state, boss, parts } = now;
    boss.attackTicks = 1e6;
    runUntil(state, () => parts()[0]!.state === "piece");
    for (const part of parts().slice(0, 5)) hurt(state, part, 500, []);
    runUntil(state, () => parts()[0]!.state === "hole");
    hurt(state, parts()[0]!, BOSS.hitPoints * BOSS.twist.damage + 50, []);
    expect(
      countOf(
        runUntil(state, () => parts()[0]!.state === "piece"),
        "caddis-twist",
      ),
    ).toBe(1);
    boss.attackTicks = 1;
    runUntil(state, isIn(now, "mending"));
    const events = runUntil(
      state,
      () => boss.pieces.filter(({ look }) => look === null).length < 5,
    );
    expect(countOf(events, "caddis-thread")).toBeGreaterThan(0);
    // Then it attacks: it does not mend two times in a row.
    runUntil(state, isIn(now, "winding"));
  });

  test("it turns round at the side of the field, with its head past Seven", () => {
    const now = attacking(1, "skip");
    const { state, boss } = now;
    boss.attackTicks = 1e6;
    setHouse(boss, { x: BOSS.crawl.edge + 5, y: 190 });
    runUntil(state, isIn(now, "turning"));
    let low = Infinity;
    runUntil(state, () => {
      low = Math.min(low, boss.y);
      return boss.state === "crawling";
    });
    expect(low).toBeLessThan(120);
    expect(boss.aimX).toBeLessThan(0);
  });
});

describe("the attacks with a house", () => {
  test("it throws its skipping stones one after the other, the first one at Seven", () => {
    const now = attacking(1, "skip");
    const { state, boss, things } = now;
    runUntil(state, isIn(now, "winding"));
    expect(boss.holds).toBe("slate");
    runUntil(state, () => windPart(boss) > 0.7);
    const events = runUntil(state, () => things().length === 1);
    const [stone] = things();
    const near = stone!.path.map(({ x, y }) => Math.hypot(x, y + 250));
    expect(Math.min(...near)).toBeLessThan(2);
    events.push(...runUntil(state, isIn(now, "crawling")));
    expect(countOf(events, "caddis-throw")).toBe(BOSS.phases[1].stones);
    expect(boss.holds).toBeNull();
  });

  test("it rolls as a log through its marked lane, knocks at the edge, and is dizzy", () => {
    const now = attacking(1, "log");
    const { state, boss } = now;
    runUntil(state, isIn(now, "tucking"));
    const way = [...boss.path];
    expect(way).toHaveLength(BOSS.phases[1].ways);
    // A weak piece falls off after the roll.
    boss.pieces[placeOf(0, 3)]!.hitPoints = 1;
    const events = runUntil(state, isIn(now, "dizzy"));
    expect(countOf(events, "caddis-roll")).toBe(1);
    expect(countOf(events, "caddis-knock")).toBe(way.length);
    expect(Math.hypot(houseOf(boss).x - way.at(-1)!.x)).toBeLessThan(1);
    expect(boss.pieces[placeOf(0, 3)]!.look).toBeNull();
    expect(isCaddisOpen(boss)).toBe(true);
    expect(isCaddisHarmless(boss)).toBe(true);
    runUntil(state, isIn(now, "crawling"));
  });

  test("it spins a net and builds behind it with things of the brook", () => {
    const now = attacking(2, "net");
    const { state, boss } = now;
    for (const index of [8, 9, 10]) Object.assign(boss.pieces[index]!, { look: null });
    runUntil(state, isIn(now, "building"));
    expect(netsOf(state).length).toBeGreaterThan(3);
    const events = runUntil(state, isIn(now, "crawling"));
    expect(countOf(events, "caddis-clack")).toBeGreaterThanOrEqual(2);
  });

  test("it throws two buttons, and flicks its marble", () => {
    const button = attacking(2, "button");
    runUntil(button.state, () => button.things().length > 0);
    expect(button.things().map(({ side }) => side)).toEqual([-1, 1]);
    const marble = attacking(2, "marble");
    runUntil(marble.state, isIn(marble, "winding"));
    expect(marble.boss.holds).toBe("marble");
    const thrown = runUntil(marble.state, () => marble.things().length > 0);
    expect(countOf(thrown, "caddis-marble")).toBe(1);
  });

  test("it swings its lead and goes on after the throw; when the fire tears the thread, it is dizzy", () => {
    const swung = attacking(2, "wreck");
    const events = runUntil(swung.state, () => swung.things()[0]?.state === "flung", 12);
    expect(countOf(events, "caddis-wreck")).toBe(1);
    expect(countOf(events, "caddis-sweep")).toBe(BOSS.wreck.swings);
    runUntil(swung.state, isIn(swung, "crawling"));
    // In a net of silk, it does not move when the lead leaves. Nobody tore the thread: it is not dizzy.
    const wrapped = attacking(2, "wreck");
    runUntil(wrapped.state, () => wrapped.things()[0]?.leg === BOSS.wreck.swings);
    wrap(wrapped.state, wrapped.boss, 2.5);
    const silent = runUntil(wrapped.state, isIn(wrapped, "crawling"), 12);
    expect(countOf(silent, "caddis-plonk")).toBe(0);
    const torn = attacking(2, "wreck");
    runUntil(torn.state, () => torn.things()[0]?.state === "sweeping");
    // Seven shot it down.
    torn.state.enemies = torn.state.enemies.filter(({ kind }) => kind !== "caddisthing");
    const fall = runUntil(torn.state, isIn(torn, "dizzy"));
    expect(countOf(fall, "caddis-plonk")).toBe(1);
    expect(isCaddisOpen(torn.boss)).toBe(true);
    runUntil(torn.state, isIn(torn, "crawling"));
  });
});

describe("the new phases", () => {
  test("phase 2: it builds a new house in its cry; the things in the water are gone", () => {
    const now = attacking(1, "skip");
    const { state, boss, things } = now;
    runUntil(state, () => things().length > 0);
    boss.hitPoints = BOSS.hitPoints * BOSS.phases[2].from + 1;
    for (let index = 0; index < 4; index++) Object.assign(boss.pieces[index]!, { look: null });
    boss.phase = 1;
    hurt(state, boss, 100, []);
    expect(boss).toMatchObject({ phase: 2, state: "raging" });
    expect(cryLengthOf(boss)).toBe(BOSS.rageSeconds);
    runUntil(state, () => things().length === 0, 1);
    runUntil(state, isIn(now, "crawling"));
    expect(boss.pieces.every(({ look }) => look !== null)).toBe(true);
  });

  test("phase 3: its house bursts, a help falls, and its soft body follows its head as a chain", () => {
    const now = attacking(2, "net");
    const { state, boss, parts } = now;
    runUntil(state, () => netsOf(state).length > 0);
    boss.hitPoints = BOSS.hitPoints * BOSS.phases[3].from + 1;
    const events: SimEvent[] = [];
    hurt(state, boss, 100, events);
    expect(countOf(events, "caddis-burst")).toBe(1);
    expect(boss.pieces.every(({ look }) => look === null)).toBe(true);
    expect(state.loot.length).toBeGreaterThan(0);
    runUntil(state, isIn(now, "swimming"));
    expect(netsOf(state)).toHaveLength(0);
    runUntil(state, () => parts()[0]!.state === "body", 1);
    let before: { x: number; y: number } = boss;
    for (const part of parts()) {
      const far = part.column === 0 ? BOSS.naked.neck : BOSS.naked.apart;
      expect(Math.hypot(part.x - before.x, part.y - before.y)).toBeCloseTo(far);
      expect(partTube(part)).toHaveLength(0);
      before = part;
    }
    expect(partDamage(parts()[0]!, "stone", 10)).toBeCloseTo(10 * BOSS.damage.naked);
  });

  test("it dies through a hit on its body too: pollen falls, and the fight is over", () => {
    const now = attacking(3, "dart");
    const { state, boss, parts } = now;
    boss.attackTicks = 1e6;
    runUntil(state, () => parts()[2]!.state === "body");
    boss.hitPoints = 5;
    hurt(state, parts()[2]!, 100, []);
    const events = runUntil(state, () => caddisOf(state) === undefined, 1);
    expect(events).toContainEqual(expect.objectContaining({ type: "enemy-died", kind: "caddis" }));
    expect(state.showers).toHaveLength(1);
  });
});

describe("the attacks without a house", () => {
  test("it darts past Seven and back up, then it pants", () => {
    const now = attacking(3, "dart");
    const { state, boss } = now;
    runUntil(state, isIn(now, "coiling"));
    expect(boss.path.length).toBeGreaterThan(10);
    runUntil(state, isIn(now, "darting"));
    let low = Infinity;
    const events = runUntil(state, () => {
      low = Math.min(low, boss.y);
      return boss.state === "panting";
    });
    expect(low).toBeLessThan(-250);
    expect(boss.y).toBeGreaterThan(100);
    expect(countOf(events, "caddis-dart")).toBe(BOSS.dart.count - 1);
    runUntil(state, isIn(now, "swimming"));
  });

  test("it turns its back and kicks fans of gravel; the next fan flies through the gaps", () => {
    const now = attacking(3, "gravel");
    const { state } = now;
    const events = runUntil(state, () => state.drops.length > 0);
    expect(state.drops.length).toBe(BOSS.gravel.grains);
    expect(state.drops.every(({ look }) => look === "gravel")).toBe(true);
    events.push(...runUntil(state, isIn(now, "swimming")));
    expect(countOf(events, "caddis-kick")).toBe(BOSS.gravel.fans);
  });

  test.each([
    ["cap", "capping", "hiding"],
    ["top", "shelling", "whirling"],
  ] as const)(
    "in its hat (%s), nothing hurts it, and the shots come back",
    (attack, puts, holds) => {
      const now = attacking(3, attack);
      const { state, boss } = now;
      runUntil(state, isIn(now, puts));
      // While it puts the hat on, shots still hurt it.
      expect(caddisDamage(boss, 10)).toBeGreaterThan(0);
      runUntil(state, isIn(now, holds));
      expect(caddisRadius(boss)).toBeGreaterThan(BOSS.radius);
      expect(caddisDamage(boss, 10)).toBe(0);
      const { hitPoints } = boss;
      const drops = state.drops.length;
      const events: SimEvent[] = [];
      const shoot = () => hurt(state, boss, caddisDamage(boss, 10), events);
      shoot();
      shoot();
      // Two hits at the same time: only one comes back. It flies at Seven.
      expect(countOf(events, "caddis-mirror")).toBe(1);
      expect(state.drops).toHaveLength(drops + 1);
      const { x, y, speedX, speedY } = state.drops.at(-1)!;
      const angle = Math.atan2(state.player.y - y, state.player.x - x);
      expect(Math.atan2(speedY, speedX)).toBeCloseTo(angle);
      runUntil(state, () => boss.mirrorTicks === 0);
      shoot();
      expect(countOf(events, "caddis-mirror")).toBe(2);
      expect(boss.hitPoints).toBe(hitPoints);
    },
  );

  test("at the end of its hiding, it throws the cap too", () => {
    const now = attacking(3, "cap");
    runUntil(now.state, isIn(now, "hiding"));
    runUntil(now.state, () => now.things().some(({ look }) => look === "cap"));
    expect(now.boss.hat).toBeNull();
  });

  test("it spins after Seven in a snail shell and stays in the field; then it is dizzy", () => {
    const now = attacking(3, "top");
    const { state, boss, parts } = now;
    Object.assign(state.player, { x: 770, y: -300 });
    runUntil(state, isIn(now, "whirling"));
    expect(partDamage(parts()[0]!, "stone", 10)).toBe(0);
    const start = { x: boss.x, y: boss.y };
    let most = 0;
    runUntil(state, () => {
      most = Math.max(most, boss.x);
      return boss.state === "dizzy";
    });
    expect(most).toBeGreaterThan(start.x + 200);
    expect(most).toBeLessThan(FIELD.width / 2);
    expect(state.drops.length).toBeGreaterThan(4);
    runUntil(state, isIn(now, "swimming"));
    expect(boss.hat).toBeNull();
  });
});

test("the house has 24 places", () => {
  expect(PIECES).toBe(BOSS.house.rows * BOSS.house.columns);
  expect(PIECES).toBeGreaterThanOrEqual(16);
});
