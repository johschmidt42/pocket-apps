import {
  AdditiveBlending,
  CanvasTexture,
  Color,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  SRGBColorSpace,
  type Texture,
} from "three";
import { AIR_VORTEX, BARK_DOLL } from "../content/weapons.ts";
import type { SimEvent } from "../sim/events.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { createGlowTexture } from "./glow-texture.ts";
import { createPuffTexture } from "./puff-painter.ts";
import { LAYER } from "./stage.ts";
import { paintSwirl } from "./vortex-view.ts";

/**
 * The two big blasts at the end of a special weapon: the bark doll that bursts, and the implosion of the air vortex. Each
 * one is a stack of painted layers that start one after the other: a hot flash, long rays, a cloud that rolls out, and two
 * waves. The vortex also throws the arms of its spiral out. The bits come from `effects.ts`.
 */
export type EndBlastsView = {
  object: Group;
  update: (events: SimEvent[], seconds: number) => void;
  /** Removes all blasts: a new game starts. */
  reset: () => void;
  dispose: () => void;
};

type Picture = "flash" | "rays" | "smoke" | "air" | "wave" | "swirl";

/**
 * One layer of a blast. It starts `after` seconds, lives for `seconds`, and grows from the first to the second value of
 * `size` (parts of the radius of the blast), fast at first. `turn`: its turn in its life, in radians. `light`: it adds light.
 */
type Layer = {
  picture: Picture;
  color: Color;
  after?: number;
  seconds: number;
  size: readonly [number, number];
  opacity: number;
  turn?: number;
  light?: boolean;
};

const bright = (color: string, by: number) => new Color(color).multiplyScalar(by);

/** The bark doll: a ball of fire out of dry wood, with brown smoke. */
const DOLL_LAYERS: readonly Layer[] = [
  {
    picture: "smoke",
    color: new Color("#6b4a34"),
    after: 0.05,
    seconds: 0.8,
    size: [0.4, 1.15],
    opacity: 0.85,
    turn: 0.35,
  },
  {
    picture: "smoke",
    color: new Color("#ff8f2e"),
    seconds: 0.48,
    size: [0.3, 1],
    opacity: 1,
    turn: -0.5,
  },
  {
    picture: "smoke",
    color: new Color("#ffd684"),
    seconds: 0.32,
    size: [0.2, 0.68],
    opacity: 1,
    turn: 0.6,
  },
  {
    picture: "wave",
    color: new Color("#ffb84e"),
    seconds: 0.4,
    size: [0.2, 1.4],
    opacity: 0.9,
    light: true,
  },
  {
    picture: "wave",
    color: new Color("#ffdfa0"),
    after: 0.09,
    seconds: 0.42,
    size: [0.2, 1.05],
    opacity: 0.5,
    light: true,
  },
  {
    picture: "rays",
    color: bright("#ffcf74", 1.2),
    seconds: 0.26,
    size: [0.5, 1.5],
    opacity: 0.9,
    turn: 0.15,
    light: true,
  },
  {
    picture: "flash",
    color: bright("#fff0c8", 1.2),
    seconds: 0.13,
    size: [1, 0.5],
    opacity: 0.9,
    light: true,
  },
];

/** The implosion: cold white light, two waves of air, and the torn spiral that flies out. */
const VORTEX_LAYERS: readonly Layer[] = [
  {
    picture: "air",
    color: new Color("#8fb4cf"),
    seconds: 0.5,
    size: [0.2, 1.05],
    opacity: 0.6,
    turn: 1.5,
  },
  {
    picture: "swirl",
    color: new Color("#7cc4f5"),
    after: 0.06,
    seconds: 0.7,
    size: [0.2, 1.35],
    opacity: 0.8,
    turn: 4,
    light: true,
  },
  {
    picture: "swirl",
    color: new Color("#dcefff"),
    seconds: 0.62,
    size: [0.25, 1.8],
    opacity: 0.9,
    turn: 2.6,
    light: true,
  },
  {
    picture: "wave",
    color: new Color("#7cc4f5"),
    after: 0.12,
    seconds: 0.55,
    size: [0.15, 1.3],
    opacity: 0.8,
    light: true,
  },
  {
    picture: "wave",
    color: bright("#d8eeff", 1.1),
    seconds: 0.45,
    size: [0.15, 1.7],
    opacity: 0.95,
    light: true,
  },
  {
    picture: "rays",
    color: bright("#cfeaff", 1.1),
    seconds: 0.32,
    size: [0.4, 1.8],
    opacity: 0.8,
    turn: 0.3,
    light: true,
  },
  {
    picture: "flash",
    color: bright("#eef8ff", 1.3),
    seconds: 0.14,
    size: [0.9, 0.4],
    opacity: 0.9,
    light: true,
  },
];

const SIDE = 256;

function painted(paint: (context: CanvasRenderingContext2D) => void): Texture {
  const canvas = document.createElement("canvas");
  canvas.width = SIDE;
  canvas.height = SIDE;
  const context = canvas.getContext("2d");
  if (context === null) throw new Error("The browser has no 2D canvas.");
  paint(context);
  return colored(new CanvasTexture(canvas));
}

function colored<T extends Texture>(texture: T): T {
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

/** A wave: sharp at its front, and a long soft tail behind it. */
function paintWave(context: CanvasRenderingContext2D): void {
  const wave = context.createRadialGradient(128, 128, 0, 128, 128, 128);
  wave.addColorStop(0.5, "rgba(255, 255, 255, 0)");
  wave.addColorStop(0.82, "rgba(255, 255, 255, 0.28)");
  wave.addColorStop(0.94, "rgba(255, 255, 255, 1)");
  wave.addColorStop(1, "rgba(255, 255, 255, 0)");
  context.fillStyle = wave;
  context.fillRect(0, 0, SIDE, SIDE);
}

/** Thin rays of different length, thick near the middle. They fade to their ends. */
function paintRays(context: CanvasRenderingContext2D): void {
  const random = cosmeticRandom(61);
  const fade = context.createRadialGradient(128, 128, 0, 128, 128, 128);
  fade.addColorStop(0, "rgba(255, 255, 255, 1)");
  fade.addColorStop(0.45, "rgba(255, 255, 255, 0.7)");
  fade.addColorStop(1, "rgba(255, 255, 255, 0)");
  context.fillStyle = fade;
  const count = 22;
  for (let ray = 0; ray < count; ray++) {
    const angle = ((ray + 0.7 * random()) / count) * Math.PI * 2;
    const long = 128 * (0.5 + 0.5 * random());
    const half = 0.025 + 0.045 * random();
    context.beginPath();
    context.moveTo(128, 128);
    context.lineTo(
      128 + Math.cos(angle - half) * long * 0.45,
      128 + Math.sin(angle - half) * long * 0.45,
    );
    context.lineTo(128 + Math.cos(angle) * long, 128 + Math.sin(angle) * long);
    context.lineTo(
      128 + Math.cos(angle + half) * long * 0.45,
      128 + Math.sin(angle + half) * long * 0.45,
    );
    context.fill();
  }
}

type Shown = { layer: Layer; mesh: Mesh; material: MeshBasicMaterial };
type Blast = { group: Group; shown: Shown[]; radius: number; seconds: number };

export function createEndBlastsView(): EndBlastsView {
  const object = new Group();
  object.name = "end-blasts";
  object.position.z = LAYER.particles - 8;
  const plane = new PlaneGeometry(2, 2);
  const makers: Record<Picture, () => Texture> = {
    flash: createGlowTexture,
    rays: () => painted(paintRays),
    // The color of the layer tints these two: they are gray and white.
    smoke: () =>
      createPuffTexture(7, {
        shade: "#8f857e",
        fold: "#aaa098",
        body: "#d8d2cc",
        light: "#ffffff",
      }),
    air: () =>
      createPuffTexture(19, {
        shade: "#aebccb",
        fold: "#c3d0db",
        body: "#e2ebf2",
        light: "#ffffff",
      }),
    wave: () => painted(paintWave),
    swirl: () => colored(new CanvasTexture(paintSwirl())),
  };
  /** The view paints a picture for the first blast that needs it. */
  const textures = new Map<Picture, Texture>();
  const textureOf = (picture: Picture): Texture => {
    const known = textures.get(picture) ?? makers[picture]();
    textures.set(picture, known);
    return known;
  };
  let blasts: Blast[] = [];

  const start = (layers: readonly Layer[], x: number, y: number, radius: number) => {
    const group = new Group();
    group.position.set(x, y, 0);
    const shown = layers.map((layer, index): Shown => {
      const material = new MeshBasicMaterial({
        map: textureOf(layer.picture),
        color: layer.color,
        transparent: true,
        depthWrite: false,
        ...(layer.light === true ? { blending: AdditiveBlending } : {}),
      });
      const mesh = new Mesh(plane, material);
      mesh.position.z = index * 0.1;
      group.add(mesh);
      return { layer, mesh, material };
    });
    object.add(group);
    blasts.push({ group, shown, radius, seconds: 0 });
  };
  const remove = ({ group, shown }: Blast) => {
    object.remove(group);
    for (const { material } of shown) material.dispose();
  };
  const clear = () => {
    blasts.forEach(remove);
    blasts = [];
  };

  return {
    object,
    update(events, seconds) {
      for (const event of events) {
        if (event.type === "doll-broken") {
          start(DOLL_LAYERS, event.x, event.y, BARK_DOLL.blast.radius * event.size);
        } else if (event.type === "vortex-imploded") {
          start(VORTEX_LAYERS, event.x, event.y, AIR_VORTEX.implosion.radius * event.size);
        }
      }
      blasts = blasts.filter((blast) => {
        blast.seconds += seconds;
        for (const { layer, mesh, material } of blast.shown) {
          const part = (blast.seconds - (layer.after ?? 0)) / layer.seconds;
          mesh.visible = part >= 0 && part < 1;
          if (!mesh.visible) continue;
          const out = 1 - (1 - part) ** 3;
          const [from, to] = layer.size;
          mesh.scale.setScalar(blast.radius * (from + (to - from) * out));
          mesh.rotation.z = (layer.turn ?? 0) * out;
          material.opacity = layer.opacity * (1 - part ** 2);
        }
        const alive = blast.shown.some(
          ({ layer }) => blast.seconds < (layer.after ?? 0) + layer.seconds,
        );
        if (!alive) remove(blast);
        return alive;
      });
    },
    reset: clear,
    dispose() {
      clear();
      plane.dispose();
      for (const texture of textures.values()) texture.dispose();
    },
  };
}
