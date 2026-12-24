import { describe, expect, it } from "vitest";
import { WHIP_SPIDER } from "../content/spinners.ts";
import { cocoonToShoot, isUnderCocoon } from "./bot-hanging-cocoons.ts";
import { dodgeSpinners } from "./bot-spinners.ts";
import { distanceToLine } from "./geometry.ts";
import { isClosed } from "./hanging-cocoons.ts";
import { piecesOf } from "./spitters.ts";
import { createState } from "./state.ts";
import { runFor, runUntil } from "./testing.ts";
import { arcOf } from "./whipspiders.ts";

describe("the bot and the spiders of the cave", () => {
  it("has nothing to do without them", () => {
    expect(dodgeSpinners(createState(1), { x: 0, y: -140 })).toBeUndefined();
  });

  it("flies out of the arc of a whip", () => {
    const state = createState(1, { whipspiders: { count: 1, top: 385 } });
    Object.assign(state.player, { x: 0, y: -140 });
    runUntil(state, () => state.enemies[0]!.state === "coiling");
    runFor(state, 0.4);
    const spider = state.enemies[0]!;
    if (spider.kind !== "whipspider") throw new Error("No whip spider.");
    const arc = arcOf(spider)!;
    const place = dodgeSpinners(state, { x: 0, y: -140 })!;
    const far = Math.hypot(place.x - arc.x, place.y - arc.y);
    const off = Math.abs(Math.atan2(place.y - arc.y, place.x - arc.x) - arc.turn);
    expect(far > WHIP_SPIDER.crack.long || off > WHIP_SPIDER.crack.spread).toBe(true);
    expect(dodgeSpinners(state, { x: 0, y: -140 })).toBeDefined();
  });

  it("keeps off a sticky ribbon and off the line of the next one", () => {
    const state = createState(1, { spitters: { count: 1, top: 415 } });
    state.player.spots = 1000;
    Object.assign(state.player, { x: 0, y: -140 });
    const { spitter } = state.attacks;
    runUntil(state, () => state.enemies[0]!.state === "spitting");
    // The ribbon still flies: its line is no place to be.
    const { x, y, turn } = spitter.ribbons[0]!;
    const onLine = { x: x + Math.cos(turn) * 500, y: y + Math.sin(turn) * 500 };
    Object.assign(state.player, onLine);
    expect(dodgeSpinners(state, onLine)).toBeDefined();
    runUntil(state, () => spitter.ribbons[0]!.flown === spitter.ribbons[0]!.long);
    const { line } = piecesOf(spitter.ribbons[0]!).at(-2)!;
    Object.assign(state.player, { x: line.to.x + 80, y: line.to.y });
    const place = dodgeSpinners(state, line.to)!;
    for (const piece of piecesOf(spitter.ribbons[0]!))
      expect(distanceToLine(piece.line, place)).toBeGreaterThan(25);
  });
});

describe("the bot and the cocoons of the cave", () => {
  it("opens a cocoon with a firefly when enough enemies are there, and lets the spiderlings sleep", () => {
    const wave = { whipspiders: { count: 5, top: 385 } };
    const game = (guest: "firefly" | "spiderlings" | "larva") => {
      const state = createState(1, { ...wave, cocoons: { first: 0, guests: [guest] } });
      runUntil(state, () => state.enemies.every(({ state: now }) => now !== "waiting"));
      state.player.y = -500;
      return state;
    };
    const state = game("firefly");
    const cocoon = state.hangingCocoons.find((one) => isClosed(one) && one.y > -400)!;
    state.player.x = cocoon.x;
    expect(cocoonToShoot(state, 4)!.x).toBe(cocoon.x);
    expect(isUnderCocoon(state, cocoon)).toBe(true);
    expect(cocoonToShoot(state, 6)).toBeNull();
    const sleeping = game("spiderlings");
    sleeping.player.x = cocoon.x;
    expect(cocoonToShoot(sleeping, 1)).toBeNull();
    const larva = game("larva");
    larva.player.x = 0;
    expect(cocoonToShoot(larva, 1)).toBeNull();
    larva.player.x = cocoon.x;
    expect(cocoonToShoot(larva, 1)).not.toBeNull();
  });
});
