import { expect, it } from "vitest";
import {
  FREE_TALISMANS,
  MOST_FREE_TALISMANS,
  TALISMAN,
  TALISMANS,
  thistleToughness,
  toggleFreeTalisman,
} from "./talismans.ts";

it("offers all talismans in the free play but the pollen pouch and the old key", () => {
  expect(FREE_TALISMANS).toEqual(TALISMANS.filter((one) => one !== "pouch" && one !== "key"));
  expect(FREE_TALISMANS).toContain("cherries");
});

it("puts a talisman on or takes it off, and a fourth one takes the place of the oldest one", () => {
  expect(toggleFreeTalisman([], "maple")).toEqual(["maple"]);
  expect(toggleFreeTalisman(["maple", "pearl"], "maple")).toEqual(["pearl"]);
  const full = toggleFreeTalisman(["maple", "pearl", "rubber"], "jelly");
  expect(full).toEqual(["pearl", "rubber", "jelly"]);
  expect(full).toHaveLength(MOST_FREE_TALISMANS);
});

it("puts no talisman of the campaign only on, and takes one away that came in", () => {
  expect(toggleFreeTalisman(["maple"], "pouch")).toEqual(["maple"]);
  expect(toggleFreeTalisman(["key", "maple"], "rubber")).toEqual(["maple", "rubber"]);
});

it("makes the enemies tougher with the thistle head on, and only then", () => {
  expect(thistleToughness(["maple", "thistle"])).toBe(TALISMAN.thistle.toughness);
  expect(thistleToughness(["maple"])).toBe(1);
});
