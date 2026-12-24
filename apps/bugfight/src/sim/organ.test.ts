import { describe, expect, it } from "vitest";
import { waveOfHazard } from "../content/campaign.ts";
import { ORGAN, ORGAN_PIPES } from "../content/dripstone-organ.ts";
import { fightCave } from "./bot-cave.ts";
import { fightOrgan } from "./bot-organ.ts";
import type { SimEvent } from "./events.ts";
import { TICKS_PER_SECOND } from "./field.ts";
import { NO_INPUT } from "./input.ts";
import { isOrganOn, organHint, organHurts, organPart, touchesOrgan, waveHeight } from "./organ.ts";
import { createState, type GameState, type Organ } from "./state.ts";
import { step } from "./step.ts";

/** The organ with all pipes full. No guest comes and nothing falls, unless a test asks for it. */
function level(more: Partial<NonNullable<GameState["wave"]["organ"]>> = {}) {
  const wave = waveOfHazard("organ");
  const crowd = { at: 900, wave: { ants: wave.ants }, grains: 1 };
  const state = createState(1, {
    ...wave,
    organ: { crowds: [crowd], drops: [], spikes: [], ...more } as never,
  });
  const { organ } = state.attacks;
  for (const pipe of organ.pipes) pipe.air = 1;
  Object.assign(state.player, { x: 0, y: -400 });
  return { state, organ };
}

function run(state: GameState, seconds: number): SimEvent[] {
  const events: SimEvent[] = [];
  for (let tick = 0; tick < seconds * TICKS_PER_SECOND; tick++)
    events.push(...step(state, NO_INPUT));
  return events;
}

/** A stone of Seven in the mouth of a pipe. */
function shoot(state: GameState, pipe: number, damage = 20): SimEvent[] {
  const { x, y } = ORGAN_PIPES[pipe]!;
  state.seeds.push({
    ...{ x, y: y - 12, prevX: x, prevY: y - 12, speedX: 0, speedY: 900, radius: 6, damage },
    ...{ id: state.nextId++, hits: 0, pierce: 0, struck: [], ticks: 0 },
  } as never);
  return step(state, NO_INPUT);
}

function enemyAt(state: GameState, x: number, y: number, hitPoints = 30): number {
  const id = state.nextId++;
  state.enemies.push({
    ...{ id, kind: "ant", x, y, prevX: x, prevY: y, hitPoints, state: "floating" },
    ...{
      flash: 0,
      burn: 0,
      slot: 0,
      column: 0,
      row: 0,
      burning: 0,
      ticks: 0,
      speedX: 0,
      speedY: 0,
    },
  } as never);
  return id;
}

const types = (events: readonly SimEvent[]) => events.map(({ type }) => type);
const cavePipes = (organ: Organ) => organ.pipes.map(({ air }) => Math.round(air * 10) / 10);

describe("the dripstone organ", () => {
  it("does nothing in other levels", () => {
    const state = createState(1);
    expect(organHurts(state)).toBe(false);
    expect(organPart(state)).toBe(0);
    expect(organHint(state)).toBeNull();
    expect(isOrganOn(state)).toBe(false);
    expect(touchesOrgan(state, { x: 0, y: -184 }, 10)).toBe(false);
    expect(fightCave(state, { x: 0, y: 0 }, 900)).toBeUndefined();
  });

  it("fills its pipes from the left to the right", () => {
    const state = createState(1, waveOfHazard("organ"));
    const { organ } = state.attacks;
    expect(isOrganOn(state)).toBe(true);
    expect(organHint(state)).toBe("organ");
    run(state, 0.5);
    expect(organ.pipes[0]!.air).toBe(1);
    expect(organ.pipes[6]!.air).toBeLessThan(1);
    expect(organPart(state)).toBeGreaterThan(0);
  });

  it("blows the enemies and the shots out of the column of a pipe that a stone hits", () => {
    const { state, organ } = level();
    const { x } = ORGAN_PIPES[3]!;
    const over = enemyAt(state, x, 200);
    const beside = enemyAt(state, x + 260, 200);
    const drop = { x, y: 100, prevX: x, prevY: 100, speedX: 0, speedY: 0, radius: 8, kind: "acid" };
    state.drops.push(drop, { ...drop, x: x + 260 });
    const events = shoot(state, 3);
    expect(events).toContainEqual(
      expect.objectContaining({ type: "organ-tone", pipe: 3, cannon: false }),
    );
    expect(state.seeds).toHaveLength(0);
    events.push(...run(state, 0.5));
    expect(state.enemies.map(({ id }) => id)).toEqual([beside]);
    expect(events).toContainEqual(expect.objectContaining({ type: "enemy-died", id: over }));
    expect(state.drops.map((one) => Math.round(one.x))).toEqual([x + 260]);
    expect(organ.swept).toBe(1);
  });

  it("lets a stone fly over a pipe that is not full, and fills the pipe again", () => {
    const { state, organ } = level();
    shoot(state, 2);
    expect(types(shoot(state, 2))).not.toContain("organ-tone");
    expect(state.seeds).toHaveLength(1);
    state.seeds = [];
    run(state, ORGAN.fillSeconds + 0.1);
    expect(cavePipes(organ)[2]).toBe(1);
    expect(types(shoot(state, 2))).toContain("organ-tone");
  });

  it("plays a chord for three neighbors, and not for pipes that are far apart", () => {
    const { state, organ } = level();
    for (const pipe of [0, 1, 4]) shoot(state, pipe);
    expect(organ.waves).toHaveLength(0);
    const far = enemyAt(state, 600, 300);
    const events = shoot(state, 2);
    expect(types(events)).toContain("organ-chord");
    expect(organ.crystals).toHaveLength(1);
    // The wave reaches the enemies over the whole field.
    events.push(...run(state, ORGAN.chord.seconds + 0.1));
    expect(events).toContainEqual(expect.objectContaining({ type: "enemy-died", id: far }));
    expect(organ.waves).toHaveLength(0);
    // A tone counts for one chord only.
    organ.pipes[3]!.air = 1;
    expect(types(shoot(state, 3))).not.toContain("organ-chord");
    expect(waveHeight({ x: 0, ticks: 0 }, 0)).toBeGreaterThan(waveHeight({ x: 0, ticks: 0 }, 500));
  });

  it("plays no chord when the player waits too long", () => {
    const { state, organ } = level();
    for (const pipe of [0, 1, 2]) {
      shoot(state, pipe);
      run(state, ORGAN.chord.gap + 0.2);
    }
    expect(organ.crystals).toHaveLength(0);
  });

  it("sends three waves and pollen when all crystals shine", () => {
    const { state, organ } = level();
    organ.crystals = ORGAN.crystals.slice(1).map(() => 0);
    const events = [0, 1, 2].flatMap((pipe) => shoot(state, pipe));
    expect(types(events)).toContain("organ-full");
    expect(organ.waves.length).toBe(4);
    organ.clock = 20 * TICKS_PER_SECOND;
    expect(organHint(state)).toBe("organFull");
    // One more chord lights no crystal: there is none left.
    for (const pipe of organ.pipes) Object.assign(pipe, { air: 1, soundTicks: null });
    for (const pipe of [4, 5, 6]) shoot(state, pipe);
    expect(organ.crystals).toHaveLength(ORGAN.crystals.length);
    run(state, 4);
    expect(organHint(state)).toBeNull();
  });

  it("a drop plays a full pipe, and it fills another one", () => {
    const { state, organ } = level({
      drops: [
        { at: 0, pipe: 1 },
        { at: 0.01, pipe: 5 },
      ],
    });
    Object.assign(organ.pipes[5]!, { air: -3 });
    // The clock runs faster while the field is empty.
    const events = run(state, ORGAN.drop.fall + 0.1);
    expect(types(events).filter((type) => type === "organ-drop")).toHaveLength(2);
    expect(events).toContainEqual(expect.objectContaining({ type: "organ-tone", pipe: 1 }));
    expect(organ.pipes[5]!.air).toBe(1);
  });

  it("a dripstone hurts Seven at the place of its shade", () => {
    const { state } = level({ spikes: [{ at: 0, onto: "seven" }] });
    const events = run(state, ORGAN.spike.warn - 0.1);
    expect(types(events)).toContain("organ-spike-warns");
    expect(types(events)).not.toContain("player-hit");
    expect(types(run(state, 0.3))).toEqual(
      expect.arrayContaining(["organ-spike-lands", "player-hit"]),
    );
  });

  it("a dripstone plugs a pipe, and Seven shoots it out with a hard blow", () => {
    const { state, organ } = level({ spikes: [{ at: 0, onto: 4 }] });
    run(state, ORGAN.spike.warn + 0.1);
    expect(organ.pipes[4]!.plug).toBe(ORGAN.spike.plug);
    enemyAt(state, ORGAN_PIPES[4]!.x, 250, 600);
    expect(types(shoot(state, 4, 60))).toContain("organ-plug-hit");
    const events = shoot(state, 4, 60);
    expect(events).toContainEqual(expect.objectContaining({ type: "organ-tone", cannon: true }));
    run(state, 0.5);
    expect(state.enemies).toHaveLength(0);
  });

  it("asks for a chord now and then until the first crystal shines", () => {
    const { state, organ } = level();
    organ.clock = 15 * TICKS_PER_SECOND;
    expect(organHint(state)).toBe("organChord");
    organ.clock = 21 * TICKS_PER_SECOND;
    expect(organHint(state)).toBeNull();
  });

  it("plays its last song when the last guest is gone, and the level is won", () => {
    const { state } = level({ crowds: [] });
    const events = run(state, 0.1);
    expect(organHint(state)).toBe("organEnds");
    expect(organPart(state)).toBe(1);
    // A stone does not play it now.
    expect(touchesOrgan(state, ORGAN_PIPES[3]!, 10)).toBe(false);
    events.push(...run(state, 12));
    expect(types(events).filter((type) => type === "organ-tone")).toHaveLength(7);
    expect(types(events)).toContain("organ-ends");
    expect(state.over).toBe("won");
    expect(isOrganOn(state)).toBe(false);
  });

  it("the bot flies under the pipe with the most enemies, and off a falling dripstone", () => {
    const { state, organ } = level();
    const usual = { x: 0, y: -140 };
    for (const y of [0, 40, 80, 120, 160, 200, 240, 280, 320]) enemyAt(state, ORGAN_PIPES[5]!.x, y);
    expect(fightOrgan(state, usual)).toMatchObject({ x: ORGAN_PIPES[5]!.x });
    // The dodge of the bot comes first.
    expect(fightOrgan(state, { x: 5, y: -300 })).toMatchObject({ x: 5, y: -300 });
    state.player.x = 100;
    organ.falls.push({ id: 1, what: "spike", x: 90, y: -400, pipe: null, ticks: 60 });
    expect(fightOrgan(state, usual)!.x).toBeGreaterThan(200);
    for (const pipe of organ.pipes) pipe.air = 0;
    organ.falls = [];
    expect(fightOrgan(state, usual)).toEqual(usual);
  });

  it("a special shot bursts at a full mouth", () => {
    const { state } = level();
    expect(touchesOrgan(state, ORGAN_PIPES[3]!, 10)).toBe(true);
    expect(touchesOrgan(state, { x: 100, y: 300 }, 10)).toBe(false);
  });
});
