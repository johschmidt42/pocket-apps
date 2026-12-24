import type { CanvasTexture } from "three";
import {
  Color,
  Group,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  PlaneGeometry,
  RingGeometry,
} from "three";
import { BOSS_DEATH } from "../content/boss-death.ts";
import { FOG_CROW } from "../content/fogcrow.ts";
import { aimSecondsOf } from "../sim/fogcrow-attacks.ts";
import { crowBirdAt, fogCrowOf, onCrow } from "../sim/fogcrow-body.ts";
import { crowThingsOf, isThingAway, isThingCalm } from "../sim/fogcrow-things.ts";
import type { Point } from "../sim/enemy-helpers.ts";
import { FIELD, TICK_SECONDS } from "../sim/field.ts";
import type { FogCrow, GameState } from "../sim/state.ts";
import { between } from "./between.ts";
import { canvasOf, shadowOf, textureOf } from "./canvas-of.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import {
  paintCrowShade,
  paintDownFeather,
  paintLooseFeather,
  paintSoftCrowShade,
} from "./fogcrow-painter.ts";
import { fill, glow, stroke, traceLine, traceOval } from "./paint-canvas.ts";
import { hsl } from "./paint-shapes.ts";
import { LAYER } from "./stage.ts";

/**
 * All that belongs to the Fog Crow (`sim/fogcrow.ts`) besides her body and her shiny things:
 * - her shade in the fog: large and soft while she is high, small and dark before she falls. The shade of a feint stays pale.
 * - the marks of her landing and of her beak: a pink ring that closes, and the holes that her beak leaves in the earth;
 * - the lanes of her flock, and the crows that race through them;
 * - her loose feathers: the shots of her blows and of her gale, and the clouds of feathers at her death;
 * - the glint of a shiny thing that lies around, the pink light under one that hurts, and thin fog that a gale drives away.
 *
 * All pieces of one kind are one draw: instances of a picture that is painted one time.
 */
export type FogCrowMarksView = {
  object: Group;
  /** `alpha`: how far the picture is between two ticks. */
  update: (state: GameState, alpha: number, seconds: number) => void;
  /** A new game: the ground is clean. */
  reset: () => void;
  dispose: () => void;
};

/** The color of all enemy danger (see `drops-view.ts`). */
const HOT_PINK = new Color("#ff2e88");
const DARK = "#0c0a12";

const MOST_FEATHERS = 320;
const MOST_HOLES = 26;
const MOST_BIRDS = 14;
const MOST_CHEVRONS = 160;
const MOST_WISPS = 26;
const MOST_LIGHTS = 12;

/** A hole in the earth fades in this time. */
const HOLE_SECONDS = 5;
/** Her shade is as large as this part of her real shape while she is high, and before she falls. */
const HIGH = 0.62;
const LOW = 0.5;

/** A loose feather of her death: it flies off, turns and sinks. */
type Down = Point & {
  speedX: number;
  speedY: number;
  angle: number;
  spin: number;
  size: number;
  age: number;
  seconds: number;
};

/** The moments of her death, in seconds, when a cloud of feathers comes off her, and the number of feathers. */
const CLOUDS: readonly { at: number; count: number; fast: number }[] = [
  { at: 0, count: 26, fast: 520 },
  { at: 0.34, count: 34, fast: 640 },
  { at: 1.05, count: 18, fast: 420 },
  { at: 1.35, count: 20, fast: 460 },
  { at: BOSS_DEATH.blastSeconds, count: 110, fast: 1050 },
];

/** A soft white disc. */
const softDisc = () =>
  canvasOf(2, 2, 32, (context) => {
    const middle = { x: 0, y: 0 };
    const white = (alpha: number) => `rgba(255, 255, 255, ${String(alpha)})`;
    fill(
      context,
      glow(context, middle, 0, 1, [white(1), white(0.7), white(0.22), white(0)]),
      () => {
        traceOval(context, middle, 1, 1, 0, 0);
      },
    );
  });

/** The hole of a blow: a dark pit with cracks and a rim of crumbs, lit from the top left. */
const beakHole = () =>
  canvasOf(100, 100, 1.6, (context) => {
    const random = cosmeticRandom(9071);
    const middle = { x: 0, y: 0 };
    fill(
      context,
      glow(context, middle, 0, 46, [
        hsl(24, 26, 6, 0.85),
        hsl(24, 26, 10, 0.4),
        hsl(24, 26, 12, 0),
      ]),
      () => {
        traceOval(context, middle, 46, 46, 0, 0);
      },
    );
    for (let number = 0; number < 9; number++) {
      const angle = (number / 9) * 2 * Math.PI + random() * 0.5;
      const far = 24 + random() * 20;
      const at = (reach: number, turn: number) => ({
        x: Math.cos(angle + turn) * reach,
        y: Math.sin(angle + turn) * reach,
      });
      stroke(context, hsl(24, 24, 5, 0.6), 2.4, () => {
        traceLine(context, [at(8, 0), at(far * 0.6, 0.12), at(far, -0.08)], 0);
      });
    }
    for (let number = 0; number < 46; number++) {
      const angle = random() * 2 * Math.PI;
      const far = 15 + random() * 16;
      const size = 1.4 + random() * 2.4;
      const crumb = { x: Math.cos(angle) * far, y: Math.sin(angle) * far };
      fill(context, hsl(26, 28, 9, 0.8), () => {
        traceOval(context, { x: crumb.x + 0.9, y: crumb.y + 1 }, size, size * 0.8, angle, 0);
      });
      fill(context, hsl(26, 26, 22 + random() * 10), () => {
        traceOval(context, crumb, size, size * 0.8, angle, 0);
      });
    }
    fill(
      context,
      glow(context, middle, 0, 17, [hsl(24, 30, 2, 1), hsl(24, 30, 3, 0.95), hsl(24, 30, 4, 0)]),
      () => {
        traceOval(context, middle, 17, 17, 0, 0);
      },
    );
  });

/** One arrow of a lane: a soft chevron that points along +x. */
const chevron = () =>
  canvasOf(48, 64, 1.5, (context) => {
    for (const [width, alpha] of [
      [15, 0.2],
      [9, 0.5],
      [5, 1],
    ] as const)
      stroke(context, `rgba(255, 255, 255, ${String(alpha)})`, width, () => {
        traceLine(
          context,
          [
            { x: -9, y: -22 },
            { x: 10, y: 0 },
            { x: -9, y: 22 },
          ],
          0,
        );
      });
  });

/** A star of light: the glint of a shiny thing. */
const star = () =>
  canvasOf(64, 64, 2, (context) => {
    const middle = { x: 0, y: 0 };
    const pale = (alpha: number) => hsl(28, 16, 88, alpha);
    fill(context, glow(context, middle, 0, 18, [pale(0.9), pale(0.25), pale(0)]), () => {
      traceOval(context, middle, 18, 18, 0, 0);
    });
    for (const [length, wide] of [
      [30, 1.6],
      [30, -1.6],
    ] as const)
      fill(context, pale(0.9), () => {
        const along = wide > 0;
        const tip = (far: number, side: number) =>
          along ? { x: far, y: side } : { x: side, y: far };
        traceLine(context, [tip(-length, 0), tip(0, wide), tip(length, 0), tip(0, -wide)], 0, true);
      });
  });

function create() {
  const shade = paintCrowShade();
  const textures = {
    high: textureOf(paintSoftCrowShade()),
    low: textureOf(shadowOf(shade, "#ffffff", 150)),
    disc: textureOf(softDisc()),
    hole: textureOf(beakHole()),
    chevron: textureOf(chevron()),
    feather: textureOf(paintLooseFeather()),
    down: textureOf(paintDownFeather()),
    star: textureOf(star()),
  } satisfies Record<string, CanvasTexture>;
  const square = new PlaneGeometry(1, 1);
  const ringShape = new RingGeometry(0.93, 1, 72);
  const material = (color: string | Color, opacity: number, map?: CanvasTexture) =>
    new MeshBasicMaterial({
      color,
      opacity,
      transparent: true,
      depthWrite: false,
      ...(map === undefined ? {} : { map }),
    });
  const many = (
    map: CanvasTexture,
    color: string | Color,
    opacity: number,
    most: number,
    z: number,
  ) => {
    const mesh = new InstancedMesh(square, material(color, opacity, map), most);
    mesh.frustumCulled = false;
    mesh.position.z = z;
    mesh.count = 0;
    return mesh;
  };
  const one = (map: CanvasTexture, color: string | Color, z: number) => {
    const mesh = new Mesh(square, material(color, 0, map));
    mesh.position.z = z;
    mesh.visible = false;
    return mesh;
  };
  const ring = new Mesh(ringShape, material(HOT_PINK, 0));
  ring.position.z = LAYER.mark + 8;
  ring.visible = false;
  return {
    textures,
    shapes: [square, ringShape],
    // Her shades lie over the ground and over her shiny things, and under her body.
    high: one(textures.high, DARK, LAYER.mark + 5),
    low: one(textures.low, DARK, LAYER.mark + 6),
    rest: one(textures.disc, DARK, LAYER.mark + 6),
    feint: one(textures.high, DARK, LAYER.mark + 4),
    spot: one(textures.disc, HOT_PINK, LAYER.mark + 7),
    ring,
    holes: many(textures.hole, "#ffffff", 1, MOST_HOLES, LAYER.mark + 1),
    chevrons: many(textures.chevron, HOT_PINK, 0.62, MOST_CHEVRONS, LAYER.mark + 3),
    lights: many(textures.disc, HOT_PINK, 0.6, MOST_LIGHTS, LAYER.mark + 2),
    rims: many(textures.low, HOT_PINK, 0.75, MOST_BIRDS, 120),
    birds: many(textures.low, "#15111c", 0.98, MOST_BIRDS, 121),
    wisps: many(textures.disc, "#a3a09c", 0.05, MOST_WISPS, 60),
    stars: many(textures.star, "#ffffff", 0.95, MOST_LIGHTS, 60),
    feathers: many(textures.feather, "#ffffff", 1, MOST_FEATHERS, LAYER.shots),
    downs: many(textures.down, "#ffffff", 1, MOST_FEATHERS, LAYER.shots - 10),
  };
}
type Parts = ReturnType<typeof create>;

const place = new Object3D();

/** Puts the next instance of `mesh`. At its limit, nothing more comes. */
function put(mesh: InstancedMesh, at: Point, wide: number, high = wide, angle = 0): void {
  if (mesh.count >= mesh.instanceMatrix.count || Math.abs(wide) <= 0.01) return;
  place.position.set(at.x, at.y, 0);
  place.rotation.z = angle;
  place.scale.set(wide, high, 1);
  place.updateMatrix();
  mesh.setMatrixAt(mesh.count, place.matrix);
  mesh.count += 1;
}

/** The size of her shade picture in field units at its full size: along her body, and from tip to tip. */
const SHADE_LONG = 260 * FOG_CROW.size;
const SHADE_WIDE = 360 * FOG_CROW.size;

/** Shows a shade at a place. Its head points along `angle`. */
function showShade(
  mesh: Parts["high"],
  at: Point,
  angle: number,
  size: number,
  dark: number,
): void {
  mesh.visible = dark > 0.005;
  mesh.position.x = at.x;
  mesh.position.y = at.y;
  mesh.rotation.z = angle;
  mesh.scale.set(SHADE_LONG * size, SHADE_WIDE * size, 1);
  mesh.material.opacity = dark;
}

const secondsIn = (boss: FogCrow): number => boss.stateTicks * TICK_SECONDS;

/** How near her fall is: 0 while her shade follows Seven, 1 when she falls. */
function nearFall(boss: FogCrow): number {
  if (boss.state === "falling") return 1;
  if (boss.state !== "gliding") return 0;
  const { glideSeconds, lockSeconds } = FOG_CROW.shade;
  return Math.min(
    Math.max((secondsIn(boss) - glideSeconds + lockSeconds * 1.6) / lockSeconds, 0),
    1,
  );
}

/** Her shades: the soft one high in the fog, the dark one before she falls, the one under her body, and the feint. */
function showShades(parts: Parts, boss: FogCrow, alpha: number, time: number): void {
  const at = between(boss, alpha);
  const angle = Math.atan2(boss.aimY, boss.aimX);
  const near = nearFall(boss);
  // Slow beats of her wings: her shade gets a little narrower.
  const beat = 1 + 0.03 * Math.sin(time * 5);
  const flies = Math.min(boss.air / 0.5, 1);
  showShade(parts.high, at, angle, HIGH * beat, flies * (0.76 - 0.5 * near));
  const size = LOW + (0.8 - LOW) * (boss.state === "falling" ? 1 - boss.air : 0);
  showShade(parts.low, at, angle, size * beat, flies * 0.62 * near);
  if (boss.air < 0.5 && boss.state !== "gliding" && boss.state !== "entering") {
    // On the ground: a soft shade under her, to the bottom right. In a hop it moves away from her.
    const away = 16 + 130 * boss.air;
    const { rest } = parts;
    rest.visible = true;
    rest.position.x = at.x + away * 0.7;
    rest.position.y = at.y - away;
    rest.rotation.z = angle;
    rest.scale.set(760, 330, 1);
    rest.material.opacity = 0.62 - 0.4 * boss.air;
  }
  const { feint } = boss;
  parts.feint.visible = feint !== null;
  if (feint !== null)
    showShade(
      parts.feint,
      between(feint, alpha),
      Math.atan2(feint.speedY, feint.speedX),
      HIGH * 0.92 * beat,
      0.52,
    );
}

/** The mark of her beak or of her landing: a ring that closes, with a soft pink light in it. */
function showMark({ ring, spot }: Parts, boss: FogCrow, time: number): void {
  const { peck, shade } = FOG_CROW;
  const strikes =
    boss.state === "aiming" || (boss.state === "pecking" && secondsIn(boss) < peck.strikeSeconds);
  const lands = nearFall(boss);
  ring.visible = strikes || lands > 0;
  spot.visible = ring.visible;
  if (!ring.visible) return;
  const radius = strikes ? peck.radius : shade.thudRadius;
  const aim = aimSecondsOf(boss);
  const part = !strikes ? lands : boss.state === "pecking" ? 1 : Math.min(secondsIn(boss) / aim, 1);
  const locked = strikes
    ? boss.state === "pecking" || secondsIn(boss) > aim - peck.lockSeconds
    : lands > 0.35;
  for (const mesh of [ring, spot]) {
    mesh.position.x = boss.markX;
    mesh.position.y = boss.markY;
  }
  ring.scale.setScalar(radius * (locked ? 1 : 1.75 - 0.75 * part));
  ring.material.opacity = locked ? 0.95 : 0.3 + 0.4 * part;
  spot.scale.setScalar(radius * 2.1);
  spot.material.opacity = locked ? 0.42 + 0.14 * Math.sin(time * 34) : 0.1 + 0.12 * part;
}

/** The lanes of her flock with running arrows, and the crows that race through them, dark with a pink rim. */
function showFlock(
  { chevrons, birds, rims }: Parts,
  boss: FogCrow,
  alpha: number,
  time: number,
): void {
  const { warnSeconds, length, speed, radius } = FOG_CROW.flock;
  for (const bird of boss.flock) {
    if (bird.ticks < 0) continue;
    const seconds = bird.ticks * TICK_SECONDS;
    const angle = Math.atan2(bird.aimY, bird.aimX);
    const grow = Math.min(seconds / 0.2, 1);
    const start = Math.max((seconds - warnSeconds) * speed, 0);
    for (let way = start + 60 + ((time * 420) % 104); way < length; way += 104) {
      const at = { x: bird.x + bird.aimX * way, y: bird.y + bird.aimY * way };
      if (Math.abs(at.x) > FIELD.width / 2 + 60 || Math.abs(at.y) > FIELD.height / 2 + 60) continue;
      put(chevrons, at, 54 * grow, 104 * grow, angle);
    }
    const now = crowBirdAt(bird);
    if (now === null) continue;
    const back = (1 - alpha) * speed * TICK_SECONDS;
    const at = { x: now.x - bird.aimX * back, y: now.y - bird.aimY * back };
    // She beats her wings fast: her shape gets narrow and wide.
    const beat = 0.8 + 0.2 * Math.sin(time * 26 + bird.aimX * 9);
    const long = radius * 3.1;
    const wide = radius * 4.3 * beat;
    put(rims, at, long * 1.1, wide * 1.09, angle);
    put(birds, at, long, wide, angle);
  }
}

/** Her loose feathers that fly as shots. The ones of the gale fall with their shaft first and sway. */
function showShots({ feathers }: Parts, state: GameState, alpha: number): void {
  for (const drop of state.drops) {
    if (drop.look !== "crowfeather" && drop.look !== "crowblade") continue;
    const large = drop.look === "crowblade";
    const long = large ? 92 : 50;
    put(feathers, between(drop, alpha), long, long * 0.5, Math.atan2(drop.speedY, drop.speedX));
  }
}

/** The light of her shiny things: a glint on one that lies around, and a pink light under one that hurts. */
function showThings({ stars, lights }: Parts, state: GameState, alpha: number, time: number): void {
  for (const thing of crowThingsOf(state)) {
    const at = between(thing, alpha);
    if (thing.state === "arriving" || !isThingAway(thing)) {
      if (!isThingCalm(thing)) {
        put(lights, at, 132);
        continue;
      }
      // The glint comes and goes. After each stone, it is larger: soon she must have it.
      const wish = Math.min(thing.shoved / 330, 1);
      const shine = Math.max(Math.sin(time * (2.4 + 5 * wish) + thing.id), 0) ** 3;
      put(
        stars,
        { x: at.x - 14, y: at.y + 15 },
        (52 + 66 * wish) * (0.35 + 0.65 * shine),
        undefined,
        time * 0.4,
      );
    }
  }
}

/** Thin fog over the ground: it drifts slowly, and a gale blows it down and away. */
function showWisps({ wisps }: Parts, drift: number, time: number): void {
  for (let number = 0; number < MOST_WISPS; number++) {
    const high = FIELD.height + 500;
    const slot = (number * 0.61803) % 1;
    const y = high / 2 - ((slot * high + drift * (0.8 + 0.4 * slot)) % high);
    const x =
      (((number * 0.4142) % 1) - 0.5) * (FIELD.width + 200) + 50 * Math.sin(time * 0.3 + number);
    put(wisps, { x, y }, 560 + 200 * slot, 220 + 80 * slot, 0.1 * Math.sin(number));
  }
}

export function createFogCrowMarksView(): FogCrowMarksView {
  const object = new Group();
  object.name = "fogcrow-marks";
  object.visible = false;
  const parts = create();
  const random = cosmeticRandom(9043);
  const { holes, chevrons, lights, rims, birds, wisps, stars, feathers } = parts;
  const crowds = [holes, chevrons, lights, rims, birds, wisps, stars, feathers, parts.downs];
  const singles = [parts.high, parts.low, parts.rest, parts.feint, parts.spot, parts.ring];
  object.add(...singles, ...crowds);

  let pits: (Point & { age: number; angle: number })[] = [];
  let downs: Down[] = [];
  let pecked = false;
  let drift = 0;
  /** Her last place in this fight, and the seconds since her death. */
  let last: (Point & { aimX: number; aimY: number }) | null = null;
  let dead = 0;

  /** A cloud of feathers comes off her. */
  const shed = (at: Point, count: number, fast: number) => {
    for (let number = 0; number < count; number++) {
      const angle = random() * 2 * Math.PI;
      const speed = fast * (0.25 + 0.75 * random());
      const far = 40 + random() * 150;
      downs.push({
        x: at.x + Math.cos(angle) * far,
        y: at.y + Math.sin(angle) * far * 1.3,
        speedX: Math.cos(angle) * speed,
        speedY: Math.sin(angle) * speed,
        angle: random() * 2 * Math.PI,
        spin: (random() - 0.5) * 9,
        size: 60 + random() * 90,
        age: 0,
        seconds: 1.7 + random() * 1.6,
      });
    }
    downs = downs.slice(-MOST_FEATHERS);
  };

  /** One picture of her death: the clouds come at their moments, and she flees over Seven. */
  const die = (at: Point & { aimX: number; aimY: number }, seconds: number) => {
    const before = dead;
    dead += seconds;
    for (const cloud of CLOUDS) {
      if (cloud.at < before || cloud.at >= dead) continue;
      // The last clouds come from her on her way.
      const far = cloud.at > 1.2 ? 100 : 0;
      shed({ x: at.x + at.aimX * far, y: at.y + at.aimY * far }, cloud.count, cloud.fast);
    }
  };

  const moveDowns = (seconds: number) => {
    for (const down of downs) {
      down.age += seconds;
      // The air stops a feather fast. Then it sinks and sways.
      const slow = Math.max(1 - 3.1 * seconds, 0);
      down.speedX = down.speedX * slow + Math.sin(down.age * 4 + down.size) * 160 * seconds;
      down.speedY = down.speedY * slow - 105 * seconds;
      down.x += down.speedX * seconds;
      down.y += down.speedY * seconds;
      down.angle += down.spin * seconds;
      down.spin *= Math.max(1 - 0.9 * seconds, 0);
    }
    downs = downs.filter((down) => down.age < down.seconds);
  };

  const showDowns = () => {
    for (const { x, y, angle, size, age, seconds } of downs) {
      // A feather that turns over is narrow for a moment. At its end it gets small: nothing pops out.
      const end = Math.min((seconds - age) / 0.4, 1);
      const turn = 0.32 + 0.68 * Math.abs(Math.cos(age * 3.4 + size));
      put(parts.downs, { x, y }, size * end, size * 0.54 * turn * end, angle);
    }
  };

  const reset = () => {
    pits = [];
    downs = [];
    pecked = false;
    last = null;
    dead = 0;
    object.visible = false;
  };

  return {
    object,
    update(state, alpha, seconds) {
      const boss = fogCrowOf(state);
      // Without her, only the last feathers of her death are left. A win in the first tick of a new game does not count.
      const fights = boss !== undefined && boss.state !== "waiting";
      if (!fights && last === null) {
        object.visible = false;
        return;
      }
      const time = state.tick * TICK_SECONDS;
      for (const mesh of crowds) mesh.count = 0;
      for (const mesh of singles) mesh.visible = false;
      object.visible = true;
      const gale = boss?.state === "beating" || boss?.state === "raging";
      drift += (gale ? 620 : 26) * seconds;
      if (boss === undefined || !fights) {
        if (last !== null) die(last, seconds);
        if (dead > BOSS_DEATH.blastSeconds && downs.length === 0) reset();
      } else {
        last = { x: boss.x, y: boss.y, aimX: boss.aimX, aimY: boss.aimY };
        dead = 0;
        const down = boss.state === "pecking" && secondsIn(boss) >= FOG_CROW.peck.strikeSeconds;
        if (down && !pecked) {
          const tip = onCrow(boss, FOG_CROW.body.tip + boss.neck, 0);
          pits.push({ ...tip, age: 0, angle: random() * 6 });
        }
        pecked = down;
        showShades(parts, boss, alpha, time);
        showMark(parts, boss, time);
        showFlock(parts, boss, alpha, time);
      }
      moveDowns(seconds);
      showWisps(parts, drift, time);
      showShots(parts, state, alpha);
      showThings(parts, state, alpha, time);
      showDowns();
      for (const pit of pits) {
        pit.age += seconds;
        const end = Math.min((HOLE_SECONDS - pit.age) / 1.2, 1);
        put(holes, pit, 150 * end, undefined, pit.angle);
      }
      pits = pits.filter((pit) => pit.age < HOLE_SECONDS).slice(-MOST_HOLES);
      for (const mesh of crowds) {
        mesh.visible = mesh.count > 0;
        mesh.instanceMatrix.needsUpdate = true;
      }
    },
    reset,
    dispose() {
      for (const mesh of [...singles, ...crowds]) mesh.material.dispose();
      for (const mesh of crowds) mesh.dispose();
      for (const texture of Object.values(parts.textures)) texture.dispose();
      for (const shape of parts.shapes) shape.dispose();
    },
  };
}
