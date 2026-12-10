import { Group, Mesh, MeshBasicMaterial, SphereGeometry } from "three";
import type { Seed } from "../sim/state.ts";
import { outlineMaterial } from "./outline.ts";
import { LAYER } from "./stage.ts";
import { between } from "./between.ts";

/** The pictures of the cherry stones that Seven shoots. */
export type SeedsView = {
  object: Group;
  update: (seeds: Seed[], alpha: number) => void;
  dispose: () => void;
};

export function createSeedsView(): SeedsView {
  const object = new Group();
  object.name = "seeds";
  object.position.z = LAYER.shots;

  const ball = new SphereGeometry(1, 14, 10);
  const stone = new MeshBasicMaterial({ color: "#f3d39a" });
  // A piercing stone is a red-brown cherry stone with a point: the player sees that it goes through.
  const piercer = new MeshBasicMaterial({ color: "#d9784a" });
  // A chili stone glows red, a resin stone is golden: the player sees what his stones do.
  const chili = new MeshBasicMaterial({ color: "#ff4a26" });
  const resin = new MeshBasicMaterial({ color: "#f0b040" });
  const materialOf: Record<Seed["kind"], MeshBasicMaterial> = {
    stone,
    piercer,
    splitter: stone,
    splinter: stone,
    chili,
    resin,
  };
  /** One picture per stone: its body changes its color with the kind of the stone. */
  const pictures: { group: Group; body: Mesh }[] = [];

  const create = (): { group: Group; body: Mesh } => {
    const group = new Group();
    const body = new Mesh(ball, stone);
    group.add(body, new Mesh(ball, outlineMaterial()));
    object.add(group);
    return { group, body };
  };

  return {
    object,
    update(seeds, alpha) {
      while (pictures.length < seeds.length) pictures.push(create());
      pictures.forEach(({ group, body }, index) => {
        const seed = seeds[index];
        group.visible = seed !== undefined;
        if (seed === undefined) return;
        const at = between(seed, alpha);
        group.position.set(at.x, at.y, 0);
        // A stone is longer than it is wide, in the direction of its flight. A piercing stone is longer still.
        const length = seed.kind === "piercer" ? 2 : 1.5;
        group.scale.set(seed.radius * 0.8, seed.radius * length, seed.radius * 0.8);
        group.rotation.z = -Math.atan2(seed.speedX, seed.speedY);
        body.material = materialOf[seed.kind];
      });
    },
    dispose() {
      ball.dispose();
      stone.dispose();
      piercer.dispose();
      chili.dispose();
      resin.dispose();
    },
  };
}
