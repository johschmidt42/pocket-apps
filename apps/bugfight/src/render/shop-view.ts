import {
  CanvasTexture,
  type Color,
  Group,
  LinearFilter,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  SRGBColorSpace,
} from "three";
import { spider } from "../models/spider.ts";
import { secondsSinceLeft, VISIT } from "../sim/lesson.ts";
import type { GameState } from "../sim/state.ts";
import { createFigureView, type FigureView } from "./figure-view.ts";
import { context2d } from "./paint-canvas.ts";
import { approachLeft, createShopTree, departGone, type ShopTree } from "./shop-tree.ts";
import { SIGN_Z } from "./tree-perspective.ts";
import { TICK_SECONDS } from "../sim/field.ts";

/**
 * The shop of the mechanic in the level of a workshop (the user's ideas, 2026-12-04): a short scene, seen from above,
 * the player controls nothing. We fly to a tall tree (`shop-tree.ts`): the flight gets fast and brakes, and the foot
 * of the tree comes in with the ground. The jumping spider stands in the entrance of her shop at the foot of the
 * tree, waves to Seven, and a "!" bobs over her. Seven notices her: a "?" shows over his head. Then he turns to her
 * and flies to her (`sceneInput()` in `sim/lesson.ts`), and the workshop opens.
 */
export type ShopView = {
  object: Group;
  /** `haze` is the color of the haze of the scene: the foot of the tree gets it as the ground around it. */
  update: (state: GameState, seconds: number, haze: Color) => void;
  reset: () => void;
  dispose: () => void;
};

/** The spider is this many times the size of her figure in the gallery, on the ground (on her deck she looks larger). */
const SPIDER_SIZE = 1.3;
/** She turns to Seven: in this time, about two thirds of the way. */
const LOOK_SECONDS = 0.25;

/** The size of the signs. */
const MARK_SIZE = 104;
/**
 * The signs stand over the figure, as in a comic (the user's rule: always over the head, never over the figure). They
 * stand above its picture, with a small gap, and to the side where its head is: they go to the side with the head
 * when the figure turns. They stay upright and a little slanted: we read them. For each figure: from its middle to the
 * top of its picture (`top`) and to its head (`head`), in field units on the ground (the deck makes the mechanic
 * larger), and the half height of its sign (`half`).
 */
const BANG = { top: 46, head: 30, half: 40, turn: -0.18 };
const QUESTION = { top: 58, head: 30, half: 36, turn: -0.18 };

/** The gap between a figure and its sign, and how far the sign stands to the right of the head (field units). */
const MARK_GAP = { above: 6, right: 12 };

/** The place of a sign over a figure at `at` that looks in the direction `look` (a unit vector). */
function overHead(
  at: { x: number; y: number },
  look: { x: number; y: number },
  place: { top: number; head: number; half: number },
  scale: number,
): { x: number; y: number } {
  return {
    x: at.x + look.x * place.head * scale + MARK_GAP.right,
    y: at.y + place.top * scale + MARK_GAP.above + place.half,
  };
}

/** The "?" at Seven shows from his surprise until he flies. */
const QUESTION_TIME = {
  from: VISIT.surpriseSeconds,
  seconds: VISIT.flight.from - VISIT.surpriseSeconds,
};

/**
 * Paints a sign ("!" or "?") in the look of the titles of the game: heavy slanted letters (`ACTION_FONT` in
 * `ui/action-font.ts`) with the colors of fire, from a pale yellow at the top to a dark red at the bottom, a dark edge
 * and a dark shade under them.
 */
function paintMark(mark: string): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = 160;
  canvas.height = 160;
  const context = context2d(canvas);
  context.font = "128px Impact, Haettenschweiler, sans-serif";
  context.textAlign = "center";
  context.textBaseline = "middle";
  // The letters slant as the titles do.
  context.setTransform(1, 0, -0.12, 1, 10, 0);
  context.lineJoin = "round";
  context.fillStyle = "#1a0508";
  context.fillText(mark, 82, 90);
  context.strokeStyle = "#1a0508";
  context.lineWidth = 14;
  context.strokeText(mark, 80, 84);
  const fire = context.createLinearGradient(0, 30, 0, 140);
  fire.addColorStop(0, "#fff9c9");
  fire.addColorStop(0.32, "#ffd83a");
  fire.addColorStop(0.58, "#ff7a1a");
  fire.addColorStop(0.78, "#d0122a");
  fire.addColorStop(1, "#5a0717");
  context.fillStyle = fire;
  context.fillText(mark, 80, 84);
  return canvas;
}

/** A flat picture as a plane, with its material and its texture, so that the view can free them. */
type Picture = { mesh: Mesh; material: MeshBasicMaterial; texture: CanvasTexture };

function picture(canvas: HTMLCanvasElement, width: number, height: number): Picture {
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.minFilter = LinearFilter;
  texture.generateMipmaps = false;
  const material = new MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false });
  return { mesh: new Mesh(new PlaneGeometry(width, height), material), material, texture };
}

/** Frees the geometry, the material and the texture of a picture. */
function free({ mesh, material, texture }: Picture): void {
  mesh.geometry.dispose();
  material.dispose();
  texture.dispose();
}

export function createShopView(): ShopView {
  const object = new Group();
  object.name = "shop";
  object.visible = false;
  let parts: { figure: FigureView; tree: ShopTree; bang: Picture; question: Picture } | null = null;
  let time = 0;
  /** The direction of the look of the mechanic (radians, 0: to the bottom of the view). */
  let look = 0;

  const build = () => {
    const tree = createShopTree();
    const figure = createFigureView(spider);
    const bang = picture(paintMark("!"), MARK_SIZE, MARK_SIZE);
    const question = picture(paintMark("?"), MARK_SIZE * 0.9, MARK_SIZE * 0.9);
    object.add(tree.object, figure.object, bang.mesh, question.mesh);
    return { figure, tree, bang, question };
  };

  return {
    object,
    update(state, seconds, haze) {
      const place = state.tick > 0 ? state.lesson?.shop : null;
      if (place === null || place === undefined) {
        object.visible = false;
        time = 0;
        return;
      }
      parts ??= build();
      object.visible = true;
      time += seconds;
      // The shop lies on the ground: it comes with the ground, as far as the flight still goes.
      // In the journey, the shop goes down with the ground when Seven left it.
      const since = secondsSinceLeft(state);
      const left =
        approachLeft(state.tick * TICK_SECONDS) - (since === null ? 0 : departGone(since));
      const spiderAt = parts.tree.place(place, left);
      parts.tree.haze.copy(haze);
      parts.tree.update(time);
      // She waves in the entrance while Seven comes to her (the step "visit"); then she waits.
      const step = state.lesson?.steps[state.lesson.step];
      const waiting = step?.kind === "visit";
      if (waiting && parts.figure.motion() !== "wave") parts.figure.play("wave");
      // When Seven lands, she jumps for joy: she is a jumping spider.
      if (!waiting && parts.figure.motion() === "wave") parts.figure.play("jump");
      parts.figure.update(seconds, { lean: [0, 0], look: [0, 0], spots: 0 });
      parts.figure.object.scale.setScalar(SPIDER_SIZE * spiderAt.scale);
      parts.figure.object.position.set(spiderAt.x, spiderAt.y, 0);
      // She looks at Seven: her face is at the bottom of her figure.
      const { player } = state;
      const toSeven = Math.atan2(player.y - spiderAt.y, player.x - spiderAt.x) + Math.PI / 2;
      // The figure sets its own turn in each frame: the view keeps the direction of her look.
      const turn = toSeven - look;
      look += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(seconds / LOOK_SECONDS, 1);
      parts.figure.object.rotation.z = look;
      parts.bang.mesh.visible = waiting;
      const bang = overHead(
        spiderAt,
        { x: Math.sin(look), y: -Math.cos(look) },
        BANG,
        spiderAt.scale,
      );
      parts.bang.mesh.position.set(bang.x, bang.y + Math.sin(time * 5) * 4, SIGN_Z);
      parts.bang.mesh.rotation.z = BANG.turn;
      parts.question.mesh.visible =
        waiting && time >= QUESTION_TIME.from && time < QUESTION_TIME.from + QUESTION_TIME.seconds;
      // Seven looks up at the heading 0; a larger heading turns him to the left.
      const question = overHead(
        player,
        { x: -Math.sin(player.heading), y: Math.cos(player.heading) },
        QUESTION,
        1,
      );
      parts.question.mesh.position.set(question.x, question.y, SIGN_Z);
      parts.question.mesh.rotation.z = QUESTION.turn;
    },
    reset() {
      object.visible = false;
      time = 0;
      look = 0;
    },
    dispose() {
      if (parts === null) return;
      parts.figure.dispose();
      parts.tree.dispose();
      for (const one of [parts.bang, parts.question]) free(one);
    },
  };
}
