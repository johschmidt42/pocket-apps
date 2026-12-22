import { AdditiveBlending, Color, Group, Mesh, MeshBasicMaterial, PlaneGeometry } from "three";
import { bodyOf } from "../content/enemies.ts";
import { SEED_SHOOTER } from "../content/weapons.ts";
import { TICKS_PER_SECOND } from "../sim/field.ts";
import { SLIP_SECONDS } from "../sim/sight.ts";
import type { GameState } from "../sim/state.ts";
import { between } from "./between.ts";
import { createGlowTexture } from "./glow-texture.ts";
import { LAYER } from "./stage.ts";

/**
 * PROTOTYPE (`?sight`): the marks of the sight ("Kimme") on the enemies: a warm light behind the marked enemy. It gets
 * larger and hotter with each mark, and beats at the most. An enemy that slips out of the sight gives a short gray puff.
 * (The user chose the glow on 2026-12-22, out of four looks: a ring, notches over the enemy, and flashes were the others.)
 */
export type SightView = {
  object: Group;
  update: (state: GameState, alpha: number, seconds: number) => void;
  dispose: () => void;
};

const PALE = new Color("#ffd27a");
const HOT = new Color("#ff3a12").multiplyScalar(1.5);
const SLIP = new Color("#9aa3b2");
/** The marks fade in this last time. */
const FADE_SECONDS = 0.25;
/** The gray puff of a slip shows for this time. */
const SLIP_SHOW = 0.3;

type Sprite = { mesh: Mesh; material: MeshBasicMaterial };

export function createSightView(): SightView {
  const object = new Group();
  object.name = "sight";
  const plane = new PlaneGeometry(1, 1);
  const glow = createGlowTexture();
  const sprites: Sprite[] = [];
  let time = 0;
  let used = 0;

  /** The next free light, at this height (z) of the field. */
  const sprite = (z: number): Sprite => {
    let next = sprites[used];
    if (next === undefined) {
      const material = new MeshBasicMaterial({
        map: glow,
        transparent: true,
        blending: AdditiveBlending,
        depthWrite: false,
      });
      next = { mesh: new Mesh(plane, material), material };
      sprites.push(next);
      object.add(next.mesh);
    }
    used += 1;
    next.mesh.visible = true;
    next.mesh.position.z = z;
    return next;
  };

  return {
    object,
    update(state, alpha, seconds) {
      time += seconds;
      used = 0;
      for (const sighted of state.sighted) {
        const enemy = state.enemies.find((candidate) => candidate.id === sighted.id);
        if (enemy === undefined) continue;
        const radius = bodyOf(enemy.kind).radius;
        const at = between(enemy, alpha);
        const left = sighted.ticks / TICKS_PER_SECOND;
        if (sighted.slips) {
          const age = SLIP_SECONDS - left;
          if (age > SLIP_SHOW) continue;
          const part = age / SLIP_SHOW;
          const { mesh, material } = sprite(LAYER.shots - 20);
          mesh.position.set(at.x, at.y, mesh.position.z);
          mesh.scale.setScalar(radius * (2 + 2.5 * part));
          material.color.copy(SLIP);
          material.opacity = 0.9 * (1 - part);
          continue;
        }
        const part = sighted.hits / SEED_SHOOTER.sight.most;
        const full = sighted.hits >= SEED_SHOOTER.sight.most;
        const fade = Math.min(left / FADE_SECONDS, 1);
        // Behind the enemy: the body of the enemy covers the middle of the light.
        const beat = full ? 1 + 0.12 * Math.sin(time * 16) : 1;
        const { mesh, material } = sprite(-50);
        mesh.position.set(at.x, at.y, mesh.position.z);
        mesh.scale.setScalar(radius * (2.4 + 2.2 * part) * beat);
        material.color.copy(PALE).lerp(HOT, part);
        material.opacity = (0.45 + 0.55 * part) * fade;
      }
      for (const unused of sprites.slice(used)) unused.mesh.visible = false;
    },
    dispose() {
      plane.dispose();
      glow.dispose();
      for (const { material } of sprites) material.dispose();
    },
  };
}
