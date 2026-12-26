import { expect, test } from "vitest";
import { TALISMAN, TALISMANS } from "../content/talismans.ts";
import { LOOT } from "../content/tuning.ts";
import { BOSS_WAVES } from "../content/waves.ts";
import { isTalismanOn, talismanOf } from "./talisman-signs.ts";
import { createState, type GameState } from "./state.ts";

const AT = { x: 0, y: 0 };

test("knows the talisman that worked in an event", () => {
  expect(talismanOf({ type: "talisman-worked", talisman: "cherries", ...AT })).toBe("cherries");
  expect(talismanOf({ type: "acorn-broken", ...AT })).toBe("acorn");
  expect(talismanOf({ type: "scarab-saved", ...AT })).toBe("scarab");
  expect(talismanOf({ type: "maple-strike", ...AT })).toBe("maple");
  expect(talismanOf({ type: "nettle-burst", ...AT })).toBe("nettle");
  expect(talismanOf({ type: "airbell-burst", ...AT })).toBe("airbell");
  expect(talismanOf({ type: "rubber-bounce", ...AT })).toBe("rubber");
  expect(talismanOf({ type: "player-hit" })).toBeNull();
});

/** A game in which Seven wears all talismans, with nothing in the field. */
function wearingAll(): GameState {
  const state = createState();
  state.player.talismans = [...TALISMANS];
  state.enemies = [];
  return state;
}

test("is on only while a talisman works all the time, and only when Seven wears it", () => {
  const state = wearingAll();
  const { player } = state;
  // The thistle head works all the time.
  for (const talisman of TALISMANS) {
    expect(isTalismanOn(state, talisman)).toBe(talisman === "thistle");
  }

  player.spots = TALISMAN.horn.spots;
  expect(isTalismanOn(state, "horn")).toBe(true);

  state.drops = [
    { ...player, prevX: player.x, prevY: player.y, speedX: 0, speedY: -200, radius: 8 },
  ];
  expect(isTalismanOn(state, "pearl")).toBe(true);

  player.weapon = "seeds";
  player.gauges.seeds.locked = true;
  expect(isTalismanOn(state, "wing")).toBe(true);
  player.weapon = "spray";
  expect(isTalismanOn(state, "wing")).toBe(false);

  const x = player.x + LOOT.magnetDistance + 60;
  state.loot = [
    {
      kind: "pollen",
      grains: 1,
      bounces: 0,
      restTicks: 0,
      x,
      y: player.y,
      prevX: x,
      prevY: player.y,
      speedX: 0,
      speedY: 0,
      radius: 6,
    },
  ];
  expect(isTalismanOn(state, "amber")).toBe(true);

  player.inAirbell = true;
  player.safeTicks = 10;
  expect(isTalismanOn(state, "airbell")).toBe(true);

  // The tooth of the stag beetle glows while a boss lives.
  const boss = createState(1, BOSS_WAVES.seedcracker);
  boss.player.talismans = ["tooth"];
  expect(isTalismanOn(boss, "tooth")).toBe(true);
  boss.enemies[0]!.hitPoints = 0;
  expect(isTalismanOn(boss, "tooth")).toBe(false);

  player.talismans = [];
  for (const talisman of TALISMANS) expect(isTalismanOn(state, talisman)).toBe(false);
});
