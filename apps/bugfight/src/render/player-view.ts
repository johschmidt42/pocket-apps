import { CircleGeometry, Group, Mesh, MeshBasicMaterial } from "three";
import { DEFAULT_SEVEN_COLOR, type SevenColor } from "../content/seven-colors.ts";
import { clamp } from "../models/pose.ts";
import { SEVEN_FIGURES } from "../models/seven.ts";
import type { WeaponName } from "../content/weapons.ts";
import type { SimEvent } from "../sim/events.ts";
import type { Player } from "../sim/state.ts";
import { createBoostView } from "./boost-view.ts";
import { createFigureView } from "./figure-view.ts";
import { LAYER } from "./stage.ts";

/** The picture of Seven in the game. */
export type PlayerView = {
  object: Group;
  /** Shows Seven as the sim has him. `seconds` is the time since the last picture. */
  update: (player: Player, seconds: number, events: SimEvent[]) => void;
  /** Shows Seven as at the start. For a new game. */
  reset: () => void;
  /** Gives Seven another color of his back: a new figure takes the place of the old one. */
  setColor: (color: SevenColor) => void;
  dispose: () => void;
};

/** At this speed (field units per second), Seven leans fully. */
const FULL_LEAN_SPEED = 1500;
/** How fast the lean follows the speed. A higher number is faster. */
const LEAN_RATE = 11;
/** The length of the motion "death" of Seven. After it, Seven is gone. */
const DEATH_SECONDS = 1.15;
/** While nothing can hurt Seven after a hit, he blinks this number of times per second. */
const BLINKS_PER_SECOND = 9;
/**
 * His shade when he sits on the deck of a shop or on the bottle cap (the user missed it, 2026-12-09): a soft dark oval
 * under him, to the bottom right (the light comes from the top left). It comes in this time when he lands, and goes
 * when he takes off. In the flight, he is high over the ground, and he has no shade. It lies under his figure and over
 * the deck (`LAYER.player`, less `depth`). `dark` is the darkness of one of its ovals (`SHADE_LAYERS`).
 */
const PERCH_SHADE = {
  wide: 118,
  high: 92,
  offset: { x: 14, y: -18 },
  dark: 0.075,
  seconds: 0.25,
  depth: 40,
};

/**
 * The shade is this many ovals on top of each other, each smaller, all with the same small darkness: together they are
 * dark in the middle and soft at the edge, in steps too small to see. (A shade with a soft edge in a texture or in the
 * colors of its points did not show in the picture.)
 */
const SHADE_LAYERS = 24;

/** These motions run to their end. The flight does not replace them. */
const ONCE = [
  "empty",
  "shoot",
  "reload",
  "hit",
  "death",
  "win",
  "surprise",
  "land",
  "flip",
  "twist",
];

/** Seven in the game: the figure, at the place that the sim gives, with a lean that follows his speed. */
export function createPlayerView(): PlayerView {
  // The holder stays in the scene. A new color puts a new figure into it.
  const object = new Group();
  // The turner carries Seven to his place and turns him in his direction (only a scene turns him).
  const turner = new Group();
  // The shield of dew and the rush of sugar around him (drops).
  const boosts = createBoostView();
  const shadeMaterial = new MeshBasicMaterial({
    color: "#0a0603",
    transparent: true,
    depthWrite: false,
    opacity: 0,
  });
  const shadeGeometry = new CircleGeometry(0.5, 48);
  const shade = new Group();
  for (let layer = 0; layer < SHADE_LAYERS; layer++) {
    const oval = new Mesh(shadeGeometry, shadeMaterial);
    oval.scale.setScalar(1 - (0.7 * layer) / SHADE_LAYERS);
    oval.position.z = layer * 0.01;
    shade.add(oval);
  }
  shade.scale.set(PERCH_SHADE.wide, PERCH_SHADE.high, 1);
  shade.name = "perch-shade";
  shade.visible = false;
  object.add(shade, turner, boosts.object);
  let figure = createFigureView(SEVEN_FIGURES[DEFAULT_SEVEN_COLOR]);
  figure.object.position.z = LAYER.player;
  turner.add(figure.object);

  let lastX: number | undefined;
  let lastY = 0;
  let speedX = 0;
  let speedY = 0;
  let time = 0;
  /** The seconds since Seven died, or `null` while he lives. */
  let dead: number | null = null;
  /** The weapon that Seven carried in the last picture, and the time of the last change of the weapon. */
  let lastWeapon: WeaponName | null = null;
  let switchedAt = Number.NEGATIVE_INFINITY;

  return {
    object,
    update(player, seconds, events) {
      const { x, y } = player;
      time += seconds;
      if (lastX !== undefined && seconds > 0) {
        const follow = 1 - Math.exp(-seconds * LEAN_RATE);
        speedX += ((x - lastX) / seconds - speedX) * follow;
        speedY += ((y - lastY) / seconds - speedY) * follow;
      }
      lastX = x;
      lastY = y;

      // The motion follows the sim. A motion that happens once runs to its end first.
      for (const event of events) {
        if (event.type === "tank-empty") figure.play("empty");
        // The kick of a shot does not stop the motion of a hit.
        if (event.type === "seed-shot" && figure.motion() !== "hit") figure.play("shoot");
        if (event.type === "drum-empty") figure.play("reload");
        if (event.type === "player-hit") figure.play("hit");
        // Seven cheers after each wave of a round, and after the last one.
        if (event.type === "wave-cleared" || event.type === "wave-done") figure.play("win");
        // The scene of the workshop: he sees the mechanic, and he lands on her platform.
        if (event.type === "seven-surprised") figure.play("surprise");
        if (event.type === "seven-landed") figure.play("land");
        // Just before he lands at a workshop, he flies a trick: the motion has its name.
        if (event.type === "seven-trick") figure.play(event.trick);
        if (event.type === "player-died") {
          figure.play("death");
          dead = 0;
        }
      }
      const wanted = player.perched ? "perch" : player.gauges.spray.active ? "spray" : "hover";
      if (!ONCE.includes(figure.motion()) && figure.motion() !== wanted) figure.play(wanted);

      // A new weapon pops up on Seven. The first weapon of a game does not.
      if (lastWeapon !== null && player.weapon !== lastWeapon) switchedAt = time;
      lastWeapon = player.weapon;
      const carried = player.gauges[player.weapon];
      const { spray } = player.gauges;
      const cos = Math.cos(player.heading);
      const sin = Math.sin(player.heading);
      const side = speedX * cos + speedY * sin;
      const forward = -speedX * sin + speedY * cos;
      figure.update(seconds, {
        // He leans into his flight as he sees it: the speed turned into his own direction.
        lean: [clamp(side / FULL_LEAN_SPEED, -1, 1), clamp(forward / FULL_LEAN_SPEED, -1, 1)],
        look: [0, 0],
        spots: player.spots,
        weapon: player.weapon,
        // A magazine shows its rounds: the drum its stones, the dandelion clock its seeds.
        ...(carried.kind === "magazine" ? { ammo: carried.rounds } : {}),
        level: player.level,
        // The gas in the tank on his back shows the pressure, and a red light blinks while the tank is locked.
        pressure: spray.pressure,
        locked: spray.locked,
        switched: time - switchedAt,
      });
      // The pose can move the figure a little. The turner carries it to the place of the sim.
      figure.object.position.z = LAYER.player;
      turner.position.set(x, y, 0);
      turner.rotation.z = player.heading;
      // His shade comes when he sits, and goes when he takes off.
      const step = seconds / PERCH_SHADE.seconds;
      shadeMaterial.opacity = player.perched
        ? Math.min(shadeMaterial.opacity + step * PERCH_SHADE.dark, PERCH_SHADE.dark)
        : Math.max(shadeMaterial.opacity - step * PERCH_SHADE.dark, 0);
      shade.visible = shadeMaterial.opacity > 0 && dead === null;
      shade.position.set(
        x + PERCH_SHADE.offset.x,
        y + PERCH_SHADE.offset.y,
        LAYER.player - PERCH_SHADE.depth,
      );
      boosts.update(player, seconds);
      boosts.object.visible = dead === null;

      if (dead !== null) {
        dead += seconds;
        figure.object.visible = dead < DEATH_SECONDS;
      } else {
        // After the motion of the hit, Seven blinks until he can take damage again.
        const blinks = player.safeTicks > 0 && figure.motion() !== "hit";
        figure.object.visible = !blinks || Math.floor(time * BLINKS_PER_SECOND * 2) % 2 === 0;
      }
    },
    reset() {
      dead = null;
      shadeMaterial.opacity = 0;
      shade.visible = false;
      lastWeapon = null;
      switchedAt = Number.NEGATIVE_INFINITY;
      lastX = undefined;
      speedX = 0;
      speedY = 0;
      figure.object.visible = true;
      figure.play("hover");
    },
    setColor(color) {
      const motion = figure.motion();
      const visible = figure.object.visible;
      turner.remove(figure.object);
      figure.dispose();
      figure = createFigureView(SEVEN_FIGURES[color]);
      figure.object.position.z = LAYER.player;
      figure.object.visible = visible;
      figure.play(motion);
      turner.add(figure.object);
    },
    dispose() {
      figure.dispose();
      boosts.dispose();
      shadeGeometry.dispose();
      shadeMaterial.dispose();
    },
  };
}
