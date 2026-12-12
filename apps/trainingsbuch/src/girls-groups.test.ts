import { describe, expect, it } from "vitest";
import { CATALOG } from "./catalog.ts";
import { GIRLS_GROUPS, girlsSubgroups } from "./girls-groups.ts";
import type { Workout } from "./workouts.ts";

const GIRLS = CATALOG.filter((workout) => workout.category === "girls");

describe("groups of The Girls", () => {
  it("puts each Girl of the catalog into exactly one group", () => {
    const ids = GIRLS_GROUPS.flatMap((group) => group.ids);
    expect(new Set(ids).size).toBe(ids.length);
    expect([...ids].sort()).toEqual(GIRLS.map((workout) => workout.id).sort());
  });

  it("keeps the order of the poster, then the other Girls", () => {
    const groups = girlsSubgroups(GIRLS);
    expect(groups.map((group) => group.title)).toEqual([
      "Just Yo' Body",
      "No Bars Here",
      "Mix It Up",
      "Get Heavy",
    ]);
    expect(groups.map((group) => group.workouts.map((workout) => workout.name))).toEqual([
      [
        ...["Barbara", "Chelsea", "Mary", "Cindy", "Annie", "Nicole", "Angie"],
        ...["Marguerita", "Candy", "Maggie"],
      ],
      ["Eva", "Helen", "Kelly", "Karen", "Ellen"],
      [
        ...["Amanda", "Jackie", "Diane", "Fran", "Elizabeth", "Nancy", "Lynne"],
        ...["Hope", "Grettel", "Ingrid", "Barbara Ann", "Lyla", "Lane"],
      ],
      ["Isabel", "Linda", "Grace", "Gwen", "Andi"],
    ]);
  });

  it("leaves out empty groups and puts an unknown Girl into „Weitere“", () => {
    const fran = GIRLS.find((workout) => workout.id === "fran");
    const newGirl: Workout = { ...fran!, id: "new-girl", name: "New Girl" };
    const groups = girlsSubgroups([newGirl, fran!]);
    expect(groups.map((group) => [group.title, group.workouts.map((item) => item.id)])).toEqual([
      ["Mix It Up", ["fran"]],
      ["Weitere", ["new-girl"]],
    ]);
  });
});
