import {
  AdditiveBlending,
  BufferGeometry,
  Float32BufferAttribute,
  Color,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
} from "three";
import { TALISMAN } from "../content/talismans.ts";
import { ticksOf } from "../sim/enemy-helpers.ts";
import type { SimEvent } from "../sim/events.ts";
import { TICKS_PER_SECOND } from "../sim/field.ts";
import { placeOfMaple } from "../sim/maple.ts";
import type { GameState } from "../sim/state.ts";
import { createFlameTexture } from "./flame-texture.ts";
import { LAYER } from "./stage.ts";
import { paintMapleSeed } from "./talisman-painter.ts";

/**
 * The talismans that work around Seven in the fight:
 * - The maple seed: a winged seed that spins and flies in circles around him, with a light blue streak behind it: it
 *   helps. After a strike, it spins away and gets small. It comes back with a small swing.
 * - The nettle: after a hit on Seven, a loose wreath of green needles flies out from him, to the edge of
 *   the circle in which the enemy shots vanish.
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

const REST_TICKS = ticksOf(TALISMAN.maple.restSeconds);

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
  object.add(streak, seed, sting);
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

      for (const event of events) {
        if (event.type !== "nettle-burst") continue;
        stung = 0;
        sting.position.x = event.x;
        sting.position.y = event.y;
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
    },
    dispose() {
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
