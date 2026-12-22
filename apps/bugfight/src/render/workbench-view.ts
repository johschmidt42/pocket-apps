import {
  AdditiveBlending,
  CircleGeometry,
  Color,
  Group,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  type CanvasTexture,
} from "three";
import { FIELD } from "../sim/field.ts";
import { SHELL_COLORS, type SevenColor } from "../content/seven-colors.ts";
import type { SevenLook } from "../content/seven-looks.ts";
import type { Talisman } from "../content/talismans.ts";
import type { WorkbenchItem } from "../content/workshop.ts";
import { antSpider } from "../models/antspider.ts";
import type { FigureInput } from "../models/model.ts";
import { ease } from "../models/pose.ts";
import { sevenFigure } from "../models/seven-looks.ts";
import { spider } from "../models/spider.ts";
import { WORKSHOP_ITEMS } from "../models/workshop-items.ts";
import {
  BENCH_PLACES,
  CHOICE_MATS,
  matsOf,
  placed,
  type BenchLayout,
  type BenchPlace,
} from "./bench-places.ts";
import { createStand, type Stand } from "./figure-stand.ts";
import { createGlowTexture } from "./glow-texture.ts";
import { createParticles, type Burst } from "./particles.ts";
import { isPendant } from "./pendant-painter.ts";
import { createPendantsView } from "./pendants-view.ts";
import { LAYER } from "./stage.ts";
import { canvasTexture } from "./tree-perspective.ts";
import { BENCH_MARGIN, paintWorkbench, WORKBENCH_PICTURE } from "./workbench-painter.ts";

/**
 * The workbench of the workshop (the user's wish, 2026-12-10: the workshop is a scene with effects, not a menu): the
 * painted bench seen from above fills the field. The sister
 * of the mechanic stands at the top right, Seven with his spots at the bottom right. The offers lie on the bench as
 * things (`WORKSHOP_ITEMS`) in zones, each on its mat (`bench-places.ts`): the HTML of the workshop puts a button
 * with a tag over each one (`ui/workshop-screen.tsx`). The thing under the pointer grows and glows. A thing that the
 * player gets flies to Seven, and sparks (or black paint) burst there. The weapon does not lie on the bench: it took the place
 * of the things (the user, 2026-12-14). The gear of Seven (from the map or a workshop) uses the same bench
 * (`ui/gear-screen.tsx`): nobody sells there. At a choice, the two things lie alone on the bench first (`ui/choice-screen.tsx`).
 */

/** What the workbench shows now. */
export type Workbench = {
  layout: BenchLayout;
  /** The things on the bench. */
  items: readonly WorkbenchItem[];
  /** The last thing that the player bought or put on: it flies. `number` counts them. Null before the first one. */
  taken: { item: WorkbenchItem; number: number } | null;
  spots: number;
  /** The thing under the pointer (or with the focus), or null. */
  hover: WorkbenchItem | null;
  /**
   * Who runs the workshop: the mechanic in the garden, her sister (an ant-mimic spider) in the ant nest. Null in the
   * gear of Seven.
   */
  helper: "spider" | "antspider" | null;
  /** The color of Seven. The mechanic can paint him in another one. */
  seven: SevenColor;
  /** The look of Seven (a setting). */
  look: SevenLook;
  /** True while he wears the acorn cap (a talisman): it shows on his head. */
  cap: boolean;
  /** His "Kernspucker": it shows on him as in a level. The spray with its gas tank is not in the campaign. */
  weapon: Pick<FigureInput, "barrel" | "top" | "level">;
  /** The talismans that he wears: they hang on him as pendants (`pendants-view.ts`). */
  talismans: readonly Talisman[];
};

/** Where the figures stand: in a small workshop and at a choice, in a workshop with pages, and in the gear. */
type Cast = "shop" | "pages" | "gear";
/** The helper at the top right, and Seven: at the bottom right, or in her place in the gear. */
const STANDS: Record<Cast, { helper: Stand; seven: Stand }> = {
  shop: {
    helper: { x: 605, y: 190, fill: 270 },
    seven: { x: 640, y: -196, fill: 160 },
  },
  // The things have more room: the figures are smaller and stand at the edge.
  pages: {
    helper: { x: 672, y: 222, fill: 200 },
    seven: { x: 738, y: -109, fill: 116 },
  },
  gear: {
    helper: { x: 605, y: 190, fill: 270 },
    seven: { x: 738, y: 330, fill: 116 },
  },
};
const CASTS = ["shop", "pages", "gear"] as const satisfies readonly Cast[];
/** The figures of a layout. They stay the same on each page of a workshop. */
const castIn = (layout: BenchLayout): Cast => {
  if (layout === "choice" || layout === "shop") return "shop";
  return layout === "gear" ? "gear" : "pages";
};

/**
 * The depths of the parts, from the place of the workbench (`LAYER.workbench`): the bench far behind, the figures far
 * in front. The figures turn and tilt: near the bench, the back of a big one reached through it (the user saw it,
 * 2026-12-10).
 * The bench stays in front of the other layers of the picture (they end at `LAYER.player`), the sparks stay in front
 * of the figures, and all stays nearer than the far edge of the camera.
 */
const DEPTH = { bench: -70, glow: -60, figures: 300, particles: 520 };

/** The bench comes in this time when the workshop opens. */
const FADE_SECONDS = 0.35;
/** A bought thing flies to Seven in this time; then it comes back to its place in `BACK_SECONDS`. */
const FLY_SECONDS = 0.45;
const BACK_SECONDS = 0.35;
/** The pendants of Seven swing by this part of their swing in a fast flight. */
const IDLE_SWING = 0.25;
/** The thing under the pointer is this much larger. */
const HOVER_GROW = 1.25;

/** Golden sparks at Seven: he has a new thing. */
const SPARKS: Burst = {
  count: 34,
  colors: [new Color("#fff1a8").multiplyScalar(2), new Color("#ffb347").multiplyScalar(1.6)],
  slowest: 120,
  fastest: 520,
  size: 7,
  seconds: 0.7,
  look: "spark",
};

/** Black paint splashes on Seven: a new spot. */
const PAINT: Burst = {
  count: 22,
  colors: [new Color("#140608"), new Color("#2a1014")],
  slowest: 80,
  fastest: 320,
  size: 9,
  seconds: 0.6,
  fall: 600,
  look: "chip",
};

type BenchStand = ReturnType<typeof createStand>;

/** A thing that flies from its place to Seven after the player got it. */
type Flight = { item: WorkbenchItem; place: BenchPlace; age: number; burst: boolean };

export type WorkbenchView = {
  object: Group;
  /** Shows this workbench. `null` hides it and forgets it. */
  update: (workbench: Workbench | null, seconds: number) => void;
  dispose: () => void;
};

export function createWorkbenchView(): WorkbenchView {
  const object = new Group();
  object.name = "workbench";
  object.position.z = LAYER.workbench;
  object.visible = false;
  const benchPlane = new PlaneGeometry(FIELD.width + BENCH_MARGIN, FIELD.height + BENCH_MARGIN);
  const bench = new MeshBasicMaterial({ transparent: true, depthWrite: false });
  const benchMesh = new Mesh(benchPlane, bench);
  benchMesh.position.z = DEPTH.bench;
  object.add(benchMesh);
  /**
   * The painted bench for each set of mats: painted when the bench shows it the first time. A mat is as high as its
   * rows: the same zones in another chapter have another bench.
   */
  const benchTextures = new Map<string, CanvasTexture>();
  /** The bench with the mats of the zones that have things. */
  const showBench = ({ items, layout }: Workbench) => {
    const mats = layout === "choice" ? Object.values(CHOICE_MATS) : matsOf(items, layout);
    const key = `${layout} ${mats.map(({ x, y, height }) => [x, y, height].join(",")).join(" ")}`;
    let texture = benchTextures.get(key);
    if (texture === undefined) {
      const { width, height } = WORKBENCH_PICTURE;
      texture = canvasTexture(width, height, (context) => {
        paintWorkbench(context, mats);
      });
      benchTextures.set(key, texture);
    }
    if (bench.map === texture) return;
    bench.map = texture;
    bench.needsUpdate = true;
  };

  const glowTexture = createGlowTexture();
  const glow = new MeshBasicMaterial({
    map: glowTexture,
    color: "#ffd27a",
    transparent: true,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  const disc = new CircleGeometry(1, 32);
  const glowMesh = new Mesh(disc, glow);
  glowMesh.position.z = DEPTH.glow;
  glowMesh.visible = false;
  object.add(glowMesh);

  const figures = new Group();
  figures.position.z = DEPTH.figures;
  object.add(figures);
  // The pendants of Seven. They swing a little all the time: he sits still here.
  const pendants = createPendantsView();
  object.add(pendants.object);
  /** The belly of Seven, in the space of the workbench. */
  const belly = new Matrix4();
  const particles = createParticles(23);
  particles.object.position.z = DEPTH.particles;
  object.add(particles.object);

  const castOf = (cast: Cast) => ({
    helper: createStand(figures, STANDS[cast].helper, { turnShift: 0, speed: 0, tilt: -0.15 }),
    seven: createStand(figures, STANDS[cast].seven, { turnShift: 0, speed: 0, tilt: -0.1 }),
  });
  const casts = {
    shop: castOf("shop"),
    pages: castOf("pages"),
    gear: castOf("gear"),
  };
  const clearCast = (cast: Cast) => {
    const { helper, seven } = casts[cast];
    helper.clear();
    seven.clear();
  };
  /** The stand of each place. Each thing sways to and fro at its own speed: from behind, nobody knew it. */
  const stands = new Map<BenchPlace, BenchStand>();
  const standAt = (place: BenchPlace): BenchStand => {
    let stand = stands.get(place);
    if (stand === undefined) {
      stand = createStand(figures, BENCH_PLACES[place], {
        turnShift: 0,
        speed: 0.7 + 0.09 * (stands.size % 5),
        tilt: -0.4,
        sway: 0.6,
      });
      stands.set(place, stand);
    }
    return stand;
  };

  let time = 0;
  let age = 0;
  /** The number of the last thing that flew (`taken`), or null before the first picture. */
  let before: number | null = null;
  const flights: Flight[] = [];
  /** Seven bounces when a thing reaches him: the time since then. */
  let sevenBounce = Infinity;

  /** The color of Seven in the last picture: with a new one, paint splashes on him. */
  let color: SevenColor | null = null;
  /** The layout of the last picture. */
  let layoutBefore: BenchLayout | null = null;

  const clear = () => {
    color = null;
    CASTS.forEach(clearCast);
    for (const stand of stands.values()) stand.clear();
    particles.reset();
    pendants.reset();
    flights.length = 0;
    before = null;
    age = 0;
  };

  /** Starts the flight of the thing that the player got since the last picture. */
  const watchTaken = ({ taken, items, layout }: Workbench) => {
    const number = taken?.number ?? 0;
    if (before !== null && taken !== null && number !== before) {
      const at = placed(items, layout).find(({ item }) => item === taken.item);
      if (at !== undefined) flights.push({ ...at, age: 0, burst: false });
    }
    before = number;
  };

  /** Moves each flight: to Seven, a burst there, and back to its place. Gives the things that reached him now. */
  const fly = (seconds: number, layout: BenchLayout): WorkbenchItem[] => {
    const landed: WorkbenchItem[] = [];
    const cast = casts[castIn(layout)];
    const target = STANDS[castIn(layout)].seven;
    for (const flight of flights) {
      flight.age += seconds;
      const holder = standAt(flight.place).holder();
      if (holder === null) continue;
      const place = BENCH_PLACES[flight.place];
      if (flight.age < FLY_SECONDS) {
        const part = ease(flight.age / FLY_SECONDS);
        holder.position.set(
          place.x + (target.x - place.x) * part,
          place.y + (target.y - place.y) * part + Math.sin(part * Math.PI) * 120,
          0,
        );
        holder.scale.multiplyScalar(1 - 0.7 * part);
        continue;
      }
      if (!flight.burst) {
        flight.burst = true;
        landed.push(flight.item);
        particles.burst(target.x, target.y, flight.item === "spot" ? PAINT : SPARKS);
        sevenBounce = 0;
        cast.seven.view()?.play("win");
        cast.helper.view()?.play("work");
      }
      holder.position.set(place.x, place.y, 0);
      holder.scale.multiplyScalar(ease(Math.min((flight.age - FLY_SECONDS) / BACK_SECONDS, 1)));
    }
    for (let index = flights.length - 1; index >= 0; index--) {
      const flight = flights[index];
      if (flight !== undefined && flight.age >= FLY_SECONDS + BACK_SECONDS)
        flights.splice(index, 1);
    }
    return landed;
  };

  /** A short bounce of a holder: it grows a little and comes back. */
  const bounce = (holder: Group | null, since: number) => {
    if (holder === null || since > 0.4) return;
    holder.scale.multiplyScalar(1 + 0.12 * Math.sin((since / 0.4) * Math.PI));
  };

  return {
    object,
    update(workbench, seconds) {
      if (workbench === null) {
        if (object.visible) clear();
        object.visible = false;
        return;
      }
      object.visible = true;
      const { layout } = workbench;
      showBench(workbench);
      // Another layout has other things at the places: a flight from before would move the wrong thing.
      if (layout !== layoutBefore) {
        // The pot of paint keeps its place on each page: its stand starts again there, not in the air.
        for (const { place } of flights) standAt(place).clear();
        flights.length = 0;
      }
      layoutBefore = layout;
      time += seconds;
      age += seconds;
      bench.opacity = ease(Math.min(age / FADE_SECONDS, 1));
      const now = castIn(layout);
      const { helper, seven } = casts[now];
      for (const other of CASTS) if (other !== now) clearCast(other);
      if (workbench.helper === null) {
        helper.clear();
      } else {
        helper.update(workbench.helper === "spider" ? spider : antSpider, seconds, time);
        // The first picture of the helper: she waves to Seven.
        if (age === seconds) helper.view()?.play("wave");
      }
      seven.update(sevenFigure(workbench.look, workbench.seven), seconds, time, {
        lean: [0, 0],
        look: [-0.4, 0.2],
        spots: workbench.spots,
        cap: workbench.cap,
        weapon: "seeds",
        ...workbench.weapon,
      });
      if (color !== null && color !== workbench.seven) {
        const { x, y } = STANDS[now].seven;
        const { shell, spots } = SHELL_COLORS[workbench.seven];
        particles.burst(x, y, {
          ...PAINT,
          count: 44,
          colors: [new Color(shell), new Color(spots)],
        });
        seven.view()?.play("win");
        helper.view()?.play("work");
      }
      color = workbench.seven;
      const things = placed(workbench.items, layout);
      for (const [place, stand] of stands) {
        if (!things.some((thing) => thing.place === place)) stand.clear();
      }
      for (const { item, place } of things) {
        const stand = standAt(place);
        stand.update(WORKSHOP_ITEMS[item], seconds, time);
        if (workbench.hover === item) stand.holder()?.scale.multiplyScalar(HOVER_GROW);
      }
      watchTaken(workbench);
      const landed = fly(seconds, layout);
      sevenBounce += seconds;
      bounce(seven.holder(), sevenBounce);
      const place = seven.view()?.matrixOf("abdomen") ?? null;
      // A new talisman hangs on him when it reaches him, not before.
      const inFlight = flights.filter(({ burst }) => !burst).map(({ item }) => item);
      pendants.update(
        {
          talismans: workbench.talismans.filter((talisman) => !inFlight.includes(talisman)),
          belly: place === null ? null : belly.copy(object.matrixWorld).invert().multiply(place),
          side: IDLE_SWING * Math.sin(time * 1.7),
          forward: 0,
          visible: true,
          worked: landed.filter(isPendant),
        },
        seconds,
      );
      // The glow under the thing under the pointer.
      const under = things.find(({ item }) => item === workbench.hover);
      const hovered = under === undefined ? null : BENCH_PLACES[under.place];
      glowMesh.visible = hovered !== null;
      if (hovered !== null) {
        glowMesh.position.set(hovered.x, hovered.y, DEPTH.glow);
        glowMesh.scale.setScalar(hovered.fill * (0.95 + 0.08 * Math.sin(time * 5)));
      }
      particles.update(seconds);
    },
    dispose() {
      clear();
      for (const texture of benchTextures.values()) texture.dispose();
      benchPlane.dispose();
      bench.dispose();
      disc.dispose();
      glow.dispose();
      glowTexture.dispose();
      pendants.dispose();
      particles.dispose();
    },
  };
}
