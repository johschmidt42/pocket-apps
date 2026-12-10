import { describe, expect, test } from "vitest";
import { ARGIOPE, WEAVER } from "../content/enemies.ts";
import { WAVES } from "../content/waves.ts";
import { NO_INPUT } from "./input.ts";
import { createState, type Argiope, type GameState } from "./state.ts";
import { step } from "./step.ts";
import { isBiting, isWebSpider, webOf } from "./weavers.ts";
import { cellAt, cellX, newWeb } from "./webs.ts";
import { runUntil } from "./testing.ts";

const spidersOf = (state: GameState): Argiope[] =>
  state.enemies.filter((enemy): enemy is Argiope => enemy.kind === "argiope");

/** A game with one wasp spider that sits in its finished web. Nothing can hurt Seven, and he is far to the side. */
function sittingSpider(): { state: GameState; spider: Argiope } {
  const state = createState(1, { argiopes: WAVES.argiopes.argiopes! });
  state.player.immortal = true;
  state.player.x = -760;
  const spider = spidersOf(state)[0]!;
  state.enemies = [spider];
  runUntil(state, () => spider.state === "sitting");
  return { state, spider };
}

/** A stone of Seven at this place, on its way up. */
function stone(state: GameState, x: number, y: number): void {
  state.seeds.push({
    x,
    y,
    prevX: x,
    prevY: y,
    speedX: 0,
    kind: "stone",
    pierce: 0,
    charged: false,
    hit: [],
    speedY: 0,
    radius: 7,
    damage: 8,
  });
}

describe("the wasp spiders", () => {
  test("spin a web with a band through the hub: the two middle cells", () => {
    const { state, spider } = sittingSpider();
    expect(spider.hitPoints).toBe(ARGIOPE.hitPoints);
    expect(isWebSpider(spider)).toBe(true);
    const web = webOf(state, spider)!;
    const band = web.cells.flatMap((cell, index) => (cell.band ? [index] : []));
    expect(band).toEqual([WEAVER.cells / 2 - 1, WEAVER.cells / 2]);
    // The web of an orb weaver has no band.
    expect(newWeb(1, 0, 0).cells.some((cell) => cell.band)).toBe(false);
  });

  test("a stone that hits the band bounces back down as a drop, and the band does not tear", () => {
    const { state, spider } = sittingSpider();
    const web = webOf(state, spider)!;
    const x = web.x + 15;
    const cell = cellAt(web, x);
    expect(web.cells[cell]!.band).toBe(true);
    stone(state, x, web.y - 50);
    const events = step(state, NO_INPUT);
    expect(events).toContainEqual({ type: "web-bounce", x, y: web.y - 50 });
    expect(state.drops).toHaveLength(1);
    expect(state.drops[0]!.speedY).toBe(-ARGIOPE.bounceSpeed);
    expect(web.cells[cell]!.strength).toBe(1);
    expect(spider.hitPoints).toBe(ARGIOPE.hitPoints);
  });

  test("a stone beside the band sticks in the web, as in the web of an orb weaver", () => {
    const { state, spider } = sittingSpider();
    const web = webOf(state, spider)!;
    const x = cellX(web, 1);
    stone(state, x, web.y + (x - web.x) * Math.tan(web.tilt));
    const events = step(state, NO_INPUT);
    expect(events).toContainEqual(expect.objectContaining({ type: "web-hit", id: web.id }));
    expect(state.drops).toHaveLength(0);
    expect(web.cells[1]!.strength).toBeLessThan(1);
  });

  test("bite as the orb weavers do when Seven is under them", () => {
    const { state, spider } = sittingSpider();
    state.player.x = spider.x;
    state.player.y = spider.y - 200;
    runUntil(state, () => isBiting(spider), 10);
    expect(spider.state).toBe("threatening");
  });
});
