import {
  AdditiveBlending,
  CircleGeometry,
  Color,
  DynamicDrawUsage,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  Quaternion,
  Vector3,
} from "three";
import { TOUCH_ME_NOT } from "../content/weapons.ts";
import type { SimEvent } from "../sim/events.ts";
import { TICKS_PER_SECOND } from "../sim/field.ts";
import { openTicksOf, STAY_TICKS, WARN_TICKS } from "../sim/pods.ts";
import type { GameState, Pod } from "../sim/state.ts";
import { createGlowTexture } from "./glow-texture.ts";
import { paintPod, paintSeed, paintShell, POD_SIDE } from "./pod-painter.ts";
import { LAYER } from "./stage.ts";

/**
 * The ripe pods of the touch-me-not in the field (`sim/pods.ts`), and their bursts:
 * - A pod hangs at its place with a soft light blue light under it (it helps Seven), and it sways a little. In its last
 *   0.9 second, it trembles and swells. A pod that the seeds of another one touched swells too.
 * - At its burst, the curled shells jump off, and a ring of seeds flies out to the edge of the circle that it hurts.
 */
export type PodsView = {
  object: Group;
  update: (state: GameState, events: SimEvent[], alpha: number, seconds: number) => void;
  /** Forgets the bursts: a new game starts. */
  reset: () => void;
  dispose: () => void;
};

/** The size of a pod in the field: a factor of its picture. */
const POD_SIZE = 1.02;
/** A pod sways this far (in radians), this many times per second. */
const SWAY = { turn: 0.16, perSecond: 0.55 };
/** The seeds of a burst fly to the edge of the circle in this time. Then they fade. */
const FLY_SECONDS = 0.2;
const BURST_SECONDS = 0.42;
/** The number of seeds and of shells of one burst. */
const SEEDS = 18;
const SHELLS = 5;
/** The most seeds and shells at one time: all pods of three throws at once. */
const MOST_BURSTS = 15;

type Picture = { group: Group; pod: Mesh; halo: Mesh; shadow: Mesh };
type Burst = { x: number; y: number; radius: number; seconds: number; turn: number };

/** How much a pod swells, from 0 to 1: at the end of its time. */
export function tensionOf(pod: Pick<Pod, "age" | "regrown">): number {
  const left = openTicksOf(pod) + STAY_TICKS - pod.age;
  return Math.min(Math.max(1 - left / WARN_TICKS, 0), 1);
}

export function createPodsView(): PodsView {
  const object = new Group();
  object.name = "pods";
  object.position.z = LAYER.shots - 20;
  const plane = new PlaneGeometry(1, 1);
  const disc = new CircleGeometry(1, 24);
  const textures = [paintPod(), paintShell(), paintSeed(), createGlowTexture()] as const;
  const [podTexture, shellTexture, seedTexture, glowTexture] = textures;
  const clear = { transparent: true, depthWrite: false } as const;
  const podMaterial = new MeshBasicMaterial({ map: podTexture, ...clear });
  const haloMaterial = new MeshBasicMaterial({
    map: glowTexture,
    color: new Color("#8fdcff"),
    blending: AdditiveBlending,
    opacity: 0.5,
    ...clear,
  });
  const shadowMaterial = new MeshBasicMaterial({ color: "#000000", opacity: 0.22, ...clear });
  const seedMaterial = new MeshBasicMaterial({ map: seedTexture, ...clear });
  const shellMaterial = new MeshBasicMaterial({ map: shellTexture, ...clear });
  const instanced = (material: MeshBasicMaterial, count: number, name: string) => {
    const mesh = new InstancedMesh(plane, material, count);
    mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    mesh.name = name;
    mesh.frustumCulled = false;
    mesh.count = 0;
    object.add(mesh);
    return mesh;
  };
  const seeds = instanced(seedMaterial, SEEDS * MOST_BURSTS, "pod-seeds");
  const shells = instanced(shellMaterial, SHELLS * MOST_BURSTS, "pod-shells");
  const pictures: Picture[] = [];
  let bursts: Burst[] = [];
  let time = 0;

  const create = (): Picture => {
    const group = new Group();
    const shadow = new Mesh(disc, shadowMaterial);
    shadow.position.set(9, -15, -2);
    shadow.scale.set(13, 17, 1);
    const halo = new Mesh(plane, haloMaterial);
    halo.position.z = -1;
    const pod = new Mesh(plane, podMaterial);
    group.add(shadow, halo, pod);
    object.add(group);
    return { group, pod, halo, shadow };
  };

  const matrix = new Matrix4();
  const axis = new Vector3(0, 0, 1);
  const turned = new Quaternion();
  const place = new Vector3();
  const size = new Vector3();
  const put = (mesh: InstancedMesh, at: { x: number; y: number; turn: number; width: number }) => {
    if (mesh.count >= mesh.instanceMatrix.count) return;
    turned.setFromAxisAngle(axis, at.turn);
    matrix.compose(place.set(at.x, at.y, 2), turned, size.set(at.width, at.width, 1));
    mesh.setMatrixAt(mesh.count, matrix);
    mesh.count += 1;
  };

  return {
    object,
    update(state, events, alpha, seconds) {
      time += seconds;
      while (pictures.length < state.pods.length) pictures.push(create());
      pictures.forEach(({ group, pod, halo, shadow }, index) => {
        const one = state.pods[index];
        group.visible = one !== undefined;
        if (one === undefined) return;
        const age = one.age + alpha;
        const open = Math.min(age / openTicksOf(one), 1);
        const tension = tensionOf(one);
        // Each pod has its own beat: they do not sway together.
        const own = one.toX * 0.037 + one.toY * 0.011;
        const beat = (age / TICKS_PER_SECOND) * SWAY.perSecond * 2 * Math.PI + own;
        const tremble = tension * 2.2 * Math.sin(time * 78 + own);
        group.position.set(one.x + Math.sin(beat * 0.7) * 2 * open + tremble, one.y, 0);
        // A thrown pod turns on its way. One that grows again starts as a tiny bud.
        const bud = one.regrown === true;
        pod.rotation.z = Math.sin(beat) * SWAY.turn + (1 - open) * (bud ? 0.8 : 5);
        const least = bud ? 0.05 : 0.35;
        const swell = least + (1 - least) * open + 0.16 * tension;
        pod.scale.set(
          POD_SIDE * POD_SIZE * swell * (1 + 0.12 * tension),
          POD_SIDE * POD_SIZE * swell,
          1,
        );
        halo.scale.setScalar(
          TOUCH_ME_NOT.touchRadius *
            (5 + 0.4 * Math.sin(beat * 1.6) + 2 * tension) *
            (bud ? 0.2 + 0.8 * open : 1),
        );
        shadow.visible = open >= 1;
      });

      for (const event of events) {
        if (event.type !== "pod-burst") continue;
        bursts.push({
          x: event.x,
          y: event.y,
          radius: TOUCH_ME_NOT.blastRadius * event.size,
          seconds: 0,
          turn: event.x * 0.13 + event.y * 0.07,
        });
      }
      seeds.count = 0;
      shells.count = 0;
      for (const burst of bursts) {
        burst.seconds += seconds;
        const out = Math.min(burst.seconds / FLY_SECONDS, 1);
        const way = 1 - (1 - out) ** 2;
        const fade = Math.min(Math.max((BURST_SECONDS - burst.seconds) / 0.18, 0), 1);
        for (let index = 0; index < SEEDS; index++) {
          const angle = burst.turn + ((index + 0.3 * Math.sin(index * 7.1)) / SEEDS) * 2 * Math.PI;
          // Not a perfect circle: each seed flies a little other way.
          const reach = burst.radius * way * (0.93 + 0.07 * Math.sin(index * 4.7 + burst.turn));
          put(seeds, {
            x: burst.x + Math.cos(angle) * reach,
            y: burst.y + Math.sin(angle) * reach,
            turn: angle - Math.PI / 2,
            width: 17 * fade,
          });
        }
        for (let index = 0; index < SHELLS; index++) {
          const angle = burst.turn * 1.7 + (index / SHELLS) * 2 * Math.PI;
          const reach = 12 + 46 * way;
          put(shells, {
            x: burst.x + Math.cos(angle) * reach,
            y: burst.y + Math.sin(angle) * reach - 60 * burst.seconds ** 2,
            turn: angle + burst.seconds * 13,
            width: 30 * fade,
          });
        }
      }
      seeds.instanceMatrix.needsUpdate = true;
      shells.instanceMatrix.needsUpdate = true;
      bursts = bursts.filter((burst) => burst.seconds < BURST_SECONDS);
    },
    reset() {
      bursts = [];
    },
    dispose() {
      plane.dispose();
      disc.dispose();
      seeds.dispose();
      shells.dispose();
      for (const texture of textures) texture.dispose();
      for (const material of [
        podMaterial,
        haloMaterial,
        shadowMaterial,
        seedMaterial,
        shellMaterial,
      ]) {
        material.dispose();
      }
    },
  };
}
