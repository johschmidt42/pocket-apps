import { Group, type Texture } from "three";
import { clamp } from "../sim/curves.ts";
import { FIELD } from "../sim/field.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { fieldFrame, type FieldThing } from "./harvester-things.ts";
import { createSpriteBatch } from "./sprite-batch.ts";
import { LAYER } from "./stage.ts";

/**
 * What flies through the air in the level of the harvester (`harvester-view.ts`): dust, straw, petals, steam, the hot
 * smoke of the exhaust, the seeds of the end, and at the start the mice and the shades of the birds that flee.
 */
export type HarvesterAir = {
  object: Group;
  /** A new picture: all things move on. `ground`: the speed of the ground, which takes the dust with it. */
  begin: (seconds: number, ground: number) => void;
  puff: (
    thing: FieldThing,
    x: number,
    y: number,
    size: number,
    speedX: number,
    speedY: number,
    life: number,
  ) => void;
  straw: (x: number, y: number, count: number) => void;
  steam: (x: number, y: number, count: number) => void;
  /** A head of a sunflower bursts: petals and seeds. */
  flower: (x: number, y: number) => void;
  /** A piece of the hot smoke that shoots down in a lane with this half width. */
  jet: (x: number, y: number, half: number) => void;
  /** The seeds fly out of the tank in a high curve. */
  fountain: (x: number, y: number) => void;
  /** All animals flee: mice run up over the ground, and the shades of birds fly over the field. */
  stampede: () => void;
  clear: () => void;
  end: () => void;
  dispose: () => void;
};

type Bit = {
  thing: FieldThing;
  x: number;
  y: number;
  speedX: number;
  speedY: number;
  size: number;
  /** It is so many times as large at its end. */
  grow: number;
  turn: number;
  spin: number;
  age: number;
  life: number;
  alpha: number;
  /** It falls down by this much more in each second. */
  fall: number;
  /** It flies up over the ground and falls back: it gets larger, then smaller. */
  arc: number;
};
type Runner = { x: number; delay: number; speed: number; size: number; bird: boolean; age: number };

const MOST = 420;
const MOST_LOW = 24;
const HALF = FIELD.height / 2;
const part01 = (value: number) => clamp(value, 0, 1);

/** Three mice of three sizes, and five birds. */
const RUNNERS: Omit<Runner, "age">[] = [
  { x: -430, delay: 0.5, speed: 620, size: 118, bird: false },
  { x: 260, delay: 0.95, speed: 700, size: 92, bird: false },
  { x: 390, delay: 1.35, speed: 660, size: 104, bird: false },
  { x: -620, delay: 0.15, speed: 900, size: 150, bird: true },
  { x: -120, delay: 0.4, speed: 980, size: 180, bird: true },
  { x: 90, delay: 0.65, speed: 900, size: 140, bird: true },
  { x: 560, delay: 0.3, speed: 1000, size: 170, bird: true },
  { x: 700, delay: 1.1, speed: 920, size: 150, bird: true },
];

export function createHarvesterAir(sheet: Texture, frames: number): HarvesterAir {
  const object = new Group();
  object.name = "harvesterAir";
  const high = createSpriteBatch({ name: "harvesterAirHigh", sheet, frames, most: MOST });
  high.object.position.z = LAYER.shots - 20;
  // The mice run on the ground, far under the enemies.
  const low = createSpriteBatch({ name: "harvesterAirLow", sheet, frames, most: MOST_LOW });
  low.object.position.z = LAYER.mark + 1.5;
  object.add(high.object, low.object);
  const random = cosmeticRandom(818);
  let bits: Bit[] = [];
  let runners: Runner[] = [];

  const add = (bit: Partial<Bit> & Pick<Bit, "thing" | "x" | "y" | "size" | "life">) => {
    if (bits.length >= MOST) return;
    bits.push({
      ...{
        speedX: 0,
        speedY: 0,
        grow: 1,
        turn: random() * 6.3,
        spin: 0,
        alpha: 1,
        fall: 0,
        arc: 0,
      },
      ...{ age: 0, ...bit },
    });
  };

  const puff: HarvesterAir["puff"] = (thing, x, y, size, speedX, speedY, life) => {
    add({
      thing,
      x,
      y,
      size,
      speedX,
      speedY,
      life,
      grow: 2,
      spin: (random() - 0.5) * 1.6,
      alpha: 0.8,
    });
  };
  const straw: HarvesterAir["straw"] = (x, y, count) => {
    for (let index = 0; index < count; index++)
      add({
        ...{ thing: random() < 0.72 ? "straw" : "petal", x: x + (random() - 0.5) * 50, y },
        ...{ speedX: (random() - 0.5) * 260, speedY: 120 + random() * 280, fall: 620 },
        ...{ size: 11 + random() * 11, life: 0.7 + random() * 0.5, spin: (random() - 0.5) * 14 },
      });
  };

  return {
    object,
    puff,
    straw,
    begin(seconds, ground) {
      high.begin();
      low.begin();
      runners = runners.filter((runner) => {
        runner.age += seconds;
        const y = -HALF - 160 + (runner.age - runner.delay) * runner.speed;
        const { size } = runner;
        if (runner.bird) {
          const flap = 0.72 + 0.28 * Math.sin(runner.age * 17 + runner.x);
          low.add({
            ...{
              x: runner.x,
              y,
              wide: size * flap,
              high: size,
              frame: fieldFrame("bird"),
              alpha: 0.34,
            },
          });
        } else {
          // A mouse gallops: it gets long and short, and it goes in a curve.
          const leap = Math.sin(runner.age * 26 + runner.x);
          low.add({
            ...{ x: runner.x + Math.sin(runner.age * 5 + runner.x) * 46, y },
            ...{ wide: size * (1 - 0.07 * leap), high: size * (1 + 0.1 * leap) },
            ...{ turn: -Math.cos(runner.age * 5 + runner.x) * 0.3, frame: fieldFrame("mouse") },
          });
          if (y < HALF && y > -HALF - 60 && random() < seconds * 26)
            puff("dust", runner.x + (random() - 0.5) * 40, y - size * 0.5, 24, 0, -60, 0.8);
        }
        return y < HALF + 220;
      });
      bits = bits.filter((bit) => {
        bit.age += seconds;
        bit.speedY -= bit.fall * seconds;
        bit.x += bit.speedX * seconds;
        // Dust and steam hang over the ground: it takes them with it.
        bit.y += (bit.speedY - (bit.fall === 0 ? ground * 0.5 : 0)) * seconds;
        const part = bit.age / bit.life;
        const size = bit.size * (1 + (bit.grow - 1) * part + bit.arc * 4 * part * (1 - part));
        high.add({
          ...{ x: bit.x, y: bit.y, wide: size, high: size, turn: bit.turn + bit.spin * bit.age },
          ...{
            frame: fieldFrame(bit.thing),
            alpha: bit.alpha * part01((1 - part) * 2) * part01(bit.age * 14),
          },
        });
        return part < 1;
      });
    },
    steam(x, y, count) {
      for (let index = 0; index < count; index++) {
        const turn = random() * Math.PI * 2;
        const speed = 40 + random() * 210;
        add({
          ...{ thing: "steam", x: x + Math.cos(turn) * 16, y: y + Math.sin(turn) * 16 },
          ...{ speedX: Math.cos(turn) * speed, speedY: Math.sin(turn) * speed + 50 },
          ...{ size: 34 + random() * 40, grow: 2.6, life: 0.9 + random() * 1.1 },
          ...{ spin: random() - 0.5, alpha: 0.72 },
        });
      }
    },
    flower(x, y) {
      for (let index = 0; index < 30; index++) {
        const turn = (index / 30) * Math.PI * 2 + random() * 0.3;
        const speed = 130 + random() * 330;
        const seed = index % 3 === 0;
        add({
          ...{ thing: seed ? "seed" : "petal", x, y, fall: 260 },
          ...{ speedX: Math.cos(turn) * speed, speedY: Math.sin(turn) * speed },
          ...{ size: seed ? 9 : 17 + random() * 8, life: 0.6 + random() * 0.4 },
          ...{ spin: (random() - 0.5) * 12 },
        });
      }
    },
    jet(x, y, half) {
      add({
        ...{ thing: "smoke", x, y, speedY: -1250 - random() * 350, speedX: (random() - 0.5) * 40 },
        ...{
          size: half * 0.6,
          grow: 2.3,
          life: 0.42 + random() * 0.12,
          spin: (random() - 0.5) * 6,
        },
        alpha: 0.85,
      });
    },
    fountain(x, y) {
      for (let index = 0; index < 34; index++) {
        const turn = random() * Math.PI * 2;
        const far = 160 + random() * 560;
        add({
          ...{ thing: "seed", x: x * 0.5, y: y * 0.5, arc: 1.7 },
          ...{ speedX: Math.cos(turn) * far * 0.9, speedY: Math.sin(turn) * far * 0.7 },
          ...{ size: 13 + random() * 6, life: 0.9 + random() * 0.6, spin: (random() - 0.5) * 16 },
        });
      }
    },
    stampede() {
      runners = RUNNERS.map((runner) => ({ ...runner, age: 0 }));
    },
    clear() {
      bits = [];
      runners = [];
    },
    end() {
      high.end();
      low.end();
    },
    dispose() {
      high.dispose();
      low.dispose();
    },
  };
}
