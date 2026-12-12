import {
  CanvasTexture,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  SRGBColorSpace,
  type Texture,
} from "three";
import { FIELD } from "../sim/field.ts";
import { windNow } from "../sim/puffballs.ts";
import type { GameState } from "../sim/state.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { context2d } from "./paint-canvas.ts";
import { LAYER } from "./stage.ts";

/**
 * The gusts of wind in the level of the puffballs (`windNow()` in `sim/puffballs.ts`): painted streaks of air and dry
 * leaves fly over the ground, to the side to which the gust blows. The first ones come as the warning, before the gust
 * pushes the puffballs. They lie under the figures: the player sees the puffballs well.
 */
export type WindView = {
  object: Group;
  update: (state: GameState, seconds: number) => void;
  dispose: () => void;
};

/** The streaks and the leaves cover an area this much wider than the field. */
const WIDE = FIELD.width * 1.5;
const HIGH = FIELD.height * 1.1;

const STREAKS = 16;
const LEAVES = 12;

/** The colors of the dry leaves: brown, ocher, red brown and a last green one. */
const LEAF_COLORS = ["#a8672c", "#c9963c", "#8f4a26", "#7f8a3c"];

/** In a full gust, a streak and a leaf fly this fast. In the warning, they are slower. */
const STREAK_SPEED = 1900;
const LEAF_SPEED = 1150;

function painted(
  width: number,
  height: number,
  paint: (context: CanvasRenderingContext2D) => void,
) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  paint(context2d(canvas));
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

/** A streak of air: a long soft stroke, thick at its head (right) and thin at its tail, with a small curl. */
function paintStreak(): Texture {
  return painted(512, 64, (context) => {
    const along = context.createLinearGradient(0, 0, 512, 0);
    along.addColorStop(0, "rgba(255,255,255,0)");
    along.addColorStop(0.75, "rgba(255,255,255,0.85)");
    along.addColorStop(1, "rgba(255,255,255,0.15)");
    context.strokeStyle = along;
    context.lineCap = "round";
    for (const [width, lift] of [
      [5, 0],
      [2.5, 13],
    ] as const) {
      context.lineWidth = width;
      context.beginPath();
      context.moveTo(8 + lift * 6, 34 + lift);
      context.bezierCurveTo(160, 18 + lift, 300, 46 + lift * 0.6, 440, 30 + lift);
      if (lift === 0) context.bezierCurveTo(500, 22, 496, 4, 468, 12);
      context.stroke();
    }
  });
}

/** A dry leaf with its ribs, from above. */
function paintLeaf(color: string): Texture {
  return painted(96, 96, (context) => {
    context.translate(48, 48);
    context.fillStyle = color;
    context.strokeStyle = "rgba(40,22,10,0.75)";
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(-40, 0);
    context.bezierCurveTo(-18, -28, 16, -24, 38, 0);
    context.bezierCurveTo(14, 22, -20, 26, -40, 0);
    context.fill();
    context.stroke();
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(-46, 2);
    context.lineTo(34, 0);
    for (const x of [-20, -4, 12]) {
      context.moveTo(x, 0);
      context.lineTo(x + 10, -13);
      context.moveTo(x, 0);
      context.lineTo(x + 10, 12);
    }
    context.stroke();
  });
}

/** A thing that flies in the wind. `way` is how far it flew, in field units. */
type Blown = { mesh: Mesh; way: number; y: number; pace: number; spin: number };

export function createWindView(): WindView {
  const object = new Group();
  object.name = "wind";
  object.visible = false;
  object.position.z = LAYER.mark + 2;
  const plane = new PlaneGeometry(1, 1);
  let time = 0;
  /** The pictures are painted when the first wind blows: most games have none. */
  let things: ReturnType<typeof paint> | null = null;

  const paint = () => {
    const random = cosmeticRandom(71);
    const material = (map: Texture) =>
      new MeshBasicMaterial({ map, transparent: true, opacity: 0, depthWrite: false });
    const streak = material(paintStreak());
    const leaves = LEAF_COLORS.map((color) => material(paintLeaf(color)));
    const add = (count: number, of: (index: number) => Mesh): Blown[] =>
      Array.from({ length: count }, (_, index) => {
        const mesh = of(index);
        object.add(mesh);
        return {
          mesh,
          way: random() * WIDE,
          // Spread evenly over the height, each a little out of its row.
          y: ((index + random()) / count - 0.5) * HIGH,
          pace: 0.75 + random() * 0.5,
          spin: random() * 6 - 3,
        };
      });
    return {
      materials: [streak, ...leaves],
      streak,
      leaves,
      streaks: add(STREAKS, (index) => {
        const mesh = new Mesh(plane, streak);
        mesh.scale.set(340 + (index % 4) * 90, 46, 1);
        return mesh;
      }),
      blownLeaves: add(LEAVES, (index) => {
        const mesh = new Mesh(plane, leaves[index % leaves.length]);
        mesh.scale.setScalar(44 + (index % 3) * 12);
        return mesh;
      }),
    };
  };

  return {
    object,
    update(state, seconds) {
      const wind = windNow(state);
      object.visible = wind !== null;
      if (wind === null) return;
      things ??= paint();
      time += seconds;
      // The wind swells in its warning and blows at full strength in the gust.
      const strength = Math.max(wind.warning * 0.45, wind.force);
      // After its warning, a gust that gets weak lets its things fade.
      const clear = wind.warning < 1 ? wind.warning * 0.6 : Math.max(wind.force, 0.12);
      things.streak.opacity = 0.5 * clear;
      for (const leaf of things.leaves) leaf.opacity = clear;
      const fly = (thing: Blown, speed: number) => {
        thing.way = (thing.way + speed * thing.pace * strength * seconds) % WIDE;
        return wind.side * (thing.way - WIDE / 2);
      };
      for (const thing of things.streaks) {
        thing.mesh.position.set(fly(thing, STREAK_SPEED), thing.y, 0);
        // The picture has its head at the right.
        thing.mesh.rotation.z = wind.side === 1 ? 0 : Math.PI;
      }
      things.blownLeaves.forEach((thing, index) => {
        const x = fly(thing, LEAF_SPEED);
        thing.mesh.position.set(x, thing.y + 34 * Math.sin(time * 3 + index * 1.9), 1);
        thing.mesh.rotation.set(
          0.9 * Math.sin(time * (4 + thing.pace * 3) + index),
          0,
          time * (2 + Math.abs(thing.spin)) * Math.sign(thing.spin || 1),
        );
      });
    },
    dispose() {
      plane.dispose();
      for (const material of things?.materials ?? []) {
        material.map?.dispose();
        material.dispose();
      }
    },
  };
}
