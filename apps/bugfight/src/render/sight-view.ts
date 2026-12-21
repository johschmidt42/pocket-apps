import { AdditiveBlending, Color, Group, Mesh, MeshBasicMaterial, PlaneGeometry } from "three";
import { bodyOf } from "../content/enemies.ts";
import { SEED_SHOOTER } from "../content/weapons.ts";
import { TICKS_PER_SECOND } from "../sim/field.ts";
import { SLIP_SECONDS } from "../sim/sight.ts";
import type { GameState } from "../sim/state.ts";
import { between } from "./between.ts";
import { canvasOf, textureOf } from "./canvas-of.ts";
import { createGlowTexture } from "./glow-texture.ts";
import { LAYER } from "./stage.ts";

/**
 * PROTOTYPE (`?sight`, branch proto/bugfight-sight): the marks of the sight ("Kimme") on the enemies, in three looks
 * to compare (`?sight=glow`, `?sight=marks`, `?sight=sparks`; the user did not like the ring of the first try):
 * - glow: a warm light behind the marked enemy. It gets larger and hotter with each mark, and beats at the most.
 * - marks: small notches of brass in a row over the enemy, one for each two marks. The last ones glow red.
 * - sparks: no lasting sign. Each new mark gives a short flash on the enemy, larger and hotter with each mark.
 * In each look, an enemy that slips out of the sight gives a short gray puff.
 */
export type SightView = {
  object: Group;
  update: (state: GameState, alpha: number, seconds: number) => void;
  dispose: () => void;
};

const LOOKS = ["glow", "marks", "sparks"] as const;
type SightLook = (typeof LOOKS)[number];

/** PROTOTYPE: the look from the address. */
function lookOfAddress(): SightLook {
  const asked = new URLSearchParams(window.location.search).get("sight");
  return LOOKS.find((look) => look === asked) ?? "glow";
}

const PALE = new Color("#ffd27a");
const HOT = new Color("#ff3a12").multiplyScalar(1.5);
const SLIP = new Color("#9aa3b2");
const BRASS = new Color("#f0c050");
/** The marks fade in this last time. */
const FADE_SECONDS = 0.25;
/** The gray puff of a slip shows for this time. */
const SLIP_SHOW = 0.3;
/** A flash of the look "sparks" shows for this time. */
const FLASH_SECONDS = 0.16;
/** One notch of the look "marks" for this many marks. */
const MARKS_PER_NOTCH = 2;

/** A notch: a small chevron that points down to the enemy. White: the material tints it. */
function paintNotch(): HTMLCanvasElement {
  return canvasOf(20, 14, 6, (context) => {
    context.strokeStyle = "#ffffff";
    context.lineWidth = 3.4;
    context.beginPath();
    context.moveTo(-7, -4);
    context.lineTo(0, 3.5);
    context.lineTo(7, -4);
    context.stroke();
  });
}

type Sprite = { mesh: Mesh; material: MeshBasicMaterial };
type Flash = { x: number; y: number; size: number; part: number; seconds: number };

export function createSightView(): SightView {
  const look = lookOfAddress();
  const object = new Group();
  object.name = "sight";
  const plane = new PlaneGeometry(1, 1);
  const glow = createGlowTexture();
  const notch = textureOf(paintNotch());
  const sprites: Sprite[] = [];
  /** The marks of each enemy in the picture before: a new mark gives a flash (look "sparks"). */
  let marksBefore = new Map<number, number>();
  let flashes: Flash[] = [];
  let time = 0;
  let used = 0;

  /** The next free sprite, with this picture, at this height (z) of the field. */
  const sprite = (map: typeof glow, z: number): Sprite => {
    let next = sprites[used];
    if (next === undefined) {
      const material = new MeshBasicMaterial({
        map,
        transparent: true,
        blending: AdditiveBlending,
        depthWrite: false,
      });
      next = { mesh: new Mesh(plane, material), material };
      sprites.push(next);
      object.add(next.mesh);
    }
    used += 1;
    next.material.map = map;
    next.mesh.visible = true;
    next.mesh.position.z = z;
    next.mesh.rotation.z = 0;
    return next;
  };

  return {
    object,
    update(state, alpha, seconds) {
      time += seconds;
      used = 0;
      const marksNow = new Map<number, number>();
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
          const { mesh, material } = sprite(glow, LAYER.shots - 20);
          mesh.position.set(at.x, at.y, mesh.position.z);
          mesh.scale.setScalar(radius * (2 + 2.5 * part));
          material.color.copy(SLIP);
          material.opacity = 0.9 * (1 - part);
          continue;
        }
        marksNow.set(sighted.id, sighted.hits);
        const part = sighted.hits / SEED_SHOOTER.sight.most;
        const full = sighted.hits >= SEED_SHOOTER.sight.most;
        const fade = Math.min(left / FADE_SECONDS, 1);
        switch (look) {
          case "glow": {
            // Behind the enemy: the body of the enemy covers the middle of the light.
            const beat = full ? 1 + 0.12 * Math.sin(time * 16) : 1;
            const { mesh, material } = sprite(glow, -50);
            mesh.position.set(at.x, at.y, mesh.position.z);
            mesh.scale.setScalar(radius * (2.4 + 2.2 * part) * beat);
            material.color.copy(PALE).lerp(HOT, part);
            material.opacity = (0.45 + 0.55 * part) * fade;
            break;
          }
          case "marks": {
            const notches = Math.ceil(sighted.hits / MARKS_PER_NOTCH);
            const most = SEED_SHOOTER.sight.most / MARKS_PER_NOTCH;
            for (let index = 0; index < notches; index++) {
              const { mesh, material } = sprite(notch, LAYER.shots - 20);
              const width = radius * 0.9;
              mesh.position.set(
                at.x + (index - (notches - 1) / 2) * width * 0.75,
                at.y + radius * 1.45 + (full ? Math.sin(time * 14) * 1.5 : 0),
                mesh.position.z,
              );
              mesh.scale.set(width, width * 0.7, 1);
              material.color.copy(BRASS).lerp(HOT, Math.max(index + 1 - (most - 2), 0) / 2);
              material.opacity = 0.95 * fade;
            }
            break;
          }
          case "sparks":
            if (sighted.hits > (marksBefore.get(sighted.id) ?? 0)) {
              flashes.push({ x: at.x, y: at.y, size: radius, part, seconds: 0 });
            }
            break;
        }
      }
      marksBefore = marksNow;
      for (const flash of flashes) flash.seconds += seconds;
      flashes = flashes.filter((flash) => flash.seconds < FLASH_SECONDS).slice(-24);
      for (const flash of flashes) {
        const age = flash.seconds / FLASH_SECONDS;
        const { mesh, material } = sprite(glow, LAYER.shots - 20);
        mesh.position.set(flash.x, flash.y, mesh.position.z);
        mesh.scale.setScalar(flash.size * (1.6 + 3 * flash.part) * (0.6 + 0.4 * age));
        material.color.copy(PALE).lerp(HOT, flash.part);
        material.opacity = (0.6 + 0.4 * flash.part) * (1 - age);
      }
      for (const unused of sprites.slice(used)) unused.mesh.visible = false;
    },
    dispose() {
      plane.dispose();
      glow.dispose();
      notch.dispose();
      for (const { material } of sprites) material.dispose();
    },
  };
}
