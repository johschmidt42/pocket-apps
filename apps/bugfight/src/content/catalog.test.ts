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
    expect(CATALOG_PARTS).toEqual(["chapter1", "chapter2", "chapter3", "chapter4", "chapter5"]);
    expect(partsOf(stepsOfUpgrade("strength"))).toEqual([
      "chapter1",
      "chapter1",
      "chapter2",
      "chapter3",
      "chapter4",
    ]);
    expect(partsOf(stepsOfUpgrade("charges"))).toEqual(["chapter2", "chapter3"]);
    for (const name of UPGRADE_NAMES) {
      expect(stepsOfUpgrade(name).map(({ price }) => price)).toEqual(UPGRADES[name].prices);
    }
  });

  test("a way is free at its fork, or it costs a lot after the other choice; later steps can come later", () => {
    expect(stepsOfWay("pierce", {})).toEqual([
      { step: 1, price: 0, part: "chapter1" },
      { step: 2, price: 200, part: "chapter2" },
      { step: 3, price: 300, part: "chapter3" },
    ]);
    expect(stepsOfWay("split", { pierce: 2 })[0]).toMatchObject({ price: 250 });
    expect(stepsOfWay("pierce", { pierce: 2 })[0]).toMatchObject({ price: 0 });
    expect(partsOf(stepsOfWay("chili", {}))).toEqual(["chapter4", "chapter5", "chapter5"]);
  });

  test("the rocket is there from the start; the other special weapons and the talismans come later", () => {
    expect(stepsOfSpecial("rocket")).toEqual([{ step: 1, price: 0, part: "chapter1" }]);
    expect(stepsOfSpecial("silk")).toEqual([{ step: 1, price: 90, part: "chapter1" }]);
    expect(stepsOfSpecial("berries")).toEqual([{ step: 1, price: 120, part: "chapter3" }]);
    expect(stepsOfSpecial("balsam")).toEqual([{ step: 1, price: 120, part: "chapter4" }]);
    expect(stepsOfSpecial("cork")).toEqual([{ step: 1, price: 130, part: "chapter5" }]);
    expect(firstTalismans()).toBe("chapter1");
    expect(firstLoop()).toBe("chapter3");
  });
});
