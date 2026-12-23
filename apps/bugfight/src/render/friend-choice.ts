import { Group, Mesh, MeshBasicMaterial, Shape, ShapeGeometry } from "three";
import type { CompanionKind } from "../content/gifts.ts";
import { ease, wave } from "../models/pose.ts";
import type { createStand, Stand } from "./figure-stand.ts";

/**
 * The scene in which Seven gets his first friend (the user, 2026-12-23: "eine coole, süße Animation"). The two companions hover
 * on their mats, each in its own way: they never turn together. The player picks one: it jumps, hearts fly up, and the
 * other one hangs its head. Then it comes with him (`FOLLOW_SECONDS`): it flies a loop around Seven to its place beside him,
 * with a trail of hearts. Only then the game gives him the gift (`ui/gift-screen.tsx`).
 */
export type FriendPick = {
  kind: CompanionKind;
  /** "picked": the player can still take the other one. "follows": it flies to Seven. */
  stage: "picked" | "follows";
};

/** The new friend flies to Seven in this part of the scene. In the rest, both are happy. */
const FLIGHT_SECONDS = 1.7;
/** The time of the whole scene, until the game gives the gift. */
export const FOLLOW_SECONDS = 2.7;

/** How each one hovers on its mat: the ways and the seconds of its path, and how far it tilts and turns. */
const HOVERS: Record<
  CompanionKind,
  { x: number; y: number; seconds: number; roll: number; turn: number }
> = {
  // The firefly buzzes around in small, quick loops.
  firefly: { x: 10, y: 6, seconds: 1.9, roll: 0.1, turn: 0.22 },
  // The butterfly drifts far and slowly.
  butterfly: { x: 24, y: 13, seconds: 4.3, roll: -0.22, turn: 0.12 },
};
/** The figures lean back a little: the player sees their faces. */
const TILT = -0.3;
/** The picked one jumps this high in this time, and again after each pause. */
const JUMP = { seconds: 0.55, high: 26, pause: 1.9 } as const;
/**
 * The flight: the loop around Seven in turns, its radius at the start (it stays in the field), and how much larger the friend is in
 * the middle (it comes near to the camera).
 */
const LOOP = { turns: 1.4, radius: 105, near: 0.4 } as const;

/** A heart lives this long. It rises, sways and fades. */
const HEART = { seconds: 1.3, rise: 95, sway: 14, count: 40 } as const;
const HEART_COLORS = ["#ff4d6d", "#ff8fab", "#ffc2d1"] as const;
/** The hearts of a pick, of an arrival, and the time between two hearts of the trail. */
const HEARTS = { pick: 9, arrival: 14, trailSeconds: 0.07 } as const;

/** A heart of one unit, with its middle at the origin. */
function heartShape(): Shape {
  const shape = new Shape();
  shape.moveTo(0, -0.5);
  shape.bezierCurveTo(-0.9, 0.1, -0.5, 0.65, 0, 0.25);
  shape.bezierCurveTo(0.5, 0.65, 0.9, 0.1, 0, -0.5);
  return shape;
}

type BenchStand = ReturnType<typeof createStand>;
type Heart = { mesh: Mesh; age: number; x: number; y: number; size: number; phase: number };

export type FriendChoice = {
  object: Group;
  /** Moves the companions of the bench. Call it after the update of their stands. */
  update: (
    scene: {
      pick: FriendPick | null;
      friends: readonly { kind: CompanionKind; stand: BenchStand; at: Stand }[];
      /** Where Seven sits, and the place of his friend beside him. */
      seven: Stand;
      beside: Stand;
      /** The new friend is at its place: Seven and the mentor are happy. */
      onArrival: () => void;
    },
    seconds: number,
  ) => void;
  /** Moves the hearts that are in the air. */
  updateHearts: (seconds: number) => void;
  reset: () => void;
  dispose: () => void;
};

export function createFriendChoice(): FriendChoice {
  const object = new Group();
  object.name = "hearts";
  const geometry = new ShapeGeometry(heartShape());
  const hearts: Heart[] = Array.from({ length: HEART.count }, (_, index) => {
    const material = new MeshBasicMaterial({
      color: HEART_COLORS[index % HEART_COLORS.length] ?? HEART_COLORS[0],
      transparent: true,
      depthWrite: false,
    });
    const mesh = new Mesh(geometry, material);
    mesh.visible = false;
    object.add(mesh);
    return { mesh, age: Infinity, x: 0, y: 0, size: 0, phase: index * 0.37 };
  });
  let next = 0;
  const addHeart = (x: number, y: number, size: number) => {
    const heart = hearts[next];
    next = (next + 1) % hearts.length;
    if (heart !== undefined) Object.assign(heart, { x, y, size, age: 0 });
  };
  /** A ring of hearts around a place. */
  const burst = (x: number, y: number, count: number, wide: number) => {
    for (let index = 0; index < count; index++) {
      const angle = (index / count) * 2 * Math.PI;
      addHeart(x + Math.sin(angle) * wide, y + Math.cos(angle) * wide * 0.7, 22 + 9 * (index % 3));
    }
  };

  let time = 0;
  /** What the player picked in the last picture, and the time since then. */
  let before: FriendPick | null = null;
  let age = 0;
  let jumps = 0;
  let trail = 0;
  let arrived = false;

  return {
    object,
    update({ pick, friends, seven, beside, onArrival }, seconds) {
      time += seconds;
      age += seconds;
      if (pick?.kind !== before?.kind || pick?.stage !== before?.stage) {
        age = 0;
        jumps = 0;
        trail = 0;
        arrived = false;
      }
      before = pick;
      for (const { kind, stand, at } of friends) {
        const holder = stand.holder();
        if (holder === null) continue;
        const { x, y, seconds: round, roll, turn } = HOVERS[kind];
        const sway = wave(time, 1 / round);
        holder.position.set(at.x + x * sway, at.y + y * wave(time, 2 / round, 0.2), 0);
        holder.rotation.set(TILT, turn * wave(time, 1 / round, 0.3), roll * sway);
        if (pick === null) continue;
        if (pick.kind !== kind) {
          // The other one hangs its head.
          const sad = ease(Math.min(age / 0.4, 1));
          holder.position.y -= 16 * sad;
          holder.rotation.x -= 0.35 * sad;
          holder.scale.multiplyScalar(1 - 0.18 * sad);
          continue;
        }
        if (pick.stage === "picked") {
          const since = age % JUMP.pause;
          const number = Math.floor(age / JUMP.pause) + 1;
          if (number !== jumps) {
            jumps = number;
            stand.view()?.play("joy");
            // Many hearts at the pick, and a few at each later jump.
            burst(at.x, at.y + 20, number === 1 ? HEARTS.pick : 3, at.fill * 0.5);
          }
          const up = Math.sin(Math.min(since / JUMP.seconds, 1) * Math.PI);
          holder.position.y += JUMP.high * up;
          holder.scale.multiplyScalar(1 + 0.18 * up);
          continue;
        }
        const part = ease(Math.min(age / FLIGHT_SECONDS, 1));
        // The way from its mat goes over into a loop around Seven, and the loop ends at the place beside him.
        const [toX, toY] = [beside.x - seven.x, beside.y - seven.y];
        const angle = Math.atan2(toX, toY) - (1 - part) * LOOP.turns * 2 * Math.PI;
        const radius = LOOP.radius + (Math.hypot(toX, toY) - LOOP.radius) * part ** 4;
        const there = ease(Math.min(part / 0.45, 1));
        holder.position.set(
          at.x + (seven.x + Math.sin(angle) * radius - at.x) * there,
          at.y + (seven.y + Math.cos(angle) * radius - at.y) * there,
          120,
        );
        holder.rotation.set(TILT, 0, 0.4 * Math.sin(angle) * (1 - part));
        const size = 1 + (beside.fill / at.fill - 1) * part + LOOP.near * Math.sin(part * Math.PI);
        holder.scale.multiplyScalar(size);
        if (part < 1) {
          trail += seconds;
          while (trail > HEARTS.trailSeconds) {
            trail -= HEARTS.trailSeconds;
            addHeart(holder.position.x, holder.position.y, 20);
          }
        } else if (!arrived) {
          arrived = true;
          stand.view()?.play("joy");
          burst(
            (seven.x + beside.x) / 2,
            (seven.y + beside.y) / 2,
            HEARTS.arrival,
            seven.fill * 0.6,
          );
          onArrival();
        }
      }
    },
    updateHearts(seconds) {
      for (const heart of hearts) {
        heart.age += seconds;
        const part = heart.age / HEART.seconds;
        const { mesh } = heart;
        mesh.visible = part < 1;
        if (!mesh.visible) continue;
        mesh.position.set(
          heart.x + HEART.sway * wave(heart.age, 1.1, heart.phase),
          heart.y + HEART.rise * part,
          0,
        );
        mesh.rotation.z = 0.25 * wave(heart.age, 0.9, heart.phase);
        // It pops out, and fades at its end.
        mesh.scale.setScalar(heart.size * ease(Math.min(part / 0.15, 1)));
        if (mesh.material instanceof MeshBasicMaterial)
          mesh.material.opacity = Math.min((1 - part) / 0.4, 1);
      }
    },
    reset() {
      before = null;
      age = 0;
      for (const heart of hearts) {
        heart.age = Infinity;
        heart.mesh.visible = false;
      }
    },
    dispose() {
      geometry.dispose();
      for (const { mesh } of hearts)
        if (mesh.material instanceof MeshBasicMaterial) mesh.material.dispose();
    },
  };
}
