import { Group, type Texture } from "three";
import { PEARL, type PearlGiftName, type Plant } from "../content/pearl.ts";
import type { SimEvent } from "../sim/events.ts";
import { FIELD, TICKS_PER_SECOND } from "../sim/field.ts";
import { landingAt } from "../sim/pearl-physics.ts";
import { currentSide, isBreakable, layersLeft, tilesOf } from "../sim/pearl-plants.ts";
import { currentPull, pearlsOf } from "../sim/pearl.ts";
import type { GameState, Pearl, PondTile } from "../sim/state.ts";
import { between } from "./between.ts";
import { canvasOf, shadowOf, textureOf } from "./canvas-of.ts";
import { createChainNumbers } from "./chain-numbers.ts";
import { paintBubble } from "./drop-painter.ts";
import { createGlowTexture } from "./glow-texture.ts";
import {
  paintArc,
  paintFish,
  paintGift,
  paintLeaf,
  paintNet,
  paintPearl,
  paintShade,
  paintStreak,
  paintTray,
  PEARL_PICTURE,
} from "./pearl-painter.ts";
import {
  paintBloom,
  paintBud,
  paintDuckweed,
  paintGreatLily,
  paintHeart,
  paintJelly,
  paintPad,
  paintPetal,
  paintSnailBody,
  paintSnailShell,
  PLANT_PICTURE,
} from "./pearl-plant-painter.ts";
import { createSprites, type Sprite, type Stretch } from "./sprites.ts";
import { LAYER } from "./stage.ts";
import { waterRing } from "./water-view.ts";

/**
 * The level of the water pearl (`sim/pearl.ts`): the plants on the water, the pearl with its light and its trail, its shade
 * on the water at the place where it lands, the leaf that brings a new one, the gifts in their bubbles, the leaf that Seven
 * carries, the net at the bottom, the current, and the great water lily that opens.
 */
export type PearlView = {
  /** On the water: the plants, the shade, the net. */
  floor: Group;
  /** Over Seven's enemies: the pearl, the gifts and the numbers. */
  over: Group;
  update: (state: GameState, alpha: number, seconds: number, events: readonly SimEvent[]) => void;
  reset: () => void;
  dispose: () => void;
};

/** The heights of the pictures in the view. */
const HIGH = {
  fish: LAYER.mark - 6,
  streak: LAYER.mark - 4,
  leaf: LAYER.mark + 4,
  shade: -70,
  net: -64,
  plant: -50,
  lily: -40,
  sign: -30,
  trail: LAYER.shots - 50,
  pearl: LAYER.shots - 40,
  gift: LAYER.shots - 30,
  arc: LAYER.player + 4,
  tray: LAYER.player - 6,
};

const FORMS = 3;
/** A pearl leaves this many lights behind it, one each `gap` seconds. */
const TRAIL = { most: 10, gap: 0.014 };
/** The shade of a falling pearl shows this long before it lands. */
const SHADE_SECONDS = 1.5;
const STREAKS = 30;
/** The leaf of a new pearl swims away for this time. */
const LEAF_AWAY = 1.1;
const WATER_LIGHT = "#58bdf2";
const STEEL_LIGHT = "#dfe9ff";
const GOLD = "#ffc83a";

/** A ring on the water is a little flat, at each turn. */
const LYING: readonly Stretch[] = [{ angle: 0, along: 1.16 }];

const clamp = (value: number) => Math.min(Math.max(value, 0), 1);
/** A spring that swings out: 1 at the start. */
const spring = (age: number, fast: number, wild: number) =>
  Math.exp(-age * fast) * Math.cos(age * wild);

/** Something that shows for a moment after an event. */
type Moment = {
  kind: "bloom" | "petal" | "cover" | "shell" | "ring" | "arc" | "net" | "home";
  x: number;
  y: number;
  turn: number;
  size: number;
  age: number;
  seconds: number;
};

type Trail = { places: { x: number; y: number }[]; due: number };

/** A wobbly ring, as the other rings on the water (`water-view.ts`), but as a picture. */
function paintRing(): HTMLCanvasElement {
  return canvasOf(140, 140, 1.6, (context) => {
    const points = waterRing(1.3);
    context.fillStyle = "#e8f8ff";
    context.strokeStyle = "#e8f8ff";
    context.lineWidth = 2.4;
    context.beginPath();
    for (let index = 0; index < points.length; index += 9) {
      for (const corner of [0, 3, 6]) {
        const x = (points[index + corner] ?? 0) * 62;
        const y = (points[index + corner + 1] ?? 0) * 62;
        if (corner === 0) context.moveTo(x, y);
        else context.lineTo(x, y);
      }
      context.closePath();
    }
    context.fill();
    context.stroke();
  });
}

function paintAll() {
  const plants = {
    duckweed: Array.from({ length: FORMS }, (_, form) => paintDuckweed(form)),
    bud: [paintBud(1), paintBud(0)],
    jelly: [paintJelly(true), paintJelly(false)],
    shell: [paintSnailShell(2), paintSnailShell(1), paintSnailShell(0)],
    body: [paintSnailBody()],
    petal: [paintPetal(false), paintPetal(true)],
    heart: [paintHeart()],
    pad: [paintPad()],
  };
  const maps = (canvases: HTMLCanvasElement[]) => canvases.map(textureOf);
  const shades = (canvases: HTMLCanvasElement[]) =>
    canvases.map((canvas) => textureOf(shadowOf(canvas, "#05071c", 28)));
  const both = (canvases: HTMLCanvasElement[]) => ({
    maps: maps(canvases),
    shades: shades(canvases),
  });
  return {
    plants: {
      duckweed: both(plants.duckweed),
      bud: both(plants.bud),
      jelly: both(plants.jelly),
      shell: both(plants.shell),
      body: both(plants.body),
      petal: both(plants.petal),
      heart: both(plants.heart),
      pad: both(plants.pad),
    },
    things: {
      bloom: textureOf(paintBloom()),
      lily: textureOf(paintGreatLily()),
      pearl: textureOf(paintPearl(false)),
      steel: textureOf(paintPearl(true)),
      leaf: textureOf(paintLeaf()),
      fish: textureOf(paintFish()),
      tray: textureOf(paintTray()),
      net: textureOf(paintNet()),
      shade: textureOf(paintShade()),
      arc: textureOf(paintArc()),
      streak: textureOf(paintStreak()),
      ring: textureOf(paintRing()),
      bubble: paintBubble("#8fe4ff"),
      glow: createGlowTexture(),
      split: textureOf(paintGift("split")),
      steelGift: textureOf(paintGift("steel")),
      trayGift: textureOf(paintGift("tray")),
      netGift: textureOf(paintGift("net")),
    },
  };
}
type Pictures = ReturnType<typeof paintAll>;

/** The key of the pictures of a plant, the number of its picture, and its size. */
function lookOfTile(tile: PondTile): {
  key: keyof Pictures["plants"];
  index: number;
  wide: number;
  high: number;
} {
  const left = layersLeft(tile);
  const square = (size: number) => ({ wide: size, high: size });
  const { width: wide, height: high } = PLANT_PICTURE.duckweed;
  switch (tile.plant) {
    case "duckweed":
      return { key: "duckweed", index: tile.id % FORMS, wide, high };
    case "bud":
      return { key: "bud", index: left - 1, ...square(PLANT_PICTURE.bud) };
    case "jelly":
      return {
        ...{ key: "jelly", index: left - 1 },
        ...{ wide: PLANT_PICTURE.jelly.width, high: PLANT_PICTURE.jelly.height },
      };
    case "snail":
      return { key: "shell", index: left - 1, ...square(PLANT_PICTURE.snail) };
    case "petal":
      return {
        ...{ key: "petal", index: left - 1 },
        ...{ wide: PLANT_PICTURE.petal.width, high: PLANT_PICTURE.petal.height },
      };
    case "heart":
      return { key: "heart", index: 0, ...square(PLANT_PICTURE.heart) };
    case "pad":
      return {
        ...{ key: "pad", index: 0 },
        ...{ wide: PLANT_PICTURE.pad.width, high: PLANT_PICTURE.pad.height },
      };
  }
}

export function createPearlView(): PearlView {
  const floor = new Group();
  floor.name = "pearlFloor";
  const over = new Group();
  over.name = "pearlOver";
  const low = createSprites("pearlPlants");
  const high = createSprites("pearlThings");
  const numbers = createChainNumbers();
  floor.add(low.object);
  over.add(high.object, numbers.object);
  /** Painted when the level first shows: most games have no pearl. */
  let pictures: Pictures | null = null;
  let time = 0;
  let moments: Moment[] = [];
  let trails = new Map<number, Trail>();
  /** Where each plant was in the last picture: a stone broke it, and the event has only its number. */
  let seen = new Map<number, { plant: Plant; x: number; y: number; turn: number }>();
  /** The side to which each snail looks, from -1 to 1: it turns in some pictures. */
  let faces = new Map<number, number>();
  let leaf: { side: number; part: number; gone: number } | null = null;
  let lastPearls: { x: number; y: number }[] = [];
  let lilyAge: number | null = null;
  let netAge = 0;
  let rows = 0;

  const start = (kind: Moment["kind"], x: number, y: number, seconds: number, size = 1, turn = 0) =>
    moments.push({ kind, x, y, seconds, size, turn, age: 0 });

  /** What shows after a plant broke, in addition to the sparks (`pearl-effects.ts`). */
  const endOfPlant = (plant: Plant, x: number, y: number) => {
    const turn = [...seen.values()].find((one) => Math.hypot(one.x - x, one.y - y) < 30)?.turn ?? 0;
    switch (plant) {
      case "bud":
        start("bloom", x, y, 0.75, 1, x * 0.01);
        break;
      case "petal":
        start("petal", x, y, 0.8, 1, turn);
        break;
      case "snail":
        start("shell", x, y, 0.7, faces.size % 2 === 0 ? 1 : -1);
        break;
      case "duckweed":
      case "jelly":
      case "heart":
      case "pad":
        break;
    }
    start("ring", x, y, 0.6, 1.1);
  };

  const hear = (events: readonly SimEvent[], state: GameState) => {
    for (const event of events) {
      if (event.type === "plant-broken") {
        endOfPlant(event.plant, event.x, event.y);
        if (event.row === 1) rows += 1;
        if (event.row >= PEARL.showRow) numbers.show(rows, event.row, event.x, event.y);
      }
      if (event.type === "enemy-died" && event.kind === "pondtile") {
        const tile = seen.get(event.id);
        if (tile !== undefined) endOfPlant(tile.plant, tile.x, tile.y);
      }
      if (event.type === "plant-hit") {
        if (event.plant === "petal") start("cover", event.x, event.y, 0.6, 1, event.x);
        start("ring", event.x, event.y, 0.4, 0.7);
      }
      if (event.type === "pearl-back")
        start("arc", state.player.x, state.player.y, 0.26, event.tray ? 1.6 : 1);
      if (event.type === "pearl-burst")
        for (const size of [3, 2.1, 1.3]) start("ring", event.x, event.y + 10, 0.9, size);
      if (event.type === "pearl-net") start("net", event.x, event.y, 0.7);
      if (event.type === "lily-open") lilyAge = 0;
    }
  };

  const showWater = ({ things }: Pictures, state: GameState) => {
    const pull = currentPull(state);
    if (pull <= 0.02) return;
    const way = -currentSide(state);
    for (let index = 0; index < STREAKS; index++) {
      const pace = 520 + ((index * 137) % 11) * 46;
      const wide = FIELD.width + 400;
      const along = (index * 617 + time * pace * (0.4 + pull)) % wide;
      low.show(things.streak, {
        x: way * (along - wide / 2),
        y: -420 + ((index * 271) % 860) + 14 * Math.sin(time * 2 + index),
        z: HIGH.streak,
        ...{ wide: 260 + ((index * 53) % 7) * 34, high: 11 },
        turn: 0.03 * Math.sin(index),
        opacity: 0.55 * pull,
      });
    }
  };

  const showLeaf = ({ things }: Pictures, pearls: Pearl[], seconds: number) => {
    const rolling = pearls.find((pearl) => pearl.state === "rolling");
    const { x, y, seconds: rollSeconds } = PEARL.roll;
    if (rolling !== undefined) {
      const part = rolling.stateTicks / TICKS_PER_SECOND / rollSeconds;
      leaf = { side: rolling.side, part, gone: 0 };
    } else if (leaf !== null) {
      leaf.gone += seconds;
      if (leaf.gone > LEAF_AWAY) leaf = null;
    }
    if (leaf === null) return;
    const { side, part, gone } = leaf;
    const come = 1 - clamp(part / 0.45);
    const away = clamp(gone / LEAF_AWAY);
    // The fish comes from outside and lifts the outer edge of the leaf with its back.
    const tip = clamp((part - 0.66) / 0.3) * (1 - away);
    low.show(things.fish, {
      x: side * (x + 330 - 400 * clamp((part - 0.2) / 0.65) + 360 * away),
      y: y - 26 + 12 * Math.sin(time * 5),
      z: HIGH.fish,
      ...{ wide: PEARL_PICTURE.fish.width * -side * (away > 0 ? -1 : 1), high: 110 },
      turn: 0.05 * Math.sin(time * 9),
    });
    const place = {
      x: side * (x + come * come * 320 + away * away * 420 + tip * 14),
      y: y + 4 * Math.sin(time * 3),
    };
    const shape = {
      ...{ wide: PEARL_PICTURE.leaf, high: PEARL_PICTURE.leaf },
      turn: side * (0.2 + 0.25 * tip + away * 0.6),
      stretch: [{ angle: 0, along: 1 - 0.24 * tip + 0.06 * spring(gone, 5, 18) }],
    };
    low.show(things.shade, {
      ...{ x: place.x + 12, y: place.y - 16, z: HIGH.leaf - 1 },
      ...{ wide: 300, high: 290, opacity: 0.6 },
    });
    low.show(things.leaf, { ...place, z: HIGH.leaf, ...shape });
  };

  const giftMap = ({ things }: Pictures, gift: PearlGiftName): Texture => {
    switch (gift) {
      case "split":
        return things.split;
      case "steel":
        return things.steelGift;
      case "tray":
        return things.trayGift;
      case "net":
        return things.netGift;
    }
  };

  /** The golden grains and the gift that a plant hides: the player sees what is worth a hit. */
  const showSigns = (all: Pictures, tile: PondTile, x: number, y: number) => {
    const { things } = all;
    const [gift] = tile.gifts;
    const aside = gift === undefined ? 0 : 20;
    const shown = Math.min(tile.grains, 4);
    for (let grain = 0; grain < shown; grain++) {
      const at = {
        x: x + aside + (grain - (shown - 1) / 2) * 19,
        y: y - 7 - (grain % 2) * 8,
        z: HIGH.sign,
      };
      const twinkle = 0.5 + 0.5 * Math.sin(time * 4 + tile.id * 1.7 + grain * 2);
      const size = 46 + 16 * twinkle;
      low.show(things.glow, { ...at, wide: size, high: size, color: GOLD, shining: true });
      low.show(things.glow, {
        ...at,
        z: at.z + 1,
        wide: 24,
        high: 24,
        color: "#ffe9a0",
        light: 1.5,
      });
    }
    if (gift === undefined) return;
    const at = { x: x - (shown > 0 ? 14 : 0), y: y + 2 + 2 * Math.sin(time * 3 + tile.id) };
    low.show(giftMap(all, gift), { ...at, z: HIGH.sign + 2, wide: 38, high: 38 });
    low.show(things.bubble, { ...at, z: HIGH.sign + 3, wide: 50, high: 50 });
  };

  const showPlants = (all: Pictures, state: GameState, alpha: number, seconds: number) => {
    const pull = state.attacks.pearl.phase === "playing" ? currentPull(state) : 0;
    const now = new Map<number, { plant: Plant; x: number; y: number; turn: number }>();
    const looks = new Map<number, number>();
    for (const tile of tilesOf(state)) {
      const place = between(tile, alpha);
      const { key, index, wide, high: tall } = lookOfTile(tile);
      const set = all.plants[key];
      const map = set.maps[index] ?? set.maps[0];
      const shade = set.shades[index] ?? set.shades[0];
      if (map === undefined || shade === undefined) continue;
      const hit = tile.hitTicks / TICKS_PER_SECOND;
      const x = place.x + pull * 7 * Math.sin(time * 15 + tile.id);
      const y = place.y + 2.2 * Math.sin(time * 1.7 + tile.id * 0.9);
      const turn =
        tile.ring === null
          ? 0.05 * Math.sin(time * 1.1 + tile.id)
          : tile.ring.angle - Math.PI / 2 + 0.04 * Math.sin(time * 2 + tile.id);
      now.set(tile.id, { plant: tile.plant, x, y, turn });
      const wobble = hit < 0.9 ? 0.26 * spring(hit, 6.5, 27) : 0;
      const breath = 0.014 * Math.sin(time * 2.3 + tile.id);
      const stretch: Stretch[] = [{ angle: Math.PI / 2, along: 1 - wobble + breath }];
      // The white petals are bright already.
      const light = hit > 0.07 ? 1 : tile.plant === "petal" || tile.plant === "bud" ? 1.15 : 1.6;
      const before = faces.get(tile.id) ?? tile.side;
      const face = before + Math.min(Math.max(tile.side - before, -seconds * 7), seconds * 7);
      looks.set(tile.id, face);
      const mirror = tile.plant === "snail" ? (Math.abs(face) < 0.15 ? 0.15 : face) : 1;
      const size = { wide: wide * mirror, high: tall, turn, stretch };
      low.show(shade, {
        ...{ x: x + 7, y: y - 10, z: HIGH.plant - 4, ...size, opacity: 0.5 },
      });
      if (tile.plant === "snail") showSnail(all, tile, { x, y, z: HIGH.plant, ...size, light });
      else if (tile.plant === "heart") showHeart(all, state, { x, y, z: HIGH.plant + 6, ...size });
      else {
        const inner = tile.ring !== null && tile.layers > 1 ? 2 : 0;
        low.show(map, { x, y, z: HIGH.plant + inner, ...size, light });
      }
      showSigns(all, tile, x, y);
    }
    seen = now;
    faces = looks;
  };

  const showSnail = ({ plants }: Pictures, tile: PondTile, at: Sprite) => {
    const [body] = plants.body.maps;
    const shell = plants.shell.maps[layersLeft(tile) - 1];
    if (body === undefined || shell === undefined) return;
    const hiding = clamp(tile.hideTicks / TICKS_PER_SECOND / 0.25);
    const chewing = tile.chewTicks > 0 ? 0.09 * Math.sin(time * 26) : 0;
    const crawl = 0.06 * Math.sin(time * 5.2 + tile.id);
    low.show(body, {
      ...{ ...at, z: at.z + 1, light: at.light ?? 1 },
      wide: at.wide * (1 - 0.46 * hiding + chewing + (hiding > 0 ? 0 : crawl)),
      high: at.high * (1 - 0.3 * hiding),
    });
    low.show(shell, { ...at, z: at.z + 2, turn: (at.turn ?? 0) + crawl * 0.5 });
  };

  /** The closed heart shines more with each petal that is gone. */
  const showHeart = ({ plants, things }: Pictures, state: GameState, at: Sprite) => {
    const [heart] = plants.heart.maps;
    if (heart === undefined || lilyAge !== null) return;
    const petals = tilesOf(state).filter(isBreakable).length;
    const free = 1 - clamp(petals / 16);
    const size = 210 + 170 * free + 22 * Math.sin(time * (3 + 6 * free));
    low.show(things.glow, {
      ...{ x: at.x, y: at.y, z: at.z - 1, wide: size, high: size },
      ...{ color: GOLD, shining: true, opacity: 0.4 + 0.5 * free },
    });
    const shake = free > 0.7 ? 0.05 * Math.sin(time * 31) : 0;
    low.show(heart, { ...at, turn: shake + time * 0.1, light: at.light ?? 1 });
  };

  const showLily = ({ things }: Pictures, seconds: number) => {
    if (lilyAge === null) return;
    lilyAge += seconds;
    const size = PLANT_PICTURE.lily * (1 - Math.exp(-lilyAge * 6) * Math.cos(lilyAge * 11));
    const glowSize = 900 * clamp(lilyAge * 2) + 40 * Math.sin(time * 3);
    const at = { x: PEARL.lily.x, y: PEARL.lily.y };
    low.show(things.glow, {
      ...{ ...at, z: HIGH.lily - 1, wide: glowSize, high: glowSize },
      ...{ color: "#ffd98a", shining: true, opacity: 0.5 },
    });
    low.show(things.lily, {
      ...{ ...at, z: HIGH.lily, wide: size, high: size, turn: 0.5 * Math.exp(-lilyAge * 3) },
    });
  };

  const showShades = ({ things }: Pictures, state: GameState, pearls: Pearl[], alpha: number) => {
    const { player } = state;
    for (const pearl of pearls) {
      if (pearl.state !== "bouncing") continue;
      const at = between(pearl, alpha);
      const landing = landingAt({ ...pearl, ...at }, player.y + PEARL.back.round);
      if (landing === null || landing.seconds > SHADE_SECONDS) continue;
      const near = 1 - landing.seconds / SHADE_SECONDS;
      const place = { x: landing.x, y: player.y + 12, z: HIGH.shade };
      const dark = 70 + 60 * near;
      low.show(things.shade, {
        ...place,
        wide: dark * 1.5,
        high: dark,
        opacity: 0.35 + 0.6 * near,
      });
      const ring = 190 - 96 * near;
      low.show(things.ring, {
        ...{ ...place, z: HIGH.shade + 1, wide: ring, high: ring },
        ...{ turn: time * 0.8, stretch: LYING },
        ...{ opacity: 0.3 + 0.7 * near, color: "#d6f3ff", light: 1.1 },
      });
    }
  };

  const showPearl = ({ things }: Pictures, state: GameState, pearl: Pearl, alpha: number) => {
    const { x, y } = between(pearl, alpha);
    const { steelTicks, row } = state.attacks.pearl;
    const steel = steelTicks > 0 && (steelTicks > 120 || Math.sin(time * 30) > 0);
    const light = steel ? STEEL_LIGHT : WATER_LIGHT;
    const bright = 0.62 + 0.04 * Math.min(row, 8);
    const age = pearl.dent.ticks / TICKS_PER_SECOND;
    const speed = Math.hypot(pearl.speedX, pearl.speedY);
    const stretch: Stretch[] =
      pearl.state === "rolling"
        ? [{ angle: 0, along: 1 + 0.05 * Math.sin(time * 9) }]
        : [
            {
              angle: Math.atan2(pearl.dent.y, pearl.dent.x),
              along: 1 - (age < 0.8 ? 0.42 * spring(age, 7.5, 30) : 0),
            },
            {
              angle: Math.atan2(pearl.speedY, pearl.speedX),
              along: 1 + 0.07 * clamp(speed / 700) * clamp(age / 0.2),
            },
          ];
    const trail = trails.get(pearl.id)?.places ?? [];
    trail.forEach((place, index) => {
      const part = 1 - index / TRAIL.most;
      const size = 84 * part;
      high.show(things.glow, {
        ...{ ...place, z: HIGH.trail, wide: size, high: size },
        ...{ color: light, shining: true, opacity: 0.4 * part },
      });
    });
    const glow = 168 + 10 * Math.sin(time * 6 + pearl.id) + 8 * Math.min(row, 8);
    high.show(things.glow, {
      ...{ x, y, z: HIGH.pearl - 1, wide: glow, high: glow },
      ...{ color: light, shining: true, opacity: bright },
    });
    const size = PEARL_PICTURE.pearl;
    const map = steel ? things.steel : things.pearl;
    high.show(map, { x, y, z: HIGH.pearl, wide: size, high: size, stretch });
  };

  /** The places behind each pearl. They do not depend on the frames: a light comes each `TRAIL.gap` seconds. */
  const moveTrails = (pearls: Pearl[], alpha: number, seconds: number) => {
    const next = new Map<number, Trail>();
    for (const pearl of pearls) {
      const { x, y } = between(pearl, alpha);
      const trail = trails.get(pearl.id) ?? { places: [], due: 0 };
      trail.due += seconds;
      if (trail.due >= TRAIL.gap && pearl.state === "bouncing") {
        trail.due = 0;
        trail.places = [{ x, y }, ...trail.places].slice(0, TRAIL.most);
      }
      next.set(pearl.id, trail);
    }
    trails = next;
  };

  const showGifts = (all: Pictures, state: GameState, alpha: number) => {
    for (const gift of state.attacks.pearl.gifts) {
      const { x, y } = between(gift, alpha);
      const age = gift.ticks / TICKS_PER_SECOND;
      const size = PEARL.gift.radius * 2.5 * (1 - 0.6 * spring(age, 7, 16) * Math.exp(-age * 2));
      const at = { x, y };
      const wobble: Stretch[] = [{ angle: time * 1.3, along: 1 + 0.05 * Math.sin(time * 5) }];
      high.show(all.things.glow, {
        ...{ ...at, z: HIGH.gift - 1, wide: size * 2.3, high: size * 2.3 },
        ...{ color: WATER_LIGHT, shining: true, opacity: 0.7 },
      });
      high.show(giftMap(all, gift.gift), {
        ...{ ...at, z: HIGH.gift, wide: size * 0.78, high: size * 0.78 },
        turn: 0.12 * Math.sin(time * 2.4),
      });
      high.show(all.things.bubble, {
        ...{ ...at, z: HIGH.gift + 1, wide: size, high: size, stretch: wobble },
      });
    }
  };

  const showHelp = ({ things }: Pictures, state: GameState, seconds: number) => {
    const { trayTicks, net } = state.attacks.pearl;
    const left = trayTicks / TICKS_PER_SECOND;
    if (left > 0 && (left > 1.6 || Math.sin(time * 26) > -0.3)) {
      const { x, y } = state.player;
      const age = PEARL.tray.seconds - left;
      const { width, height } = PEARL_PICTURE.tray;
      const arc = moments.find(({ kind, age: since }) => kind === "arc" && since < 0.25);
      const dent = arc === undefined ? 0 : 9 * Math.exp(-arc.age * 12);
      const grown = 1 - spring(age, 8, 15);
      high.show(things.tray, {
        ...{ x, y: y + PEARL.tray.lift - dent, z: HIGH.tray },
        ...{ wide: width * grown, high: height * (0.6 + 0.4 * grown) },
      });
    }
    netAge = net ? netAge + seconds : 0;
    if (!net) return;
    const { width, height } = PEARL_PICTURE.net;
    low.show(things.net, {
      ...{ x: 0, y: PEARL.netY + 3 * Math.sin(time * 2.2), z: HIGH.net },
      ...{ wide: width * clamp(netAge * 2.6), high: height * (1 + 0.5 * spring(netAge, 6, 20)) },
    });
  };

  const showMoments = (all: Pictures, state: GameState, seconds: number) => {
    const { things } = all;
    for (const one of moments) {
      one.age += seconds;
      const part = clamp(one.age / one.seconds);
      const gone = 1 - part;
      const { x, y, turn, size } = one;
      switch (one.kind) {
        case "ring": {
          const wide = (40 + 110 * (1 - gone * gone)) * size;
          low.show(things.ring, {
            ...{ x, y, z: HIGH.shade + 2, wide, high: wide, turn: x },
            ...{ opacity: 0.8 * gone, color: "#cfe9f4" },
          });
          break;
        }
        case "bloom": {
          const wide = PLANT_PICTURE.bloom * (1 - Math.exp(-one.age * 11) * Math.cos(one.age * 15));
          high.show(things.bloom, {
            ...{ x, y: y + 20 * part, z: HIGH.trail - 2, wide, high: wide },
            ...{ turn: turn + part * 0.7, opacity: clamp(gone * 2.4) },
          });
          break;
        }
        case "petal":
        case "cover": {
          const [petal, cover] = all.plants.petal.maps;
          const map = one.kind === "petal" ? petal : cover;
          if (map === undefined) break;
          const out = Math.atan2(y - PEARL.lily.y, x - PEARL.lily.x);
          const far = 260 * (1 - gone * gone);
          const { width, height } = PLANT_PICTURE.petal;
          const shrink = one.kind === "petal" ? 1 + 0.25 * part : 0.85;
          low.show(map, {
            ...{ x: x + Math.cos(out) * far, y: y + Math.sin(out) * far - 60 * part * part },
            ...{ z: HIGH.sign - 2, wide: width * shrink, high: height * shrink },
            ...{ turn: turn + part * 4.5, opacity: clamp(gone * 2) },
          });
          break;
        }
        case "shell": {
          // Without its shell, the snail dives away.
          const [body] = all.plants.body.maps;
          const wide = PLANT_PICTURE.snail * (0.9 - 0.5 * part);
          if (body === undefined) break;
          low.show(body, {
            ...{ x: x + size * 70 * part, y: y - 30 * part, z: HIGH.plant - 2 },
            ...{ wide: wide * size, high: wide, turn: -size * 0.5 * part },
            ...{ opacity: gone, color: "#b9cfe0" },
          });
          break;
        }
        case "arc": {
          const wide = PEARL_PICTURE.arc.width * size * (0.85 + 0.35 * part);
          high.show(things.arc, {
            ...{ x: state.player.x, y: state.player.y + 46 + 16 * part, z: HIGH.arc },
            ...{ wide, high: PEARL_PICTURE.arc.height, opacity: 0.85 * gone },
          });
          break;
        }
        case "net": {
          const { width, height } = PEARL_PICTURE.net;
          low.show(things.net, {
            ...{ x: 0, y: PEARL.netY + 26 * spring(one.age, 5, 24), z: HIGH.net },
            ...{ wide: width, high: height * (1 + part), opacity: gone * gone },
          });
          break;
        }
        case "home": {
          // At the end, the pearl flies to the open lily.
          const soft = part * part * (3 - 2 * part);
          const wide = PEARL_PICTURE.pearl * (1 - 0.6 * soft);
          high.show(things.pearl, {
            ...{ x: x + (PEARL.lily.x - x) * soft, z: HIGH.pearl, wide, high: wide },
            ...{ y: y + (PEARL.lily.y - y) * soft + 120 * Math.sin(part * Math.PI) },
            opacity: clamp(gone * 5),
          });
          break;
        }
      }
    }
    moments = moments.filter(({ age, seconds: all }) => age < all);
  };

  return {
    floor,
    over,
    update(state, alpha, seconds, events) {
      const show = state.wave.pearl !== undefined;
      floor.visible = show;
      over.visible = show;
      if (!show) return;
      pictures ??= paintAll();
      time += seconds;
      const pearls = pearlsOf(state);
      hear(events, state);
      if (state.attacks.pearl.phase === "ending" && lastPearls.length > 0)
        for (const { x, y } of lastPearls) start("home", x, y, 0.9);
      lastPearls =
        state.attacks.pearl.phase === "ending" ? [] : pearls.map((pearl) => between(pearl, alpha));
      moveTrails(pearls, alpha, seconds);
      low.begin();
      high.begin();
      showWater(pictures, state);
      showLeaf(pictures, pearls, seconds);
      showPlants(pictures, state, alpha, seconds);
      showLily(pictures, seconds);
      showShades(pictures, state, pearls, alpha);
      for (const pearl of pearls) showPearl(pictures, state, pearl, alpha);
      showGifts(pictures, state, alpha);
      showHelp(pictures, state, seconds);
      showMoments(pictures, state, seconds);
      low.end();
      high.end();
      numbers.update(seconds);
    },
    reset() {
      moments = [];
      trails = new Map();
      seen = new Map();
      faces = new Map();
      leaf = null;
      lastPearls = [];
      lilyAge = null;
      netAge = 0;
      rows = 0;
      numbers.reset();
    },
    dispose() {
      low.dispose();
      high.dispose();
      numbers.dispose();
      if (pictures === null) return;
      for (const map of Object.values(pictures.things)) map.dispose();
      for (const { maps, shades } of Object.values(pictures.plants))
        for (const map of [...maps, ...shades]) map.dispose();
    },
  };
}
