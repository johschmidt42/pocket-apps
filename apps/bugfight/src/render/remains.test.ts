import { describe, expect, it } from "vitest";
import { BOSS_DEATH } from "../content/boss-death.ts";
import { ENEMY_KINDS } from "../content/enemies.ts";
import { ant } from "../models/ant.ts";
import { partNames } from "../models/model.ts";
import { lookOf } from "./enemy-looks.ts";
import {
  fadeOf,
  fallSize,
  flown,
  partsToLose,
  pieceOf,
  REMAINS_LOOK,
  remainsOf,
  spreadOf,
  stainCode,
  tiltOf,
} from "./remains.ts";

describe("the remains of the enemies", () => {
  it("finds the wings and the legs in the figure of each kind, and leaves nothing of a thing", () => {
    for (const kind of ENEMY_KINDS) {
      const remains = remainsOf(kind);
      if (remains === null) continue;
      const names = partNames(lookOf(kind).figure.spec.root);
      for (const part of remains.loose) expect(names, `${kind} ${part}`).toContain(part);
      for (const part of remains.wings) expect(remains.loose).toContain(part);
    }
    expect(remainsOf("ant")).toEqual({
      loose: [
        "wing-right",
        "wing-left",
        "wing-small-right",
        "wing-small-left",
        "leg-front-right",
        "leg-front-left",
        "leg-mid-right",
        "leg-mid-left",
        "leg-rear-right",
        "leg-rear-left",
      ],
      wings: ["wing-right", "wing-left", "wing-small-right", "wing-small-left"],
      stain: "#c8583a",
      size: 64,
      splash: 1.1,
      stainDelay: 0.3,
    });
    // A wasp has hind wings, a spider eight legs, and the spots on the wings of a mosquito stay on the wings.
    expect(remainsOf("wasp")?.wings).toEqual([
      "wing-right",
      "wing-left",
      "hindwing-right",
      "hindwing-left",
    ]);
    expect(remainsOf("weaver")?.loose).toHaveLength(8);
    expect(remainsOf("anopheles")?.wings).toEqual(["wing-right", "wing-left"]);
    // The color fits the enemy: the blood that a mosquito drank, the orange of a fire ant.
    expect(remainsOf("mosquito")?.stain).toBe("#b3202a");
    expect(remainsOf("fireant")?.stain).toBe("#ff6a2a");
    // A caterpillar bursts: its stain is larger for its size.
    expect(remainsOf("caterpillar")!.splash).toBeGreaterThan(remainsOf("ant")!.splash!);
    expect(remainsOf("raindrop")).toBeNull();
    expect(remainsOf("mosquitodouble")).toBeNull();
    // The same object each time: the views ask for it in each frame.
    expect(remainsOf("ant")).toBe(remainsOf("ant"));
  });

  it("gives each kind that leaves a stain a color of its own, for the shader in 6 bits for each color", () => {
    const plain = ENEMY_KINDS.filter((kind) => remainsOf(kind)?.stain === "#c4cf3c");
    expect(plain).toEqual([]);
    expect(stainCode("#000000")).toBe(0);
    expect(stainCode("#ffffff")).toBe(63 * 4096 + 63 * 64 + 63);
    expect(stainCode("#ff0000")).toBe(63 * 4096);
    expect(stainCode("#0000ff")).toBe(63);
  });

  it("gives a boss no parts, but a large stain when it bursts", () => {
    expect(remainsOf("bigcaterpillar")).toEqual({
      loose: [],
      wings: [],
      stain: "#8fd34f",
      size: expect.closeTo(328) as number,
      splash: null,
      stainDelay: BOSS_DEATH.blastSeconds,
    });
    expect(remainsOf("ironwoodlouse")?.size).toBeCloseTo(410);
    expect(remainsOf("giantmosquito")?.stain).toBe("#b3202a");
  });

  it("tears off each part once, and no more than it asks for", () => {
    const parts = ["a", "b", "c"];
    const always = () => 0.99;
    expect(partsToLose(parts, new Set(["b"]), 5, always)).toEqual(["c", "a"]);
    expect(partsToLose(parts, new Set(), 1, () => 0)).toEqual(["a"]);
    expect(partsToLose(parts, new Set(parts), 2, always)).toEqual([]);
  });

  it("tilts an enemy to the side of the wings that it lost", () => {
    const remains = remainsOf("ant")!;
    expect(tiltOf(remains, new Set())).toBe(0);
    expect(tiltOf(remains, new Set(["wing-right"]))).toBeCloseTo(-REMAINS_LOOK.tilt);
    expect(tiltOf(remains, new Set(["wing-right", "wing-left", "leg-mid-left"]))).toBeCloseTo(0);
  });

  it("lets a part fly away slower and slower, smaller as it falls, and stop on the ground", () => {
    const { flySeconds, landedSize } = REMAINS_LOOK;
    expect(flown(200, 0)).toBe(0);
    const half = flown(200, flySeconds / 2);
    expect(flown(200, flySeconds) - half).toBeLessThan(half);
    expect(flown(200, flySeconds * 3)).toBe(flown(200, flySeconds));
    expect(fallSize(0)).toBe(1);
    expect(fallSize(flySeconds)).toBeCloseTo(landedSize);
    expect(fallSize(flySeconds * 2)).toBeCloseTo(landedSize);
  });

  it("spreads a stain fast at first, and fades a thing after its time", () => {
    expect(spreadOf(-1)).toBe(0);
    expect(spreadOf(REMAINS_LOOK.spreadSeconds / 2)).toBeGreaterThan(0.5);
    expect(spreadOf(REMAINS_LOOK.spreadSeconds)).toBe(1);
    expect(fadeOf(2, 3, 1)).toBe(1);
    expect(fadeOf(3.5, 3, 1)).toBeCloseTo(0.5);
    expect(fadeOf(5, 3, 1)).toBe(0);
  });

  it("makes a figure of one part, with its children, at the middle", () => {
    const leg = pieceOf(ant, "leg-front-right")!;
    expect(partNames(leg.spec.root)).toEqual(["piece", "leg-front-right", "shin-front-right"]);
    const part = leg.spec.root.parts![0]!;
    expect([part.at, part.turn]).toEqual([undefined, undefined]);
    expect(
      leg.pose({ time: 0, motion: "still", motionTime: 0, lean: [0, 0], look: [0, 0], spots: 0 }),
    ).toEqual({
      parts: {},
      flash: 0,
    });
    // The same figure each time, and none for a part that the ant does not have.
    expect(pieceOf(ant, "leg-front-right")).toBe(leg);
    expect(pieceOf(ant, "tail")).toBeNull();
  });
});
