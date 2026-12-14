import { expect, test, vi } from "vitest";
import { BOTTLE_THINGS } from "../content/bottles.ts";
import { bottleEffects, isBottleEvent, type BottleEvent } from "./bottle-effects.ts";
import type { Burst, Particles } from "./particles.ts";

const at = { x: 10, y: 20 };
/** The bursts of an event, and its shake. */
const effectsOf = (event: BottleEvent) => {
  const burst = vi.fn<(x: number, y: number, burst: Burst) => void>();
  const shake = bottleEffects(event, { burst } as unknown as Particles);
  return { bursts: burst.mock.calls.map(([, , look]) => look), shake };
};

test("only the events of the bottle run have its effects", () => {
  expect(isBottleEvent({ type: "bottle-knock", id: 1, ...at })).toBe(true);
  expect(isBottleEvent({ type: "bowled", chain: 1, ...at })).toBe(false);
});

test("a stone on thick glass gives a few sparks, sparkling wine also foams", () => {
  const plain = effectsOf({ type: "bottle-clink", id: 1, foam: false, ...at });
  const foam = effectsOf({ type: "bottle-clink", id: 1, foam: true, ...at });
  expect(plain.shake).toBe(0);
  expect(foam.bursts.length).toBe(plain.bursts.length + 1);
});

test("each thing breaks into splinters and its own colors, a thick one with more shake", () => {
  const colors = BOTTLE_THINGS.map((thing) => {
    const { bursts } = effectsOf({ type: "bottle-break", thing, ...at });
    expect(bursts.length).toBe(3);
    return bursts.at(-1)?.colors[0]?.getHexString();
  });
  expect(new Set(colors).size).toBeGreaterThan(3);
  const shakeOf = (thing: "glass" | "wine") =>
    effectsOf({ type: "bottle-break", thing, ...at }).shake;
  expect(shakeOf("wine")).toBeGreaterThan(shakeOf("glass"));
});

test("the corks pop, at the finish with paper snippets, and a wasp or Seven hits a thing", () => {
  const onWay = effectsOf({ type: "bottle-pop", party: false, ...at });
  const party = effectsOf({ type: "bottle-pop", party: true, ...at });
  expect(party.bursts.length).toBe(onWay.bursts.length + 1);
  expect(effectsOf({ type: "bottle-knock", id: 1, ...at }).shake).toBeGreaterThan(0.1);
  expect(effectsOf({ type: "chaser-crash", id: 1, ...at }).bursts.length).toBe(2);
});
