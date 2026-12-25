import { AdditiveBlending, Color, Group, Mesh, MeshBasicMaterial, PlaneGeometry } from "three";
import { bodyOf } from "../content/enemies.ts";
import { SEED_SHOOTER } from "../content/weapons.ts";
import type { GameState } from "../sim/state.ts";
import { between } from "./between.ts";
import { createFlameTexture } from "./flame-texture.ts";
import { createGlowTexture } from "./glow-texture.ts";
import { LAYER } from "./stage.ts";

/**
 * The fire of the chili stones on the burning enemies (`state.burns`): a warm glow under the enemy and tongues of flame
 * that flicker and lean to the top of the field. The fire gets smaller with each pulse. One that will end in a flare (the last step) grows again before it. The embers
 * that rise from it are particles (`effects.ts`).
 */
export type BurnsView = {
  object: Group;
  update: (state: GameState, alpha: number, seconds: number) => void;
  dispose: () => void;
};

/** The tongues of a fire: their place on the body (in radii), their size, their color and their beat. */
const TONGUES = [
  { x: 0, y: 0.2, size: 1.25, color: "outer", speed: 9, phase: 0 },
  { x: -0.45, y: 0, size: 0.95, color: "outer", speed: 11, phase: 1.7 },
  { x: 0.45, y: 0.05, size: 1, color: "outer", speed: 10, phase: 3.1 },
  { x: -0.15, y: 0.1, size: 0.8, color: "middle", speed: 13, phase: 0.6 },
  { x: 0.2, y: 0.15, size: 0.75, color: "middle", speed: 12, phase: 2.4 },
  { x: 0, y: 0, size: 0.5, color: "core", speed: 15, phase: 4.2 },
] as const;

/** The colors of the flames: over white, they glow (the bloom of `stage.ts`). */
const FLAME_COLORS = {
  outer: new Color("#ff3d12").multiplyScalar(1.4),
  middle: new Color("#ff7a14").multiplyScalar(1.4),
  core: new Color("#ffc24a").multiplyScalar(1.5),
};

/** The size of a fire: `least` at its end, `more` on top of it at its start. Before its flare, it has the size `flare`. */
const SIZE = { least: 0.9, more: 0.6, flare: 1.9 };

function sizeOf({ left, damage, last }: GameState["burns"][number]): number {
  if (left === 1 && last > damage) return SIZE.flare;
  return SIZE.least + (SIZE.more * left) / SEED_SHOOTER.chili.pulses;
}

type Fire = { group: Group; glow: Mesh; tongues: Mesh[] };

export function createBurnsView(): BurnsView {
  const object = new Group();
  object.name = "burns";
  // In front of the enemies, behind the shots.
  object.position.z = LAYER.shots - 30;
  const plane = new PlaneGeometry(1, 1);
  const flameTexture = createFlameTexture();
  const glowTexture = createGlowTexture();
  const material = (map: typeof flameTexture, color: Color, opacity: number) =>
    new MeshBasicMaterial({
      map,
      color,
      transparent: true,
      opacity,
      blending: AdditiveBlending,
      depthWrite: false,
    });
  const flames = {
    outer: material(flameTexture, FLAME_COLORS.outer, 0.75),
    middle: material(flameTexture, FLAME_COLORS.middle, 0.85),
    core: material(flameTexture, FLAME_COLORS.core, 0.9),
  };
  const warmth = material(glowTexture, new Color("#ff6a1a"), 0.55);
  /** One fire per burning enemy, by its id. */
  const fires = new Map<number, Fire>();
  let time = 0;

  const create = (): Fire => {
    const group = new Group();
    const glow = new Mesh(plane, warmth);
    group.add(glow);
    const tongues = TONGUES.map(({ color }) => {
      const tongue = new Mesh(plane, flames[color]);
      group.add(tongue);
      return tongue;
    });
    object.add(group);
    return { group, glow, tongues };
  };

  return {
    object,
    update(state, alpha, seconds) {
      time += seconds;
      const shown = new Set<number>();
      for (const burn of state.burns) {
        const enemy = state.enemies.find((candidate) => candidate.id === burn.id);
        if (enemy === undefined) continue;
        shown.add(enemy.id);
        let fire = fires.get(enemy.id);
        if (fire === undefined) {
          fire = create();
          fires.set(enemy.id, fire);
        }
        const at = between(enemy, alpha);
        const radius = bodyOf(enemy.kind).radius;
        const strength = sizeOf(burn);
        fire.group.position.set(at.x, at.y, 0);
        fire.glow.scale.setScalar(radius * 3.2 * strength * (1 + 0.08 * Math.sin(time * 17)));
        TONGUES.forEach((spec, index) => {
          const tongue = fire.tongues[index];
          if (tongue === undefined) return;
          const beat = Math.sin(time * spec.speed + spec.phase + enemy.id);
          const height = radius * 1.6 * spec.size * strength * (1 + 0.22 * beat);
          const width = radius * 0.8 * spec.size * strength * (1 - 0.1 * beat);
          // The foot of the tongue sits on the body, its tip leans to the top of the field and sways.
          tongue.position.set(
            radius * spec.x + Math.sin(time * 5 + spec.phase) * radius * 0.08,
            radius * spec.y + height * 0.4,
            index * 0.5,
          );
          tongue.rotation.z = 0.12 * Math.sin(time * 4 + spec.phase);
          tongue.scale.set(width, height, 1);
        });
      }
      for (const [id, fire] of fires) {
        if (shown.has(id)) continue;
        object.remove(fire.group);
        fires.delete(id);
      }
    },
    dispose() {
      for (const fire of fires.values()) object.remove(fire.group);
      fires.clear();
      plane.dispose();
      flameTexture.dispose();
      glowTexture.dispose();
      warmth.dispose();
      for (const flame of Object.values(flames)) flame.dispose();
    },
  };
}
