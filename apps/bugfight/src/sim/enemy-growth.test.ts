import { expect, test, vi } from "vitest";
import { CAMPAIGN, viewOfLevel, wavesOfLevel, type PartId } from "../content/campaign.ts";
import type { EnemyKindName } from "../content/enemies.ts";
import { toughnessOf, waveLevelsOf } from "./play-testing.ts";
import { createState } from "./state.ts";

vi.setConfig({ testTimeout: 60_000 });

/** The kinds of enemies in the waves of a chapter. */
function kindsIn(chapter: PartId): Set<EnemyKindName> {
  const waves = waveLevelsOf(chapter).flatMap(({ level }) =>
    wavesOfLevel(level).map((wave) => ({ wave, view: viewOfLevel(level) })),
  );
  return new Set(
    waves.flatMap(({ wave, view }) =>
      createState(1, wave, { view }).enemies.map(({ kind }) => kind),
    ),
  );
}

/** How many times its plain life a kind has in a chapter. */
function lifeOf(kind: EnemyKindName, chapter: PartId): number {
  const { toughness, tougher } = toughnessOf(chapter);
  return toughness * (tougher[kind] ?? 1);
}

// The user, 2026-12-24: the life of an enemy must not go down in a later chapter. (Up to 1 % less is only a rounded number.)
test("no enemy has less life than in an earlier chapter", () => {
  const last = new Map<EnemyKindName, { chapter: PartId; life: number }>();
  const weaker: string[] = [];
  for (const { id: chapter } of CAMPAIGN) {
    for (const kind of kindsIn(chapter)) {
      const life = lifeOf(kind, chapter);
      const before = last.get(kind);
      if (before !== undefined && life < before.life * 0.99) {
        weaker.push(
          `${kind}: ${String(before.life)} in ${before.chapter}, ${String(life)} in ${chapter}`,
        );
      }
      last.set(kind, { chapter, life });
    }
  }
  expect(weaker).toEqual([]);
  // The test sees the enemies of the waves, not only the first ones.
  expect(last.size).toBeGreaterThan(50);
});
