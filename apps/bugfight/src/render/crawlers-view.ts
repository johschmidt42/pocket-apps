import { Group, PlaneGeometry } from "three";
import { roachHead } from "../models/cockroach.ts";
import { ease } from "../models/pose.ts";
import type { SimEvent } from "../sim/events.ts";
import { FIELD } from "../sim/field.ts";
import type { Enemy, GameState } from "../sim/state.ts";
import { between } from "./between.ts";
import { createChainNumbers } from "./chain-numbers.ts";
import { createFigureView, type FigureView } from "./figure-view.ts";
import { createInstances, MARK_VERTEX } from "./mark-instances.ts";
import { LAYER } from "./stage.ts";

/**
 * What the woodlice and the cockroaches have besides their figures: the soft shade of each one on the floor and the streak
 * behind a fast one (all in one draw call), the numbers of the chain of the clashes, and the heads that popped off.
 */
export type CrawlersView = {
  /** Under the enemies. */
  floor: Group;
  /** Over them. */
  over: Group;
  update: (state: GameState, alpha: number, seconds: number, events: readonly SimEvent[]) => void;
  reset: () => void;
  dispose: () => void;
};

/** The most marks: a shade and a streak for each one. */
const MOST = 200;

/** `look`: 0 = a shade, 1 = a streak; its color (0 = pale blue, 1 = pink); nothing; its strength. */
const FLOOR_FRAGMENT = /* glsl */ `
  varying vec2 vUv;
  varying vec4 vLook;
  void main() {
    vec2 at = vUv - 0.5;
    if (vLook.x < 0.5) {
      float edge = length(at) * 2.0;
      gl_FragColor = vec4(0.03, 0.02, 0.06, 0.62 * vLook.w * smoothstep(1.0, 0.25, edge));
      return;
    }
    float half_ = mix(0.1, 0.5, vUv.y);
    float body = smoothstep(half_, half_ * 0.15, abs(at.x)) * vUv.y * vUv.y * smoothstep(1.0, 0.8, vUv.y);
    vec3 color = mix(vec3(0.75, 0.88, 1.0), vec3(1.0, 0.31, 0.58), vLook.y);
    gl_FragColor = vec4(color, body * vLook.w);
  }
`;

/** The streak behind one that is this fast is fully there. */
const FAST = 620;

type Speed = { x: number; y: number; pink: boolean } | null;

/** The speed of an enemy that leaves a streak, or null. */
function streakOf(enemy: Enemy): Speed {
  if (enemy.kind === "woodlouse" && enemy.state === "rolling")
    return { x: enemy.speedX, y: enemy.speedY, pink: enemy.bowling };
  if (enemy.kind === "cockroach" && enemy.state === "rushing")
    return { x: enemy.aimX * FAST, y: enemy.aimY * FAST, pink: true };
  return null;
}

/** A head that popped off: it jumps, bounces, looks around, and gets small. */
type Head = {
  figure: FigureView;
  age: number;
  x: number;
  y: number;
  speedX: number;
  speedY: number;
  spin: number;
};

const HEAD_FLY = 0.75;
const HEAD_SECONDS = 2.1;
/** The head is drawn this much larger than on the body: a small thing that the player must see. */
const HEAD_SIZE = 1.35;

export function createCrawlersView(): CrawlersView {
  const floor = new Group();
  floor.name = "crawlerFloor";
  floor.position.z = LAYER.mark - 6;
  const over = new Group();
  over.name = "crawlers";
  const plane = new PlaneGeometry(1, 1);
  const marks = createInstances(plane, MOST, MARK_VERTEX, FLOOR_FRAGMENT, { value: 0 });
  floor.add(marks.mesh);
  const numbers = createChainNumbers();
  over.add(numbers.object);
  const flying = new Group();
  // Over the enemies that still live, under the shots.
  flying.position.z = LAYER.shots - 40;
  over.add(flying);
  let heads: Head[] = [];

  const removeHead = ({ figure }: Head) => {
    flying.remove(figure.object);
    figure.dispose();
  };

  const popHead = (event: Extract<SimEvent, { type: "cockroach-headless" }>) => {
    const figure = createFigureView(roachHead, event.id * 0.4);
    flying.add(figure.object);
    // It flies to the side and up, away from Seven, not always to the same side.
    const side = event.id % 2 === 0 ? 1 : -1;
    heads.push({
      figure,
      age: 0,
      x: event.x + event.aimX * 20,
      y: event.y + event.aimY * 20,
      speedX: side * (120 + (event.id % 5) * 22),
      speedY: 90 + (event.id % 3) * 45,
      spin: side * 11,
    });
  };

  const moveHead = (head: Head, seconds: number) => {
    head.age += seconds;
    const flies = Math.min(head.age / HEAD_FLY, 1);
    if (flies < 1) {
      head.x += head.speedX * seconds * (1.3 - flies);
      head.y += head.speedY * seconds * (1.3 - flies);
    }
    const edge = FIELD.width / 2 - 30;
    head.x = Math.min(Math.max(head.x, -edge), edge);
    // Two jumps: a high one and a small one. Nearer to the camera, it is larger.
    const high =
      flies < 0.62
        ? Math.sin((flies / 0.62) * Math.PI)
        : 0.35 * Math.sin(((flies - 0.62) / 0.38) * Math.PI);
    const gone = 1 - ease((head.age - HEAD_SECONDS + 0.2) / 0.2);
    const { object } = head.figure;
    head.figure.update(seconds, { lean: [0, 0], look: [0, 0], spots: 0 });
    object.position.set(head.x, head.y + high * 46, 0);
    object.scale.setScalar(Math.max(HEAD_SIZE * (1 + 0.45 * Math.max(high, 0)) * gone, 0.001));
    // It comes to rest with its face up.
    object.rotation.z = (1 - ease(flies)) * head.spin;
  };

  return {
    floor,
    over,
    update(state, alpha, seconds, events) {
      for (const event of events) {
        if (event.type === "cockroach-headless") popHead(event);
        // One clash alone is no chain.
        if (event.type === "woodlouse-clack" && event.count > 1)
          numbers.show(event.chain, event.count, event.x, event.y);
      }
      numbers.update(seconds);
      for (const head of heads) moveHead(head, seconds);
      for (const head of heads) if (head.age >= HEAD_SECONDS) removeHead(head);
      heads = heads.filter(({ age }) => age < HEAD_SECONDS);

      marks.clear();
      for (const enemy of state.enemies) {
        if (enemy.kind !== "woodlouse" && enemy.kind !== "cockroach") continue;
        if (enemy.state === "waiting" || enemy.state === "squeezing") continue;
        const { x, y } = between(enemy, alpha);
        marks.add([x + 5, y - 8, 62, 58], 0, [0, 0, 0, 1]);
        const speed = streakOf(enemy);
        if (speed === null) continue;
        const fast = Math.hypot(speed.x, speed.y);
        const strength = Math.min(fast / FAST, 1);
        if (strength < 0.3) continue;
        const long = 130 * strength;
        // The wide end is at the middle of the enemy.
        marks.add(
          [x - (speed.x / fast) * long * 0.5, y - (speed.y / fast) * long * 0.5, 38, long],
          Math.atan2(speed.y, speed.x) - Math.PI / 2,
          [1, speed.pink ? 1 : 0, 0, 0.7 * strength],
        );
      }
      marks.done();
      floor.visible = marks.mesh.geometry.instanceCount > 0;
    },
    reset() {
      for (const head of heads) removeHead(head);
      heads = [];
      numbers.reset();
    },
    dispose() {
      for (const head of heads) head.figure.dispose();
      numbers.dispose();
      marks.dispose();
      plane.dispose();
    },
  };
}
