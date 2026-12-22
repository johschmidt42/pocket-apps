import {
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  Quaternion,
  Vector3,
  type CanvasTexture,
  type Matrix4,
} from "three";
import type { Talisman } from "../content/talismans.ts";
import { clamp } from "../models/pose.ts";
import { textureOf } from "./canvas-of.ts";
import {
  isPendant,
  paintPendant,
  paintThread,
  PENDANT_BOX,
  PENDANT_TOP,
  type Pendant,
} from "./pendant-painter.ts";

/**
 * The talismans that Seven wears, as pendants at the end of his belly (the user, 2026-12-22: the player must see them on
 * Seven). Each one hangs on a short red thread, curled as a spring, behind him, like a charm on a backpack: there, it hides neither his
 * weapon nor an enemy. The pendants swing against his flight and settle. The threads start at the end of his belly in
 * all three directions: in a somersault the pendants fly over him with his belly (the user, 2026-12-22: first, they
 * stayed behind him). A turn of Seven leaves them behind for a moment and pulls the threads long. A talisman that works makes its pendant hop and
 * shine. They are only a picture: no shot hits them.
 */
export type PendantsView = {
  object: Group;
  update: (seen: PendantsInput, seconds: number) => void;
  /** All pendants hang still again. For a new game. */
  reset: () => void;
  dispose: () => void;
};

export type PendantsInput = {
  talismans: readonly Talisman[];
  /** The belly of Seven in the field (`FigureView.matrixOf`), or null: nothing hangs on him. */
  belly: Matrix4 | null;
  /** His speed to his right and forward, from -1 to 1. */
  side: number;
  forward: number;
  visible: boolean;
  /** The talismans that just worked. */
  worked: readonly Talisman[];
};

/** The size of a pendant and the width of its thread in field units, and how far behind his belly the threads start. */
const LOOK = { size: 14, thread: 5.4, behind: 16 } as const;

/** The angle and the length of the thread of each pendant, for one, two and three pendants: they do not touch. */
const PLACES: readonly (readonly { angle: number; length: number }[])[] = [
  [],
  [{ angle: 0, length: 11.5 }],
  [
    { angle: -0.5, length: 10 },
    { angle: 0.5, length: 12 },
  ],
  [
    { angle: -0.72, length: 10.5 },
    { angle: 0, length: 14 },
    { angle: 0.72, length: 10.5 },
  ],
];

/**
 * The swing: a pendulum with this many swings per second. `damping` is small, so that it swings on for a moment.
 * `trail` is its angle at full speed to the side, `most` its largest angle, and `kick` the push when its
 * talisman works.
 */
const SWING = { rate: 1.9, damping: 0.22, trail: 0.75, most: 0.9, kick: 7 } as const;
/**
 * The curled thread is a spring along its length too: it bounces with this many beats per second. A fast flight pulls it
 * long by `pull`, a flight back pushes it together, and `kick` is its bounce when the talisman works.
 */
const BOUNCE = { rate: 2.8, damping: 0.16, pull: 0.45, least: 0.6, most: 1.8, kick: 6 } as const;
/**
 * A turn of Seven (a somersault, the spin of the whirl spring): each radian per second makes a thread longer by `pull`,
 * up to `most`.
 */
const TURN = { pull: 0.05, most: 0.6 } as const;
/** A pendant turns to its thread in about this time: in a somersault, the thread points to the other side at once. */
const FACE_SECONDS = 0.05;
/** The pendants are this far under the belly: the belly and the wing covers hide the start of the threads. */
const UNDER = 8;
/** A long picture (a slow device) moves the pendulum in steps of this length: else it would fly away. */
const STEP_SECONDS = 1 / 60;
/** The hop of a pendant when its talisman works: its time, and how much larger and brighter it gets. */
const HOP = { seconds: 0.55, size: 0.65, light: 1.4 } as const;

type Hanging = {
  pendant: Pendant;
  object: Group;
  thread: Mesh;
  charm: Mesh;
  material: MeshBasicMaterial;
  /** The angle to its place at rest and its speed, in radians. */
  angle: number;
  speed: number;
  /** The same for a turn over his head: the angle out of the plane of his back. */
  lift: number;
  liftSpeed: number;
  /** The length of the thread in parts of its length at rest, and how fast it changes. */
  stretch: number;
  stretchSpeed: number;
  /** The direction of its picture in the field, or null before the first picture. */
  facing: number | null;
  /** The seconds since its talisman worked. */
  worked: number;
};

/** A pendant that hangs still. */
const STILL = {
  angle: 0,
  speed: 0,
  lift: 0,
  liftSpeed: 0,
  stretch: 1,
  stretchSpeed: 0,
  facing: null,
  worked: HOP.seconds,
} as const;

/** The shortest way from one direction to another, in radians. */
const wayTo = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from));

export function createPendantsView(): PendantsView {
  const object = new Group();
  object.name = "pendants";
  const plane = new PlaneGeometry(1, 1);
  const clear = { transparent: true, depthWrite: false } as const;
  const threadTexture = textureOf(paintThread());
  const threadMaterial = new MeshBasicMaterial({ map: threadTexture, ...clear });
  /** Each picture is painted one time, when Seven wears the talisman for the first time. */
  const textures = new Map<Pendant, CanvasTexture>();
  let hanging: Hanging[] = [];
  // The place, the turn and the size of the belly in this picture, and its turn in the last one.
  const middle = new Vector3();
  const turn = new Quaternion();
  const size = new Vector3();
  const lastTurn = new Quaternion();
  let turned = false;
  const change = new Quaternion();
  const start = new Vector3();
  const end = new Vector3();

  const textureFor = (pendant: Pendant): CanvasTexture => {
    const texture = textures.get(pendant) ?? textureOf(paintPendant(pendant));
    textures.set(pendant, texture);
    return texture;
  };

  const hang = (pendant: Pendant): Hanging => {
    const material = new MeshBasicMaterial({ map: textureFor(pendant), ...clear });
    const thread = new Mesh(plane, threadMaterial);
    const charm = new Mesh(plane, material);
    const group = new Group();
    group.name = `pendant-${pendant}`;
    group.add(thread, charm);
    object.add(group);
    return { pendant, object: group, thread, charm, material, ...STILL };
  };

  /** Shows these pendants. The ones that hang already swing on. */
  const show = (worn: readonly Pendant[]) => {
    for (const { pendant, object: group, material } of hanging) {
      if (worn.includes(pendant)) continue;
      object.remove(group);
      material.dispose();
    }
    hanging = worn.map(
      (pendant) => hanging.find((each) => each.pendant === pendant) ?? hang(pendant),
    );
  };

  /** Moves a pendulum on: a spring pulls it to `goal`, and its thread to the length `long`. */
  const swing = (each: Hanging, goal: number, long: number, seconds: number) => {
    const pull = SWING.rate * 2 * Math.PI;
    const bounce = BOUNCE.rate * 2 * Math.PI;
    for (let left = Math.min(seconds, 0.25); left > 0; left -= STEP_SECONDS) {
      const step = Math.min(left, STEP_SECONDS);
      each.speed +=
        ((goal - each.angle) * pull ** 2 - 2 * SWING.damping * pull * each.speed) * step;
      each.angle = clamp(each.angle + each.speed * step, -SWING.most, SWING.most);
      each.liftSpeed += (-each.lift * pull ** 2 - 2 * SWING.damping * pull * each.liftSpeed) * step;
      each.lift = clamp(each.lift + each.liftSpeed * step, -SWING.most, SWING.most);
      each.stretchSpeed +=
        ((long - each.stretch) * bounce ** 2 - 2 * BOUNCE.damping * bounce * each.stretchSpeed) *
        step;
      each.stretch = clamp(each.stretch + each.stretchSpeed * step, BOUNCE.least, BOUNCE.most);
    }
  };

  return {
    object,
    update({ talismans, belly, side, forward, visible, worked }, seconds) {
      const worn = talismans.filter(isPendant);
      if (worn.join() !== hanging.map(({ pendant }) => pendant).join()) {
        show(worn);
      }
      object.visible = visible && belly !== null;
      if (belly === null) {
        turned = false;
        return;
      }
      belly.decompose(middle, turn, size);
      // How far the belly turned since the last picture, around its own axes (for small angles, twice x, y and z).
      if (!turned) lastTurn.copy(turn);
      turned = true;
      change.copy(lastTurn).invert().multiply(turn);
      lastTurn.copy(turn);
      const way = change.w < 0 ? -2 : 2;
      const [over, around] = [change.x * way, change.z * way];
      const rate = seconds > 0 ? Math.hypot(over, around) / seconds : 0;
      const large = Math.abs(size.x + size.y) / 2;

      const places = PLACES[Math.min(hanging.length, PLACES.length - 1)] ?? [];
      hanging.forEach((each, index) => {
        const { angle, length } = places[index % places.length] ?? { angle: 0, length: 0 };
        // A talisman can work many times in a second (the rubber ring): the pendant ends its hop before the next one.
        if (worked.includes(each.pendant) && each.worked >= HOP.seconds) {
          each.worked = 0;
          each.speed += index % 2 === 0 ? SWING.kick : -SWING.kick;
          each.stretchSpeed += BOUNCE.kick;
        }
        each.worked += seconds;
        // The belly turns, and the pendant stays where it is at first.
        each.angle -= around;
        each.lift -= over;
        // A flight to the right leaves the pendants at the left. A flight forward pulls them together, a flight back
        // spreads them.
        const goal = -side * SWING.trail - angle * clamp(forward, -0.5, 1) * 0.45;
        const long =
          1 +
          BOUNCE.pull * clamp(forward + Math.abs(side) * 0.7, -1, 1) +
          Math.min(rate * TURN.pull, TURN.most);
        swing(each, goal, long, seconds);

        // The two ends of the thread on the belly, and then in the field.
        const reach = length * each.stretch;
        const out = angle + each.angle;
        start.set(Math.sin(angle) * 5, -LOOK.behind, 0);
        end
          .set(
            Math.sin(out) * reach,
            -Math.cos(out) * Math.cos(each.lift) * reach,
            -Math.cos(out) * Math.sin(each.lift) * reach,
          )
          .add(start);
        start.applyMatrix4(belly);
        end.applyMatrix4(belly);
        const [x, y] = [end.x - start.x, end.y - start.y];
        const { thread, charm } = each;
        const depth = index * 0.1 - UNDER * large;
        thread.position.set(start.x + x / 2, start.y + y / 2, (start.z + end.z) / 2 + depth);
        thread.rotation.z = Math.atan2(x, -y);
        thread.scale.set(LOOK.thread * large, Math.hypot(x, y), 1);

        // The picture always looks at the camera. Its top is at the end of the thread.
        const facing = thread.rotation.z;
        each.facing ??= facing;
        each.facing += wayTo(each.facing, facing) * (1 - Math.exp(-seconds / FACE_SECONDS));
        const hop = Math.sin(Math.PI * Math.min(each.worked / HOP.seconds, 1));
        const wide = LOOK.size * large * (1 + HOP.size * hop);
        const hangs = (wide * PENDANT_TOP) / PENDANT_BOX;
        charm.scale.setScalar(wide);
        charm.rotation.z = each.facing;
        charm.position.set(
          end.x + Math.sin(each.facing) * hangs,
          end.y - Math.cos(each.facing) * hangs,
          end.z + depth + 0.05,
        );
        each.material.color.setScalar(1 + HOP.light * hop);
      });
    },
    reset() {
      turned = false;
      for (const each of hanging) Object.assign(each, STILL);
    },
    dispose() {
      show([]);
      for (const texture of textures.values()) texture.dispose();
      threadTexture.dispose();
      threadMaterial.dispose();
      plane.dispose();
    },
  };
}
