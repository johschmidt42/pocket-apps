import { roundSeconds } from "../sim/enemy-helpers.ts";
import {
  Color,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  RepeatWrapping,
  type Texture,
} from "three";
import { FROG } from "../content/frog.ts";
import type { FigureInput } from "../models/model.ts";
import { clamp, ease } from "../models/pose.ts";
import { pondFrog } from "../models/pondfrog.ts";
import type { SimEvent } from "../sim/events.ts";
import { FIELD, TICKS_PER_SECOND } from "../sim/field.ts";
import {
  frogHeight,
  frogLids,
  frogsOf,
  isWatching,
  mouthOf,
  secondsToLook,
  tongueEnd,
  tongueOut,
} from "../sim/frog.ts";
import type { Frog, FrogTongue, GameState } from "../sim/state.ts";
import { textureOf } from "./canvas-of.ts";
import { createChainNumbers } from "./chain-numbers.ts";
import { createFigureView, type FigureView } from "./figure-view.ts";
import {
  FROG_PICTURE,
  paintDazeStar,
  paintFrogPad,
  paintFrogShade,
  paintGaze,
  paintStuckMidge,
  paintStuckNut,
  paintTongueLane,
  paintTongueMark,
  paintTongueTip,
} from "./frog-painter.ts";
import { LAYER } from "./stage.ts";
import { createWaterLines, type LinePoint, type Tint } from "./water-lines.ts";

/**
 * The giant pond frog (`sim/frog.ts`). On the water: its lily pads, the frog, its gaze, and the mark of its tongue. Over the
 * insects: the tongue, and the ring around Seven. The player looks at Seven, not at the frog: the ring shows there what the
 * frog does. It closes around Seven in gold before the eyes open, it fills with pink while the frog notices him, and it
 * jumps open in light blue when he is free to fly.
 */
export type FrogView = {
  floor: Group;
  over: Group;
  update: (state: GameState, alpha: number, seconds: number, events: readonly SimEvent[]) => void;
  reset: () => void;
  dispose: () => void;
};

/** The figure is this much larger than its parts. */
const SIZE = 1.2;
/** At most two frogs are there at the same time. */
const SLOTS = 2;
const DEEP = LAYER.mark - 75;
const HIGH = LAYER.shots - 60;
/** The ring around Seven: its radius while the frog looks, and at its start and its end. */
const RING = { radius: 56, from: 170, to: 130, outSeconds: 0.4 };
const CROAK_SECONDS = 1;
const STARS = 4;
/** The places of the midges that stick to the tip of the tongue. */
const STUCK = [
  [-18, 8],
  [17, 2],
  [0, 22],
  [-6, -16],
  [26, 22],
  [-30, -10],
  [12, -26],
  [-22, 30],
] as const;

const DANGER = "#ff3d78";
const tint = (hex: string, clear = 1): Tint => {
  const { r, g, b } = new Color(hex);
  return [r, g, b, clear];
};
const GOLD = tint("#ffd23c");
const PINK = tint(DANGER);
const FREE = tint("#9fe8ff");
const TONGUE = { line: tint("#20111f"), body: tint("#ef5a86"), light: tint("#ffb3c8") };

const faded = ([red, green, blue, clear]: Tint, part: number): Tint => [
  red,
  green,
  blue,
  clear * clamp(part, 0, 1),
];

type Plane = Mesh<PlaneGeometry, MeshBasicMaterial>;
type Slot = {
  frog: FigureView;
  shade: Plane;
  gaze: Plane;
  mark: Plane;
  lane: Plane;
  laneMap: Texture;
  tongue: Group;
  tip: Plane;
  stuck: Plane[];
  nut: Plane;
  stars: Plane[];
  /** The direction of the gaze, softened. */
  look: [number, number];
  /** The frog of this slot, and the time since its last croak. */
  id: number;
  croak: number;
};

export function createFrogView(): FrogView {
  const floor = new Group();
  floor.name = "frogFloor";
  const over = new Group();
  over.name = "frogOver";
  const numbers = createChainNumbers();
  over.add(numbers.object);
  const plane = new PlaneGeometry(1, 1);
  const materials: MeshBasicMaterial[] = [];
  const textures: Texture[] = [];
  let scene: ReturnType<typeof build> | null = null;
  let time = 0;
  /** How much the frogs look now, from 0 to 1: the tint of the field. */
  let watch = 0;
  /** The time since Seven is free to fly again. */
  let free = 9;
  let watched = false;
  let chain = 0;

  const planeOf = (map: Texture | null, width: number, height = width, color = "#ffffff") => {
    const material = new MeshBasicMaterial({ map, color, transparent: true, depthWrite: false });
    materials.push(material);
    const mesh: Plane = new Mesh(plane, material);
    mesh.scale.set(width, height, 1);
    return mesh;
  };
  const keep = (texture: Texture) => {
    textures.push(texture);
    return texture;
  };

  const buildSlot = (maps: ReturnType<typeof paint>): Slot => {
    const frog = createFigureView(pondFrog);
    const laneMap = keep(textureOf(paintTongueLane()));
    laneMap.wrapT = RepeatWrapping;
    const slot: Slot = {
      frog,
      shade: planeOf(maps.shade, 420),
      gaze: planeOf(maps.gaze, 1, 1, "#ffe98a"),
      mark: planeOf(maps.mark, FROG_PICTURE.mark, FROG_PICTURE.mark, DANGER),
      lane: planeOf(laneMap, FROG_PICTURE.lane.width, 1, DANGER),
      laneMap,
      tongue: new Group(),
      tip: planeOf(maps.tip, FROG_PICTURE.tip),
      stuck: STUCK.map(([x, y], index) => {
        const midge = planeOf(maps.midge, FROG_PICTURE.midge);
        midge.position.set(x, y, 0.5 + index * 0.1);
        midge.rotation.z = index * 1.9;
        return midge;
      }),
      nut: planeOf(maps.nut, FROG_PICTURE.nut),
      stars: Array.from({ length: STARS }, () => planeOf(maps.star, FROG_PICTURE.star)),
      look: [0, 0],
      id: 0,
      croak: CROAK_SECONDS,
    };
    slot.nut.position.z = 2;
    slot.tongue.add(slot.tip, ...slot.stuck, slot.nut);
    floor.add(slot.shade, frog.object, slot.gaze, slot.lane, slot.mark, ...slot.stars);
    over.add(slot.tongue);
    return slot;
  };

  const paint = () => ({
    mark: keep(textureOf(paintTongueMark())),
    gaze: keep(textureOf(paintGaze())),
    tip: keep(textureOf(paintTongueTip())),
    midge: keep(textureOf(paintStuckMidge())),
    nut: keep(textureOf(paintStuckNut())),
    star: keep(textureOf(paintDazeStar())),
    shade: keep(textureOf(paintFrogShade())),
  });

  /** Painted when the level first shows: most games have no frog. */
  const build = () => {
    const maps = paint();
    const pads = Object.values(FROG.seats).map(({ x, y, turn }, index) => {
      const pad = planeOf(keep(textureOf(paintFrogPad(index + 3))), FROG_PICTURE.pad);
      // The back of the frog is on the pad, its head is over the water.
      pad.position.set(x + Math.sin(turn) * 70, y - Math.cos(turn) * 70, DEEP);
      floor.add(pad);
      return { pad, x, y, wave: 0 };
    });
    const veil = planeOf(null, FIELD.width * 1.2, FIELD.height * 1.2, "#ffe27a");
    veil.position.z = LAYER.mark + 8;
    floor.add(veil);
    const tongues = createWaterLines("frogTongue", SLOTS * 60);
    tongues.object.position.z = HIGH;
    const ring = createWaterLines("frogRing", 340);
    ring.object.position.z = HIGH + 6;
    over.add(tongues.object, ring.object);
    return {
      pads,
      veil,
      tongues,
      ring,
      slots: Array.from({ length: SLOTS }, () => buildSlot(maps)),
    };
  };

  /** A frog: how far it is out of the water, its eyes, its mouth. */
  const showFrog = (slot: Slot, frog: Frog, state: GameState, now: number, seconds: number) => {
    const { turn, x, y } = FROG.seats[frog.visit.seat];
    const height = frogHeight(frog, now);
    const lids = frogLids(frog, now);
    const { tongue } = frog;
    const goal = tongue !== null && tongue.phase !== "back" ? tongue.to : state.player;
    const dx = goal.x - x;
    const dy = goal.y - y;
    const far = Math.max(Math.hypot(dx, dy), 1);
    const side = (dx * Math.cos(turn) + dy * Math.sin(turn)) / far;
    const ahead = (dy * Math.cos(turn) - dx * Math.sin(turn)) / far;
    // The eyes follow Seven quickly, but not at once: the player sees them move.
    const follow = 1 - Math.exp(-seconds * 11);
    slot.look[0] += (side - slot.look[0]) * follow;
    slot.look[1] += (ahead - slot.look[1]) * follow;
    slot.croak += seconds;
    const gulp = 1 - frog.gulpTicks / (0.5 * TICKS_PER_SECOND);
    const dazed = clamp((frog.dazedTicks / TICKS_PER_SECOND) * 3, 0, 1);
    const croaks = slot.croak < CROAK_SECONDS;
    const input: FigureInput = {
      ...{ time, motion: croaks ? "croak" : "look", motionTime: slot.croak },
      ...{ lean: [0, 0], look: slot.look, spots: 7 },
      open: Math.max(lids, dazed),
      ripe: tongue === null ? frog.alarm : tongue.lured && tongue.phase === "aim" ? 1 : 0,
      fat: frog.gulpTicks > 0 ? gulp : 0,
      sick: dazed,
      mouth: mouthNow(tongue),
    };
    slot.frog.show(input);
    const { object } = slot.frog;
    object.visible = height > 0.02;
    const up = ease(height);
    object.scale.setScalar(SIZE * (0.66 + 0.34 * up + 0.06 * Math.sin(up * Math.PI)));
    object.position.set(x, y, LAYER.mark - 14);
    object.rotation.z = turn;
    slot.frog.sink(1 - up);
    slot.frog.fade(clamp(height * 2.4, 0, 1));
    // Before it comes up, a dark round shade grows under the water.
    const coming = clamp((now - frog.visit.come) / FROG.rise.rings, 0, 1);
    slot.shade.visible = height < 1;
    slot.shade.position.set(x, y, DEEP + 2);
    slot.shade.scale.setScalar(420 * (0.5 + 0.5 * coming));
    slot.shade.material.opacity = 0.9 * coming * (1 - up) * (now > frog.visit.come + 3 ? 0.4 : 1);
    slot.stars.forEach((star, index) => {
      star.visible = dazed > 0;
      const angle = time * 4 + (index / STARS) * Math.PI * 2;
      const mouth = mouthOf(frog);
      star.position.set(
        x * 0.45 + mouth.x * 0.55 + Math.cos(angle) * 125,
        y * 0.45 + mouth.y * 0.55 + Math.sin(angle) * 62,
        LAYER.mark + 80 + index * 0.2,
      );
      star.rotation.z = -time * 3 + index;
      star.scale.setScalar(FROG_PICTURE.star * (0.8 + 0.2 * Math.sin(angle)) * ease(dazed));
    });
    showGaze(slot, { x, y }, far, Math.atan2(dy, dx), tongue === null ? lids * (1 - dazed) : 0);
  };

  const showGaze = (slot: Slot, at: Point, far: number, angle: number, light: number) => {
    const { gaze } = slot;
    gaze.visible = light > 0.4;
    const long = Math.max(far * 1.5, 500);
    gaze.rotation.z = angle - Math.PI / 2;
    gaze.scale.set(long * 0.9, long, 1);
    gaze.position.set(
      at.x + (Math.cos(angle) * long) / 2,
      at.y + (Math.sin(angle) * long) / 2,
      LAYER.mark + 60,
    );
    gaze.material.opacity = 0.3 * light;
  };

  /** The mark of the tongue on the water, and the tongue itself. */
  const showTongue = (
    slot: Slot,
    frog: Frog,
    tongue: FrogTongue | null,
    alpha: number,
    lines: NonNullable<typeof scene>["tongues"],
  ) => {
    const aims = tongue !== null && tongue.phase === "aim";
    slot.mark.visible = aims;
    slot.lane.visible = aims;
    const out = tongue !== null && !aims;
    slot.tongue.visible = out;
    if (tongue === null) return;
    const from = mouthOf(frog);
    const end = tongueEnd(frog, tongue);
    const dx = end.x - from.x;
    const dy = end.y - from.y;
    const far = Math.max(Math.hypot(dx, dy), 1);
    const angle = Math.atan2(dy, dx);
    if (aims) {
      const part = clamp(tongue.ticks / tongue.aimTicks, 0, 1);
      const pulse = 0.72 + 0.28 * Math.cos(part * part * 26);
      const strong = tongue.lured ? 1 : 0.72;
      slot.mark.position.set(end.x, end.y, LAYER.mark + 64);
      slot.mark.scale.setScalar(FROG_PICTURE.mark * (1.75 - 0.95 * ease(part * 1.6)));
      slot.mark.rotation.z = part * 1.4;
      slot.mark.material.opacity = pulse * strong;
      slot.lane.position.set((from.x + end.x) / 2, (from.y + end.y) / 2, LAYER.mark + 62);
      slot.lane.rotation.z = angle - Math.PI / 2;
      slot.lane.scale.set(FROG_PICTURE.lane.width * (0.55 + 0.45 * part), far, 1);
      slot.laneMap.repeat.y = far / FROG_PICTURE.lane.length;
      slot.laneMap.offset.y = -time * 2.4;
      slot.lane.material.opacity = (0.35 + 0.5 * part) * pulse * strong;
      return;
    }
    const long = far * Math.max(tongueOut({ ...tongue, ticks: tongue.ticks + alpha }), 0.02);
    const wild = tongue.phase === "back" ? 16 : 5;
    const points = Array.from({ length: 19 }, (_, step) => {
      const part = step / 18;
      const bend = Math.sin(part * Math.PI * 2.2 + time * 34) * Math.sin(part * Math.PI) * wild;
      return {
        x: from.x + Math.cos(angle) * long * part - Math.sin(angle) * bend,
        y: from.y + Math.sin(angle) * long * part + Math.cos(angle) * bend,
        // Wide at the mouth, thin in its middle, and thick again at its tip.
        wide: 21 - 9 * Math.sin(part * Math.PI) ** 0.8,
      };
    });
    const line = (color: Tint, width: (wide: number) => number, aside = 0) => {
      lines.line(
        points.map(({ x, y, wide }): LinePoint => ({
          x: x - Math.sin(angle) * aside,
          y: y + Math.cos(angle) * aside,
          half: width(wide),
          color,
        })),
      );
    };
    line(TONGUE.line, (wide) => wide + 4.5);
    line(TONGUE.body, (wide) => wide);
    line(TONGUE.light, () => 2.6, 6);
    const splat = tongue.phase === "out" ? 1.16 : 1;
    slot.tongue.position.set(
      from.x + Math.cos(angle) * long,
      from.y + Math.sin(angle) * long,
      HIGH + 1,
    );
    slot.tongue.rotation.z = angle - Math.PI / 2;
    slot.tongue.scale.set(splat, 2 - splat, 1);
    slot.stuck.forEach((midge, index) => {
      midge.visible = index < tongue.caught.length;
      midge.rotation.z = index * 1.9 + Math.sin(time * 40 + index) * 0.25;
    });
    slot.nut.visible = tongue.nut;
  };

  /** The ring around Seven: what the frogs do. */
  const showRing = (
    lines: NonNullable<typeof scene>["ring"],
    state: GameState,
    at: Point,
    looking: Frog[],
  ) => {
    lines.begin();
    const arc = (radius: number, half: number, color: Tint, part = 1) => {
      const steps = Math.max(Math.round(72 * part), 2);
      lines.line(
        Array.from({ length: steps + 1 }, (_, step) => {
          const angle = Math.PI / 2 - (step / steps) * part * Math.PI * 2;
          const wobble = 1.5 * Math.sin(angle * 5 + time * 3) + Math.sin(angle * 3);
          return {
            x: at.x + Math.cos(angle) * (radius + wobble),
            y: at.y + Math.sin(angle) * (radius + wobble),
            half: half * (0.8 + 0.2 * Math.sin(angle * 2 + 1)),
            color,
          };
        }),
      );
    };
    const left = secondsToLook(state);
    if (looking.length > 0) {
      const alarm = Math.max(...looking.map((frog) => frog.alarm));
      const shake = alarm > 0.6 ? Math.sin(time * 70) * 3 * alarm : 0;
      arc(RING.radius + shake, 3.4, faded(GOLD, 0.85));
      if (alarm > 0.03) arc(RING.radius + shake, 8, PINK, Math.min(alarm, 1));
    } else if (left > 0 && left < FROG.lids.open && state.over === null) {
      const part = 1 - left / FROG.lids.open;
      arc(
        RING.from + (RING.radius - RING.from) * ease(part),
        2 + 3 * part,
        faded(GOLD, part * 1.4),
      );
    } else if (free < RING.outSeconds) {
      const part = free / RING.outSeconds;
      const size = RING.radius + (RING.to - RING.radius) * Math.sqrt(part);
      arc(size, 6 * (1 - part), faded(FREE, 1 - part));
    }
    lines.end();
  };

  const hear = (events: readonly SimEvent[], slots: Slot[], frogs: Frog[]) => {
    for (const event of events) {
      if (event.type === "frog-tongue") chain += 1;
      if (event.type === "midge-caught" && event.lured && event.count > 1)
        numbers.show(chain, event.count, event.x, event.y);
      if (event.type !== "frog-croak") continue;
      frogs.forEach((frog, index) => {
        const mouth = mouthOf(frog);
        const slot = slots[index];
        if (slot !== undefined && Math.hypot(mouth.x - event.x, mouth.y - event.y) < 1)
          slot.croak = 0;
      });
    }
  };

  return {
    floor,
    over,
    update(state, alpha, seconds, events) {
      const show = state.wave.frog !== undefined;
      floor.visible = show;
      over.visible = show;
      if (!show) return;
      scene ??= build();
      const { pads, veil, tongues, ring, slots } = scene;
      time += seconds;
      const now = roundSeconds(state) + (alpha - 1) / TICKS_PER_SECOND;
      const frogs = frogsOf(state);
      for (const { pad, x, y } of pads) {
        // The pad goes down a little under the weight of the frog.
        const weight = Math.max(
          0,
          ...frogs
            .filter(({ visit }) => FROG.seats[visit.seat].x === x && FROG.seats[visit.seat].y === y)
            .map((frog) => Math.sin(frogHeight(frog, now) * Math.PI * 0.5)),
        );
        pad.scale.setScalar(
          FROG_PICTURE.pad * (1 - 0.05 * weight + 0.008 * Math.sin(time * 1.1 + x)),
        );
        pad.rotation.z = 0.03 * Math.sin(time * 0.7 + x);
      }
      tongues.begin();
      slots.forEach((slot, index) => {
        const frog = frogs[index];
        const parts = [slot.frog.object, slot.shade, slot.gaze, slot.mark, slot.lane, slot.tongue];
        if (frog === undefined) {
          for (const part of [...parts, ...slot.stars]) part.visible = false;
          return;
        }
        if (slot.id !== frog.id) Object.assign(slot, { id: frog.id, croak: CROAK_SECONDS });
        showFrog(slot, frog, state, now, seconds);
        showTongue(slot, frog, frog.tongue, alpha, tongues);
      });
      tongues.end();
      hear(events, slots, frogs);
      const looking = frogs.filter((frog) => isWatching(frog, now));
      if (watched && looking.length === 0) free = 0;
      else free += seconds;
      watched = looking.length > 0;
      watch += ((watched ? 1 : 0) - watch) * (1 - Math.exp(-seconds * 9));
      veil.material.opacity = 0.03 * watch;
      showRing(ring, state, state.player, looking);
      numbers.update(seconds);
    },
    reset() {
      watch = 0;
      free = 9;
      watched = false;
      for (const slot of scene?.slots ?? []) slot.id = 0;
      numbers.reset();
    },
    dispose() {
      plane.dispose();
      numbers.dispose();
      for (const texture of textures) texture.dispose();
      for (const material of materials) material.dispose();
      if (scene === null) return;
      scene.tongues.dispose();
      scene.ring.dispose();
      for (const { frog } of scene.slots) frog.dispose();
    },
  };
}

type Point = { x: number; y: number };

/** How far the mouth is open: just before the tongue comes, while it is out, and shut at its end. */
function mouthNow(tongue: FrogTongue | null): number {
  if (tongue === null) return 0;
  if (tongue.phase === "aim")
    return ease(1 - (tongue.aimTicks - tongue.ticks) / (0.16 * TICKS_PER_SECOND));
  if (tongue.phase === "out") return 1;
  return 1 - ease((tongueOut(tongue) < 0.25 ? 0.25 - tongueOut(tongue) : 0) * 4);
}
