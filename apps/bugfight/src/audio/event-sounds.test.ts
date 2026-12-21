import { describe, expect, it } from "vitest";
import type { EnemyKindName } from "../content/enemies.ts";
import { BOSS_CHOICES } from "../content/waves.ts";
import { HIDES, soundFor } from "./event-sounds.ts";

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

  it("gives each kind of ant its own death, but the flying ant keeps the death of the simplest ant", () => {
    const ants: EnemyKindName[] = [
      "carpenter",
      "fireant",
      "leafcutter",
      "woodant",
      "armyant",
      "kamikaze",
      "trapjaw",
      "guard",
      "soldier",
      "bearer",
    ];
    const deaths = ants.map(death);
    expect(new Set(deaths).size).toBe(ants.length);
    expect(deaths).not.toContain("enemyDied");
    expect(death("guard")).toBe("deathGuard");
    expect(death("ant")).toBe("enemyDied");
  });

  it("gives each boss from chapter 2 on its own death, which hides the sound of its last hit", () => {
    const first = ["bigcaterpillar", "seedcracker", "antqueen"];
    const later = BOSS_CHOICES.filter((kind) => !first.includes(kind));
    const deaths = later.map(death);
    expect(new Set(deaths).size).toBe(later.length);
    expect(deaths).not.toContain("bossDying");
    for (const name of deaths) expect(HIDES[name]).toContain("bossHit");
  });

  it("gives the two mini boss prototypes their own deaths, and the bullet ant her own cry", () => {
    expect(death("giantcutter")).toBe("cutterDeath");
    expect(death("bulletant")).toBe("bulletDeath");
    expect(death("stagbeetle")).toBe("stagDeath");
    expect(death("seedcracker")).toBe("bossDying");
    expect(death("leafblade")).toBe("bladeTorn");
  });

  it("gives each boss its own cry: its roar, and its cry of rage", () => {
    const roar = (boss: EnemyKindName) => soundFor({ type: "boss-roar", x: 0, y: 0, boss });
    const rage = (boss: EnemyKindName) => soundFor({ type: "boss-rage", x: 0, y: 0, boss });
    expect(roar("bigcaterpillar")).toBe("caterpillarRoar");
    expect(rage("bigcaterpillar")).toBe("caterpillarRage");
    expect(roar("seedcracker")).toBe("crackerRoar");
    expect(rage("seedcracker")).toBe("crackerRage");
    expect(roar("centipede")).toBe("centipedeRoar");
    expect(soundFor({ type: "harvestman-stamp", x: 0, y: 0 })).toBe("harvestmanStamp");
    expect(roar("antqueen")).toBe("queenRoar");
    expect(rage("antqueen")).toBe("queenRage");
    expect(roar("giantcutter")).toBe("cutterRoar");
    expect(rage("giantcutter")).toBe("cutterRage");
    expect(roar("bulletant")).toBe("bulletCry");
    expect(rage("bulletant")).toBe("bulletRage");
    // An event of a kind that is no boss keeps the entry of the list.
    expect(roar("ant")).toBe("caterpillarRoar");
    expect(rage("ant")).toBe("caterpillarRage");
  });

  it("gives each trick of Seven its own whoosh", () => {
    expect(soundFor({ type: "seven-trick", trick: "flip" })).toBe("trickFlip");
    expect(soundFor({ type: "seven-trick", trick: "twist" })).toBe("trickTwist");
    // The ticks of the finale drum climb: 6 stones left is the lowest, 2 the highest.
    const tick = (left: number) => soundFor({ type: "finale-tick", left });
    expect([6, 5, 4, 3, 2].map(tick)).toEqual([
      "finaleTick1",
      "finaleTick2",
      "finaleTick3",
      "finaleTick4",
      "finaleTick5",
    ]);
    expect(tick(9)).toBe("finaleTick1");
    expect(tick(1)).toBe("finaleTick5");
  });

  it("gives each clash in a chain of the woodlice a higher tone, after a first clack", () => {
    const tones = [1, 2, 3, 30].map((count) =>
      soundFor({ type: "woodlouse-clack", x: 0, y: 0, speed: 300, count, chain: 1, grains: 0 }),
    );
    expect(tones).toEqual(["louseClack", "pearlTone1", "pearlTone2", "pearlTone8"]);
  });

  it("gives the water pearl a higher tone for each plant in a row, and each plant its own hit", () => {
    const at = { x: 0, y: 0 };
    const tones = [1, 2, 5, 9].map((row) =>
      soundFor({ type: "plant-broken", ...at, plant: "duckweed", row }),
    );
    expect(tones).toEqual(["pearlTone1", "pearlTone2", "pearlTone5", "pearlTone8"]);
    const hit = (plant: "snail" | "pad") => soundFor({ type: "plant-hit", ...at, plant });
    expect(hit("snail")).not.toBe(hit("pad"));
    const burst = (last: boolean) => soundFor({ type: "pearl-burst", ...at, last });
    expect(burst(true)).not.toBe(burst(false));
    const back = (tray: boolean) => soundFor({ type: "pearl-back", ...at, tray });
    expect(back(true)).not.toBe(back(false));
    expect(soundFor({ type: "pearl-gift", ...at, gift: "steel" })).toBe("pearlSteel");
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
    // The champagne cork pops; the other special weapons have their own launch.
    const launch = { type: "special-fired", x: 0, y: 0 } as const;
    expect(soundFor({ ...launch, kind: "cork" })).toBe("corkShot");
    expect(soundFor({ ...launch, kind: "rocket" })).not.toBe("corkShot");
  });

  it("lets the chili burn the wax of a mealybug with its own sound, and a hit on the closed wings of an owl butterfly sound dry", () => {
    const at = { x: 0, y: 0 };
    expect(soundFor({ type: "mealybug-wax", ...at, left: 0.5, burnt: false })).toBe("mealyWax");
    expect(soundFor({ type: "mealybug-wax", ...at, left: 0, burnt: true })).toBe("waxBurn");
    expect(soundFor({ type: "owl-hit", ...at, open: true })).toBe("owlHitOpen");
    expect(soundFor({ type: "owl-hit", ...at, open: false })).toBe("hitPaper");
    expect(soundFor({ type: "enemy-died", id: 1, kind: "owlbutterfly", ...at })).toBe("deathOwl");
  });
});
