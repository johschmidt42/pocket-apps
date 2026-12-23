import { Group } from "three";
import { SEEDHEAD, type SeedheadLook } from "../content/seedheads.ts";
import { smooth } from "../sim/curves.ts";
import type { SimEvent } from "../sim/events.ts";
import { TICK_SECONDS, TICKS_PER_SECOND } from "../sim/field.ts";
import { ripenessOf } from "../sim/seedheads.ts";
import type { GameState, Seedhead } from "../sim/state.ts";
import { between } from "./between.ts";
import { textureOf } from "./canvas-of.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import {
  DISC_STEPS,
  paintSeedheads,
  SEEDHEAD_FRAME_COUNT,
  SEEDHEAD_FRAMES,
  SEEDHEAD_HALF,
} from "./seedhead-painter.ts";
import { createSpriteBatch, type SpriteBatch } from "./sprite-batch.ts";
import { LAYER } from "./stage.ts";

/**
 * The ripe heads of the sunflower field (`sim/seedheads.ts`): the heads on their stalks with their shadows, the nod with
 * squash and stretch, the seeds that get ripe again, the soft warm light of a ripe head, the striped seeds in the air and
 * bits of husks. In the forest, the heads are the clocks of giant dandelions (`SeedheadLook`). For each kind of heads, two batches of sprites draw all of it: the heads lie under the enemies, the seeds fly over them.
 */
export type SeedheadsView = {
  floor: Group;
  over: Group;
  update: (state: GameState, alpha: number, seconds: number, events: readonly SimEvent[]) => void;
  reset: () => void;
  dispose: () => void;
};

/** The two batches of one kind of heads. */
type HeadBatches = { low: SpriteBatch; high: SpriteBatch; dispose: () => void };

const MOST = { floor: 90, over: 420 };
/** The shadow falls to the bottom right, away from the light. */
const SHADE = { x: 16, y: -20 };
/** The heads are this much larger than their pictures: they stand out from the other flowers of the field. */
const SCALE = 1.2;
const HUSK_SECONDS = 0.6;
/** Half the length of the picture of a seed that flies. */
const SEED_SIZE = 25;

type Husk = {
  x: number;
  y: number;
  look: SeedheadLook;
  speedX: number;
  speedY: number;
  turn: number;
  spin: number;
  size: number;
  age: number;
};

/**
 * How far the disc of a head is off its place, as a part of its largest nod, along the push of the stone: it goes down
 * with the stone, and after the throw it swings back and settles, slowly, because it is heavy.
 */
export function nodOf({ phase, ticks }: Pick<Seedhead, "phase" | "ticks">, alpha = 0): number {
  const seconds = (ticks + alpha) * TICK_SECONDS;
  switch (phase) {
    case "ripe":
      return 0;
    case "nodding":
      return smooth(seconds / SEEDHEAD.nodSeconds);
    case "empty":
      return Math.exp(-seconds * 3.4) * Math.cos(seconds * 15);
  }
}

/** The swell of a head: it squeezes for the nod, it opens for the throw, and it pops softly when it is ripe again. */
export function swellOf({ phase, ticks }: Pick<Seedhead, "phase" | "ticks">): number {
  const seconds = ticks * TICK_SECONDS;
  switch (phase) {
    case "ripe":
      return 0.09 * Math.exp(-seconds * 5) * Math.sin(seconds * 17);
    case "nodding":
      return -0.09 * smooth(seconds / SEEDHEAD.nodSeconds);
    case "empty":
      return 0.13 * Math.exp(-seconds * 7) * Math.cos(seconds * 22);
  }
}

export function createSeedheadsView(): SeedheadsView {
  const floor = new Group();
  floor.name = "seedheads";
  const over = new Group();
  over.name = "seedheadsOver";
  /** Painted when the first head shows: most places have none. */
  const batches = new Map<SeedheadLook, HeadBatches>();
  let husks: Husk[] = [];
  const random = cosmeticRandom(907);

  const build = (look: SeedheadLook): HeadBatches => {
    const sheet = textureOf(paintSeedheads(look));
    const looks = { sheet, frames: SEEDHEAD_FRAME_COUNT };
    const low = createSpriteBatch({ name: "seedheads", most: MOST.floor, ...looks });
    low.object.position.z = LAYER.mark + 14;
    const high = createSpriteBatch({ name: "headSeeds", most: MOST.over, ...looks });
    high.object.position.z = LAYER.shots - 40;
    floor.add(low.object);
    over.add(high.object);
    return {
      low,
      high,
      dispose: () => {
        low.dispose();
        high.dispose();
        sheet.dispose();
      },
    };
  };

  /** The batches of a kind of heads: painted when its first head shows. They are ready for this picture. */
  const batchesOf = (look: SeedheadLook): HeadBatches => {
    const known = batches.get(look);
    if (known !== undefined) return known;
    const built = build(look);
    built.low.begin();
    built.high.begin();
    batches.set(look, built);
    return built;
  };

  /** Bits of husks fly from a place: into one direction, or to all sides. */
  const scatter = (
    { x, y, look }: Pick<Husk, "x" | "y" | "look">,
    count: number,
    speed: number,
    aim?: number,
  ) => {
    for (let index = 0; index < count; index++) {
      const angle = aim === undefined ? random() * Math.PI * 2 : aim + (random() - 0.5) * 2;
      const own = speed * (0.4 + random() * 0.8);
      husks.push({
        ...{ x, y, look, speedX: Math.cos(angle) * own, speedY: Math.sin(angle) * own, age: 0 },
        ...{ turn: random() * 6, spin: (random() - 0.5) * 16, size: 5 + random() * 6 },
      });
    }
  };

  const drawHead = (low: SpriteBatch, head: Seedhead, alpha: number, time: number) => {
    const at = between(head, alpha);
    const half = SEEDHEAD_HALF * SCALE;
    const nod = nodOf(head, alpha) * 13;
    const swell = swellOf(head);
    const ripe = ripenessOf(head);
    // The plant sways a little in the air, each one in its own time.
    const air = Math.sin(time * 0.9 + head.id * 1.7) * 2.2;
    // The head hangs into the field on its bent stalk: its disc is a little nearer to the middle than its crown.
    const crown = { x: at.x + head.pushX * nod * 0.45, y: at.y + head.pushY * nod * 0.45 + air };
    const disc = { x: at.x - head.side * 5 + head.pushX * nod, y: at.y + head.pushY * nod + air };
    // Its foot is out of the field, and lower (or higher) than the head.
    const foot = {
      x: at.x + head.side * (SEEDHEAD.inset + 110),
      y: at.y - Math.tan(head.slant) * (SEEDHEAD.inset + 110),
    };
    const turn = Math.atan2(crown.y - foot.y, crown.x - foot.x);
    const long = Math.hypot(crown.x - foot.x, crown.y - foot.y);
    const stalk = { x: (crown.x + foot.x) / 2, y: (crown.y + foot.y) / 2 };
    const tilt = Math.sin(head.id * 2.4) * 0.5;
    const shadow = { frame: SEEDHEAD_FRAMES.shadow };
    low.add({
      ...{ x: stalk.x + SHADE.x, y: stalk.y + SHADE.y, wide: long / 2, high: 26, turn },
      ...{ ...shadow, alpha: 0.5 },
    });
    low.add({
      ...{ x: crown.x + SHADE.x, y: crown.y + SHADE.y, wide: half * 0.98, high: half * 0.98 },
      ...{ ...shadow, alpha: 0.85 },
    });
    // A leaf grows from the stalk to the side that is lower.
    const lower = head.slant >= 0 ? 1 : -1;
    low.add({
      x: at.x + head.side * 74,
      y: at.y - Math.tan(head.slant) * 74 - lower * 46 + air * 0.5,
      ...{ wide: 70, high: 70, frame: SEEDHEAD_FRAMES.leaf },
      turn: (-lower * Math.PI) / 2 + head.side * (0.35 + 0.05 * Math.sin(time * 1.3 + head.id)),
    });
    low.add({
      ...{ ...stalk, wide: long / 2, high: half, turn },
      frame: SEEDHEAD_FRAMES.stalk,
    });
    const calm = head.phase === "ripe" ? smooth((head.ticks * TICK_SECONDS) / 0.5) : 0;
    if (calm > 0) {
      const pulse = 0.5 + 0.16 * Math.sin(time * 2.6 + head.id);
      const wide = half * 1.18;
      low.add({
        ...{ ...crown, wide, high: wide },
        ...{ frame: SEEDHEAD_FRAMES.shine, alpha: calm * pulse },
      });
    }
    // An empty head hangs a little smaller and duller until its seeds are ripe.
    const tired = 1 - 0.05 * (1 - ripe);
    const wide = half * tired * (1 + swell);
    const high = half * tired * (1 - swell * 0.7);
    low.add({
      ...{ ...crown, wide, high, turn: tilt, dark: 0.16 * (1 - ripe) },
      frame: head.id % 2 === 0 ? SEEDHEAD_FRAMES.crownDry : SEEDHEAD_FRAMES.crown,
    });
    // The disc changes softly from one step to the next.
    const step = ripe * (DISC_STEPS - 1);
    const first = Math.min(Math.floor(step), DISC_STEPS - 2);
    const mix = step - first;
    const look = { ...disc, wide: wide * (1 + swell * 0.5), high: high * (1 + swell * 0.5) };
    low.add({ ...look, frame: SEEDHEAD_FRAMES.disc + first });
    if (mix > 0.01) low.add({ ...look, frame: SEEDHEAD_FRAMES.disc + first + 1, alpha: mix });
  };

  return {
    floor,
    over,
    update(state, alpha, seconds, events) {
      for (const event of events) {
        if (event.type === "seedhead-shake") scatter(event, 5, 200);
        if (event.type === "seedhead-throw") scatter(event, 12, 520, event.aim);
        if (event.type === "seedhead-hit") scatter(event, 4, 240);
      }
      const { seedheads, headSeeds } = state;
      for (const { low, high } of batches.values()) {
        low.begin();
        high.begin();
      }
      const time = (state.tick + alpha) / TICKS_PER_SECOND;
      for (const head of seedheads) drawHead(batchesOf(head.look).low, head, alpha, time);
      for (const seed of headSeeds) {
        const { high } = batchesOf(seed.look);
        const at = between(seed, alpha);
        const turn = Math.atan2(seed.speedY, seed.speedX);
        const way = { x: Math.cos(turn), y: Math.sin(turn) };
        const born = smooth(seed.ticks / 6);
        const left = smooth((SEEDHEAD.life - seed.ticks * TICK_SECONDS) / 0.15);
        const look = { turn, frame: SEEDHEAD_FRAMES.seed, high: SEED_SIZE };
        // Two pale copies behind it: the seed is fast.
        for (const [back, clear] of [
          [30, 0.16],
          [16, 0.32],
        ] as const) {
          high.add({
            ...{ ...look, x: at.x - way.x * back * born, y: at.y - way.y * back * born },
            ...{ wide: SEED_SIZE * 1.15, alpha: clear * left },
          });
        }
        high.add({ ...look, ...at, wide: SEED_SIZE * 1.06, alpha: left });
      }
      husks = husks.filter(({ age }) => age < HUSK_SECONDS);
      for (const husk of husks) {
        husk.age += seconds;
        husk.x += husk.speedX * seconds;
        husk.y += husk.speedY * seconds;
        husk.speedX *= Math.exp(-seconds * 5);
        husk.speedY *= Math.exp(-seconds * 5);
        husk.turn += husk.spin * seconds;
        const left = 1 - husk.age / HUSK_SECONDS;
        const { x, y, turn, size } = husk;
        batchesOf(husk.look).high.add({
          ...{ x, y, turn, wide: size, high: size },
          ...{ frame: SEEDHEAD_FRAMES.husk, alpha: Math.min(Math.max(left, 0) * 1.6, 1) },
        });
      }
      for (const { low, high } of batches.values()) {
        low.end();
        high.end();
      }
    },
    reset() {
      husks = [];
    },
    dispose() {
      for (const built of batches.values()) built.dispose();
      batches.clear();
    },
  };
}
