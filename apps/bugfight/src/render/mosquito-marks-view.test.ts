import { describe, expect, it } from "vitest";
import type { InstancedBufferAttribute, InstancedBufferGeometry, Mesh } from "three";
import type { PhaseNumber } from "../content/enemies.ts";
import { FIRST_WAVE } from "../content/waves.ts";
import { ticksOf } from "../sim/enemy-helpers.ts";
import { inPhase } from "../sim/giantmosquito-testing.ts";
import { pushMark } from "../sim/mosquito-stabs.ts";
import { sing, startSong } from "../sim/mosquito-song.ts";
import { createState } from "../sim/state.ts";
import { createMosquitoMarksView } from "./mosquito-marks-view.ts";

/** The view of a fight in a phase, after the first picture: that one gets the shaders ready. */
function show(phase: PhaseNumber) {
  const { state, boss } = inPhase(phase);
  const view = createMosquitoMarksView();
  const draw = (events: Parameters<typeof view.update>[1] = [], seconds = 1 / 60) => {
    view.update(state, events, seconds);
  };
  draw();
  const [strips, spots, rings, halos] = view.object.children as Mesh[];
  const warm = [strips!, spots!, rings!, halos!].every((mesh) => countOf(mesh) > 0);
  draw();
  return {
    state,
    boss,
    view,
    draw,
    warm,
    strips: strips!,
    spots: spots!,
    rings: rings!,
    halos: halos!,
  };
}

const countOf = (mesh: Mesh) => (mesh.geometry as InstancedBufferGeometry).instanceCount;
/** The values `look` of a mark for its shader. */
const lookOf = (mesh: Mesh, index = 0) => {
  const look = mesh.geometry.getAttribute("look") as InstancedBufferAttribute;
  return [look.getX(index), look.getY(index), look.getZ(index), look.getW(index)] as const;
};
const placeOf = (mesh: Mesh, index = 0) => {
  const place = mesh.geometry.getAttribute("place") as InstancedBufferAttribute;
  return [place.getX(index), place.getY(index), place.getZ(index), place.getW(index)] as const;
};

describe("the marks of the giant mosquito", () => {
  it("show only in her fight, and paint nothing in other games", () => {
    const view = createMosquitoMarksView();
    view.update(createState(1, FIRST_WAVE), [], 0);
    expect(view.object.visible).toBe(false);
    expect(view.object.children).toHaveLength(0);
    view.dispose();
  });

  it("the shaders get ready before the fight: later nothing is there without an attack", () => {
    const { warm, strips, spots, rings, halos, view } = show(1);
    expect(warm).toBe(true);
    expect([strips, spots, rings, halos].map(countOf)).toEqual([0, 0, 0, 0]);
    view.dispose();
  });

  it("the spot of a stab: it warns, it burns when it stands still, it flashes at the strike", () => {
    const { boss, draw, spots, view } = show(1);
    pushMark(boss, { x: 50, y: -200 }, 1, "stab");
    const mark = boss.marks[0]!;
    mark.ticks = 30;
    draw();
    expect(countOf(spots)).toBe(1);
    expect(lookOf(spots)[0]).toBeCloseTo(0.25);
    expect(lookOf(spots)[1]).toBe(0);
    mark.ticks = 110;
    draw();
    expect(lookOf(spots)[1]).toBe(1);
    mark.ticks = 121;
    draw();
    expect(lookOf(spots)[2]).toBe(1);
    mark.ticks = 145;
    draw();
    expect(lookOf(spots)[2]).toBeLessThan(0.5);
    view.dispose();
  });

  it("the lines of her needles and the lanes of her legs", () => {
    const { boss, draw, strips, view } = show(2);
    Object.assign(boss, { state: "opening", stateTicks: 40, markX: 0, markY: -300 });
    draw();
    expect(countOf(strips)).toBe(6);
    Object.assign(boss, { state: "raising", stateTicks: 40 });
    draw();
    expect(countOf(strips)).toBe(6);
    expect(lookOf(strips)[2]).toBe(0);
    Object.assign(boss, { state: "slapping", stateTicks: 1, fired: 0 });
    draw();
    expect(lookOf(strips)[2]).toBe(2);
    boss.stateTicks = 200;
    draw();
    expect(countOf(strips)).toBe(0);
    view.dispose();
  });

  it("a ring of her whine gets thin after it passed Seven", () => {
    const { state, boss, draw, rings, view } = show(3);
    startSong(state, boss);
    sing(state, boss, { x: 0, y: 200 }, "high", true, []);
    draw();
    expect(countOf(rings)).toBe(1);
    expect(lookOf(rings).slice(2)).toEqual([1, 1]);
    const wide = placeOf(rings)[3];
    boss.rings[0]!.radius = 800;
    draw();
    expect(placeOf(rings)[3]).toBeLessThan(wide);
    view.dispose();
  });

  it("the red light of her belly and of the moon, and the light that runs up her needle", () => {
    const { boss, draw, halos, strips, view } = show(5);
    boss.belly = 0.5;
    draw();
    expect(countOf(halos)).toBe(1);
    boss.state = "drinking";
    draw();
    expect(countOf(halos)).toBe(2);
    expect(countOf(strips)).toBe(1);
    view.dispose();
  });

  it("the thread of her seams runs from stitch to stitch and fades out", () => {
    const { boss, draw, strips, view } = show(5);
    boss.state = "sewing";
    const stitch = (x: number) =>
      ({ type: "giant-mosquito-stab", x, y: 0, kind: "stitch" }) as const;
    draw([{ type: "giant-mosquito-thread", x: 0, y: 0 }, stitch(0), stitch(100), stitch(200)]);
    expect(countOf(strips)).toBe(2);
    draw([], 5);
    expect(countOf(strips)).toBe(0);
    draw([stitch(0), stitch(100)]);
    view.reset();
    draw();
    expect(countOf(strips)).toBe(0);
    expect(ticksOf(1)).toBe(120);
    view.dispose();
  });
});
