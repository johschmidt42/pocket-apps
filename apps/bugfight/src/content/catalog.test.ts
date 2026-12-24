import { describe, expect, test } from "vitest";
import {
  CATALOG_PARTS,
  firstLoop,
  firstTalismans,
  stepsOfSpecial,
  stepsOfUpgrade,
  stepsOfWay,
} from "./catalog.ts";
import { UPGRADE_NAMES, UPGRADES } from "./upgrades.ts";

const partsOf = (steps: { part: string | null }[]) => steps.map(({ part }) => part);

describe("the overview of all that the mechanic sells", () => {
  test("each step of an upgrade stands in the first chapter that sells it", () => {
    expect(CATALOG_PARTS).toEqual([
      "chapter1",
      "chapter2",
      "chapter3",
      "chapter4",
      "chapter5",
      "chapter6",
      "chapter7",
      "chapter8",
      "chapter9",
    ]);
    expect(partsOf(stepsOfUpgrade("strength"))).toEqual([
      "chapter1",
      "chapter1",
      "chapter2",
      "chapter3",
      "chapter4",
      "chapter6",
      "chapter7",
      "chapter7",
    ]);
    expect(partsOf(stepsOfUpgrade("charges"))).toEqual(["chapter2", "chapter3"]);
    for (const name of UPGRADE_NAMES) {
      expect(stepsOfUpgrade(name).map(({ price }) => price)).toEqual(UPGRADES[name].prices);
    }
  });

  test("a way is free at its fork, or it costs a lot after the other choice; all its steps come with the fork", () => {
    expect(stepsOfWay("pierce", {})).toEqual([
      { step: 1, price: 0, part: "chapter1" },
      { step: 2, price: 150, part: "chapter1" },
      { step: 3, price: 250, part: "chapter1" },
      { step: 4, price: 500, part: "chapter1" },
    ]);
    expect(stepsOfWay("split", { pierce: 2 })[0]).toMatchObject({ price: 250 });
    expect(stepsOfWay("pierce", { pierce: 2 })[0]).toMatchObject({ price: 0 });
    expect(partsOf(stepsOfWay("fan", {}))).toEqual([
      "chapter4",
      "chapter4",
      "chapter4",
      "chapter4",
    ]);
    expect(partsOf(stepsOfWay("chili", {}))).toEqual(["chapter5", "chapter5", "chapter5"]);
  });

  test("one of the first two special weapons is free; the others come later, and each one has its own steps", () => {
    expect(stepsOfSpecial("rocket", ["rocket"])).toEqual([
      { step: 1, price: 0, part: "chapter1" },
      { step: 2, price: 120, part: "chapter1" },
      { step: 3, price: 200, part: "chapter1" },
      { step: 4, price: 500, part: "chapter1" },
    ]);
    expect(stepsOfSpecial("silk", ["rocket"])[0]).toEqual({ step: 1, price: 90, part: "chapter1" });
    expect(stepsOfSpecial("silk", [])[0]).toMatchObject({ price: 0 });
    // With both, only the first one was free.
    expect(stepsOfSpecial("rocket", ["silk", "rocket"])[0]).toMatchObject({ price: 90 });
    expect(stepsOfSpecial("silk", ["silk", "rocket"])[0]).toMatchObject({ price: 0 });
    for (const [special, price, part] of [
      ["berries", 120, "chapter3"],
      ["balsam", 120, "chapter4"],
      ["cork", 130, "chapter5"],
      ["doll", 130, "chapter6"],
      ["spring", 140, "chapter7"],
      ["vortex", 200, "chapter7"],
    ] as const) {
      expect(stepsOfSpecial(special, [])[0]).toEqual({ step: 1, price, part });
      expect(partsOf(stepsOfSpecial(special, [])).slice(1)).toEqual([part, part, part]);
    }
    expect(firstTalismans()).toBe("chapter1");
    expect(firstLoop()).toBe("chapter3");
  });
});
