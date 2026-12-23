import { expect, test } from "vitest";
import { ENEMY_KINDS } from "../content/enemies.ts";
import { ENEMY_CHOICES, groupOf, WAVES } from "../content/waves.ts";
import { simOf } from "./enemy-kinds.ts";
import { FRONT_FIELD } from "./field.ts";
import { createState, type Earwig, type Enemy } from "./state.ts";

test("each kind adds only enemies of its own kind", () => {
  for (const choice of ENEMY_CHOICES) {
    for (const kind of ENEMY_KINDS) {
      const enemies: Enemy[] = [];
      const group = groupOf(WAVES[choice], kind);
      if (group !== undefined) simOf(kind).add(group, enemies, FRONT_FIELD);
      expect(enemies.every((enemy) => enemy.kind === kind)).toBe(true);
    }
  }
});

test("the bot takes the gas against the closed wing covers of an earwig, and its own weapon against open wings", () => {
  const state = createState(1, WAVES.earwigs);
  const earwig = state.enemies.find((enemy): enemy is Earwig => enemy.kind === "earwig")!;
  expect(simOf("earwig").botWeapon(earwig)).toBe("spray");
  earwig.state = "sweeping";
  expect(simOf("earwig").botWeapon(earwig)).toBe("own");
});
