import {
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  type CanvasTexture,
  type Texture,
} from "three";
import { isSpotDrop, type DropKind } from "../content/drops.ts";
import type { SpecialWeapon } from "../content/weapons.ts";
import { GAIN_DELAY } from "../models/model.ts";
import { ease } from "../models/pose.ts";
import { FIELD, FRONT_FIELD, toScreen, type Field } from "../sim/field.ts";
import type { SimEvent } from "../sim/events.ts";
import type { Player } from "../sim/state.ts";
import { canvasOf, textureOf } from "./canvas-of.ts";
import { paintContent } from "./drop-painter.ts";
import { LAYER } from "./stage.ts";

/**
 * The signs of a catch of a spot or a charge (the user, 2026-12-21: "Beim Herzen muss man besser visuell erkennen, dass
 * man einen Punkt dazubekommt"):
 * - What it gave: "+1" (red for a spot, gold for a charge) rises over Seven and fades. "MAX" when he had all of them.
 * - Where it goes: the spot grows over the bubble and flies into Seven. The spot on his back pops when it arrives
 *   (`GAIN_DELAY`, `spotGain` of the figure). The charge flies from Seven to the cockpit at the bottom left. Its new icon
 *   there pops when it arrives (`special-charges.tsx`, `CHARGE_FLIGHT`).
 * The signs are in the places of the screen: in a level from the side, the view turns this layer.
 * The shield and the rush need no sign: they show on Seven at once.
 */
export type CatchSigns = {
  object: Group;
  update: (player: Player, seconds: number, events: SimEvent[], field?: Field) => void;
  reset: () => void;
  dispose: () => void;
};

/** The charge flies to the cockpit in this time. The icon in the cockpit waits as long (`delay-500`). */
export const CHARGE_FLIGHT = 0.5;
/** A word shows for this time. In the last part, it fades. */
const WORD = { seconds: 1.2, fade: 0.4, rise: 40, over: 64 };
const WORD_SIZE = { width: 200, height: 100 };
/** The size of the flying spot or charge in field units, and how far the spot rises before it flies into Seven. */
const FLYER = { size: 46, rise: 60, riseSeconds: 0.15 };
/**
 * The place of the first icon of a charge in the cockpit, in field units from its bottom left corner: the board at
 * `left-[1.2%] bottom-[2%]` of the field, its edge and its inner space, half an icon of 2.5 cqw. A cqw is 16 field
 * units. Each next icon is 2.75 cqw further right.
 */
const COCKPIT = { x: FIELD.width * 0.012 + 22, y: FIELD.height * 0.02 + 31, step: 44 };

type Point = { x: number; y: number };
type Word = { mesh: Mesh; material: MeshBasicMaterial; age: number; x: number; y: number };
type Flyer = {
  mesh: Mesh;
  material: MeshBasicMaterial;
  age: number;
  kind: "spot" | "charge";
  from: { x: number; y: number };
  /** The slot of the charge in the cockpit. */
  slot: number;
};

/** The colors of the words: red for a spot, gold for a charge, white for "MAX". */
const COLORS = { spot: "#ff6b5a", charge: "#ffd23a", full: "#ffffff" };

function paintWord(text: string, color: string): HTMLCanvasElement {
  return canvasOf(WORD_SIZE.width, WORD_SIZE.height, 1.5, (context) => {
    context.rotate(-0.06);
    context.font = "italic 72px Impact, Haettenschweiler, sans-serif";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.strokeStyle = "#2a1418";
    context.lineWidth = 16;
    context.strokeText(text, 0, 4);
    context.fillStyle = color;
    context.fillText(text, 0, 4);
  });
}

/** The word of a catch: "+1", "+2" and so on, or "MAX". */
export function catchWord(gained: number): string {
  return gained > 0 ? `+${String(gained)}` : "MAX";
}

export function createCatchSigns(): CatchSigns {
  const object = new Group();
  object.name = "catchSigns";
  object.position.z = LAYER.player + 60;
  const plane = new PlaneGeometry(1, 1);
  const textures = new Map<string, CanvasTexture>();
  let words: Word[] = [];
  let flyers: Flyer[] = [];

  const textureFor = (key: string, paint: () => CanvasTexture): Texture => {
    const known = textures.get(key);
    if (known !== undefined) return known;
    const made = paint();
    textures.set(key, made);
    return made;
  };
  const meshOf = (map: Texture): { mesh: Mesh; material: MeshBasicMaterial } => {
    const material = new MeshBasicMaterial({ map, transparent: true, depthWrite: false });
    const mesh = new Mesh(plane, material);
    object.add(mesh);
    return { mesh, material };
  };
  const remove = ({ mesh, material }: { mesh: Mesh; material: MeshBasicMaterial }) => {
    object.remove(mesh);
    material.dispose();
  };

  const showWord = (gained: number, kind: "spot" | "charge", player: Point) => {
    const text = catchWord(gained);
    const color = gained > 0 ? COLORS[kind] : COLORS.full;
    const map = textureFor(`${text}-${color}`, () => textureOf(paintWord(text, color)));
    // It stays in the field, also at its top edge.
    const y = Math.min(player.y + WORD.over, FIELD.height / 2 - 60);
    words.push({ ...meshOf(map), age: 0, x: player.x, y });
  };
  const showFlyer = (
    kind: "spot" | "charge",
    from: { x: number; y: number },
    special: SpecialWeapon,
    slot: number,
  ) => {
    const drop: DropKind = kind;
    const map = textureFor(kind === "charge" ? `charge-${special}` : "spot", () =>
      paintContent(drop, special),
    );
    flyers.push({ ...meshOf(map), age: 0, kind, from, slot });
  };

  /** The place and the size of a flyer at its age. */
  const placeOf = (flyer: Flyer, player: Point): { x: number; y: number; size: number } => {
    const { from, age } = flyer;
    if (flyer.kind === "spot") {
      // It grows over the bubble, then it flies into Seven and gets small.
      const rise = ease(Math.min(age / FLYER.riseSeconds, 1));
      const top = { x: from.x, y: from.y + FLYER.rise * rise };
      if (age < FLYER.riseSeconds) return { ...top, size: 1 + 0.6 * rise };
      const way = ease((age - FLYER.riseSeconds) / (GAIN_DELAY - FLYER.riseSeconds));
      return {
        x: top.x + (player.x - top.x) * way,
        y: top.y + (player.y - top.y) * way,
        size: 1.6 - 1.2 * way,
      };
    }
    // The charge flies in an arc from Seven to its icon in the cockpit.
    const to = {
      x: -FIELD.width / 2 + COCKPIT.x + COCKPIT.step * flyer.slot,
      y: -FIELD.height / 2 + COCKPIT.y,
    };
    const way = ease(age / CHARGE_FLIGHT);
    return {
      x: from.x + (to.x - from.x) * way,
      y: from.y + (to.y - from.y) * way + 90 * Math.sin(way * Math.PI),
      size: 1.3 - 0.5 * way,
    };
  };

  return {
    object,
    update(player, seconds, events, field = FRONT_FIELD) {
      const at = toScreen(field, player);
      for (const event of events) {
        if (event.type !== "drop-caught") continue;
        const kind = isSpotDrop(event.kind) ? "spot" : event.kind === "charge" ? "charge" : null;
        if (kind === null) continue;
        showWord(event.gained, kind, at);
        if (event.gained === 0) continue;
        const from = kind === "spot" ? toScreen(field, event) : at;
        showFlyer(kind, from, player.special, Math.max(player.charges - 1, 0));
      }
      for (const word of words) {
        word.age += seconds;
        // It jumps up too large, comes back to its size, and rises slowly.
        const pop = 1 + 0.5 * Math.exp(-word.age * 10) * Math.cos(word.age * 24);
        word.mesh.scale.set(WORD_SIZE.width * 0.7 * pop, WORD_SIZE.height * 0.7 * pop, 1);
        word.mesh.position.set(word.x, word.y + word.age * WORD.rise, 1);
        word.material.opacity = Math.min((WORD.seconds - word.age) / WORD.fade, 1);
      }
      for (const flyer of flyers) {
        flyer.age += seconds;
        const { x, y, size } = placeOf(flyer, at);
        flyer.mesh.position.set(x, y, 0);
        flyer.mesh.scale.set(FLYER.size * size, FLYER.size * size, 1);
      }
      const gone = (end: number) => (one: { age: number }) => one.age >= end;
      for (const word of words.filter(gone(WORD.seconds))) remove(word);
      for (const flyer of flyers.filter((one) => one.age >= flightOf(one))) remove(flyer);
      words = words.filter((word) => !gone(WORD.seconds)(word));
      flyers = flyers.filter((one) => one.age < flightOf(one));
    },
    reset() {
      for (const one of [...words, ...flyers]) remove(one);
      words = [];
      flyers = [];
    },
    dispose() {
      for (const one of [...words, ...flyers]) remove(one);
      plane.dispose();
      for (const texture of textures.values()) texture.dispose();
    },
  };
}

/** The time of the flight of a flyer: a spot reaches Seven at `GAIN_DELAY`, a charge the cockpit at `CHARGE_FLIGHT`. */
function flightOf({ kind }: Flyer): number {
  return kind === "spot" ? GAIN_DELAY : CHARGE_FLIGHT;
}
