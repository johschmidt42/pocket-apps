import { Group, Mesh, MeshBasicMaterial, PlaneGeometry, type CanvasTexture } from "three";
import { ECHO_LAKE } from "../content/echo-lake.ts";
import { bodyOf } from "../content/enemies.ts";
import { clamp, smooth } from "../sim/curves.ts";
import {
  crystalLight,
  darknessOf,
  echoLakeOf,
  olmReach,
  ringLight,
  ringRadius,
} from "../sim/echo-lake.ts";
import type { SimEvent } from "../sim/events.ts";
import { FIELD, TICK_SECONDS } from "../sim/field.ts";
import type { EchoLake, GameState } from "../sim/state.ts";
import { canvasOf, textureOf } from "./canvas-of.ts";
import { createCaveSign } from "./cave-sign.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import {
  ECHO_FRAME_COUNT,
  ECHO_FRAMES,
  ECHO_LIGHT_COUNT,
  ECHO_LIGHTS,
  OLM_PICTURE,
  paintCrystalSign,
  paintEchoLights,
  paintEchoThings,
  paintOlm,
} from "./echo-painter.ts";
import { createLightMap, type LightMap } from "./light-map.ts";
import { createSpriteBatch, type SpriteBatch } from "./sprite-batch.ts";
import { LAYER } from "./stage.ts";

/**
 * The dark lake (`sim/echo-lake.ts`): the rocks and the crystals in the water, the olm, the dark over all of it, and the
 * light in the dark: around Seven, at his stones, in the rings of the hits, at the crystals that shine. Over the dark show the
 * eyes of the enemies near Seven, the wet glints of the rocks near him, and the waves of the olm. The shots of the enemies
 * and the pollen are over the dark too: the player always sees them.
 */
export type EchoView = {
  floor: Group;
  over: Group;
  update: (state: GameState, alpha: number, seconds: number, events: readonly SimEvent[]) => void;
  reset: () => void;
  dispose: () => void;
};

type Batches = {
  things: SpriteBatch;
  lights: SpriteBatch;
  map: LightMap;
  olms: Mesh<PlaneGeometry, MeshBasicMaterial>[];
  dispose: () => void;
};

/** Over the enemies and the bough, under the shots. */
const DARK = LAYER.bough + 12;
const ROCKS = [ECHO_FRAMES.rockA, ECHO_FRAMES.rockB, ECHO_FRAMES.rockC] as const;
/** At most so many stones give light, each one so far. */
const STONES = { most: 36, radius: 74, strength: 0.5 };
const OLMS = 2;

export function createEchoView(): EchoView {
  const floor = new Group();
  floor.name = "echo";
  const over = new Group();
  over.name = "echoOver";
  const sign = createCaveSign("echoSign", over, paintCrystalSign);
  let batches: Batches | null = null;
  let time = 0;
  const random = cosmeticRandom(944);
  /** The lights on the roof at the end: when all is over, the crystals of the whole cave answer. */
  const roof = Array.from({ length: 46 }, () => {
    const angle = random() * Math.PI * 2;
    const far = 0.72 + random() * 0.32;
    return {
      ...{ x: Math.cos(angle) * far * 800, y: Math.sin(angle) * far * 450 },
      ...{ size: 20 + random() * 30, from: 0.3 + random() * 1.3, turn: random() * 6 },
    };
  });

  const build = (): Batches => {
    const sheet = textureOf(paintEchoThings());
    const glow = textureOf(paintEchoLights());
    const olm = textureOf(canvasOf(OLM_PICTURE.wide, OLM_PICTURE.high, 1.3, paintOlm));
    const things = createSpriteBatch({
      ...{ name: "echoThings", most: 120, sheet, frames: ECHO_FRAME_COUNT },
    });
    things.object.position.z = LAYER.mark + 11;
    const lights = createSpriteBatch({
      ...{ name: "echoLights", most: 260, sheet: glow, frames: ECHO_LIGHT_COUNT, light: true },
    });
    lights.object.position.z = DARK + 3;
    const map = createLightMap("echoDark");
    map.mesh.position.z = DARK;
    const olms = Array.from({ length: OLMS }, () => {
      const mesh = new Mesh(
        new PlaneGeometry(OLM_PICTURE.wide, OLM_PICTURE.high),
        new MeshBasicMaterial({ map: olm, transparent: true, depthWrite: false }),
      );
      mesh.name = "olm";
      mesh.position.z = LAYER.mark + 14;
      floor.add(mesh);
      return mesh;
    });
    floor.add(things.object);
    over.add(map.mesh, lights.object);
    return {
      ...{ things, lights, map, olms },
      dispose: () => {
        things.dispose();
        lights.dispose();
        map.dispose();
        for (const texture of [sheet, glow, olm] satisfies CanvasTexture[]) texture.dispose();
        for (const mesh of olms) {
          mesh.geometry.dispose();
          mesh.material.dispose();
        }
      },
    };
  };

  /** How near Seven is to a place, from 0 (`reach` or farther) to 1. */
  const nearOf = (state: GameState, x: number, y: number, reach: number) =>
    smooth((reach - Math.hypot(x - state.player.x, y - state.player.y)) / 130);

  const drawThings = (
    { things, lights, map }: Batches,
    state: GameState,
    lake: EchoLake,
    alpha: number,
    dark: number,
  ) => {
    for (const thing of lake.things) {
      const { x, radius, id, what } = thing;
      const y = thing.prevY + (thing.y - thing.prevY) * alpha;
      if (y > FIELD.height / 2 + radius * 1.4) continue;
      const wave = 1 + 0.05 * Math.sin(time * 1.6 + id);
      const ring = radius * 1.42 * wave;
      things.add({ x, y, wide: ring, high: ring, frame: ECHO_FRAMES.water, alpha: 0.9 });
      if (what === "rock") {
        const size = radius * 1.22;
        const frame = ROCKS[id % 3] ?? ECHO_FRAMES.rockA;
        things.add({ x, y, wide: id % 2 === 0 ? size : -size, high: size, frame });
        const glint = nearOf(state, x, y, ECHO_LAKE.glint) * dark;
        if (glint > 0.01)
          lights.add({
            ...{ x, y, wide: size, high: size, frame: ECHO_LIGHTS.glint },
            alpha: glint * (0.5 + 0.2 * Math.sin(time * 3 + id)),
          });
        continue;
      }
      const lit = crystalLight(thing);
      const body = { x, y, wide: radius * 1.18, high: radius * 1.18, turn: id * 1.7 };
      if (lit < 1) things.add({ ...body, frame: ECHO_FRAMES.crystal });
      // A dark crystal has a weak spark in it: the player finds it.
      lights.add({
        ...{ x, y, wide: 26, high: 26, frame: ECHO_LIGHTS.spot },
        alpha: (0.16 + 0.12 * Math.sin(time * 2.2 + id * 2)) * dark * (1 - lit),
      });
      if (lit <= 0) continue;
      things.add({ ...body, frame: ECHO_FRAMES.crystalLit, alpha: lit });
      const pulse = 1 + 0.03 * Math.sin(time * 4 + id);
      map.spot(x, y, ECHO_LAKE.crystal.light * pulse, 0.95 * lit);
      const halo = radius * 2.6 * pulse;
      lights.add({ x, y, wide: halo, high: halo, frame: ECHO_LIGHTS.spot, alpha: 0.42 * lit });
    }
  };

  const drawRings = ({ lights, map }: Batches, lake: EchoLake, dark: number) => {
    for (const ring of lake.rings) {
      const radius = ringRadius(ring);
      const light = ringLight(ring);
      const { x, y } = ring;
      const strong = ring.from === "crystal" ? 1 : 0.85;
      map.ring(x, y, radius * 1.18, light * strong);
      const part = radius / ring.reach;
      const thin = radius * 1.1;
      lights.add({
        ...{ x, y, wide: thin, high: thin, frame: ECHO_LIGHTS.ring },
        alpha: (1 - part) * 0.5 * strong * (0.3 + 0.7 * dark),
      });
    }
  };

  /** The eyes of the enemies: near Seven they stay open. Far away, they blink in the dark now and then. */
  const drawEyes = ({ lights }: Batches, state: GameState, alpha: number, dark: number) => {
    for (const enemy of state.enemies) {
      const x = enemy.prevX + (enemy.x - enemy.prevX) * alpha;
      const y = enemy.prevY + (enemy.y - enemy.prevY) * alpha;
      const near = nearOf(state, x, y, ECHO_LAKE.eyes);
      const blink = smooth(Math.sin(time * 1.1 + enemy.id * 2.7) * 4 - 2.6) * 0.7;
      const clear = Math.max(near, blink) * dark;
      if (clear < 0.02) continue;
      const wide = bodyOf(enemy.kind).radius * 0.5;
      // The eyes close for a moment.
      const open = Math.sin(time * 2.3 + enemy.id * 1.9) > 0.985 ? 0.2 : 1;
      lights.add({
        ...{ x, y: y - wide * 0.5, wide, high: wide * open, frame: ECHO_LIGHTS.eyes },
        alpha: clear,
      });
    }
  };

  const drawOlms = ({ lights, map, olms }: Batches, lake: EchoLake, alpha: number) => {
    olms.forEach((mesh, index) => {
      const olm = lake.olms[index];
      mesh.visible = olm !== undefined && olm.ticks >= 0;
      if (olm === undefined) return;
      const { from, y, ticks } = olm;
      if (ticks < 0) {
        // The waves run along its whole line, from its side to the other one.
        const part = 1 + ticks / (ECHO_LAKE.olm.warn / TICK_SECONDS);
        for (let bow = 0; bow < 11; bow++) {
          const run = (bow / 11 + time * 0.55) % 1;
          const x = from * (FIELD.width / 2 - run * FIELD.width);
          const come = smooth((part * 1.5 - run) * 4);
          lights.add({
            ...{ x, y, wide: from * -34, high: ECHO_LAKE.olm.wide, frame: ECHO_LIGHTS.wave },
            alpha: come * smooth(part * 6) * Math.sin(run * Math.PI) ** 0.5 * 0.8,
          });
        }
        map.spot(from * (FIELD.width / 2), y, 190, smooth(part * 2) * 0.8);
        return;
      }
      const { head, tail } = olmReach({ from, ticks: ticks + alpha - 1 });
      const middle = (head + tail) / 2;
      // It winds through the water: the picture gets shorter and longer, and it rocks.
      const beat = Math.sin(time * 15);
      mesh.position.x = middle;
      mesh.position.y = y + beat * 4;
      mesh.scale.set(-from * (0.97 + 0.03 * beat), (index % 2 === 0 ? 1 : -1) * 1.05, 1);
      mesh.rotation.z = beat * 0.025;
      for (const part of [0, 0.5, 1])
        map.spot(head + (tail - head) * part, y, 190 - part * 40, 0.75);
      for (const side of [-1, 1])
        lights.add({
          ...{ x: head + from * 40, y: y + side * 26, wide: from * -46, high: 64 },
          ...{ frame: ECHO_LIGHTS.wave, alpha: 0.45, turn: side * -from * 0.25 },
        });
    });
  };

  const drawLight = ({ map }: Batches, state: GameState) => {
    const { player, seeds, burns } = state;
    const { companion } = player;
    const breath = 1 + 0.02 * Math.sin(time * 2.1);
    map.spot(player.x, player.y + 20, ECHO_LAKE.halo * breath, 1);
    if (companion !== null) map.spot(companion.x, companion.y, 120, 0.6);
    for (const { x, y } of seeds.slice(-STONES.most))
      map.spot(x, y, STONES.radius, STONES.strength);
    const burning = new Set(burns.map(({ id }) => id));
    for (const { id, x, y } of state.enemies) if (burning.has(id)) map.spot(x, y, 120, 0.55);
  };

  const drawRoof = ({ things, lights }: Batches, endTicks: number) => {
    const since = endTicks * TICK_SECONDS;
    for (const { x, y, size, from, turn } of roof) {
      const clear = smooth((since - from) / 0.5);
      if (clear <= 0) continue;
      things.add({
        ...{ x, y, wide: size * clear, high: size * clear, turn },
        ...{ frame: ECHO_FRAMES.crystalLit, alpha: clear },
      });
      const halo = size * 3;
      const pulse = 0.26 + 0.1 * Math.sin(time * 3 + turn);
      lights.add({
        ...{ x, y, wide: halo, high: halo, frame: ECHO_LIGHTS.spot, alpha: pulse * clear },
      });
    }
  };

  return {
    floor,
    over,
    update(state, alpha, seconds) {
      const lake = echoLakeOf(state);
      if (lake === null) {
        if (batches !== null) {
          sign.hide();
          floor.visible = false;
          over.visible = false;
        }
        return;
      }
      batches ??= build();
      floor.visible = true;
      over.visible = true;
      time += seconds;
      const dark = clamp(darknessOf(lake), 0, 1);
      const { things, lights, map } = batches;
      things.begin();
      lights.begin();
      map.begin();
      drawThings(batches, state, lake, alpha, dark);
      drawRings(batches, lake, dark);
      drawEyes(batches, state, alpha, dark);
      drawOlms(batches, lake, alpha);
      drawLight(batches, state);
      if (lake.endTicks !== null) drawRoof(batches, lake.endTicks);
      things.end();
      lights.end();
      map.end(dark);
      sign.show(lake.lit, ECHO_LAKE.goal, seconds);
    },
    reset: sign.hide,
    dispose() {
      batches?.dispose();
      batches = null;
      sign.hide();
      floor.clear();
      over.clear();
    },
  };
}
