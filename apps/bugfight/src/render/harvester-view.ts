import {
  CanvasTexture,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  RepeatWrapping,
  type Texture,
} from "three";
import { HARVESTER } from "../content/harvester.ts";
import { clamp } from "../sim/curves.ts";
import type { SimEvent } from "../sim/events.ts";
import { FIELD, TICK_SECONDS } from "../sim/field.ts";
import { harvesterGoal, isFleeingReel } from "../sim/harvester.ts";
import {
  exhaustPattern,
  harvesterOf,
  headLift,
  isReelTurning,
  pipeMouth,
  placeOnMachine,
  stationNow,
} from "../sim/harvester-places.ts";
import type { GameState } from "../sim/state.ts";
import type { Harvester } from "../sim/state-harvester.ts";
import { between } from "./between.ts";
import { textureOf } from "./canvas-of.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { createHarvesterAir, type HarvesterAir } from "./harvester-air.ts";
import {
  BAR,
  BODY,
  HEADER,
  paintGlass,
  paintHarvesterBody,
  paintHarvesterHeader,
  paintHarvesterSign,
  paintReelBars,
  paintStubble,
  paintTankPipe,
  paintWiper,
  paintWiperMark,
  PIPE,
  SIGN,
  STUBBLE,
  WIPER,
} from "./harvester-painter.ts";
import {
  FIELD_COUNT,
  fieldFrame,
  paintHarvesterField,
  paintHarvesterParts,
  PART_COUNT,
  partFrame,
} from "./harvester-things.ts";
import { createSpriteBatch, type SpriteBatch } from "./sprite-batch.ts";
import { LAYER } from "./stage.ts";

/**
 * The harvester (`sim/harvester.ts`) from above. `floor` is under the enemies: the stubble behind the machine, the plants
 * and the clods before it, its body, its header with the reel, and its moving parts. `over` is over the enemies: the
 * thrown heads, the dust, the steam and the smoke, and the sign with the goal. The large pictures are painted one time;
 * all small things are sprites in a few batches.
 */
export type HarvesterView = {
  floor: Group;
  over: Group;
  update: (state: GameState, alpha: number, seconds: number, events: readonly SimEvent[]) => void;
  reset: () => void;
  dispose: () => void;
};

const HALF = { width: FIELD.width / 2, height: FIELD.height / 2 };
/** The places along the machine where the steam comes out at the end. */
const VENTS = [560, 1160, 1600, 1790, 2140, 2440];
const MOST = { ground: 90, bars: 9, parts: 140, heads: 20 };
/** The reel in the picture: its bars go around at this distance from its shaft. */
const REEL = { radius: 88, bars: 6, arms: [-800, -560, -290, 290, 560, 800] };
/** The plants of the rows stand this far apart, and they show this far before the reel. */
const ROW = { gap: 124, step: 168, near: 60, far: 330 };
const SIGN_PLACE = { x: 662, y: 396 };

const part01 = (value: number) => clamp(value, 0, 1);
const lerp = (from: number, to: number, part: number) => from + (to - from) * part;
/** The same number from 0 to 1 for the same thing. */
const diceOf = (index: number) => {
  const value = Math.sin(index * 12.9898 + 78.233) * 43758.5453;
  return value - Math.floor(value);
};

type Plane = Mesh<PlaneGeometry, MeshBasicMaterial>;

export function createHarvesterView(): HarvesterView {
  const floor = new Group();
  floor.name = "harvester";
  const over = new Group();
  over.name = "harvesterOver";
  /** Painted when the level first shows: most games have no harvester. */
  let pictures: ReturnType<typeof build> | null = null;
  let time = 0;
  /** The cut edge of the field: it stays on the ground when the machine falls back. */
  let cut = -Infinity;
  let ground = 0;
  /** How strongly the machine shakes now. */
  let shaken = 0;
  /** The flash of each fuse after a hit, and of each clod. */
  const flashes = new Map<string, number>();
  /** The anger of the driver, from 0 to 1. */
  let anger = 0;
  /** How bright the mark of the wiper is. */
  let marked = 0;
  let shownSign = "";
  const random = cosmeticRandom(717);

  const build = () => {
    const made: { dispose: () => void }[] = [];
    const keep = <T extends { dispose: () => void }>(thing: T): T => {
      made.push(thing);
      return thing;
    };
    const plane = (name: string, map: Texture, wide: number, high: number, z: number): Plane => {
      const mesh: Plane = new Mesh(
        keep(new PlaneGeometry(wide, high)),
        keep(new MeshBasicMaterial({ map: keep(map), transparent: true, depthWrite: false })),
      );
      mesh.name = name;
      mesh.position.z = LAYER.mark + z;
      return mesh;
    };
    const batch = (name: string, sheet: Texture, frames: number, most: number, z: number) => {
      const sprites = keep(createSpriteBatch({ name, sheet, frames, most }));
      sprites.object.position.z = z;
      return sprites;
    };
    const parts = keep(textureOf(paintHarvesterParts()));
    const things = keep(textureOf(paintHarvesterField()));
    const straw = textureOf(paintStubble());
    straw.wrapT = RepeatWrapping;
    straw.wrapS = RepeatWrapping;
    const stubble = plane("harvesterStubble", straw, 1, 1, 0.5);
    const body = plane(
      "harvesterBody",
      textureOf(paintHarvesterBody()),
      BODY.wide,
      BODY.to - BODY.from,
      3,
    );
    const header = plane(
      "harvesterHeader",
      textureOf(paintHarvesterHeader()),
      HEADER.wide,
      HEADER.to - HEADER.from,
      4,
    );
    const glass = plane("harvesterGlass", textureOf(paintGlass()), 540, 270, 7);
    const pipe = plane("harvesterPipe", textureOf(paintTankPipe()), PIPE.long, PIPE.high, 9);
    const wiper = plane("harvesterWiper", textureOf(paintWiper()), WIPER.long, WIPER.high, 9);
    const { reach } = HARVESTER.wiper;
    const mark = plane("harvesterWiperMark", textureOf(paintWiperMark()), reach * 2, reach + 20, 8);
    const back = batch("harvesterGround", things, FIELD_COUNT, MOST.ground, LAYER.mark + 1);
    const bars = batch(
      "harvesterReel",
      keep(textureOf(paintReelBars())),
      2,
      MOST.bars,
      LAYER.mark + 5,
    );
    const low = batch("harvesterParts", parts, PART_COUNT, MOST.parts, LAYER.mark + 6);
    const heads = batch("harvesterHeads", things, FIELD_COUNT, MOST.heads, LAYER.shots - 30);
    const air: HarvesterAir = keep(createHarvesterAir(things, FIELD_COUNT));
    const sign = plane(
      "harvesterSign",
      new CanvasTexture(paintHarvesterSign(0, 0)),
      SIGN.wide,
      SIGN.high,
      0,
    );
    sign.position.set(SIGN_PLACE.x, SIGN_PLACE.y, LAYER.shots - 10);
    floor.add(
      stubble,
      back.object,
      body,
      header,
      bars.object,
      low.object,
      glass,
      mark,
      wiper,
      pipe,
    );
    over.add(heads.object, air.object, sign);
    return {
      ...{ stubble, body, header, glass, pipe, wiper, mark, back, bars, low, heads, air, sign },
      dispose: () => {
        for (const thing of made) thing.dispose();
      },
    };
  };

  /** What an event does in the picture. The sparks and the shake of the screen are in `harvester-effects.ts`. */
  const take = (machine: Harvester, events: readonly SimEvent[], air: HarvesterAir) => {
    for (const event of events) {
      if (event.type === "harvester-rumbles") air.stampede();
      if (event.type === "harvester-comes") anger = 0.4;
      if (event.type === "harvester-hoots") anger = 1;
      if (event.type === "harvester-jams" || event.type === "harvester-breaks") {
        shaken = 1;
        anger = 1;
        air.steam(event.x, event.y, 16);
        if (event.type === "harvester-breaks")
          for (const x of HARVESTER.gears) air.steam(x, event.y, 14);
      }
      if (event.type === "harvester-clod-hit") flashes.set(`clod${String(event.id)}`, 1);
      if (event.type === "harvester-fuse-hit") flashes.set(`fuse${String(event.index)}`, 1);
      if (event.type === "harvester-fuse-blows") {
        shaken = 0.8;
        anger = 1;
        air.steam(event.x, event.y, 12);
      }
      if (event.type === "harvester-head-bursts") air.flower(event.x, event.y);
      if (event.type === "harvester-takes") air.straw(event.x, event.y, 6);
      if (event.type === "harvester-coughs") shaken = 1;
      if (event.type === "harvester-stands")
        for (const back of VENTS)
          for (const x of [-300, 0, 300]) {
            const at = placeOnMachine(machine, x, back);
            air.steam(at.x, at.y, 5);
          }
      if (event.type === "harvester-rains") air.fountain(event.x, event.y);
    }
  };

  /** The plants that still stand in their rows before the reel. The reel shakes them, bends them and takes them. */
  const drawPlants = (
    batch: SpriteBatch,
    machine: Harvester,
    front: number,
    air: HarvesterAir,
    seconds: number,
  ) => {
    if (machine.act === "holding" || machine.act === "passing" || machine.act === "coughing")
      return;
    if (machine.act === "standing" || machine.act === "raining" || machine.act === "done") return;
    const edge = Math.max(front, cut);
    const first = Math.floor((ground + edge + HALF.height) / ROW.step);
    for (let line = first; line < first + 4; line++)
      for (let column = 0; column < 13; column++) {
        const dice = diceOf(line * 31 + column * 7);
        const y = line * ROW.step - ground - HALF.height + dice * 90;
        const far = y - edge;
        if (far < ROW.near || far > ROW.far || dice < 0.12) continue;
        const x = -744 + column * ROW.gap + (dice - 0.5) * 50;
        const close = part01(1 - (far - ROW.near) / 110) * machine.spin;
        const size = 46 + dice * 14;
        batch.add({
          ...{ x: x + Math.sin(time * 34 + dice * 40) * 5 * close, y: y - 16 * close },
          ...{ wide: size * (1 - 0.12 * close), high: size * (1 - 0.3 * close) },
          ...{ turn: dice * 6 + Math.sin(time * 27 + dice * 9) * 0.12 * close },
          ...{ frame: fieldFrame("plant"), alpha: part01((ROW.far - far) / 130) },
        });
        if (close > 0.8 && random() < seconds * 5) air.straw(x, front + 78, 1);
      }
  };

  const drawClods = (
    batch: SpriteBatch,
    machine: Harvester,
    alpha: number,
    air: HarvesterAir,
    seconds: number,
  ) => {
    for (const clod of machine.clods) {
      const { x, y } = between(clod, alpha);
      const life = clod.hitPoints / HARVESTER.clod.hitPoints;
      const flash = flashes.get(`clod${String(clod.id)}`) ?? 0;
      if (clod.rolling) {
        const size = HARVESTER.stone.radius * 1.25;
        batch.add({
          ...{ x, y, wide: size, high: size, frame: fieldFrame("stone") },
          turn: y * 0.02,
        });
        if (random() < seconds * 40) air.puff("dust", x, y + 24, 24, 0, 60, 0.5);
        continue;
      }
      const size = HARVESTER.clod.radius * 1.32 * (1 + 0.05 * flash);
      const frame = life > 0.66 ? "clod" : life > 0.33 ? "cracked" : "broken";
      batch.add({
        ...{
          x: x + Math.sin(time * 70) * 3 * flash,
          y,
          wide: size,
          high: size,
          turn: (clod.id % 7) * 0.9,
        },
        ...{
          frame: fieldFrame(frame),
          flash: flash * 0.35,
          alpha: part01((HALF.height + 70 - y) / 60),
        },
      });
    }
  };

  /** The reel: its bars go around the shaft, bright at the top and dark in the trough. Its arms and gears. */
  const drawReel = (
    bars: SpriteBatch,
    low: SpriteBatch,
    machine: Harvester,
    front: number,
    alpha: number,
  ) => {
    const turn = lerp(machine.prevTurn, machine.turn, alpha);
    const broken = !isReelTurning(machine) && machine.act !== "jammed";
    const places = Array.from({ length: REEL.bars }, (_, index) => {
      const angle = turn + (index / REEL.bars) * Math.PI * 2;
      // The top of the reel goes forward, and its bottom sweeps the harvest back into the trough.
      return { index, along: -Math.cos(angle) * REEL.radius, high: Math.sin(angle) };
    }).toSorted((one, other) => one.high - other.high);
    const drawBar = ({ index, along, high }: (typeof places)[number]) => {
      const bent = broken && index % 2 === 0 ? 0.035 * (index - 2.5) : 0;
      bars.add({
        ...{ x: broken ? (index - 2.5) * 9 : 0, y: front + along + (broken ? (index % 3) * 9 : 0) },
        ...{ wide: BAR.wide / 2, high: (BAR.high / 2) * (0.86 + 0.24 * high), turn: bent },
        ...{ frame: 0, dark: part01(0.62 - 0.7 * high) * 0.8 },
      });
    };
    for (const place of places) if (place.high < 0) drawBar(place);
    bars.add({ x: 0, y: front, wide: BAR.wide / 2, high: BAR.high / 2, frame: 1, dark: 0.12 });
    for (const place of places) if (place.high >= 0) drawBar(place);
    // The arms over the shaft, only of the bars at the top: the others are under it.
    for (const { along, high } of places) {
      if (high < 0) continue;
      for (const x of REEL.arms)
        low.add({
          ...{ x, y: front + along / 2, wide: 13, high: Math.max(Math.abs(along) / 2, 6) },
          ...{ frame: partFrame("arm"), dark: 0.3 * (1 - high) },
        });
    }
    HARVESTER.gears.forEach((x, gear) => {
      const jammed = machine.jammed.includes(gear);
      const beat = 0.5 + 0.5 * Math.sin(time * 5 + gear);
      if (!jammed && isReelTurning(machine))
        low.add({
          x,
          y: front,
          wide: 118,
          high: 118,
          frame: partFrame("glow"),
          alpha: 0.16 + 0.16 * beat,
        });
      low.add({
        ...{ x, y: front, wide: 68, high: 68, frame: partFrame(jammed ? "jammed" : "gear") },
        turn: jammed ? 0.4 + gear : -turn * 1.7,
      });
    });
    // The screw in the trough carries all to the middle.
    for (let index = 0; index < 26; index++) {
      const side = index % 2 === 0 ? 1 : -1;
      const way = ((index / 26) * 800 + 800 - ((turn * 30) % 800)) % 800;
      low.add({
        ...{
          x: side * (way + 20),
          y: front - 82,
          wide: side * 22,
          high: 30,
          frame: partFrame("flight"),
        },
        dark: 0.35,
      });
    }
  };

  /** The parts of the body that move: the lugs of the tyres, the driver, the wheels of the belts, fuses and bolts. */
  const drawBody = (
    low: SpriteBatch,
    machine: Harvester,
    front: number,
    air: HarvesterAir,
    seconds: number,
  ) => {
    const runs = machine.act !== "standing" && machine.act !== "raining" && machine.act !== "done";
    const at = (x: number, back: number) => ({ x, y: front - back });
    const isIn = (y: number, room: number) => Math.abs(y) < HALF.height + room;
    // The machine drives up over the ground: the lugs at the top of a tyre go forward.
    const rolled = runs ? (time * 210) % 60 : 0;
    for (const side of [-1, 1])
      for (const [back, x, long, wide] of [
        [760, 545, 400, 70],
        [2160, 505, 220, 48],
      ] as const)
        for (let way = 0; way < long; way += 60) {
          const place = at(side * x, back + long / 2 - ((way + rolled) % long));
          if (!isIn(place.y, 60)) continue;
          const end = Math.abs(front - back - place.y) / (long / 2);
          low.add({ ...place, wide, high: 26, frame: partFrame("lug"), dark: 0.75 * end ** 3 });
        }
    const seat = at(Math.sin(time * 31) * 3 * anger, 590);
    if (isIn(seat.y, 90)) {
      low.add({
        ...{
          ...seat,
          wide: 88,
          high: 88,
          frame: partFrame("driver"),
          turn: Math.sin(time * 9) * 0.16 * anger,
        },
        dark: 0.12,
      });
      // He shakes his fists.
      for (const side of [-1, 1])
        low.add({
          ...at(
            side * (74 + 8 * Math.sin(time * 23 + side)) + seat.x,
            545 - 22 * anger * Math.abs(Math.sin(time * 13 + side)),
          ),
          ...{ wide: 26, high: 26, frame: partFrame("fist"), dark: 0.12 },
        });
    }
    for (const side of [-1, 1])
      for (const back of [1726, 1904]) {
        const wheel = at(side * 445, back);
        if (isIn(wheel.y, 60))
          low.add({
            ...wheel,
            wide: 44,
            high: 44,
            frame: partFrame("pulley"),
            turn: runs ? time * 13 * side : 0,
          });
      }
    HARVESTER.spreaders.x.forEach((x, index) => {
      const disc = at(x, HARVESTER.spreaders.back);
      if (!isIn(disc.y, 120)) return;
      const spreads = machine.act === "holding" && stationNow(machine).part === "spreaders";
      const { phase, ticks } = machine.beat;
      const warns = spreads && phase === "warn";
      const blink = warns ? 0.4 + 0.5 * Math.sin(ticks * 0.16) ** 2 : 0;
      low.add({
        ...{
          ...disc,
          wide: 100,
          high: 100,
          frame: partFrame("disc"),
          danger: blink,
          glow: blink * 0.6,
        },
        turn: (index === 0 ? 1 : -1) * (runs ? time * (spreads && phase !== "rest" ? 15 : 4) : 1),
      });
    });
    HARVESTER.bolts.forEach(({ x, back }, index) => {
      const place = at(x, back);
      if ((machine.bolts[index] ?? 0) <= 0 || !isIn(place.y, 40)) return;
      const shine = Math.max(Math.sin(time * 2.4 + index * 1.7), 0) ** 10;
      low.add({
        ...{ ...place, wide: 23, high: 23, frame: partFrame("bolt"), flash: shine * 0.5 },
        turn: time * 0.7 + index,
      });
    });
    HARVESTER.fuses.forEach(({ x, back, station }, index) => {
      const place = at(x, back);
      if (!isIn(place.y, 60)) return;
      const blown = (machine.fuses[index] ?? 0) <= 0;
      const flash = flashes.get(`fuse${String(index)}`) ?? 0;
      const open = station === machine.station && machine.act === "holding";
      const beat = 0.5 + 0.5 * Math.sin(time * 6);
      if (!blown && open)
        low.add({
          ...place,
          wide: 120,
          high: 120,
          frame: partFrame("glow"),
          alpha: 0.24 + 0.3 * beat,
        });
      low.add({
        ...{ x: place.x + Math.sin(time * 80) * 3 * flash, y: place.y, wide: 52, high: 52 },
        ...{ frame: partFrame(blown ? "blown" : "fuse"), flash: flash * 0.6 },
        turn: blown ? 0.3 : 0,
      });
      if (blown && random() < seconds * 5)
        air.puff("smoke", place.x + (random() - 0.5) * 30, place.y + 10, 22, 12, 60, 1.1);
    });
    // A dead gear smokes.
    for (const gear of machine.jammed)
      if (random() < seconds * 4 && isIn(front, 60))
        air.puff(
          "steam",
          (HARVESTER.gears[gear] ?? 0) + (random() - 0.5) * 60,
          front + 20,
          26,
          14,
          80,
          1.2,
        );
    // It stands in steam: it hisses out of its tank, its cab and its vents.
    if (machine.act === "coughing" || machine.act === "standing" || machine.act === "raining")
      for (let count = random() + seconds * 26; count >= 1; count--) {
        const vent = VENTS[Math.floor(random() * VENTS.length)] ?? 0;
        const at = placeOnMachine(machine, (random() - 0.5) * 860, vent + (random() - 0.5) * 120);
        if (Math.abs(at.y) < HALF.height + 60)
          air.puff("steam", at.x, at.y, 58, (random() - 0.5) * 90, 40 + random() * 70, 1.7);
      }
    if (runs && machine.act !== "holding" && random() < seconds * 14)
      air.puff("dust", (random() - 0.5) * 1150, front - 700 - random() * 800, 50, 0, -90, 1.1);
  };

  /** The lanes of the exhaust: they warn in pink, then the hot smoke shoots down in them. */
  const drawExhaust = (
    low: SpriteBatch,
    machine: Harvester,
    front: number,
    air: HarvesterAir,
    seconds: number,
  ) => {
    if (machine.act !== "holding" || stationNow(machine).part !== "exhaust") return;
    const { pipes, back, half, warn, blow } = HARVESTER.exhaust;
    const { phase, ticks } = machine.beat;
    if (phase === "rest") return;
    const top = front - back - 26;
    const long = (top + HALF.height) / 2;
    const part = part01((ticks * TICK_SECONDS) / (phase === "warn" ? warn : blow));
    for (const index of exhaustPattern(machine)) {
      const x = pipes[index] ?? 0;
      const lane = { x, y: top - long, wide: half + 6, high: long, frame: partFrame("lane") };
      if (phase === "warn") {
        low.add({
          ...lane,
          alpha: (0.24 + 0.5 * part) * (0.72 + 0.28 * Math.sin(time * (12 + 16 * part))),
        });
        low.add({
          x,
          y: top + 10,
          wide: 80 * part,
          high: 60 * part,
          frame: partFrame("glow"),
          alpha: part,
        });
        if (random() < seconds * 14)
          air.puff("smoke", x + (random() - 0.5) * 30, top, 24, 0, 40, 0.7);
        continue;
      }
      low.add({ ...lane, alpha: 0.5 * (1 - part * part) });
      low.add({ x, y: top, wide: 110, high: 90, frame: partFrame("glow"), alpha: 1 - part * 0.5 });
      if (part > 0.86) continue;
      for (let count = random() * 0.99 + seconds * 130; count >= 1; count--)
        air.jet(x + (random() - 0.5) * half * 0.9, top - random() * 40, half);
    }
  };

  const drawHeads = (
    batch: SpriteBatch,
    low: SpriteBatch,
    machine: Harvester,
    alpha: number,
    air: HarvesterAir,
    seconds: number,
  ) => {
    const { warn, radius } = HARVESTER.head;
    for (const head of machine.heads) {
      const { x, y } = between(head, alpha);
      const waited = part01((head.ticks * TICK_SECONDS) / warn);
      const lift = headLift(head);
      if (waited < 1) {
        // The warning: a pink lane over the reel, and the head shakes between the bars.
        const long = 330;
        low.add({
          ...{ x, y: y + 60 + long, wide: 34, high: long, frame: partFrame("lane") },
          alpha: 0.7 * waited * (0.7 + 0.3 * Math.sin(time * 30)),
        });
        if (random() < seconds * 26) air.straw(x, y + 60, 1);
      }
      const size = radius * 1.4 * lerp(0.8, 1.32, lift);
      // Its shade on the floor goes away from it when it flies high.
      if (waited >= 1)
        batch.add({
          ...{ x: x + 20 + 46 * lift, y: y - 26 - 66 * lift, wide: size * 0.9, high: size * 0.9 },
          ...{ frame: fieldFrame("flower"), dark: 1, alpha: 0.3 },
        });
      if (waited >= 1)
        batch.add({
          ...{ x, y: y + 40 * (1 - lift), wide: size * 1.24, high: size * 1.24 },
          ...{ frame: fieldFrame("peril"), alpha: 0.75 },
        });
      batch.add({
        ...{
          x: x + (waited < 1 ? Math.sin(time * 60) * 7 * waited : 0),
          y: y + 40 * (1 - lift) * waited,
        },
        ...{ wide: size, high: size, turn: time * 3.4 + head.id, frame: fieldFrame("flower") },
        ...{ alpha: waited, glow: 0.55, danger: 0.1 },
      });
    }
  };

  const place = (mesh: Plane, x: number, y: number) => {
    mesh.position.x = x;
    mesh.position.y = y;
  };

  return {
    floor,
    over,
    update(state, alpha, seconds, events) {
      const machine = harvesterOf(state);
      floor.visible = machine !== null;
      over.visible = machine !== null;
      if (machine === null) return;
      time += seconds;
      pictures ??= build();
      const { stubble, body, header, glass, pipe, wiper, mark, back, bars, low, heads, air, sign } =
        pictures;
      take(machine, events, air);
      shaken = Math.max(shaken - seconds * 0.9, 0);
      const angry = machine.act === "holding" ? 0.35 : 0;
      anger = Math.max(anger - seconds * 0.35, angry);
      for (const [key, value] of flashes)
        if (value <= seconds * 9) flashes.delete(key);
        else flashes.set(key, value - seconds * 9);
      const runs = machine.speed > 0 && machine.act !== "standing";
      const rattle = (runs ? 1.3 : 0) + 7 * shaken ** 2;
      const front = lerp(machine.prevFront, machine.front, alpha) + Math.sin(time * 57) * rattle;
      const shift = Math.sin(time * 71) * rattle * 0.8;
      const now = machine.travelled + machine.speed * TICK_SECONDS * (alpha - 1);
      cut = Math.max(cut - Math.max(now - ground, 0), front + 20);
      ground = now;
      air.begin(seconds, seconds > 0 ? machine.speed : 0);

      // The stubble from the cut edge down to the bottom of the field.
      const top = Math.min(cut, HALF.height + 20);
      const high = Math.max(top + HALF.height + 20, 1);
      stubble.visible = top > -HALF.height;
      stubble.scale.set(FIELD.width + 40, high, 1);
      place(stubble, 0, top - high / 2);
      const { map } = stubble.material;
      if (map !== null) {
        map.repeat.set((FIELD.width + 40) / STUBBLE.side, high / STUBBLE.side);
        map.offset.y = ((top - high + now) / STUBBLE.side) % 1;
      }

      place(body, shift, front - (BODY.from + BODY.to) / 2);
      place(header, 0, front - (HEADER.from + HEADER.to) / 2);
      place(glass, shift, front - 545);
      body.visible = front - BODY.from > -HALF.height;
      glass.visible = Math.abs(glass.position.y) < HALF.height + 140;
      header.visible = Math.abs(front) < HALF.height + 220;

      const angle = lerp(machine.prevAngle, machine.angle, alpha);
      const part = stationNow(machine).part;
      const holding = machine.act === "holding";
      const hub = placeOnMachine({ front }, shift, HARVESTER.wiper.back);
      const wipes = part === "wiper";
      const trembles =
        holding && wipes && machine.beat.phase === "warn" ? Math.sin(time * 90) * 0.02 : 0;
      const lies = (wipes ? angle : HARVESTER.wiper.side) + trembles - Math.PI / 2;
      wiper.rotation.z = lies;
      const mid = WIPER.long / 2 - WIPER.hub;
      place(wiper, hub.x + Math.cos(lies) * mid, hub.y + Math.sin(lies) * mid);
      wiper.visible = hub.y > -HALF.height - 100 && hub.y < HALF.height + WIPER.long;
      const warned = holding && wipes && machine.beat.phase !== "rest" ? 1 : 0;
      marked += Math.min(Math.max(warned - marked, -seconds * 5), seconds * 5);
      mark.visible = marked > 0.01;
      mark.material.opacity = marked * (0.66 + 0.14 * Math.sin(time * 16));
      place(mark, hub.x, hub.y - (HARVESTER.wiper.reach + 20) / 2);

      const swings = part === "pipe" && machine.act !== "breaking" && !isReelTurning(machine);
      const pipeTurn = swings && holding ? angle : HARVESTER.pipe.swing.from;
      const pipeHub = placeOnMachine({ front }, HARVESTER.pipe.x + shift, HARVESTER.pipe.back);
      pipe.rotation.z = pipeTurn;
      const pipeMid = PIPE.long / 2 - PIPE.hub;
      place(
        pipe,
        pipeHub.x + Math.cos(pipeTurn) * pipeMid,
        pipeHub.y + Math.sin(pipeTurn) * pipeMid,
      );
      pipe.visible = Math.abs(pipeHub.y) < HALF.height + PIPE.long;

      back.begin();
      drawPlants(back, machine, front, air, seconds);
      drawClods(back, machine, alpha, air, seconds);
      back.end();
      bars.begin();
      low.begin();
      heads.begin();
      if (header.visible) drawReel(bars, low, machine, front, alpha);
      drawBody(low, machine, front, air, seconds);
      drawExhaust(low, machine, front, air, seconds);
      drawHeads(heads, low, machine, alpha, air, seconds);
      if (holding && part === "pipe" && machine.beat.phase === "warn") {
        // The pipe rattles, and the first seeds drip out of it: a pink light shows where the stream will go.
        const mouth = pipeMouth({ front }, angle);
        const far = 420;
        low.add({
          ...{ x: mouth.x + Math.cos(machine.aim) * far, y: mouth.y + Math.sin(machine.aim) * far },
          ...{ wide: 34, high: far, turn: machine.aim - Math.PI / 2, frame: partFrame("lane") },
          alpha: 0.35 + 0.25 * Math.sin(time * 22),
        });
      }
      bars.end();
      low.end();
      heads.end();

      // The dust of the reel in front of it, and a trail behind each insect that flees.
      if (isReelTurning(machine) && front > -HALF.height - 90)
        for (let count = random() + seconds * 34; count >= 1; count--) {
          const x = (random() - 0.5) * FIELD.width;
          if (random() < 0.5) air.straw(x, front + 90, 1);
          else air.puff("dust", x, front + 84, 44, (random() - 0.5) * 60, 50 + random() * 60, 1.1);
        }
      for (const enemy of state.enemies)
        if (
          Math.abs(enemy.y) < HALF.height &&
          isFleeingReel(state, enemy) &&
          random() < seconds * 9
        )
          air.puff("dust", enemy.x, enemy.y - 24, 16, 0, -40, 0.5);
      air.end();

      const goal = harvesterGoal(machine);
      const shown = `${String(goal.gears)}/${String(goal.fuses)}`;
      if (shown !== shownSign) {
        shownSign = shown;
        sign.material.map?.dispose();
        sign.material.map = textureOf(paintHarvesterSign(goal.gears, goal.fuses));
        sign.material.needsUpdate = true;
      }
    },
    reset() {
      cut = -Infinity;
      ground = 0;
      shaken = 0;
      anger = 0;
      marked = 0;
      flashes.clear();
      pictures?.air.clear();
    },
    dispose() {
      pictures?.sign.material.map?.dispose();
      pictures?.dispose();
    },
  };
}
