import { Group, Mesh, MeshBasicMaterial, PlaneGeometry } from "three";
import { CHAMPAGNE_CORK } from "../content/weapons.ts";
import { ease } from "../models/pose.ts";
import { FOAM_TICKS } from "../sim/cork-foam.ts";
import { TICKS_PER_SECOND } from "../sim/field.ts";
import type { GameState } from "../sim/state.ts";
import { createPuffTexture, FOAM_COLORS } from "./puff-painter.ts";
import { LAYER } from "./stage.ts";

/**
 * The clouds of foam that the champagne cork leaves at its bounces (its last step, `sim/cork-foam.ts`): thick painted foam
 * with bubbles. The ground shows through it, and it lies under the enemies: thus it hides none of them. A cloud swells up with a spring,
 * breathes, and sinks together at its end.
 */
export type CorkFoamView = {
  object: Group;
  update: (state: GameState, alpha: number) => void;
  dispose: () => void;
};

const GROW_SECONDS = 0.22;
const FADE_SECONDS = 0.5;
/** The enemies in the foam must stay easy to see (the user, 2026-12-22). */
const OPACITY = 0.28;
/** The foam is a little larger than its circle in the sim: the soft lumps at its edge do not count. */
const LOOK_SIZE = 1.12;
/** The seeds of the painted clouds: neighbors do not look the same. */
const SEEDS = [29, 47, 83] as const;

type Picture = { mesh: Mesh; material: MeshBasicMaterial };

export function createCorkFoamView(): CorkFoamView {
  const object = new Group();
  object.name = "cork-foam";
  object.position.z = LAYER.gas + 20;
  const plane = new PlaneGeometry(2, 2);
  const textures = SEEDS.map((seed) => createPuffTexture(seed, FOAM_COLORS, 95));
  const pictures: Picture[] = [];
  const create = (): Picture => {
    const material = new MeshBasicMaterial({
      map: textures[pictures.length % textures.length] ?? null,
      transparent: true,
      depthWrite: false,
    });
    const mesh = new Mesh(plane, material);
    object.add(mesh);
    return { mesh, material };
  };
  return {
    object,
    update({ corkFoams }, alpha) {
      while (pictures.length < corkFoams.length) pictures.push(create());
      pictures.forEach(({ mesh, material }, index) => {
        const one = corkFoams[index];
        mesh.visible = one !== undefined;
        if (one === undefined) return;
        const age = (one.age + alpha) / TICKS_PER_SECOND;
        const left = (FOAM_TICKS - one.age - alpha) / TICKS_PER_SECOND;
        const grown = ease(Math.min(age / GROW_SECONDS, 1));
        const spring = 0.14 * Math.exp(-age * 7) * Math.sin(age * 26);
        const fade = Math.min(Math.max(left / FADE_SECONDS, 0), 1);
        const breath = 0.025 * Math.sin(age * 5 + one.x);
        const radius = CHAMPAGNE_CORK.trail.radius * one.size * LOOK_SIZE;
        const size = radius * (0.25 + 0.75 * grown) * (0.75 + 0.25 * fade);
        mesh.position.set(one.x, one.y, index * 0.02);
        mesh.scale.set(size * (1 + spring + breath), size * (1 - spring + breath), 1);
        material.opacity = OPACITY * Math.min(fade * 1.6, 1);
      });
    },
    dispose() {
      plane.dispose();
      for (const texture of textures) texture.dispose();
      for (const { material } of pictures) material.dispose();
    },
  };
}
