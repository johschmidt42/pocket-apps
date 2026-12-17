import {
  AdditiveBlending,
  BufferGeometry,
  Float32BufferAttribute,
  Color,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  CircleGeometry,
  InstancedMesh,
  Matrix4,
  PlaneGeometry,
  RingGeometry,
} from "three";
import { TALISMAN } from "../content/talismans.ts";
import { PLAYER } from "../content/tuning.ts";
import { ticksOf } from "../sim/enemy-helpers.ts";
import type { SimEvent } from "../sim/events.ts";
import { TICKS_PER_SECOND } from "../sim/field.ts";
import { placeOfMaple } from "../sim/maple.ts";
import { speedIn } from "../sim/pearl-ring.ts";
import type { GameState } from "../sim/state.ts";
import { createFlameTexture } from "./flame-texture.ts";
import { LAYER, ONE_PASS } from "./stage.ts";
import { paintAirbell, paintMapleSeed } from "./talisman-painter.ts";

/**
 * The talismans that work around Seven in the fight:
 * - The maple seed: a winged seed that spins and flies in circles around him, with a light blue streak behind it: it
 *   helps. After a strike, it spins away and gets small. It comes back with a small swing.
 * - The nettle: after a hit on Seven, a loose wreath of green needles flies out from him, to the edge of
 *   the circle in which the enemy shots vanish.
 * - The diving bell: after a hit, a silver bubble in threads of silk wraps him. It trembles before it bursts, and waves
 *   of air run out to the edge of the circle in which the enemy shots vanish.
 * - The river pearl: each enemy shot in its still water around him is slower (`sim/pearl-ring.ts`). It gets a thin shell of
 *   water that wobbles. No circle shows: a ring around him was in the way (the user, 2026-12-15).
 */
export type TalismansView = {
  object: Group;
  update: (state: GameState, events: SimEvent[], seconds: number) => void;
  /** Forgets the ring: a new game starts. */
  reset: () => void;
  dispose: () => void;
};

/** The length of the seed in field units, its turns per second, and the length of its streak along the circle. */
const SEED = { length: 46, turns: 3.2, streak: [17, 66] } as const;
/** The middle of the streak is this far behind the seed, in radians of the circle. */
const STREAK_BEHIND = 0.48;
/** The seed needs this time to spin away after a strike, and this time to come back, in seconds. */
const AWAY_SECONDS = 0.35;
const BACK_SECONDS = 0.3;
/** The wreath of the nettle flies out in this time. It has this many needles. */
const RING_SECONDS = 0.42;
const NEEDLES = 46;

/** The bubble of the diving bell: its radius, its time to grow, and the time before its end in which it trembles. */
const BELL = { radius: 64, grow: 0.25, warn: 0.6 } as const;
/**
 * The shell of water around a slow shot: its size in radii of the shot, the opacity of its face and of its edge, how
 * much it wobbles, and the most shells at one time.
 */
const SHELL = { size: 2.3, face: 0.16, edge: 0.75, wobble: 0.08, most: 256 } as const;

/** The ring of air of its burst runs out in this time. */
const PUSH_SECONDS = 0.32;

const REST_TICKS = ticksOf(TALISMAN.maple.restSeconds);
const BELL_TICKS = ticksOf(PLAYER.safeSeconds * TALISMAN.airbell.safe);

/** How the seed shows with these ticks of rest: how far it is out of its circle (in orbits) and how large (0: gone). */
export function swingOf(restTicks: number): { out: number; size: number } {
  const away = (REST_TICKS - restTicks) / TICKS_PER_SECOND / AWAY_SECONDS;
  if (restTicks > 0 && away < 1) return { out: 1 + away * 1.1, size: 1 - away };
  const back = restTicks / TICKS_PER_SECOND / BACK_SECONDS;
  return back < 1 ? { out: 1 + back * 0.5, size: 1 - back } : { out: 1, size: 0 };
}

/**
 * The needles of the nettle in one circle with the radius 1, each one a thin spike with its tip outward. No two
 * neighbors are the same: they differ in their length, their distance and their direction. `half` is the half of their
 * width, `more` makes them longer at both ends (for the dark edge behind them).
 */
function needlesOf(half: number, more: number): BufferGeometry {
  const points: number[] = [];
  for (let index = 0; index < NEEDLES; index++) {
    const wild = (salt: number) => (Math.sin(index * 12.9 + salt * 78.2) * 43758.5) % 1;
    const angle = ((index + wild(1) * 0.35) / NEEDLES) * 2 * Math.PI;
    const lean = angle + wild(2) * 0.35;
    const length = 0.1 + Math.abs(wild(3)) * 0.1 + more * 2;
    const from = 0.84 + wild(4) * 0.06 - more;
    const x = Math.cos(angle) * from;
    const y = Math.sin(angle) * from;
    const [alongX, alongY] = [Math.cos(lean), Math.sin(lean)];
    points.push(x - alongY * -half, y + alongX * -half, 0);
    points.push(x + alongX * length, y + alongY * length, 0);
    points.push(x - alongY * half, y + alongX * half, 0);
  }
  return new BufferGeometry().setAttribute("position", new Float32BufferAttribute(points, 3));
}

/**
 * The air of the bubble that runs out, with the radius 1: a few wide bows with gaps between them, on a wavy line, thick in
 * their middle and thin at their ends.
 */
function airOf(): BufferGeometry {
  const points: number[] = [];
  const bows = 7;
  const steps = 14;
  const at = (angle: number, way: number) => {
    const reach = way * (1 + 0.03 * Math.sin(angle * 5 + 1) + 0.02 * Math.sin(angle * 9));
    points.push(Math.cos(angle) * reach, Math.sin(angle) * reach, 0);
  };
  for (let bow = 0; bow < bows; bow++) {
    const from = ((bow + 0.12 * Math.sin(bow * 4.1)) / bows) * 2 * Math.PI;
    const long = ((0.72 + 0.14 * Math.sin(bow * 2.7)) / bows) * 2 * Math.PI;
    for (let step = 0; step < steps; step++) {
      const [one, two] = [step / steps, (step + 1) / steps];
      const [thick, next] = [0.07 * Math.sin(one * Math.PI), 0.07 * Math.sin(two * Math.PI)];
      at(from + long * one, 1 - thick);
      at(from + long * one, 1);
      at(from + long * two, 1);
      at(from + long * one, 1 - thick);
      at(from + long * two, 1);
      at(from + long * two, 1 - next);
    }
  }
  return new BufferGeometry().setAttribute("position", new Float32BufferAttribute(points, 3));
}

export function createTalismansView(): TalismansView {
  const object = new Group();
  object.name = "talismans";
  const plane = new PlaneGeometry(1, 1);
  const seedTexture = paintMapleSeed();
  const seedMaterial = new MeshBasicMaterial({
    map: seedTexture,
    transparent: true,
    depthWrite: false,
  });
  const seed = new Mesh(plane, seedMaterial);
  seed.name = "maple";
  seed.position.z = LAYER.player + 30;
  const streakTexture = createFlameTexture();
  const streakMaterial = new MeshBasicMaterial({
    map: streakTexture,
    color: new Color("#a6e6ff"),
    transparent: true,
    opacity: 0.6,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  const streak = new Mesh(plane, streakMaterial);
  streak.name = "maple-streak";
  streak.position.z = LAYER.player + 29;

  const needles = needlesOf(0.009, 0);
  const edges = needlesOf(0.018, 0.02);
  const green = new MeshBasicMaterial({
    color: new Color("#b4f25a").multiplyScalar(1.3),
    transparent: true,
    depthWrite: false,
  });
  const dark = new MeshBasicMaterial({ color: "#1f3a12", transparent: true, depthWrite: false });
  const sting = new Group();
  sting.name = "nettle";
  sting.position.z = LAYER.player - 15;
  const inner = new Mesh(needles, green);
  inner.position.z = 1;
  sting.add(new Mesh(edges, dark), inner);
  sting.visible = false;
  const clear = { transparent: true, depthWrite: false } as const;
  const bellTexture = paintAirbell();
  const bellMaterial = new MeshBasicMaterial({ map: bellTexture, ...clear });
  const bell = new Mesh(plane, bellMaterial);
  bell.name = "airbell";
  bell.position.z = LAYER.player + 38;
  const pushMaterial = new MeshBasicMaterial({
    color: "#d9f5ff",
    side: DoubleSide,
    ...clear,
    ...ONE_PASS,
  });
  const air = airOf();
  const push = new Mesh(air, pushMaterial);
  push.name = "airbell-push";
  push.position.z = LAYER.player - 14;
  push.visible = false;
  const shellFace = new InstancedMesh(
    new CircleGeometry(1, 24),
    new MeshBasicMaterial({ color: "#bfe8ff", opacity: SHELL.face, ...clear }),
    SHELL.most,
  );
  const shellEdge = new InstancedMesh(
    new RingGeometry(0.86, 1, 24),
    new MeshBasicMaterial({ color: "#e6f7ff", opacity: SHELL.edge, ...clear }),
    SHELL.most,
  );
  const shells = new Group();
  shells.name = "pearl";
  shells.position.z = LAYER.shots + 2;
  shells.add(shellFace, shellEdge);
  const place = new Matrix4();
  object.add(shells, streak, seed, sting, bell, push);
  /** The time since the bubble burst, or null. */
  let burst: number | null = null;
  /** The time since the nettle stung, or null. */
  let stung: number | null = null;
  let time = 0;

  return {
    object,
    update(state, events, seconds) {
      time += seconds;
      const { player } = state;
      const { maple } = player;
      const { out, size } = maple === null ? { out: 1, size: 0 } : swingOf(maple.restTicks);
      const shows = maple !== null && size > 0 && state.over !== "lost";
      seed.visible = shows;
      streak.visible = shows && maple.restTicks === 0;
      if (shows) {
        const at = placeOfMaple(player, maple);
        seed.position.x = player.x + (at.x - player.x) * out;
        seed.position.y = player.y + (at.y - player.y) * out;
        seed.rotation.z = -time * SEED.turns * 2 * Math.PI;
        seed.scale.set(SEED.length * size, (SEED.length / 2) * size, 1);
        // The streak lies behind the seed, along its circle.
        const behind = placeOfMaple(player, { angle: maple.angle - STREAK_BEHIND });
        streak.position.x = behind.x;
        streak.position.y = behind.y;
        streak.rotation.z = maple.angle - STREAK_BEHIND + Math.PI;
        streak.scale.set(SEED.streak[0], SEED.streak[1], 1);
      }

      const alive = state.over !== "lost";
      // A shell of water around each slow shot. It wobbles: its width and its height breathe against each other.
      let count = 0;
      for (const drop of alive ? state.drops : []) {
        if (count >= SHELL.most || speedIn(state, drop) >= 1) continue;
        const beat = SHELL.wobble * Math.sin(time * 9 + drop.x * 0.05);
        const size = drop.radius * SHELL.size;
        place.makeScale(size * (1 + beat), size * (1 - beat), 1).setPosition(drop.x, drop.y, 0);
        shellFace.setMatrixAt(count, place);
        shellEdge.setMatrixAt(count, place);
        count += 1;
      }
      for (const mesh of [shellFace, shellEdge]) {
        mesh.count = count;
        mesh.instanceMatrix.needsUpdate = true;
      }
      shells.visible = count > 0;
      bell.visible = player.inAirbell && alive;
      if (player.inAirbell) {
        const left = player.safeTicks / TICKS_PER_SECOND;
        const grown = Math.min((BELL_TICKS - player.safeTicks) / TICKS_PER_SECOND / BELL.grow, 1);
        const trembles = Math.max(1 - left / BELL.warn, 0);
        const beat = Math.sin(time * (7 + 40 * trembles)) * (0.03 + 0.05 * trembles);
        const size = 2 * BELL.radius * (0.4 + 0.6 * grown) * (1 + 0.12 * trembles);
        bell.position.x = player.x;
        bell.position.y = player.y;
        bell.scale.set(size * (1 + beat), size * (1 - beat), 1);
      }

      for (const event of events) {
        if (event.type === "airbell-burst") {
          burst = 0;
          push.position.x = event.x;
          push.position.y = event.y;
        }
        if (event.type !== "nettle-burst") continue;
        stung = 0;
        sting.position.x = event.x;
        sting.position.y = event.y;
      }
      push.visible = burst !== null;
      if (burst !== null) {
        burst += seconds;
        const out = Math.min(burst / PUSH_SECONDS, 1);
        push.scale.setScalar(TALISMAN.airbell.radius * (0.22 + 0.78 * (1 - (1 - out) ** 2)));
        push.rotation.z = out * 0.25;
        pushMaterial.opacity = 0.8 * (1 - out);
        if (out >= 1) burst = null;
      }
      sting.visible = stung !== null;
      if (stung === null) return;
      stung += seconds;
      const part = Math.min(stung / RING_SECONDS, 1);
      sting.scale.set(
        TALISMAN.nettle.clear * (0.12 + 0.88 * (1 - (1 - part) ** 2)),
        TALISMAN.nettle.clear * (0.12 + 0.88 * (1 - (1 - part) ** 2)),
        1,
      );
      sting.rotation.z = part * 0.35;
      green.opacity = 1 - part * part;
      dark.opacity = green.opacity;
      if (part >= 1) stung = null;
    },
    reset() {
      stung = null;
      sting.visible = false;
      burst = null;
      push.visible = false;
    },
    dispose() {
      for (const mesh of [shellFace, shellEdge]) {
        mesh.geometry.dispose();
        mesh.material.dispose();
        mesh.dispose();
      }
      bellTexture.dispose();
      bellMaterial.dispose();
      air.dispose();
      pushMaterial.dispose();
      plane.dispose();
      seedTexture.dispose();
      seedMaterial.dispose();
      streakTexture.dispose();
      streakMaterial.dispose();
      needles.dispose();
      edges.dispose();
      dark.dispose();
      green.dispose();
    },
  };
}
