import { Color, Group, Mesh, MeshBasicMaterial, PlaneGeometry, type CanvasTexture } from "three";
import { wakeSeconds, type WakePart } from "../sim/coal-fossils.ts";
import { TICKS_PER_SECOND } from "../sim/field.ts";
import type { FossilWake } from "../sim/state.ts";
import { textureOf } from "./canvas-of.ts";
import { COAL_PICTURE, CREATURE_PARTS, paintCreature, type CreaturePart } from "./coal-painter.ts";
import { LAYER } from "./stage.ts";

/**
 * The creatures of the coal that are awake for a moment (`sim/coal-fossils.ts`), made of light blue light: the fern unrolls
 * around its place, the great millipede runs through the field, and the great dragonfly beats its wings.
 */
export type CoalCreatures = {
  object: Group;
  update: (wakes: readonly { one: FossilWake; parts: WakePart[] }[], time: number) => void;
  dispose: () => void;
};

type Plane = Mesh<PlaneGeometry, MeshBasicMaterial>;

const FRONDS = 9;
const MOST: Record<CreaturePart, number> = {
  frond: FRONDS * 2,
  head: 2,
  ring: 34,
  body: 2,
  wing: 4,
};
const DEPTH = LAYER.shots - 70;

const clamp = (value: number) => Math.min(Math.max(value, 0), 1);

export function createCoalCreatures(): CoalCreatures {
  const object = new Group();
  object.name = "coalCreatures";
  const plane = new PlaneGeometry(1, 1);
  // The joint of a frond is at its lower end, and the one of a wing at its left end.
  const stalk = new PlaneGeometry(1, 1).translate(0.2, 0.5, 0);
  const joint = new PlaneGeometry(1, 1).translate(0.5, 0, 0);
  const materials: MeshBasicMaterial[] = [];
  const maps: CanvasTexture[] = [];
  const poolOf = (part: CreaturePart): Plane[] => {
    const map = textureOf(paintCreature(part));
    maps.push(map);
    return Array.from({ length: MOST[part] }, () => {
      // A little over white: the creature shines.
      const material = new MeshBasicMaterial({
        map,
        color: new Color(1, 1.02, 1.04),
        transparent: true,
        depthWrite: false,
      });
      materials.push(material);
      const mesh: Plane = new Mesh(
        part === "frond" ? stalk : part === "wing" ? joint : plane,
        material,
      );
      mesh.visible = false;
      object.add(mesh);
      return mesh;
    });
  };
  const pools = new Map(CREATURE_PARTS.map((part) => [part, poolOf(part)]));
  const used = new Map<CreaturePart, number>();

  const put = (
    part: CreaturePart,
    at: {
      x: number;
      y: number;
      turn: number;
      wide: number;
      high: number;
      opacity: number;
      lift?: number;
    },
  ) => {
    const index = used.get(part) ?? 0;
    const mesh = pools.get(part)?.[index];
    used.set(part, index + 1);
    if (mesh === undefined) return;
    mesh.visible = true;
    mesh.position.set(at.x, at.y, DEPTH + (at.lift ?? 0));
    mesh.rotation.z = at.turn;
    mesh.scale.set(at.wide, at.high, 1);
    mesh.material.opacity = at.opacity;
  };

  const showFern = ({ x, y, id }: FossilWake, [part]: WakePart[], seconds: number, all: number) => {
    if (part === undefined) return;
    const opacity = clamp((all - seconds) / 0.45) * 0.94;
    const { frond } = COAL_PICTURE;
    for (let index = 0; index < FRONDS; index++) {
      const long = index % 3 === 2 ? 0.78 : 1;
      const grow = clamp(seconds * 3.4 - index * 0.04);
      // A frond unrolls: it turns out of its curl while it grows.
      const curl = (1 - clamp(seconds * 2.2)) * 1.5;
      const high = part.radius * long * (0.4 + 0.6 * grow);
      put("frond", {
        x,
        y,
        turn: (index / FRONDS) * 2 * Math.PI + id + curl + 0.05 * Math.sin(seconds * 7 + index),
        wide: (high * frond.width) / frond.height,
        high,
        opacity,
        lift: index % 2,
      });
    }
  };

  const showMillipede = (parts: WakePart[], seconds: number, all: number) => {
    const opacity = clamp((all - seconds) / 0.3) * 0.96;
    const { ring, head } = COAL_PICTURE;
    parts.forEach(({ x, y, aimX, aimY, radius }, index) => {
      const turn = Math.atan2(aimY, aimX) - Math.PI / 2;
      if (index === 0) {
        put("head", { x, y, turn, wide: head * 0.94, high: head * 0.94, opacity, lift: 20 });
        return;
      }
      const thin = index > parts.length - 5 ? 1 - 0.13 * (index - parts.length + 5) : 1;
      // Its legs run: each ring swings a little after the one before it.
      const swing = 0.09 * Math.sin(seconds * 26 - index * 1.1);
      const wide = radius * 2.5 * thin;
      put("ring", {
        x,
        y,
        turn: turn + swing,
        wide,
        high: (wide * ring.height) / ring.width,
        opacity,
        lift: 18 - index,
      });
    });
  };

  const showDragonfly = ([part]: WakePart[], seconds: number, all: number, time: number) => {
    if (part === undefined) return;
    const { x, y, aimX, aimY, radius } = part;
    const { body, wing } = COAL_PICTURE;
    const turn = Math.atan2(aimY, aimX) - Math.PI / 2;
    const grow = 0.3 + 0.7 * clamp(seconds * 3);
    const opacity = clamp((all - seconds) / 0.3) * 0.96;
    const high = radius * 2.15 * grow;
    put("body", { x, y, turn, wide: (high * body.width) / body.height, high, opacity, lift: 4 });
    const beat = 0.8 + 0.2 * Math.sin(time * 60);
    const chest = { x: x - Math.sin(turn) * high * 0.26, y: y + Math.cos(turn) * high * 0.26 };
    for (const side of [1, -1]) {
      put("wing", {
        ...{ x: chest.x, y: chest.y, turn, opacity: opacity * 0.9, lift: 2 },
        wide: side * radius * 1.3 * grow,
        high: (radius * 1.3 * grow * wing.height * beat) / wing.width,
      });
    }
  };

  return {
    object,
    update(wakes, time) {
      used.clear();
      for (const pool of pools.values()) for (const mesh of pool) mesh.visible = false;
      for (const { one, parts } of wakes) {
        const all = wakeSeconds(one.fossil);
        const seconds = one.ticks / TICKS_PER_SECOND;
        switch (one.fossil) {
          case "fern":
            showFern(one, parts, seconds, all);
            break;
          case "millipede":
            showMillipede(parts, seconds, all);
            break;
          case "dragonfly":
            showDragonfly(parts, seconds, all, time);
        }
      }
    },
    dispose() {
      for (const geometry of [plane, stalk, joint]) geometry.dispose();
      for (const material of materials) material.dispose();
      for (const map of maps) map.dispose();
    },
  };
}
