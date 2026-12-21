import { AdditiveBlending, Color, Group, Mesh, MeshBasicMaterial, PlaneGeometry } from "three";
import { bodyOf } from "../content/enemies.ts";
import { SEED_SHOOTER } from "../content/weapons.ts";
import { TICKS_PER_SECOND } from "../sim/field.ts";
import { SLIP_SECONDS } from "../sim/sight.ts";
import type { GameState } from "../sim/state.ts";
import { between } from "./between.ts";
import { canvasOf, textureOf } from "./canvas-of.ts";
import { LAYER } from "./stage.ts";

/**
 * PROTOTYPE (`?sight`, branch proto/bugfight-sight): the marks of the sight ("Kimme") on the enemies. A ring with four
 * notches lies around each marked enemy. With each hit, the ring gets tighter and warmer: from a pale gold, wide ring to
 * a tight, red-hot ring. At the most marks, it beats. An enemy that slips out of the sight shows a gray ring that slides
 * off: it grows, turns and fades.
 */
export type SightView = {
  object: Group;
  update: (state: GameState, alpha: number, seconds: number) => void;
  dispose: () => void;
};

/** The ring in radii of the enemy (its diameter): wide at the first mark, tight at the most marks. */
const WIDE = 4.4;
const TIGHT = 3;
const PALE = new Color("#ffe9a8");
const HOT = new Color("#ff4a1f").multiplyScalar(1.6);
const SLIP = new Color("#aab3c2");
/** The marks fade in this last time. */
const FADE_SECONDS = 0.3;
/** The gray ring of a slip shows for this time. */
const SLIP_SHOW = 0.35;

/**
 * The ring: a circle with four notches that point to the middle, as in a sight, and one bright dot for each mark (`pips`),
 * clockwise from the top. White: the material tints it.
 */
function paintRing(pips: number): HTMLCanvasElement {
  return canvasOf(100, 100, 2.56, (context) => {
    context.strokeStyle = "#ffffff";
    context.fillStyle = "#ffffff";
    context.lineWidth = 4.5;
    // Four arcs with gaps between them, at the notches.
    for (let quarter = 0; quarter < 4; quarter++) {
      const middle = (quarter * Math.PI) / 2 + Math.PI / 4;
      context.beginPath();
      context.arc(0, 0, 40, middle + 0.2, middle + Math.PI / 2 - 0.2);
      context.stroke();
    }
    context.lineWidth = 6;
    for (let quarter = 0; quarter < 4; quarter++) {
      const angle = (quarter * Math.PI) / 2 + Math.PI / 4;
      const [x, y] = [Math.cos(angle), Math.sin(angle)];
      context.beginPath();
      context.moveTo(x * 46, y * 46);
      context.lineTo(x * 29, y * 29);
      context.stroke();
    }
    for (let pip = 0; pip < pips; pip++) {
      const angle = -Math.PI / 2 + ((pip + 0.5) / SEED_SHOOTER.sight.most) * Math.PI * 2;
      context.beginPath();
      context.arc(Math.cos(angle) * 47, Math.sin(angle) * 47, 3.6, 0, Math.PI * 2);
      context.fill();
    }
  });
}

type Ring = { mesh: Mesh; material: MeshBasicMaterial };

export function createSightView(): SightView {
  const object = new Group();
  object.name = "sight";
  // In front of the enemies and of their fire, behind the shots.
  object.position.z = LAYER.shots - 20;
  const plane = new PlaneGeometry(1, 1);
  /** One picture for each number of marks, from 0 to the most. */
  const textures = Array.from({ length: SEED_SHOOTER.sight.most + 1 }, (_, pips) =>
    textureOf(paintRing(pips)),
  );
  const rings: Ring[] = [];
  let time = 0;

  const ringAt = (index: number): Ring => {
    const old = rings[index];
    if (old !== undefined) return old;
    const material = new MeshBasicMaterial({
      map: textures[0] ?? null,
      transparent: true,
      blending: AdditiveBlending,
      depthWrite: false,
    });
    const ring = { mesh: new Mesh(plane, material), material };
    rings.push(ring);
    object.add(ring.mesh);
    return ring;
  };

  return {
    object,
    update(state, alpha, seconds) {
      time += seconds;
      let used = 0;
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
          const { mesh, material } = ringAt(used);
          used += 1;
          mesh.visible = true;
          mesh.position.set(at.x, at.y, 0);
          mesh.rotation.z = part * 1.6;
          mesh.scale.setScalar(radius * (2.6 + 1.6 * part));
          material.map = textures[0] ?? null;
          material.color.copy(SLIP);
          material.opacity = 0.8 * (1 - part);
          continue;
        }
        const part = sighted.hits / SEED_SHOOTER.sight.most;
        const full = sighted.hits >= SEED_SHOOTER.sight.most;
        const beat = full ? 1 + 0.07 * Math.sin(time * 14) : 1;
        const { mesh, material } = ringAt(used);
        used += 1;
        mesh.visible = true;
        mesh.position.set(at.x, at.y, 0);
        // The ring stands still: its dots count the marks from the top.
        mesh.rotation.z = 0;
        mesh.scale.setScalar(radius * (WIDE + (TIGHT - WIDE) * part) * beat);
        material.map = textures[sighted.hits] ?? null;
        material.color.copy(PALE).lerp(HOT, part);
        material.opacity = (0.55 + 0.45 * part) * Math.min(left / FADE_SECONDS, 1);
      }
      for (const ring of rings.slice(used)) ring.mesh.visible = false;
    },
    dispose() {
      plane.dispose();
      for (const texture of textures) texture.dispose();
      for (const { material } of rings) material.dispose();
    },
  };
}
