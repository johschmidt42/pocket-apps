import { describe, expect, it } from "vitest";
import type { EnemyKindName } from "../content/enemies.ts";
import { soundFor } from "./event-sounds.ts";

const hit = (kind: EnemyKindName) => soundFor({ type: "enemy-hit", id: 1, kind });
const death = (kind: EnemyKindName) => soundFor({ type: "enemy-died", id: 1, kind, x: 0, y: 0 });

describe("the sound of an event", () => {
  it("gives a hit the sound of the body of the enemy", () => {
    expect(hit("ant")).toBe("hit");
    expect(hit("wasp")).toBe("hit");
    expect(hit("beetle")).toBe("hitShell");
    expect(hit("caterpillar")).toBe("hitSquish");
    expect(hit("eggsac")).toBe("hitSquish");
    expect(hit("weaver")).toBe("hitSpider");
    expect(hit("nest")).toBe("hitPaper");
    expect(hit("antqueen")).toBe("bossHit");
    expect(hit("bearer")).toBe("guardHit");
  });

  it("gives a death the sound of the body of the enemy", () => {
    expect(death("ant")).toBe("enemyDied");
    expect(death("beetle")).toBe("deathShell");
    // A processionary does not burst: it dies as an ant does.
    expect(death("processionary")).toBe("enemyDied");
    expect(death("stinkbug")).toBe("deathShell");
    expect(death("argiope")).toBe("deathSpider");
    expect(death("eggsac")).toBe("eggsacBurst");
    expect(death("nest")).toBe("nestDeath");
    expect(death("hornet")).toBe("deathWasp");
    expect(death("anopheles")).toBe("deathMosquito");
    expect(death("glowworm")).toBe("deathFirefly");
    expect(death("bigcaterpillar")).toBe("bossDying");
    expect(death("raindrop")).toBe("raindropSplash");
  });

  it("gives the sparks on the carriers of the queen their hit, and the other events their sound", () => {
    expect(soundFor({ type: "armor-hit", kind: "bearer", x: 0, y: 0 })).toBe("guardHit");
    expect(soundFor({ type: "armor-hit", kind: "earwig", x: 0, y: 0 })).toBe("armorHit");
    expect(soundFor({ type: "acid-drip", x: 0, y: 0 })).toBe("acidDrip");
    expect(soundFor({ type: "seed-shot" })).toBe("spit");
    // The tutorial has its own sounds for a flower and for a step of a lesson.
    expect(soundFor({ type: "flower-reached", x: 0, y: 0 })).toBe("flowerGlow");
    expect(soundFor({ type: "lesson-step" })).toBe("lessonStep");
    expect(soundFor({ type: "lightning" })).toBe("thunder");
  });
});
