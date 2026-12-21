import { describe, expect, test } from "vitest";
import { LEAF_NYMPH, WALKING_LEAF } from "../content/walkingleaf.ts";
import { BOSS_WAVES, FIRST_WAVE } from "../content/waves.ts";
import { fightWalkingLeaf } from "./bot-walkingleaf.ts";
import { TICKS_PER_SECOND } from "./field.ts";
import { createState, type WalkingLeaf } from "./state.ts";
import { newEgg } from "./walkingleaf-brood.ts";

/** A fight with the boss on her line over Seven, in this state. */
function fight(changes: Partial<WalkingLeaf>) {
  const state = createState(1, BOSS_WAVES.walkingleaf);
  state.enemies = state.enemies.filter((enemy) => enemy.kind === "walkingleaf");
  const boss = state.enemies.find((enemy): enemy is WalkingLeaf => enemy.kind === "walkingleaf")!;
  Object.assign(boss, { x: 0, y: 200, aimX: 0, aimY: -1, up: 1, entered: true }, changes);
  Object.assign(state.player, { x: 10, y: -200 });
  return { state, boss, want: { x: 0, y: -200 } };
}

describe("the bot against the Walking Leaf", () => {
  test("without her, and while she walks on her line, the bot goes on as it wants", () => {
    expect(fightWalkingLeaf(createState(1, FIRST_WAVE), { x: 0, y: 0 })).toBeUndefined();
    const { state, want } = fight({ state: "walking" });
    expect(fightWalkingLeaf(state, want)).toBeUndefined();
  });

  test("it gets out of the reach of her landing when it sees that the mark is fixed", () => {
    const glide = { state: "gliding", markX: 0, markY: -200, fromX: 0, fromY: 200 } as const;
    const early = fight({ ...glide, stateTicks: 10 });
    expect(fightWalkingLeaf(early.state, early.want)).toBeUndefined();
    const late = fight({ ...glide, stateTicks: Math.round(1.2 * TICKS_PER_SECOND) });
    const out = fightWalkingLeaf(late.state, late.want)!;
    expect(Math.hypot(out.x, out.y + 200)).toBeGreaterThan(WALKING_LEAF.glide.reach);
  });

  test("it keeps off her body when she lies near it, and away from a nymph that runs at it", () => {
    const landed = fight({ state: "landed", stateTicks: 30, x: 0, y: -200 });
    const off = fightWalkingLeaf(landed.state, landed.want)!;
    expect(Math.hypot(off.x, off.y + 200)).toBeGreaterThan(WALKING_LEAF.radius);
    const { state, want } = fight({ state: "walking" });
    const nymph = newEgg(state, { x: 0, y: -190 }, { x: 0, y: -190 });
    nymph.state = "running";
    state.enemies.push(nymph);
    const away = fightWalkingLeaf(state, want)!;
    expect(Math.hypot(away.x, away.y + 190)).toBeGreaterThan(LEAF_NYMPH.radius);
    // An egg on the floor does not hurt.
    nymph.state = "lying";
    expect(fightWalkingLeaf(state, want)).toBeUndefined();
  });

  test("it looks for a way through many drops, and stays in the field", () => {
    const { state, want } = fight({ state: "walking" });
    for (const x of [-30, 10, 50])
      state.drops.push({
        ...{ x, y: -150, prevX: x, prevY: -150 },
        ...{ speedX: 0, speedY: -300, radius: 12 },
      });
    const place = fightWalkingLeaf(state, want)!;
    expect(Math.hypot(place.x - want.x, place.y - want.y)).toBeGreaterThan(40);
    const corner = fight({ state: "landed", stateTicks: 30, x: 760, y: -400 });
    Object.assign(corner.state.player, { x: 750, y: -400 });
    const safe = fightWalkingLeaf(corner.state, { x: 750, y: -400 })!;
    expect(safe.x).toBeLessThanOrEqual(760);
    expect(safe.y).toBeGreaterThanOrEqual(-410);
  });
});
