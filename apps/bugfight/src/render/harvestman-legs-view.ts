import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DynamicDrawUsage,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  ShaderMaterial,
} from "three";
import { HARVESTMAN } from "../content/harvestman.ts";
import { LEG, LEG_CREAM, LEG_DARK } from "../models/harvestman.ts";
import { BOSS_DEATH } from "../content/boss-death.ts";
import { clamp, smooth } from "../sim/curves.ts";
import type { Point } from "../sim/enemy-helpers.ts";
import type { SimEvent } from "../sim/events.ts";
import { TICK_SECONDS } from "../sim/field.ts";
import { isHarvestmanCalm } from "../sim/harvestman.ts";
import { LEG_COUNT } from "../sim/harvestman-legs.ts";
import type { GameState, Harvestman, HarvestmanFoot } from "../sim/state.ts";
import { between } from "./between.ts";
import { createGlowTexture } from "./glow-texture.ts";
import {
  depthOf,
  fallenLeg,
  inPicture,
  legPicture,
  mixJoint,
  mixLegs,
  type Joint,
  type LegPicture,
} from "./harvestman-pose.ts";
import { outlineMaterial } from "./outline.ts";
import { LAYER } from "./stage.ts";
import { toonMaterial } from "./toon.ts";

/**
 * The legs of the harvestman (`sim/harvestman.ts`): eight long thin legs from its body over the high knees to the feet
 * in the field, with soft shadows on the ground. The high parts pass over Seven. A foot that can hurt is pink. All legs
 * are one shape: the view computes its points in each picture (`harvestman-pose.ts` gives the joints).
 */
export type HarvestmanLegsView = {
  object: Group;
  update: (state: GameState, alpha: number, seconds: number, events: readonly SimEvent[]) => void;
  /** Forgets the last fight. For a new game. */
  reset: () => void;
  dispose: () => void;
};

const COLORS = {
  leg: new Color(LEG),
  cream: new Color(LEG_CREAM),
  dark: new Color(LEG_DARK),
  stem: new Color("#5f8f3c"),
  stemLight: new Color("#8fb85a"),
  stemKnot: new Color("#3f6628"),
  pink: new Color("#ff2e88"),
  pinkDark: new Color("#b81a5e"),
  white: new Color("#ffffff"),
};
type Tone = "leg" | "cream" | "dark";

/** A piece of a leg between two joints: the parts of the way between them, its half widths, and its color. */
type Piece = {
  /** The number of the joint at its start. */
  joint: number;
  from: number;
  to: number;
  thickFrom: number;
  thickTo: number;
  tone: Tone;
  /** True for the foot: it is pink when it can hurt. */
  foot?: boolean;
};

/** Each leg from its hip to its tip: the thigh, the dark knee, the shin with its pale rings, the ankle and the foot. */
const PIECES: readonly Piece[] = [
  { joint: 0, from: 0, to: 1, thickFrom: 9.5, thickTo: 8.6, tone: "leg" },
  { joint: 1, from: 0, to: 0.86, thickFrom: 8.6, thickTo: 7.4, tone: "leg" },
  { joint: 1, from: 0.86, to: 1, thickFrom: 8, thickTo: 11, tone: "dark" },
  { joint: 2, from: 0, to: 0.12, thickFrom: 11, thickTo: 6.6, tone: "dark" },
  { joint: 2, from: 0.12, to: 0.3, thickFrom: 6.4, thickTo: 6.2, tone: "cream" },
  { joint: 2, from: 0.3, to: 0.66, thickFrom: 6.2, thickTo: 5.9, tone: "leg" },
  { joint: 2, from: 0.66, to: 0.84, thickFrom: 5.9, thickTo: 5.7, tone: "cream" },
  { joint: 2, from: 0.84, to: 1, thickFrom: 5.7, thickTo: 5.5, tone: "leg" },
  { joint: 3, from: 0, to: 0.24, thickFrom: 5.5, thickTo: 5.3, tone: "leg" },
  { joint: 3, from: 0.24, to: 0.46, thickFrom: 5.3, thickTo: 5.2, tone: "cream" },
  { joint: 3, from: 0.46, to: 0.88, thickFrom: 5.2, thickTo: 5, tone: "leg" },
  { joint: 3, from: 0.88, to: 1, thickFrom: 5.6, thickTo: 7.6, tone: "dark" },
  { joint: 4, from: 0, to: 0.28, thickFrom: 7.6, thickTo: 5.2, tone: "dark" },
  { joint: 4, from: 0.28, to: 1, thickFrom: 5, thickTo: 5.4, tone: "cream", foot: true },
  { joint: 5, from: 0, to: 1, thickFrom: 5.6, thickTo: 5, tone: "leg", foot: true },
  { joint: 6, from: 0, to: 0.7, thickFrom: 5, thickTo: 3.8, tone: "leg", foot: true },
  { joint: 6, from: 0.7, to: 1, thickFrom: 3.8, thickTo: 0.8, tone: "dark", foot: true },
];

/** The points around a piece. */
const SIDES = 8;
const RING = Array.from({ length: SIDES }, (_, index) => {
  const angle = (index * 2 * Math.PI) / SIDES;
  return { across: Math.cos(angle), up: Math.sin(angle) };
});
const POINTS = LEG_COUNT * PIECES.length * SIDES * 2;

/** The shadows fall this far for each unit of height: the light comes from the top left. */
const LIGHT = { x: 0.2, y: -0.27 };
/** The joints of a leg that its shadow follows. */
const SHADOW_JOINTS = 8;

const SHADOW_VERTEX = /* glsl */ `
  attribute vec2 tint;
  varying vec2 vTint;
  void main() {
    vTint = tint;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
// `vTint` is the place across the shadow from -1 to 1, and its strength.
const SHADOW_FRAGMENT = /* glsl */ `
  varying vec2 vTint;
  void main() {
    float alpha = (1.0 - smoothstep(0.25, 1.0, abs(vTint.x))) * vTint.y;
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(0.03, 0.015, 0.02, alpha);
  }
`;

/** A flash of a hit on a foot lasts this long. */
const FLASH_SECONDS = 0.13;
/** At its death, one leg after the other gives way, this much later, in this time. */
const FALL_APART = 0.17;
const FALL_SECONDS = 0.34;

/** An attribute that changes in each picture. */
function changing(count: number, size: number): BufferAttribute {
  const attribute = new BufferAttribute(new Float32Array(count * size), size);
  attribute.setUsage(DynamicDrawUsage);
  return attribute;
}

/** The direction of a bone in the picture. */
function directionOf(joints: readonly Joint[], bone: number): Point | null {
  const a = joints[bone];
  const b = joints[bone + 1];
  if (a === undefined || b === undefined) return null;
  const [from, to] = [inPicture(a), inPicture(b)];
  const long = Math.max(Math.hypot(to.x - from.x, to.y - from.y), 1e-3);
  return { x: (to.x - from.x) / long, y: (to.y - from.y) / long };
}

/**
 * The direction of a leg on this bone. `next`: at its joint with the bone before (-1) or after it (1), the middle of both
 * directions.
 */
function directionAt(joints: readonly Joint[], bone: number, next: -1 | 0 | 1): Point {
  const own = directionOf(joints, bone) ?? { x: 1, y: 0 };
  const other = directionOf(joints, bone + next) ?? own;
  const sum = { x: own.x + other.x, y: own.y + other.y };
  const long = Math.hypot(sum.x, sum.y);
  // A leg that folds back on itself has no middle direction.
  return long < 0.5 ? own : { x: sum.x / long, y: sum.y / long };
}

/** The shape of all legs. */
function createShape() {
  const geometry = new BufferGeometry();
  const places = changing(POINTS, 3);
  const normals = changing(POINTS, 3);
  const colors = changing(POINTS, 3);
  geometry.setAttribute("position", places);
  geometry.setAttribute("normal", normals);
  geometry.setAttribute("color", colors);
  const index: number[] = [];
  for (let piece = 0; piece < LEG_COUNT * PIECES.length; piece++) {
    const start = piece * SIDES * 2;
    for (let side = 0; side < SIDES; side++) {
      const next = (side + 1) % SIDES;
      const [a, b, c, d] = [start + side, start + next, start + SIDES + side, start + SIDES + next];
      index.push(a, b, c, b, d, c);
    }
  }
  geometry.setIndex(index);
  return { geometry, places, normals, colors };
}

/** The shape of the shadows of all legs: ribbons on the ground. */
function createShadow() {
  const geometry = new BufferGeometry();
  const places = changing(LEG_COUNT * SHADOW_JOINTS * 2, 3);
  const tints = changing(LEG_COUNT * SHADOW_JOINTS * 2, 2);
  geometry.setAttribute("position", places);
  geometry.setAttribute("tint", tints);
  geometry.setIndex(
    Array.from({ length: LEG_COUNT }, (_, leg) =>
      Array.from({ length: SHADOW_JOINTS - 1 }, (_unused, joint) => {
        const at = (leg * SHADOW_JOINTS + joint) * 2;
        return [at, at + 1, at + 2, at + 1, at + 3, at + 2];
      }),
    ).flat(2),
  );
  return { geometry, places, tints };
}

/** A leg that the view draws now. */
type Shown = LegPicture & { stem: number; flash: number };

export function createHarvestmanLegsView(): HarvestmanLegsView {
  const object = new Group();
  object.name = "harvestman-legs";
  object.visible = false;
  let parts: ReturnType<typeof create> | null = null;
  /** The last pose of each leg on its body. */
  const last = new Map<number, Joint[]>();
  const flashes = new Map<number, number>();
  /** Its death: the pictures of its legs, its body, and the seconds since then. */
  let death: { legs: { joints: Joint[]; side: number }[]; body: Joint; seconds: number } | null =
    null;
  let bodyNow: Joint | null = null;

  const create = () => {
    const shape = createShape();
    const shadow = createShadow();
    const skin = toonMaterial("#ffffff", { vertexColors: true, shine: 0.1 });
    const shade = new ShaderMaterial({
      vertexShader: SHADOW_VERTEX,
      fragmentShader: SHADOW_FRAGMENT,
      transparent: true,
      depthWrite: false,
    });
    const legs = new Mesh(shape.geometry, skin);
    const outline = new Mesh(shape.geometry, outlineMaterial());
    const shadows = new Mesh(shadow.geometry, shade);
    shadows.position.z = LAYER.mark - 4;
    const glow = createGlowTexture();
    const bodyShade = new MeshBasicMaterial({
      map: glow,
      color: "#000000",
      transparent: true,
      depthWrite: false,
    });
    const plane = new PlaneGeometry(2, 2);
    const bodyShadow = new Mesh(plane, bodyShade);
    bodyShadow.position.z = LAYER.mark - 3;
    // Their points change: the old bounds do not count.
    for (const mesh of [legs, outline, shadows]) mesh.frustumCulled = false;
    object.add(shadows, bodyShadow, outline, legs);
    return { shape, shadow, skin, shade, glow, bodyShade, plane, bodyShadow };
  };
  type Parts = ReturnType<typeof create>;

  const color = new Color();
  const colorOf = (piece: Piece, leg: Shown): Color => {
    const { tone } = piece;
    color.copy(COLORS[tone]);
    if (leg.stem > 0)
      color.lerp(
        tone === "dark" ? COLORS.stemKnot : tone === "cream" ? COLORS.stemLight : COLORS.stem,
        leg.stem,
      );
    const hot = piece.foot === true ? leg.danger : leg.lying && tone !== "dark" ? 0.55 : 0;
    color.lerp(tone === "dark" ? COLORS.pinkDark : COLORS.pink, hot);
    // A hit flashes on the low part of the leg: there the player shoots it.
    return color.lerp(
      COLORS.white,
      leg.flash * (piece.foot === true ? 0.75 : piece.joint > 2 ? 0.4 : 0),
    );
  };

  /** Puts one piece of a leg into the shape. */
  const layPiece = ({ shape }: Parts, slot: number, leg: Shown, piece: Piece) => {
    const a = leg.joints[piece.joint];
    const b = leg.joints[piece.joint + 1];
    if (a === undefined || b === undefined) return;
    const from = mixJoint(a, b, piece.from);
    const to = mixJoint(a, b, piece.to);
    const start = inPicture(from);
    const end = inPicture(to);
    const tint = colorOf(piece, leg);
    const ends = [
      {
        at: start,
        z: depthOf(from.h),
        thick: piece.thickFrom,
        // At a joint, the ends of both bones have the same direction: no gap shows at a bent knee.
        way: directionAt(leg.joints, piece.joint, piece.from === 0 ? -1 : 0),
      },
      {
        at: end,
        z: depthOf(to.h),
        thick: piece.thickTo,
        way: directionAt(leg.joints, piece.joint, piece.to === 1 ? 1 : 0),
      },
    ];
    ends.forEach(({ at, z, thick, way }, ring) => {
      // A leg that lies low is a little thicker: the player sees the bar that hurts.
      const wide =
        thick * at.size * leg.thick * (1 + (piece.foot === true || leg.lying ? 0.6 * leg.low : 0));
      RING.forEach(({ across, up }, side) => {
        const point = slot + ring * SIDES + side;
        const x = -way.y * across;
        const y = way.x * across;
        shape.places.setXYZ(point, at.x + x * wide, at.y + y * wide, z + up * wide);
        shape.normals.setXYZ(point, x, y, up);
        shape.colors.setXYZ(point, tint.r, tint.g, tint.b);
      });
    });
  };

  const hidePiece = ({ shape }: Parts, slot: number) => {
    for (let point = slot; point < slot + SIDES * 2; point++)
      shape.places.setXYZ(point, 0, 0, -900);
  };

  /** Puts the shadow of a leg on the ground. A high part has a wide and weak shadow. */
  const layShadow = ({ shadow }: Parts, index: number, leg: Shown | null) => {
    const points = (leg?.joints ?? []).map(({ x, y, h }) => ({
      x: x + h * LIGHT.x,
      y: y + h * LIGHT.y,
      h,
    }));
    for (let joint = 0; joint < SHADOW_JOINTS; joint++) {
      const at = (index * SHADOW_JOINTS + joint) * 2;
      const here = points[joint];
      const before = points[Math.max(joint - 1, 0)];
      const after = points[Math.min(joint + 1, points.length - 1)];
      if (leg === null || here === undefined || before === undefined || after === undefined) {
        shadow.tints.setXY(at, 0, 0);
        shadow.tints.setXY(at + 1, 0, 0);
        continue;
      }
      const dx = after.x - before.x;
      const dy = after.y - before.y;
      const long = Math.max(Math.hypot(dx, dy), 1e-3);
      const wide = (9 + here.h * 0.014) * leg.thick;
      const strength = 0.5 * clamp(1 - here.h / 1100, 0.12, 1) * leg.thick;
      for (const side of [1, -1]) {
        const point = at + (side === 1 ? 0 : 1);
        const x = here.x - (dy / long) * wide * side;
        const y = here.y + (dx / long) * wide * side;
        shadow.places.setXYZ(point, x, y, 0);
        shadow.tints.setXY(point, side, strength);
      }
    }
  };

  const draw = (now: Parts, legs: readonly (Shown | null)[], body: Joint) => {
    for (let index = 0; index < LEG_COUNT; index++) {
      const leg = legs[index] ?? null;
      PIECES.forEach((piece, number) => {
        const slot = (index * PIECES.length + number) * SIDES * 2;
        if (leg === null) hidePiece(now, slot);
        else layPiece(now, slot, leg, piece);
      });
      layShadow(now, index, leg);
    }
    const { shape, shadow, bodyShadow, bodyShade } = now;
    for (const attribute of [
      shape.places,
      shape.normals,
      shape.colors,
      shadow.places,
      shadow.tints,
    ])
      attribute.needsUpdate = true;
    bodyShadow.position.x = body.x + body.h * LIGHT.x;
    bodyShadow.position.y = body.y + body.h * LIGHT.y;
    bodyShadow.scale.setScalar(105 + body.h * 0.12);
    bodyShade.opacity = 0.85 * clamp(1 - body.h / 900, 0, 1);
  };

  /** The legs of the living harvestman. */
  const showLiving = (
    now: Parts,
    boss: Harvestman,
    feet: ReadonlyMap<number, HarvestmanFoot>,
    alpha: number,
    time: number,
  ) => {
    const body = between(boss, alpha);
    const { noticeSeconds, again } = HARVESTMAN.entrance;
    const seconds = boss.stateTicks * TICK_SECONDS;
    const noticing = boss.state === "noticing";
    const stem =
      boss.state === "entering"
        ? 1
        : noticing
          ? 1 - smooth((seconds - 0.15) / Math.min(noticeSeconds * 0.7, again.noticeSeconds))
          : 0;
    const legs = boss.legs.map((leg, index): Shown | null => {
      const enemy = feet.get(index);
      const place = enemy === undefined || leg.lost !== null ? leg : between(enemy, alpha);
      // The stems tremble before they move, and they sway a little in the wind before.
      const quick = noticing ? Math.sin(time * 61 + index * 2) * 3.2 : 0;
      const wind = stem * Math.sin(time * 1.3 + index) * 26;
      const picture = legPicture(
        boss,
        leg,
        {
          foot: { x: place.x + quick, y: place.y },
          body: { x: body.x + quick * 4 + wind, y: body.y },
        },
        { calm: isHarvestmanCalm(boss), stem, time, before: last.get(index) ?? null },
      );
      if (picture === null) return null;
      if (leg.lost === null) last.set(index, picture.joints);
      return { ...picture, stem, flash: flashes.get(index) ?? 0 };
    });
    const { size } = inPicture({ x: 0, y: 0, h: boss.height });
    bodyNow = { x: body.x / size, y: body.y / size, h: boss.height };
    draw(now, legs, bodyNow);
  };

  /** Its legs give way one after the other. Then they burst with its body. */
  const showDeath = (now: Parts, seconds: number) => {
    if (death === null) return;
    death.seconds += seconds;
    const { seconds: at, body } = death;
    object.visible = at < BOSS_DEATH.blastSeconds;
    if (!object.visible) return;
    const legs = death.legs.map(({ joints, side }, index): Shown => {
      const part = smooth((at - 0.1 - index * FALL_APART) / FALL_SECONDS);
      return {
        joints: mixLegs(joints, fallenLeg(joints, side), part),
        danger: 0,
        low: 0,
        lying: false,
        thick: 1,
        stem: 0,
        flash: 0,
      };
    });
    draw(now, legs, { ...body, h: body.h * (1 - smooth(at / 1.4)) });
  };

  const reset = () => {
    last.clear();
    flashes.clear();
    death = null;
    bodyNow = null;
    object.visible = false;
  };

  return {
    object,
    update(state, alpha, seconds, events) {
      const boss = state.enemies.find((enemy): enemy is Harvestman => enemy.kind === "harvestman");
      const died = events.some(
        (event) => event.type === "enemy-died" && event.kind === "harvestman",
      );
      if (died && bodyNow !== null) {
        const legs = [...last].map(([index, joints]) => ({
          joints,
          side: index % 2 === 0 ? 1 : -1,
        }));
        death = { legs, body: bodyNow, seconds: 0 };
      }
      if (boss === undefined || boss.state === "waiting") {
        object.visible = false;
        if (parts !== null) showDeath(parts, seconds);
        return;
      }
      object.visible = true;
      parts ??= create();
      const feet = new Map<number, HarvestmanFoot>();
      const byId = new Map<number, number>();
      for (const enemy of state.enemies) {
        if (enemy.kind !== "harvestmanfoot") continue;
        feet.set(enemy.leg, enemy);
        byId.set(enemy.id, enemy.leg);
      }
      for (const [leg, flash] of flashes)
        flashes.set(leg, Math.max(flash - seconds / FLASH_SECONDS, 0));
      for (const event of events) {
        const leg = event.type === "enemy-hit" ? byId.get(event.id) : undefined;
        if (leg !== undefined) flashes.set(leg, 1);
      }
      showLiving(parts, boss, feet, alpha, state.tick * TICK_SECONDS);
      // A leg that broke off does not fall a second time at the death of its body.
      boss.legs.forEach((leg, index) => {
        if (leg.lost !== null && leg.lost.ticks * TICK_SECONDS > HARVESTMAN.lost.fallSeconds)
          last.delete(index);
      });
    },
    reset,
    dispose() {
      if (parts === null) return;
      parts.shape.geometry.dispose();
      parts.shadow.geometry.dispose();
      parts.skin.dispose();
      parts.shade.dispose();
      parts.glow.dispose();
      parts.bodyShade.dispose();
      parts.plane.dispose();
    },
  };
}
