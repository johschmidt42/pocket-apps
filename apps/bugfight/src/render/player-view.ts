import { Group } from "three";
import { createSoftShade } from "./soft-shade.ts";
import { DEFAULT_SEVEN_COLOR, type SevenColor } from "../content/seven-colors.ts";
import { DEFAULT_SEVEN_LOOK, type SevenLook } from "../content/seven-looks.ts";
import { clamp } from "../models/pose.ts";
import { sevenFigure } from "../models/seven-looks.ts";
import { isSpotDrop } from "../content/drops.ts";
import type { Talisman } from "../content/talismans.ts";
import { isMagazineWeapon, type WeaponName } from "../content/weapons.ts";
import type { SimEvent } from "../sim/events.ts";
import type { Player } from "../sim/state.ts";
import { talismanOf } from "../sim/talisman-signs.ts";
import { magazineOfPlayer } from "../sim/upgrades.ts";
import { createBoostView } from "./boost-view.ts";
import { createFigureView } from "./figure-view.ts";
import { isPendant } from "./pendant-painter.ts";
import { createPendantsView } from "./pendants-view.ts";
import { LAYER } from "./stage.ts";

/** The picture of Seven in the game. */
export type PlayerView = {
  object: Group;
  /** Shows Seven as the sim has him. `seconds` is the time since the last picture. */
  /** `spin` is the turn of the spin of the whirl spring (PROTOTYPE), in radians: 0 without a spin. */
  /** `isOn` tells whether a talisman works all the time now (`isTalismanOn()`): its pendant hops when it starts. */
  update: (
    player: Player,
    seconds: number,
    events: SimEvent[],
    spin?: number,
    isOn?: (talisman: Talisman) => boolean,
  ) => void;
  /** Shows Seven as at the start. For a new game. */
  reset: () => void;
  /** Gives Seven another color of his back: a new figure takes the place of the old one. */
  setColor: (color: SevenColor) => void;
  /** Gives Seven another look (a setting): a new figure takes the place of the old one. */
  setLook: (look: SevenLook) => void;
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
 * the deck (`LAYER.player`, less `depth`).
 */
const PERCH_SHADE = {
  wide: 118,
  high: 92,
  offset: { x: 14, y: -18 },
  seconds: 0.25,
  depth: 40,
};

/**
 * The recoil of the big stone of the drawn shot (`SeedTrigger` "drawn"): the picture of Seven moves back and returns softly. His
 * place in the sim, and so his heart that a shot can hit, does not move.
 */
const DRAWN_RECOIL = { back: 13, seconds: 0.26 };
/** The wheel of the rapid fire (`models/triggers.ts`) turns this fast when the gun is warm, in radians per second. */
const TRIGGER_TURN_SPEED = 15;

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
  // His talismans, as pendants at the end of his belly.
  const pendants = createPendantsView();
  const shade = createSoftShade("perch-shade");
  /** How dark his shade is now, from 0 to 1. */
  let shadeDarkness = 0;
  shade.object.scale.set(PERCH_SHADE.wide, PERCH_SHADE.high, 1);
  object.add(shade.object, pendants.object, turner, boosts.object);
  let color: SevenColor = DEFAULT_SEVEN_COLOR;
  let look: SevenLook = DEFAULT_SEVEN_LOOK;
  let figure = createFigureView(sevenFigure(look, color));
  figure.object.position.z = LAYER.player;
  turner.add(figure.object);

  /** A new figure for his color and look takes the place of the old one, in the same motion. */
  const renew = () => {
    const motion = figure.motion();
    const visible = figure.object.visible;
    turner.remove(figure.object);
    figure.dispose();
    figure = createFigureView(sevenFigure(look, color));
    figure.object.position.z = LAYER.player;
    figure.object.visible = visible;
    figure.play(motion);
    turner.add(figure.object);
  };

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
  /** The time at which a spot came back (a drop or a heart): it pops on his back. */
  let gainedAt = Number.NEGATIVE_INFINITY;
  /** The part of the recoil of a drawn shot that is left, from 1 to 0, and the turn of the wheel of the rapid fire. */
  let recoil = 0;
  let triggerTurn = 0;
  /** The talismans that worked all the time in the last picture. */
  let lastOn: readonly Talisman[] = [];

  return {
    object,
    update(player, seconds, events, spin = 0, isOn = () => false) {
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
        if (event.type === "drawn-shot") recoil = 1;
        if (event.type === "drum-empty") figure.play("reload");
        if (event.type === "player-hit") figure.play("hit");
        // Seven cheers after each wave of a round, and after the last one.
        if (event.type === "wave-cleared" || event.type === "wave-done") figure.play("win");
        // The scene of the workshop: he sees the mechanic, and he lands on her platform.
        if (event.type === "seven-surprised") figure.play("surprise");
        if (event.type === "seven-landed") figure.play("land");
        if (event.type === "drop-caught" && event.gained > 0 && isSpotDrop(event.kind)) {
          gainedAt = time;
        }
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
      if (player.trigger === "rapid") {
        triggerTurn =
          (triggerTurn + player.triggerPull * TRIGGER_TURN_SPEED * seconds) % (2 * Math.PI);
      }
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
        ...(carried.kind === "magazine" && isMagazineWeapon(player.weapon)
          ? { ammo: carried.rounds, ammoFull: magazineOfPlayer(player.weapon, player).rounds }
          : {}),
        barrel: player.barrel,
        barrelStep: player.barrelStep,
        top: player.top,
        trigger: player.trigger,
        triggerPull: player.triggerPull,
        triggerTurn,
        swivel: player.swivel,
        level: player.level,
        cap: player.acorn,
        // The gas in the tank on his back shows the pressure, and a red light blinks while the tank is locked.
        pressure: spray.pressure,
        locked: spray.locked,
        switched: time - switchedAt,
        ...(time - gainedAt < 1 ? { spotGain: time - gainedAt } : {}),
      });
      // The pose can move the figure a little. The turner carries it to the place of the sim.
      figure.object.position.z = LAYER.player;
      const back = DRAWN_RECOIL.back * recoil ** 2;
      recoil = Math.max(recoil - seconds / DRAWN_RECOIL.seconds, 0);
      turner.position.set(x + sin * back, y - cos * back, 0);
      turner.rotation.z = player.heading + spin;
      // His shade comes when he sits, and goes when he takes off.
      const step = seconds / PERCH_SHADE.seconds;
      shadeDarkness = player.perched
        ? Math.min(shadeDarkness + step, 1)
        : Math.max(shadeDarkness - step, 0);
      shade.setDarkness(dead === null ? shadeDarkness : 0);
      shade.object.position.set(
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
        // After the motion of the hit, Seven blinks until he can take damage again. In the bubble of the diving bell he
        // does not blink: the bubble shows it.
        const blinks = player.safeTicks > 0 && !player.inAirbell && figure.motion() !== "hit";
        figure.object.visible = !blinks || Math.floor(time * BLINKS_PER_SECOND * 2) % 2 === 0;
      }

      const on = player.talismans.filter(isOn);
      const worked = events.map(talismanOf).filter((talisman) => talisman !== null);
      pendants.update(
        {
          talismans: player.talismans,
          belly: player.talismans.some(isPendant) ? figure.matrixOf("abdomen") : null,
          side: clamp(side / FULL_LEAN_SPEED, -1, 1),
          forward: clamp(forward / FULL_LEAN_SPEED, -1, 1),
          visible: figure.object.visible,
          worked: [...worked, ...on.filter((talisman) => !lastOn.includes(talisman))],
        },
        seconds,
      );
      lastOn = on;
    },
    reset() {
      dead = null;
      shadeDarkness = 0;
      shade.setDarkness(0);
      lastWeapon = null;
      switchedAt = Number.NEGATIVE_INFINITY;
      gainedAt = Number.NEGATIVE_INFINITY;
      lastX = undefined;
      speedX = 0;
      speedY = 0;
      recoil = 0;
      triggerTurn = 0;
      lastOn = [];
      pendants.reset();
      figure.object.visible = true;
      figure.play("hover");
    },
    setColor(next) {
      color = next;
      renew();
    },
    setLook(next) {
      look = next;
      renew();
    },
    dispose() {
      figure.dispose();
      boosts.dispose();
      pendants.dispose();
      shade.dispose();
    },
  };
}
