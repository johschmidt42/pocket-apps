import { describe, expect, it } from "vitest";
import { BOSS_WAVES } from "../content/waves.ts";
import { breakLeg, startSweep } from "../sim/harvestman-legs.ts";
import { createState, type Harvestman } from "../sim/state.ts";
import {
  bodySize,
  depthOf,
  fallenLeg,
  inPicture,
  JOINTS,
  legPicture,
  standingLeg,
  type Joint,
} from "./harvestman-pose.ts";

const at = (joints: readonly Joint[], name: (typeof JOINTS)[number]) =>
  joints[JOINTS.indexOf(name)]!;

/** The boss with its body at its place and its first leg in front of it. */
function standing() {
  const state = createState(1, BOSS_WAVES.harvestman);
  const boss = state.enemies.find((enemy): enemy is Harvestman => enemy.kind === "harvestman")!;
  Object.assign(boss, { x: 0, y: 205, height: 340, state: "stamping" });
  const leg = boss.legs[0]!;
  Object.assign(leg, { x: 185, y: -140 });
  const picture = (options: Partial<Parameters<typeof legPicture>[3]> = {}) =>
    legPicture(
      boss,
      leg,
      { foot: leg, body: boss },
      { calm: false, stem: 0, time: 1, before: null, ...options },
    );
  return { state, boss, leg, picture };
}

describe("the legs of the harvestman", () => {
  it("go up to the knee, over the body, and down to the foot on the ground", () => {
    const { boss, leg } = standing();
    const joints = standingLeg(leg, leg, boss, boss.height);
    expect(joints).toHaveLength(JOINTS.length);
    expect(at(joints, "knee").h).toBeGreaterThan(boss.height + 100);
    expect(at(joints, "toe").h).toBeLessThan(10);
    // Its hip is at its body in the picture.
    const hip = inPicture(at(joints, "hip"));
    expect(Math.hypot(hip.x - boss.x, hip.y - boss.y)).toBeLessThan(75);
    // The foot covers the place of the sim: there it hurts.
    const [heel, toe] = [at(joints, "heel"), at(joints, "toe")];
    expect((heel.x + toe.x) / 2).toBeCloseTo(leg.x);
    expect((heel.y + toe.y) / 2).toBeCloseTo(leg.y);
  });

  it("are larger in the picture where they are high, and pass over Seven there", () => {
    expect(inPicture({ x: 100, y: 0, h: 0 })).toEqual({ x: 100, y: 0, size: 1 });
    expect(inPicture({ x: 100, y: 0, h: 600 })).toEqual({ x: 150, y: 0, size: 1.5 });
    expect(depthOf(0)).toBeLessThan(200);
    expect(depthOf(100)).toBeLessThan(300);
    expect(depthOf(400)).toBeGreaterThan(300);
    expect(bodySize(340)).toBeGreaterThan(1);
    expect(bodySize(26)).toBeLessThan(1);
  });

  it("show the color of danger only on a foot that can hurt", () => {
    const { leg, picture } = standing();
    expect(picture()).toMatchObject({ danger: 1, low: 0, lying: false });
    expect(picture({ calm: true })!.danger).toBe(0);
    leg.lift = 1;
    expect(picture()!.danger).toBe(0);
    expect(at(picture()!.joints, "heel").h).toBeGreaterThan(100);
  });

  it("lie low along the band in a sweep", () => {
    const { state, boss, leg, picture } = standing();
    startSweep(state, boss, 1);
    const sweep = boss.sweeps[0]!;
    sweep.leg = 0;
    expect(boss.legs[sweep.leg]).toBe(leg);
    const before = picture()!;
    expect(before.low).toBe(0);
    sweep.ticks = 160;
    const after = picture()!;
    expect(after).toMatchObject({ danger: 1, low: 1, lying: false });
    const toe = at(after.joints, "toe");
    expect(Math.hypot(toe.x - sweep.x, toe.y - sweep.y)).toBeCloseTo(sweep.outer);
  });

  it("fall to the ground when they break off, twitch in pink, and go", () => {
    const { boss, leg, picture } = standing();
    const before = picture()!.joints;
    while (leg.lost === null) breakLeg(boss, []);
    const falling = picture({ before })!;
    expect(at(falling.joints, "knee").h).toBeCloseTo(at(before, "knee").h);
    expect(falling.danger).toBe(0);
    leg.lost.ticks = 140;
    expect(picture({ before })).toMatchObject({ danger: 1, lying: true });
    expect(at(picture()!.joints, "knee").h).toBeLessThan(20);
    // At the end of its jerks it lies still and gets thin.
    leg.lost.ticks = 108 + 756 + 200;
    expect(picture()!.danger).toBe(0);
    expect(picture()!.thick).toBeLessThan(1);
    leg.lost.ticks = 9999;
    expect(picture()).toBeNull();
  });

  it("lie flat after its death", () => {
    const { picture } = standing();
    expect(fallenLeg(picture()!.joints, 1).every(({ h }) => h < 10)).toBe(true);
  });
});
