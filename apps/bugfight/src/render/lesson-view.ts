import { AdditiveBlending, Color, Group, Mesh, MeshBasicMaterial, PlaneGeometry } from "three";
import { flower } from "../models/flower.ts";
import type { GameState } from "../sim/state.ts";
import { createFigureView, type FigureView } from "./figure-view.ts";
import { createGlowTexture } from "./glow-texture.ts";

/**
 * The flowers of a lesson of the tutorial (`sim/lesson.ts`): each one a daisy with a warm glow behind it that pulses,
 * so that the player sees where Seven must fly. When Seven reaches a flower, it pops (the effects add its petals).
 */
export type LessonView = {
  object: Group;
  update: (state: GameState, seconds: number) => void;
  reset: () => void;
  dispose: () => void;
};

/** The glow is this large, and it pulses this much. It is soft: the flower in front of it must stay clear. */
const GLOW_SIZE = 80;
const GLOW_PULSE = 16;

/** The flowers lie under the figures of the enemies and of Seven. */
const DEPTH = -10;

/** The motion "pop" of the flower: then it is gone. */
const POP_SECONDS = 0.3;

type FlowerPicture = {
  figure: FigureView;
  glow: Mesh<PlaneGeometry, MeshBasicMaterial>;
  x: number;
  y: number;
};

export function createLessonView(): LessonView {
  const object = new Group();
  object.name = "lesson";
  object.position.z = DEPTH;
  const square = new PlaneGeometry(1, 1);
  const texture = createGlowTexture();
  // A warm light that glows a little: it lies behind the flower, so the flower stays clear.
  const light = new Color("#ffd75a").multiplyScalar(1.4);
  const shown = new Map<number, FlowerPicture>();
  let popping: { picture: FlowerPicture; seconds: number }[] = [];
  let time = 0;

  /** Moves the figure on. Its update sets its place back: the place comes after it. */
  const move = (picture: FlowerPicture, seconds: number) => {
    picture.figure.update(seconds, { lean: [0, 0], look: [0, 0], spots: 0 });
    picture.figure.object.position.set(picture.x, picture.y, 0);
  };

  const remove = (picture: FlowerPicture) => {
    object.remove(picture.figure.object, picture.glow);
    picture.figure.dispose();
    picture.glow.material.dispose();
  };

  const create = (x: number, y: number): FlowerPicture => {
    const figure = createFigureView(flower);
    const glow = new Mesh(
      square,
      new MeshBasicMaterial({
        map: texture,
        color: light,
        transparent: true,
        blending: AdditiveBlending,
        depthWrite: false,
      }),
    );
    glow.position.set(x, y, -20);
    object.add(glow, figure.object);
    return { figure, glow, x, y };
  };

  /** Removes all flowers: for a new game. */
  const clear = () => {
    for (const picture of shown.values()) remove(picture);
    shown.clear();
    for (const entry of popping) remove(entry.picture);
    popping = [];
  };

  return {
    object,
    update(state, seconds) {
      time += seconds;
      // The flowers show only in a game that runs: on the title and on the map, the game of the level waits at its
      // first tick.
      const flowers = state.tick > 0 ? (state.lesson?.flowers ?? []) : [];
      // A flower that is gone from the lesson pops.
      for (const [id, picture] of shown) {
        if (flowers.some((one) => one.id === id)) continue;
        shown.delete(id);
        picture.figure.play("pop");
        picture.glow.visible = false;
        popping.push({ picture, seconds: 0 });
      }
      for (const one of flowers) {
        const picture = shown.get(one.id) ?? create(one.x, one.y);
        shown.set(one.id, picture);
        move(picture, seconds);
        const size = GLOW_SIZE + Math.sin(time * 4 + one.id) * GLOW_PULSE;
        picture.glow.scale.set(size * 2, size * 2, 1);
      }
      popping = popping.filter((entry) => {
        entry.seconds += seconds;
        move(entry.picture, seconds);
        if (entry.seconds < POP_SECONDS) return true;
        remove(entry.picture);
        return false;
      });
    },
    reset: clear,
    dispose() {
      clear();
      square.dispose();
      texture.dispose();
    },
  };
}
