import { Group, Mesh, MeshBasicMaterial, PlaneGeometry, type CanvasTexture } from "three";
import { ORGAN, ORGAN_PIPES } from "../content/dripstone-organ.ts";
import { clamp, smooth } from "../sim/curves.ts";
import type { SimEvent } from "../sim/events.ts";
import { FIELD, TICK_SECONDS } from "../sim/field.ts";
import { blowReach, isPipeFull, organFallPart, organOf, waveHeight } from "../sim/organ.ts";
import type { GameState, Organ } from "../sim/state.ts";
import { textureOf } from "./canvas-of.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import {
  MOUTH_FLAT,
  ORGAN_FRAME_COUNT,
  ORGAN_FRAMES,
  ORGAN_LIGHT_COUNT,
  ORGAN_LIGHTS,
  ORGAN_STRIP,
  paintOrganLights,
  paintOrganPipes,
  paintOrganThings,
} from "./organ-painter.ts";
import { createSpriteBatch, type SpriteBatch } from "./sprite-batch.ts";
import { LAYER } from "./stage.ts";

/**
 * The dripstone organ (`sim/organ.ts`): the pipes on the floor, the light in a full mouth, the columns of air, the waves of
 * the chords, the drops and the thin dripstones with their shades, and the crystals at the edges. A light flies from a
 * chord to the crystal that starts to shine.
 */
export type OrganView = {
  /** Under the enemies: the pipes, the crystals and the shades. */
  floor: Group;
  /** Over the enemies: the air, and what falls. */
  over: Group;
  update: (state: GameState, alpha: number, seconds: number, events: readonly SimEvent[]) => void;
  reset: () => void;
  dispose: () => void;
};

type Batches = {
  things: SpriteBatch;
  glows: SpriteBatch;
  air: SpriteBatch;
  falls: SpriteBatch;
  pipes: MeshBasicMaterial;
  dispose: () => void;
};
/** A light on its way from a chord to a crystal. */
type Mote = { x: number; y: number; index: number; age: number };
/** A little light that rises out of a full pipe. */
type Breath = { x: number; y: number; size: number; age: number; drift: number };

const MOTE_SECONDS = 0.75;
const BREATH_SECONDS = 1.5;
/** The pieces of the crest of a wave: so many from the left to the right. */
const CREST = { pieces: 27, wide: 128 };

export function createOrganView(): OrganView {
  const floor = new Group();
  floor.name = "organ";
  const over = new Group();
  over.name = "organOver";
  let batches: Batches | null = null;
  let motes: Mote[] = [];
  let breaths: Breath[] = [];
  let time = 0;
  /** The whole organ fades in at the start of the level. */
  let shown = 0;
  const random = cosmeticRandom(812);

  const build = (): Batches => {
    const pipes = textureOf(paintOrganPipes());
    const sheet = textureOf(paintOrganThings());
    const lights = textureOf(paintOrganLights());
    const material = new MeshBasicMaterial({ map: pipes, transparent: true, depthWrite: false });
    const strip = new Mesh(new PlaneGeometry(ORGAN_STRIP.wide, ORGAN_STRIP.high), material);
    strip.name = "organPipes";
    strip.position.set(0, ORGAN_STRIP.y, LAYER.mark + 10);
    const thing = { sheet, frames: ORGAN_FRAME_COUNT };
    const light = { sheet: lights, frames: ORGAN_LIGHT_COUNT, light: true };
    const things = createSpriteBatch({ name: "organThings", most: 48, ...thing });
    things.object.position.z = LAYER.mark + 12;
    const glows = createSpriteBatch({ name: "organGlows", most: 120, ...light });
    glows.object.position.z = LAYER.mark + 13;
    const air = createSpriteBatch({ name: "organAir", most: 320, ...light });
    air.object.position.z = LAYER.bough + 6;
    const falls = createSpriteBatch({ name: "organFalls", most: 24, ...thing });
    falls.object.position.z = LAYER.shots + 4;
    floor.add(strip, things.object, glows.object);
    over.add(air.object, falls.object);
    return {
      ...{ things, glows, air, falls, pipes: material },
      dispose: () => {
        for (const batch of [things, glows, air, falls]) batch.dispose();
        for (const texture of [pipes, sheet, lights] satisfies CanvasTexture[]) texture.dispose();
        strip.geometry.dispose();
        material.dispose();
      },
    };
  };

  const drawMouths = ({ things, glows }: Batches, organ: Organ, seconds: number) => {
    organ.pipes.forEach((pipe, index) => {
      const place = ORGAN_PIPES[index];
      if (place === undefined) return;
      const { x, y, radius } = place;
      const full = isPipeFull(pipe);
      const since = pipe.soundTicks === null ? 9 : pipe.soundTicks * TICK_SECONDS;
      // A pipe that fills glows weakly. A full one breathes: a clear target.
      const pulse = 0.5 + 0.5 * Math.sin(time * 3.4 + index * 0.9);
      const light =
        pipe.plug > 0
          ? 0.12
          : (full ? 0.62 + 0.2 * pulse : 0.3 * pipe.air ** 2) + 0.9 * Math.exp(-since * 5);
      const spot = { x, y, frame: ORGAN_LIGHTS.spot };
      glows.add({ ...spot, wide: radius, high: radius * MOUTH_FLAT, alpha: light * shown });
      if (full)
        glows.add({
          ...{ ...spot, wide: radius * 2.1, high: radius * 1.7 },
          alpha: (0.13 + 0.05 * pulse) * shown,
        });
      if (full && random() < seconds * 3.2)
        breaths.push({
          ...{ x: x + (random() - 0.5) * radius * 1.1, y, age: 0 },
          ...{ size: 4 + random() * 6, drift: (random() - 0.5) * 24 },
        });
      if (pipe.plug > 0) {
        const wobble = Math.sin(time * 40) * (pipe.plug < ORGAN.spike.plug ? 1.2 : 0);
        things.add({
          ...{ x: x + wobble, y: y + 5, wide: radius * 0.98, high: radius * 0.86 },
          frame: ORGAN_FRAMES.plug,
        });
      }
    });
    breaths = breaths.filter(({ age }) => age < BREATH_SECONDS);
    for (const one of breaths) {
      one.age += seconds;
      const part = one.age / BREATH_SECONDS;
      glows.add({
        ...{ x: one.x + one.drift * part, y: one.y + part * 95, wide: one.size, high: one.size },
        ...{ frame: ORGAN_LIGHTS.mote, alpha: 0.6 * Math.sin(part * Math.PI) },
      });
    }
  };

  const drawCrystals = ({ things, glows }: Batches, organ: Organ, seconds: number) => {
    ORGAN.crystals.forEach(({ x, y }, index) => {
      const ticks = organ.crystals[index];
      // The crystal shines when the light arrives.
      const lit = ticks === undefined ? 0 : smooth((ticks * TICK_SECONDS - MOTE_SECONDS) / 0.4);
      const size = 44 + (index % 3) * 5;
      const body = { x, y, wide: size, high: size, turn: index * 1.7 };
      if (lit < 1) things.add({ ...body, frame: ORGAN_FRAMES.crystal, alpha: shown });
      if (lit > 0) things.add({ ...body, frame: ORGAN_FRAMES.crystalLit, alpha: lit });
      const joy = organ.fullTicks === null ? 0 : Math.exp(-organ.fullTicks * TICK_SECONDS * 0.8);
      const pulse = 0.85 + 0.15 * Math.sin(time * 1.9 + index);
      if (lit > 0)
        glows.add({
          ...{ x, y, wide: 130 + joy * 90, high: 130 + joy * 90, frame: ORGAN_LIGHTS.spot },
          alpha: (0.2 * pulse + 0.35 * joy) * lit,
        });
    });
    motes = motes.filter(({ age }) => age < MOTE_SECONDS);
    for (const mote of motes) {
      mote.age += seconds;
      const to = ORGAN.crystals[mote.index];
      if (to === undefined) continue;
      const part = smooth(mote.age / MOTE_SECONDS);
      for (const [behind, size] of [
        [0, 26],
        [0.05, 19],
        [0.1, 13],
        [0.15, 9],
      ] as const) {
        const at = Math.max(part - behind, 0);
        glows.add({
          x: mote.x + (to.x - mote.x) * at,
          y: mote.y + (to.y - mote.y) * at + Math.sin(at * Math.PI) * 90,
          ...{ wide: size, high: size, frame: ORGAN_LIGHTS.mote, alpha: 0.95 - behind * 4 },
        });
      }
    }
  };

  const drawAir = ({ air }: Batches, organ: Organ, alpha: number) => {
    for (const blow of organ.blows) {
      const place = ORGAN_PIPES[blow.pipe];
      if (place === undefined) continue;
      const ticks = blow.ticks + alpha - 1;
      const { from, to } = blowReach({ pipe: blow.pipe, ticks });
      const part = clamp((ticks * TICK_SECONDS) / ORGAN.blow.seconds, 0, 1);
      const clear = (1 - part ** 2.2) * (blow.cannon ? 1 : 0.8);
      const wide = place.radius + ORGAN.blow.wider;
      const high = (to - from) / 2;
      if (high < 4) continue;
      air.add({
        ...{ x: place.x, y: (to + from) / 2, wide, high, frame: ORGAN_LIGHTS.column },
        alpha: clear * 0.75,
      });
      // The streaks run up the column, each one a little beside the others.
      for (let index = 0; index < 7; index++) {
        const own = (index * 0.37 + part * (1.3 + (index % 3) * 0.4)) % 1;
        air.add({
          x: place.x + Math.sin(index * 2.4) * wide * 0.72,
          y: from + (to - from) * own,
          ...{ wide: 15, high: 60 + (index % 4) * 28, frame: ORGAN_LIGHTS.streak },
          alpha: clear * 0.6 * Math.sin(own * Math.PI),
        });
      }
      // A plug flies at the front of the air.
      if (blow.cannon)
        air.add({ x: place.x, y: to, wide: wide * 1.3, high: 34, frame: ORGAN_LIGHTS.spot });
    }
    for (const wave of organ.waves) {
      const ticks = wave.ticks + alpha - 1;
      const part = clamp((ticks * TICK_SECONDS) / ORGAN.chord.seconds, 0, 1);
      const clear = smooth(part * 8) * (1 - smooth((part - 0.7) / 0.3)) * 0.8;
      const step = (FIELD.width + 120) / (CREST.pieces - 1);
      for (let index = 0; index < CREST.pieces; index++) {
        const x = -FIELD.width / 2 - 60 + index * step;
        const y = waveHeight({ x: wave.x, ticks }, x);
        const slope = Math.atan(-0.00032 * (x - wave.x));
        air.add({
          ...{ x, y: y - 40, wide: CREST.wide / 2, high: 92, turn: slope },
          ...{ frame: ORGAN_LIGHTS.crest, alpha: clear },
        });
      }
    }
  };

  const drawFalls = ({ things, falls }: Batches, organ: Organ) => {
    for (const fall of organ.falls) {
      const part = organFallPart(fall);
      const { x, y } = fall;
      if (fall.what === "drop") {
        // The drop comes from the camera down to the floor: it gets smaller, and its ring gets closer.
        const ring = 74 - 44 * part;
        falls.add({ x, y, wide: ring, high: ring, frame: ORGAN_FRAMES.ring, alpha: 0.45 * part });
        const size = 13 + 26 * (1 - part);
        const high = 210 * (1 - part * part);
        falls.add({
          ...{ x: x - high * 0.12, y: y + high * 0.42, wide: size, high: size },
          ...{ frame: ORGAN_FRAMES.drop, alpha: smooth(part * 3) },
        });
        continue;
      }
      const reach = ORGAN.spike.radius;
      const shade = reach * (0.45 + 0.6 * part);
      things.add({
        ...{ x, y, wide: shade, high: shade, frame: ORGAN_FRAMES.shade },
        alpha: 0.35 + 0.6 * part,
      });
      falls.add({
        ...{ x, y, wide: reach * 1.08, high: reach * 1.08, frame: ORGAN_FRAMES.dark },
        alpha: smooth(part * 4) * (0.6 + 0.3 * Math.sin(part * 26)),
      });
      // It hangs from the roof first and trembles. Then it falls.
      const down = smooth((part - 0.55) / 0.45) ** 2;
      const size = 30 + 40 * (1 - down);
      const tremble = part < 0.55 ? Math.sin(time * 70) * 2 : 0;
      falls.add({
        ...{ x: x + tremble - 26 * (1 - down), y: y + 84 * (1 - down), wide: size, high: size },
        ...{ turn: part * 1.4, frame: ORGAN_FRAMES.spike, alpha: smooth(part * 4) * 0.96 },
      });
    }
  };

  const forget = () => {
    motes = [];
    breaths = [];
    shown = 0;
  };

  return {
    floor,
    over,
    update(state, alpha, seconds, events) {
      const organ = organOf(state);
      if (organ === null) {
        if (batches !== null) {
          forget();
          floor.visible = false;
          over.visible = false;
        }
        return;
      }
      batches ??= build();
      floor.visible = true;
      over.visible = true;
      time += seconds;
      shown = Math.min(shown + seconds * 1.6, 1);
      batches.pipes.opacity = smooth(shown);
      for (const event of events)
        if (event.type === "organ-crystal") motes.push({ ...event, age: 0 });
      const { things, glows, air, falls } = batches;
      for (const batch of [things, glows, air, falls]) batch.begin();
      drawMouths(batches, organ, seconds);
      drawCrystals(batches, organ, seconds);
      drawAir(batches, organ, alpha);
      drawFalls(batches, organ);
      for (const batch of [things, glows, air, falls]) batch.end();
    },
    reset: forget,
    dispose() {
      batches?.dispose();
      batches = null;
      floor.clear();
      over.clear();
    },
  };
}
