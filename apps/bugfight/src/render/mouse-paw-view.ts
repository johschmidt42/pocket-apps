import { Group, Mesh, MeshBasicMaterial, PlaneGeometry, type Texture } from "three";
import { MOUSETRAPS } from "../content/mousetraps.ts";
import type { Paw } from "../sim/cellar-hazards-state.ts";
import { TICKS_PER_SECOND } from "../sim/field.ts";
import { between } from "./between.ts";
import { canvasOf, shadowOf, textureOf } from "./canvas-of.ts";
import { paintLandingMark } from "./landing-mark.ts";
import { PAW_PICTURE, paintPaw } from "./paw-painter.ts";
import { LAYER } from "./stage.ts";
import { paintShutGiant, TRAP_HALF } from "./trap-painter.ts";

/**
 * The paw of the mouse (`sim/mouse-paw.ts`). While it follows Seven, only its shadow is there, large, soft and pale. At the
 * mark, the shadow gets small and dark, with the pink waves of danger around it. Then the paw falls down. In the finale, the
 * giant trap hangs on its toes.
 */
export type MousePawView = {
  /** On the floor: the mark. */
  floor: Group;
  /** Over all things on the floor: the shadow and the paw. */
  over: Group;
  update: (paws: readonly Paw[], alpha: number, seconds: number) => void;
  dispose: () => void;
};

const DANGER = "#ff4f7d";
const SHADOW = "#0b0a24";
/** A next stroke can begin while the paw before it still goes up. */
const SLOTS = 2;
/** The paw falls in this last part of the mark. */
const FALL_SECONDS = 0.11;
/** Half the size of the picture of the mark, and the radius of its wave. */
const MARK = { half: 90, radius: 74 };

const clamp = (value: number) => Math.min(Math.max(value, 0), 1);
const soft = (value: number) => clamp(value) * clamp(value) * (3 - 2 * clamp(value));

type Plane = Mesh<PlaneGeometry, MeshBasicMaterial>;
type Slot = {
  mark: Plane;
  shadow: Group;
  pale: Plane;
  dark: Plane;
  body: Group;
  paw: Plane;
  trap: Plane;
};

export function createMousePawView(): MousePawView {
  const floor = new Group();
  const over = new Group();
  const plane = new PlaneGeometry(1, 1);
  const textures: Texture[] = [];
  const materials: MeshBasicMaterial[] = [];
  /** Painted when the first shadow comes. */
  let slots: Slot[] | null = null;
  let time = 0;

  const planeOf = (map: Texture, width: number, height: number, color = "#ffffff"): Plane => {
    const material = new MeshBasicMaterial({ map, color, transparent: true, depthWrite: false });
    materials.push(material);
    const mesh = new Mesh(plane, material);
    mesh.scale.set(width, height, 1);
    return mesh;
  };

  const build = (): Slot[] => {
    const picture = paintPaw();
    const map = (canvas: HTMLCanvasElement) => {
      const texture = textureOf(canvas);
      textures.push(texture);
      return texture;
    };
    const maps = {
      paw: map(picture),
      pale: map(shadowOf(picture, SHADOW, 20)),
      dark: map(shadowOf(picture, SHADOW, 260)),
      trap: map(paintShutGiant()),
      mark: map(
        canvasOf(MARK.half * 2, MARK.half * 2, 2, (context) => {
          paintLandingMark(context, MARK.radius, "rgba(42,20,24,0.75)");
        }),
      ),
    };
    return Array.from({ length: SLOTS }, (_, index): Slot => {
      const { width, height, middle } = PAW_PICTURE;
      const slot: Slot = {
        mark: planeOf(maps.mark, 1, 1, DANGER),
        shadow: new Group(),
        pale: planeOf(maps.pale, width, height),
        dark: planeOf(maps.dark, width, height),
        body: new Group(),
        paw: planeOf(maps.paw, width, height),
        trap: planeOf(maps.trap, TRAP_HALF * 2.5, TRAP_HALF * 2.5),
      };
      // The middle of the paw is at the place of the group.
      for (const part of [slot.pale, slot.dark, slot.paw]) part.position.y = -middle;
      slot.trap.position.set(0, 46, 0.2);
      slot.shadow.add(slot.pale, slot.dark);
      slot.body.add(slot.paw, slot.trap);
      slot.mark.position.z = LAYER.mark + 20;
      slot.shadow.position.z = LAYER.shots - 10 + index;
      slot.body.position.z = LAYER.shots + 40 + index;
      floor.add(slot.mark);
      over.add(slot.shadow, slot.body);
      return slot;
    });
  };

  const show = (slot: Slot, paw: Paw | undefined, alpha: number) => {
    for (const part of [slot.mark, slot.shadow, slot.body]) part.visible = paw !== undefined;
    if (paw === undefined) return;
    const { phase, turn, lock } = paw;
    const { x, y } = between(paw, alpha);
    const seconds = (paw.ticks + alpha) / TICKS_PER_SECOND;
    const { liftSeconds } = MOUSETRAPS.paw;
    const { shakeSeconds } = MOUSETRAPS.giant;
    const marked = phase === "lock";
    /** From 0 (the shadow just stopped) to 1 (it hits). */
    const near = phase === "follow" ? 0 : marked ? clamp(seconds / lock) : 1;
    const lifted = phase === "lift" ? soft(seconds / liftSeconds) : 0;
    // The mark: its waves come together and blink faster and faster.
    slot.mark.visible = marked;
    const blink = 0.62 + 0.38 * Math.cos(near * near * 34);
    const wide =
      (MOUSETRAPS.paw.radius / MARK.radius) * MARK.half * 2 * (1.22 - 0.22 * soft(near * 2));
    slot.mark.position.set(x, y, slot.mark.position.z);
    slot.mark.rotation.z = time * 0.8;
    slot.mark.scale.set(wide, wide, 1);
    slot.mark.material.opacity = blink;
    // The shadow: the nearer the paw, the smaller and darker.
    const sharp = soft(near * 1.6);
    const strong = (phase === "follow" ? soft(seconds * 2.5) : 1) * (1 - lifted);
    slot.shadow.position.x = x + 12 + 26 * (1 - sharp);
    slot.shadow.position.y = y - 14 - 34 * (1 - sharp);
    slot.shadow.rotation.z = turn;
    slot.shadow.scale.setScalar(1.28 - 0.28 * sharp + 0.3 * lifted);
    slot.pale.material.opacity = 0.62 * (1 - sharp) * strong;
    slot.dark.material.opacity = 0.64 * sharp * strong;
    // The paw itself: it falls at the end of the mark, and it goes up again.
    const high = marked ? clamp((lock - seconds) / FALL_SECONDS) : lifted;
    slot.body.visible = phase !== "follow" && high < 1;
    const squash =
      phase === "down" || phase === "caught"
        ? 0.08 * Math.exp(-seconds * 11) * Math.cos(seconds * 52)
        : 0;
    const size = 1 + 0.7 * high;
    // The caught paw shakes: wilder and wilder, until it pulls the trap away.
    const caught = phase === "caught";
    const wild = caught ? Math.min(seconds / shakeSeconds, 1.4) : 0;
    const shake = wild * Math.sin(seconds * 44);
    slot.body.position.x = x + shake * 13;
    slot.body.position.y = y + wild * 9 * Math.cos(seconds * 37);
    slot.body.rotation.z = turn + shake * 0.09;
    slot.body.scale.set(size * (1 + squash), size * (1 - squash), 1);
    slot.paw.material.opacity = phase === "lift" ? 1 - lifted : clamp((1 - high) * 3);
    slot.trap.visible = caught;
    slot.trap.rotation.z = -turn + shake * 0.12;
  };

  return {
    floor,
    over,
    update(paws, alpha, seconds) {
      time += seconds;
      if (paws.length > 0) slots ??= build();
      slots?.forEach((slot, index) => {
        show(slot, paws[index], alpha);
      });
    },
    dispose() {
      plane.dispose();
      for (const texture of textures) texture.dispose();
      for (const material of materials) material.dispose();
    },
  };
}
