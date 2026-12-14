import { describe, expect, test } from "vitest";
import { GIANT_MOSQUITO as BOSS, HATCHLING } from "../content/giantmosquito.ts";
import { createMosquitoPilot } from "./bot-giantmosquito.ts";
import { ticksOf, type Point } from "./enemy-helpers.ts";
import { inPhase } from "./giantmosquito-testing.ts";
import { distanceToLine } from "./geometry.ts";
import { legLanes } from "./giantmosquito.ts";
import { pushMark } from "./mosquito-stabs.ts";
import { sing, startSong } from "./mosquito-song.ts";
import { createState } from "./state.ts";

const WANT = { x: 0, y: -300 };

/** The place to which the bot flies in this fight. */
const choice = ({ state }: ReturnType<typeof inPhase>): Point =>
  createMosquitoPilot()(state, WANT)!;

function fight(phase: 1 | 2 | 3 | 4 | 5 = 1) {
  const game = inPhase(phase);
  Object.assign(game.state.player, WANT);
  return game;
}

describe("the bot against the giant mosquito", () => {
  test("without her it has nothing to do; while she only hovers, it goes where it wants", () => {
    expect(createMosquitoPilot()(createState(1), WANT)).toBeUndefined();
    expect(choice(fight())).toEqual(WANT);
  });

  test("it leaves a mark that stands still, and looks again only after a moment", () => {
    const game = fight();
    const pilot = createMosquitoPilot();
    expect(pilot(game.state, WANT)).toEqual(WANT);
    pushMark(game.boss, WANT, 0.2, "stab");
    expect(pilot(game.state, WANT)).toEqual(WANT);
    const { x, y } = choice(game);
    expect(Math.hypot(x - WANT.x, y - WANT.y)).toBeGreaterThan(BOSS.stab.radius + 15);
  });

  test("it lures her needle onto a leaf that is near, while the mark follows it", () => {
    const game = fight();
    const leaf = { id: 1, x: 190, y: -250, speedX: 0, ticks: 1000, sinkTicks: 0, hole: null };
    game.boss.pads = [leaf];
    game.boss.state = "aiming";
    pushMark(game.boss, WANT, 1.1, "stab");
    expect(choice(game)).toMatchObject({ x: 190, y: -250 });
    game.boss.marks[0]!.ticks = ticksOf(0.95);
    expect(choice(game)).not.toMatchObject({ x: 190, y: -250 });
  });

  test("it flies to the gap of the next ring", () => {
    const game = fight(3);
    startSong(game.state, game.boss);
    sing(game.state, game.boss, { x: 0, y: 200 }, "high", false, []);
    Object.assign(game.boss.rings[0]!, { gapX: 215, gap: Math.atan2(-470, 215), radius: 200 });
    expect(choice(game)).toMatchObject({ x: 215, y: BOSS.whine.gapY });
  });

  test("it leaves the lane of a leg, and the place to which her needles point", () => {
    const game = fight(2);
    Object.assign(game.boss, { state: "raising", aimX: 0.26, aimY: -0.966, fired: 1 });
    game.boss.stateTicks = ticksOf(BOSS.legs.nextSeconds) - 20;
    const lane = legLanes(game.boss)[2]!;
    const on = { x: (lane.from.x + lane.to.x) / 2, y: (lane.from.y + lane.to.y) / 2 };
    Object.assign(game.state.player, on);
    expect(distanceToLine(lane, choice(game))).toBeGreaterThan(BOSS.legs.half);
    Object.assign(game.state.player, WANT);
    Object.assign(game.boss, { state: "opening", fired: 0, markX: 0, markY: -300 });
    game.boss.stateTicks = ticksOf(BOSS.needles.openSeconds);
    expect(choice(game)).not.toEqual(WANT);
  });

  test("it leaves the way of a young mosquito that stings", () => {
    const game = fight(2);
    game.state.enemies.push({
      kind: "hatchling",
      ...{ id: 99, x: 0, y: -100, prevX: 0, prevY: -100, hitPoints: 1, delayTicks: 0, gasTicks: 0 },
      ...{ state: "warning", stateTicks: ticksOf(HATCHLING.warnSeconds), fromY: 0 },
      ...{ aimX: 0, aimY: -1 },
    });
    expect(Math.abs(choice(game).x)).toBeGreaterThan(HATCHLING.radius);
  });

  test("in the mist, it stays under the real one", () => {
    const game = fight(4);
    Object.assign(game.boss, { state: "dancing", x: 175 });
    expect(choice(game)).toEqual({ x: 175, y: -300 });
  });
});
