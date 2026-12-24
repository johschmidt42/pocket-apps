import { Group, PlaneGeometry } from "three";
import { BOSS_DEATH } from "../content/boss-death.ts";
import {
  CADDIS,
  CADDIS_FLY,
  CADDIS_NET,
  CADDIS_PART,
  CADDIS_THING,
  type CaddisLook,
} from "../content/caddis.ts";
import {
  angleOfRow,
  caddisOf,
  houseOf,
  isNaked,
  lifeOf,
  placeOf,
  ROW_ANGLE,
  tubeRadius,
} from "../sim/caddis-house.ts";
import { isWeapon, thingRadius } from "../sim/caddis-things.ts";
import { handOf } from "../sim/caddis-ways.ts";
import { isCaddisMirror, windPart } from "../sim/caddis.ts";
import { smooth } from "../sim/curves.ts";
import { ticksOf, type Point } from "../sim/enemy-helpers.ts";
import type { SimEvent } from "../sim/events.ts";
import { TICK_SECONDS } from "../sim/field.ts";
import type { Caddis, CaddisNet, CaddisPart, CaddisThing, GameState } from "../sim/state.ts";
import { between } from "./between.ts";
import { caddisMarks } from "./caddis-marks.ts";
import { BIG, bigFrameOf, FILLS, frameOf, paintSheet, SMALL } from "./caddis-painter.ts";
import { textureOf } from "./canvas-of.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { createSpriteBatch, type SpriteBatch } from "./sprite-batch.ts";
import { createParryMark } from "./parry-mark.ts";
import { LAYER } from "./stage.ts";

/**
 * All that the Master Builder (`sim/caddis.ts`) has besides its head: its house of single pieces around its soft body, the
 * things in the water and in the air, its nets and its threads, the marks of its attacks, its hats, its body without a
 * house, the burst of the house, its cocoon and the small caddisfly that comes out of it. All are painted pictures in a few
 * draw calls (`caddis-painter.ts`). The sheets are painted at the start of its fight, not in each game.
 */
export type CaddisView = {
  object: Group;
  update: (
    state: GameState,
    moment: { alpha: number; seconds: number; events: readonly SimEvent[] },
  ) => void;
  reset: () => void;
  dispose: () => void;
};

/** The pixels of a picture on the two sheets. */
const SMALL_PIXELS = 160;
const BIG_PIXELS = 320;
const FAR_AWAY = 9000;
/** Under the figures, and over the head of the boss: it crawls into its house. */
const UNDER = -40;
const OVER = 130;

/** A piece of the house that flies through the picture after the burst. */
type Debris = {
  look: CaddisLook;
  x: number;
  y: number;
  speedX: number;
  speedY: number;
  turn: number;
  turning: number;
  seconds: number;
};
const DEBRIS_SECONDS = 1.5;

/** Its end: the place and the direction of its body, and the seconds since then. */
type End = { x: number; y: number; turn: number; seconds: number };

type Batches = {
  marks: SpriteBatch;
  low: SpriteBatch;
  net: SpriteBatch;
  high: SpriteBatch;
  top: SpriteBatch;
  mirror: ReturnType<typeof createParryMark>;
};

/** A turn for a picture whose light comes from the upper left: it never stands on its head. */
export function upright(angle: number): number {
  const turn = Math.atan2(Math.sin(angle), Math.cos(angle));
  if (turn > Math.PI / 2) return turn - Math.PI;
  return turn <= -Math.PI / 2 ? turn + Math.PI : turn;
}

/**
 * The band of a row of the house that the camera sees: its middle and its half height across the tube, for a radius of 1.
 * Null when the row is on the lower side.
 */
export function bandOfRow(angle: number): { middle: number; half: number } | null {
  const turn = Math.atan2(Math.sin(angle), Math.cos(angle));
  const from = Math.max(turn - ROW_ANGLE / 2, -Math.PI / 2);
  const to = Math.min(turn + ROW_ANGLE / 2, Math.PI / 2);
  if (to - from < 0.12) return null;
  const [low, high] = [Math.sin(from), Math.sin(to)];
  return { middle: (low + high) / 2, half: (high - low) / 2 };
}

export function createCaddisView(): CaddisView {
  const object = new Group();
  object.name = "caddis";
  let batches: Batches | null = null;
  const trash: { dispose: () => void }[] = [];
  let debris: Debris[] = [];
  let end: End | null = null;
  /** The last life of each piece of the house and of each net, and how bright a hit on it still shines. */
  let lives: number[] = [];
  let shines: number[] = [];
  let netShines = new Map<number, { life: number; shine: number }>();
  /** The looks of the house in the last picture: the burst needs them. */
  let looks: (CaddisLook | null)[] = [];
  let last: { house: Point; aimX: number; aimY: number; roll: number } | null = null;
  const random = cosmeticRandom(61);

  /** The mark of its hats that throw the shots back: over them, as large as the parry of the wasp queen. */
  const makeMirror = () => {
    const plane = new PlaneGeometry(1, 1);
    const mirror = createParryMark(plane);
    mirror.mesh.name = "caddis-mirror";
    mirror.mesh.position.set(FAR_AWAY, 0, OVER + 20);
    // The first picture draws it far away: then the graphics card has its shader before the fight.
    mirror.mesh.frustumCulled = false;
    object.add(mirror.mesh);
    trash.push(plane, mirror.material);
    return mirror;
  };

  const make = (): Batches => {
    const small = textureOf(paintSheet(SMALL, SMALL_PIXELS));
    const big = textureOf(paintSheet(BIG, BIG_PIXELS));
    trash.push(small, big);
    const batch = (name: string, sheet: typeof small, frames: number, most: number, z: number) => {
      const made = createSpriteBatch({ name, sheet, frames, most });
      made.object.position.z = z;
      object.add(made.object);
      trash.push(made);
      return made;
    };
    return {
      marks: batch("caddis-marks", small, SMALL.length, 260, LAYER.mark + 3),
      low: batch("caddis-low", small, SMALL.length, 120, UNDER),
      net: batch("caddis-net", big, BIG.length, 40, OVER - 2),
      high: batch("caddis-high", small, SMALL.length, 140, OVER),
      top: batch("caddis-top", big, BIG.length, 16, OVER + 8),
      mirror: makeMirror(),
    };
  };

  /** A place on the house: `along` to its head, `aside` across it. */
  const onHouse = (
    house: Point,
    boss: Pick<Caddis, "aimX" | "aimY">,
    along: number,
    aside: number,
  ) => ({
    x: house.x + boss.aimX * along + boss.aimY * aside,
    y: house.y + boss.aimY * along - boss.aimX * aside,
  });

  const showHouse = (sheets: Batches, boss: Caddis, head: Point, seconds: number, time: number) => {
    const { columns, rows, apart } = CADDIS.house;
    const jolt = boss.hitTicks > 0 ? Math.sin(time * 90) * 1.6 : 0;
    const middle = houseOf(boss, head);
    const house = { x: middle.x + jolt, y: middle.y };
    last = { house, aimX: boss.aimX, aimY: boss.aimY, roll: boss.roll };
    looks = boss.pieces.map(({ look }) => look);
    const turn = upright(Math.atan2(boss.aimY, boss.aimX));
    const half = (columns / 2) * apart;
    sheets.low.add({
      x: house.x + 12,
      y: house.y - 22,
      wide: half + 34,
      high: CADDIS.house.front * 1.22,
      turn,
      frame: frameOf("shadow"),
      alpha: 0.55,
    });
    // Its dark opening lies under its head, its end is a lump of sand.
    const mouth = onHouse(house, boss, half + 2, 0);
    const front = { wide: 30, high: CADDIS.house.front * 1.18 };
    sheets.low.add({ ...mouth, ...front, turn, frame: frameOf("mouth") });
    const close = onHouse(house, boss, -half - 2, 0);
    sheets.high.add({
      ...close,
      wide: 34,
      high: CADDIS.house.back * 1.15,
      turn,
      frame: frameOf("sand"),
    });

    const bands = Array.from({ length: rows }, (_, row) => ({
      row,
      up: Math.cos(angleOfRow(boss, row)),
      band: bandOfRow(angleOfRow(boss, row)),
    })).sort((one, other) => one.up - other.up);
    const alongOf = (column: number) => ((columns - 1) / 2 - column) * apart;
    for (let column = 0; column < columns; column++)
      sheets.high.add({
        ...onHouse(house, boss, alongOf(column), 0),
        wide: apart / 2 + 8,
        high: tubeRadius(column) + 6,
        turn,
        frame: frameOf("dark"),
      });
    for (const { band } of bands) {
      if (band === null) continue;
      for (let column = columns - 1; column >= 0; column--) {
        const radius = tubeRadius(column);
        const at = onHouse(house, boss, alongOf(column), band.middle * radius);
        sheets.high.add({
          ...at,
          wide: apart / 2 + 3,
          high: band.half * radius + 1.5,
          turn,
          frame: frameOf("mortar"),
        });
      }
    }
    // A collar of sand around its opening.
    for (const aside of [-0.78, -0.28, 0.26, 0.76])
      sheets.high.add({
        ...onHouse(house, boss, half + 3, aside * CADDIS.house.front),
        wide: 15 / FILLS,
        high: 21 / FILLS,
        turn: turn + aside,
        frame: frameOf("sand"),
      });
    for (const { row, band } of bands) {
      if (band === null) continue;
      for (let column = columns - 1; column >= 0; column--) {
        const index = placeOf(row, column);
        const piece = boss.pieces[index];
        if (piece === undefined) continue;
        const radius = tubeRadius(column);
        const at = onHouse(house, boss, alongOf(column), band.middle * radius * 1.06);
        const before = lives[index] ?? piece.hitPoints;
        const shine =
          piece.hitPoints < before - 0.01 ? 1 : Math.max((shines[index] ?? 0) - seconds * 9, 0);
        lives[index] = piece.hitPoints;
        shines[index] = shine;
        if (piece.look === null) {
          const breath = 1 + 0.03 * Math.sin(time * 5 + column);
          sheets.high.add({
            ...at,
            wide: ((apart / 2 + 5) / FILLS) * breath,
            high: ((band.half * radius * 0.98 + 3) / FILLS) * breath,
            turn,
            frame: frameOf("hole"),
            flash: boss.hitTicks > 0 ? 0.45 : 0,
          });
          continue;
        }
        // A piece that just got to its place: it is still large, and it shines.
        const fresh = Math.max(1 - piece.fitTicks / ticksOf(0.24), 0);
        const loose = piece.hitPoints < lifeOf(piece.look) * 0.45 ? 0.09 : 0;
        const wide = (apart / 2 + 5) * (1 + 0.5 * fresh * fresh);
        const high =
          Math.min(band.half * radius * 1.12 + 3, wide * 1.4) * (1 + 0.4 * fresh * fresh);
        sheets.high.add({
          ...at,
          wide: wide / FILLS,
          high: high / FILLS,
          // Each stone lies a little askew; a piece that will break off soon shakes.
          turn: turn + Math.sin(index * 12.9) * 0.16 + loose * Math.sin(time * 34 + index),
          frame: frameOf(piece.look),
          flash: Math.max(shine * 0.75, fresh * 0.7),
        });
      }
    }
  };

  /** Its soft body without a house: from its end to its head. */
  const showBody = (sheets: Batches, state: GameState, boss: Caddis, alpha: number) => {
    const parts = state.enemies.filter(
      (enemy): enemy is CaddisPart => enemy.kind === "caddispart" && enemy.state !== "hidden",
    );
    if (boss.hat !== null) return;
    for (const part of parts.reverse()) {
      const at = between(part, alpha);
      const size = ((CADDIS_PART.soft + 4 - part.column * 1.9) * 1.12) / FILLS;
      sheets.low.add({
        x: at.x + 9,
        y: at.y - 16,
        wide: size * 0.9,
        high: size * 0.8,
        frame: frameOf("shadow"),
        alpha: 0.4,
      });
    }
    for (const part of parts) {
      const at = between(part, alpha);
      const size = ((CADDIS_PART.soft + 4 - part.column * 1.9) * 1.12) / FILLS;
      sheets.low.add({
        ...at,
        wide: size,
        high: size,
        turn: part.angle + Math.PI,
        frame: frameOf(part.column === CADDIS.house.columns - 1 ? "tail" : "segment"),
        flash: boss.hitTicks > 0 ? 0.18 : 0,
      });
    }
  };

  /** A thread of silk from one point to the other. */
  const thread = (sheets: Batches, from: Point, to: Point, alpha = 0.9, thick = 3.4) => {
    sheets.high.add({
      x: (from.x + to.x) / 2,
      y: (from.y + to.y) / 2,
      wide: Math.hypot(to.x - from.x, to.y - from.y) / 2,
      high: thick,
      turn: Math.atan2(to.y - from.y, to.x - from.x),
      frame: frameOf("thread"),
      alpha,
    });
  };

  const showThing = (sheets: Batches, thing: CaddisThing, head: Point, alpha: number) => {
    const at = between(thing, alpha);
    const lies = thing.state === "drifting";
    const disc = thing.state === "looping";
    const size = (thingRadius(thing) * (disc ? 1.02 : 1.12) * (1 + 0.5 * thing.high)) / FILLS;
    const high = thing.high * 34;
    const shade = lies ? 8 : 18 + high;
    sheets.low.add({
      x: at.x + shade * 0.4,
      y: at.y - shade,
      wide: size * 0.86,
      high: size * 0.8,
      frame: frameOf("shadow"),
      alpha: 0.42,
    });
    if (thing.state === "reeling") thread(sheets, head, at);
    if (thing.swing !== null) thread(sheets, handOf(head), at, 1, 5);
    const sheet = disc ? sheets.top : lies ? sheets.low : sheets.high;
    sheet.add({
      x: at.x,
      y: at.y + high,
      wide: size,
      high: size,
      turn: thing.spin,
      frame: disc ? bigFrameOf(thing.look === "cap" ? "cap" : "button") : frameOf(thing.look),
      glow: isWeapon(thing) ? 1 : 0,
      // What lies in the water is a little darker: it is no danger.
      sink: lies && !isWeapon(thing) ? 0.2 : 0,
    });
  };

  /** The nets between their two stones. */
  const showNets = (
    sheets: Batches,
    state: GameState,
    head: Point,
    seconds: number,
    time: number,
  ) => {
    const nets = state.enemies.filter((enemy): enemy is CaddisNet => enemy.kind === "caddisnet");
    const shown = new Map<number, { life: number; shine: number }>();
    const stones = new Set<string>();
    for (const net of nets) {
      const before = netShines.get(net.id) ?? { life: net.hitPoints, shine: 0 };
      const hit = net.hitPoints < before.life;
      const shine = hit ? 1 : Math.max(before.shine - seconds * 8, 0);
      shown.set(net.id, { life: net.hitPoints, shine });
      const spun = net.state === "hanging" ? 1 : net.stateTicks / ticksOf(CADDIS.net.spinSeconds);
      const part = Math.min(Math.max(spun * 2.2 - (net.place / CADDIS_NET.count) * 1.2, 0), 1);
      const left = net.x - net.place * CADDIS_NET.apart;
      const key = `${String(Math.round(left))}/${String(net.y)}`;
      if (!stones.has(key)) {
        stones.add(key);
        for (const side of [-0.72, CADDIS_NET.count - 0.28])
          sheets.net.add({
            x: left + side * CADDIS_NET.apart,
            y: net.y,
            wide: 44 / FILLS,
            high: 42 / FILLS,
            turn: side,
            frame: bigFrameOf("stone"),
            alpha: Math.min(spun * 4, 1),
          });
      }
      if (part <= 0) continue;
      sheets.net.add({
        x: net.x,
        y: net.y + 3 * Math.sin(time * 2.4 + net.place * 0.8) - shine * -5,
        wide: CADDIS_NET.apart / 2 + 1,
        high: (CADDIS_NET.half + 3) * part,
        frame: bigFrameOf("net"),
        flash: shine * 0.6,
        alpha: 0.6 + 0.4 * Math.min(net.hitPoints / CADDIS_NET.hitPoints, 1),
      });
      if (net.state === "spinning" && part < 1) thread(sheets, head, net, 0.75);
    }
    netShines = shown;
  };

  /** The thing that it holds over its head. */
  const showHeld = (sheets: Batches, boss: Caddis, head: Point, time: number) => {
    if (boss.holds === null) return;
    const part = boss.state === "winding" ? windPart(boss) : 1;
    const shake = Math.sin(time * 70) * 2.4 * part;
    const hand = handOf(head);
    const at = { x: hand.x + shake, y: hand.y + 8 * part };
    const grow = Math.min(0.4 + part * 2, 1);
    const big = boss.holds === "button" || boss.holds === "cap";
    const { stone, marble, lead, button, cap } = CADDIS_THING;
    const radius: Partial<Record<CaddisLook, number>> = {
      slate: stone.radius * 1.12,
      marble: marble.radius,
      lead: lead.radius,
      button: button.radius,
      cap: cap.radius,
    };
    const size = ((radius[boss.holds] ?? stone.radius) * grow) / FILLS;
    const sprite = { ...at, wide: size, high: size, turn: shake * 0.02, glow: 0.4 + 0.6 * part };
    if (big)
      sheets.top.add({ ...sprite, frame: bigFrameOf(boss.holds === "cap" ? "cap" : "button") });
    else
      sheets.high.add({
        ...sprite,
        frame: frameOf(boss.holds),
      });
  };

  /** Its bottle cap and its snail shell. They fall on it out of the air. */
  const showHat = (sheets: Batches, boss: Caddis, head: Point, time: number) => {
    if (boss.hat === null) return;
    const cap = boss.hat === "cap";
    const puts = boss.state === "capping" || boss.state === "shelling";
    const { putSeconds } = cap ? CADDIS.cap : CADDIS.top;
    const part = puts ? Math.min(boss.stateTicks / ticksOf(putSeconds), 1) : 1;
    const fall = (1 - part) ** 2;
    const dizzy = boss.state === "dizzy";
    const hit = boss.blockTicks > 0 || boss.hitTicks > 0;
    const wobble = cap ? Math.sin(time * 9) * 0.06 : 0;
    const size = ((cap ? 62 : 60) * (1 + 1.5 * fall)) / FILLS;
    sheets.low.add({
      x: head.x + 10,
      y: head.y - 22,
      wide: size * 0.85,
      high: size * 0.8,
      frame: frameOf("shadow"),
      alpha: 0.5 * part,
    });
    sheets.top.add({
      x: head.x + (dizzy ? Math.sin(time * 3) * 4 : 0),
      // The face looks out under the rim of the cap, and out of the mouth of the shell when it lies dizzy.
      y: head.y + (cap ? 56 : dizzy ? 48 : 0) + 150 * fall,
      wide: size,
      high: size,
      turn: cap
        ? wobble + fall * 5
        : boss.spin + fall * 7 + (dizzy ? Math.sin(time * 2.2) * 0.4 : 0),
      frame: bigFrameOf(cap ? "cap" : "shell"),
      glow: boss.state === "whirling" ? 1 : 0,
      flash: hit ? 0.16 : 0,
    });
  };

  /** Two crossed strokes of cold light over its hat: do not shoot now. They come while it puts the hat on, and go at the end. */
  const showMirror = (
    { mirror: { mesh, look } }: Batches,
    boss: Caddis,
    head: Point,
    time: number,
  ) => {
    const { cap, top, mirror } = CADDIS;
    const inCap = boss.hat === "cap";
    const { putSeconds } = inCap ? cap : top;
    const holdSeconds = inCap ? cap.hideSeconds : top.whirlSeconds;
    const seconds = boss.stateTicks * TICK_SECONDS;
    const throws = isCaddisMirror(boss);
    mesh.visible = throws || boss.state === "capping" || boss.state === "shelling";
    mesh.position.x = head.x;
    mesh.position.y = head.y + (inCap ? 30 : 0);
    look.set.value = throws
      ? Math.min(1, Math.max(holdSeconds - seconds, 0) / 0.15 + 0.2)
      : 0.65 * Math.min(seconds / putSeconds, 1);
    look.flash.value = (boss.mirrorTicks * TICK_SECONDS) / mirror.everySeconds;
    look.time.value = time;
  };

  const showDebris = (sheets: Batches, seconds: number) => {
    for (const piece of debris) piece.seconds += seconds;
    debris = debris.filter((piece) => piece.seconds < DEBRIS_SECONDS);
    for (const piece of debris) {
      const slower = Math.exp(-1.5 * seconds);
      piece.speedX *= slower;
      piece.speedY *= slower;
      piece.x += piece.speedX * seconds;
      piece.y += piece.speedY * seconds;
      piece.turn += piece.turning * seconds;
      const part = piece.seconds / DEBRIS_SECONDS;
      // They fly up to the camera, then they fall back.
      const size = (30 * (1 + 1.5 * Math.sin(Math.PI * Math.min(part * 1.15, 1)))) / FILLS;
      sheets.high.add({
        x: piece.x,
        y: piece.y,
        wide: size,
        high: size,
        turn: piece.turn,
        frame: frameOf(piece.look),
        alpha: Math.min((1 - part) * 4, 1),
      });
    }
  };

  /** The house bursts: each piece flies off, away from its middle. */
  const burst = () => {
    if (last === null) return;
    const { columns, apart } = CADDIS.house;
    const { house, aimX, aimY, roll } = last;
    for (const [index, look] of looks.entries()) {
      const column = index % columns;
      const row = Math.floor(index / columns);
      const aside = Math.sin(angleOfRow({ roll }, row)) * tubeRadius(column);
      const at = onHouse(house, { aimX, aimY }, ((columns - 1) / 2 - column) * apart, aside);
      const angle = Math.atan2(at.y - house.y, at.x - house.x) + (random() - 0.5) * 0.9;
      const speed = 420 + 620 * random();
      debris.push({
        // Where a piece was missing, a clod of its sand flies off.
        look: look ?? "sand",
        ...at,
        speedX: Math.cos(angle) * speed,
        speedY: Math.sin(angle) * speed,
        turn: random() * 6,
        turning: (random() - 0.5) * 18,
        seconds: 0,
      });
    }
  };

  /** Its end: white silk wraps it, the cocoon shakes and bursts, and a small plain caddisfly looks at Seven and flies off. */
  const showEnd = (sheets: Batches, state: GameState, seconds: number, time: number) => {
    if (end === null) return;
    end.seconds += seconds;
    const { blastSeconds } = BOSS_DEATH;
    if (end.seconds < blastSeconds) {
      const part = end.seconds / blastSeconds;
      const wraps = smooth(Math.min(part * 2.2, 1));
      const shake = 7 * part * part;
      const size = (150 * (0.75 + 0.25 * wraps) * (1 + 0.12 * part)) / FILLS;
      sheets.top.add({
        x: end.x + Math.sin(time * 83) * shake,
        y: end.y + 14 + Math.sin(time * 71) * shake,
        wide: size * (0.2 + 0.8 * wraps),
        high: size,
        // Its eyes are closed, and they look down at Seven.
        turn: -Math.PI / 2 + Math.sin(time * 13) * 0.05,
        frame: bigFrameOf("cocoon"),
        alpha: Math.min(part * 6, 1),
        flash: Math.sin(time * (14 + 46 * part)) > 0.4 ? part * 0.8 : 0,
      });
      return;
    }
    const { lookSeconds, flySeconds } = CADDIS_FLY;
    const t = end.seconds - blastSeconds;
    if (t > lookSeconds + flySeconds) {
      end = null;
      return;
    }
    const flies = Math.max(t - lookSeconds, 0) / flySeconds;
    const { player } = state;
    const toSeven = Math.atan2(player.y - end.y, player.x - end.x) + Math.PI / 2 + Math.PI;
    const grow = Math.min(t / 0.22, 1) * (1 + 0.5 * flies);
    const beat = Math.sin(time * 75) > 0;
    const frame = flies === 0 ? "fly" : beat ? "flyUp" : "flyDown";
    const size = (46 * grow) / FILLS;
    const away = flies * flies * 620;
    sheets.top.add({
      x: end.x + away * 0.75 + Math.sin(flies * 15) * 26 * flies,
      y: end.y + away + Math.sin(t * 17) * (flies === 0 ? 0.6 : 6),
      wide: size,
      high: size,
      // It tilts its head at Seven, then it turns away and goes.
      turn: flies === 0 ? toSeven + Math.sin(t * 7) * 0.14 : -0.65 + Math.sin(flies * 15) * 0.3,
      frame: bigFrameOf(frame),
      alpha: Math.min((1 - flies) * 5, 1),
    });
  };

  const note = (events: readonly SimEvent[], boss: Caddis | undefined) => {
    for (const event of events) {
      if (event.type === "caddis-burst") burst();
      if (event.type === "enemy-died" && event.kind === "caddis")
        end = { x: event.x, y: event.y, turn: 0, seconds: 0 };
    }
    if (boss !== undefined) end = null;
  };

  return {
    object,
    update(state, { alpha, seconds, events }) {
      const boss = caddisOf(state);
      if (boss === undefined && batches === null) return;
      const fresh = batches === null;
      batches ??= make();
      note(events, boss);
      const sheets = batches;
      const all = [sheets.marks, sheets.low, sheets.net, sheets.high, sheets.top];
      for (const batch of all) batch.begin();
      if (!fresh) sheets.mirror.mesh.visible = false;
      const time = state.tick * TICK_SECONDS;
      if (boss !== undefined && boss.state !== "waiting") {
        const head = between(boss, alpha);
        for (const mark of caddisMarks(state, boss)) sheets.marks.add(mark);
        showNets(sheets, state, head, seconds, time);
        for (const enemy of state.enemies)
          if (enemy.kind === "caddisthing") showThing(sheets, enemy, head, alpha);
        if (isNaked(boss)) showBody(sheets, state, boss, alpha);
        else showHouse(sheets, boss, head, seconds, time);
        showHeld(sheets, boss, head, time);
        showHat(sheets, boss, head, time);
        if (!fresh) showMirror(sheets, boss, head, time);
      }
      showDebris(sheets, seconds);
      showEnd(sheets, state, seconds, time);
      for (const batch of all) batch.end();
    },
    reset() {
      debris = [];
      end = null;
      lives = [];
      shines = [];
      netShines = new Map();
      last = null;
    },
    dispose() {
      for (const one of trash) one.dispose();
      trash.length = 0;
    },
  };
}
