import { CircleGeometry, Group, Mesh, MeshBasicMaterial, RingGeometry } from "three";
import { SEED_CRACKER } from "../content/enemies.ts";
import { leapMark } from "../sim/seedcracker.ts";
import type { GameState } from "../sim/state.ts";
import { LAYER } from "./stage.ts";

/**
 * The mark of the leap of the seed cracker on the floor: a dark shadow that grows while it aims and jumps, and a ring
 * in the hot pink of the enemy shots that closes on the place where it lands. The player sees where it lands and when,
 * as the ring of the bubble of a mortar beetle (`shells-view.ts`).
 */
export type LeapMarkView = {
  object: Group;
  update: (state: GameState) => void;
  dispose: () => void;
};

/** The color of all enemy shots (see `drops-view.ts`). */
const HOT_PINK = "#ff2e88";

export function createLeapMarkView(): LeapMarkView {
  const object = new Group();
  object.name = "leap-mark";
  object.position.z = LAYER.mark;
  const disc = new CircleGeometry(1, 48);
  const ringShape = new RingGeometry(0.9, 1, 64);
  const shade = new MeshBasicMaterial({ color: "#000000", transparent: true, depthWrite: false });
  const pink = new MeshBasicMaterial({ color: HOT_PINK, transparent: true, depthWrite: false });
  const shadow = new Mesh(disc, shade);
  const ring = new Mesh(ringShape, pink);
  ring.position.z = 1;
  object.add(shadow, ring);
  object.visible = false;

  return {
    object,
    update(state) {
      const boss = state.enemies.find((enemy) => enemy.kind === "seedcracker");
      const mark = boss === undefined ? null : leapMark(boss);
      object.visible = mark !== null;
      if (mark === null) return;
      const { markRadius } = SEED_CRACKER.leap;
      shadow.position.set(mark.x, mark.y, 0);
      shadow.scale.setScalar(markRadius * (0.3 + 0.7 * mark.part));
      shade.opacity = 0.15 + 0.35 * mark.part;
      ring.position.set(mark.x, mark.y, 1);
      ring.scale.setScalar(markRadius * (1.4 - 0.4 * mark.part));
      pink.opacity = 0.35 + 0.6 * mark.part;
    },
    dispose() {
      disc.dispose();
      ringShape.dispose();
      shade.dispose();
      pink.dispose();
    },
  };
}
