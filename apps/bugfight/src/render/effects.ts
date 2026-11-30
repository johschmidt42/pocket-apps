import { Color } from "three";
import { CLOCK, MUZZLE_Y } from "../content/tuning.ts";
import { STINK, type EnemyKindName } from "../content/enemies.ts";
import { hasPlates } from "../sim/beetles.ts";
import type { SimEvent } from "../sim/events.ts";
import type { GameState } from "../sim/state.ts";
import { createParticles, type Burst, type Particles } from "./particles.ts";
import { GLOW } from "./stage.ts";

/** The effects of the picture for the events of the sim: particles and the screen shake. */
export type Effects = {
  particles: Particles;
  /** Starts the effects of these events and moves all effects on by this time. */
  update: (state: GameState, events: SimEvent[], seconds: number) => void;
  /** The move of the camera for the screen shake, in field units. */
  shake: () => { x: number; y: number };
  reset: () => void;
  dispose: () => void;
};

const glow = (hex: string) => new Color(hex).multiplyScalar(GLOW);

/** The splinters of a dead ant, in the colors of its body. They fall. */
const ANT_SPLINTERS: Burst = {
  count: 12,
  colors: [new Color("#b04a2b"), new Color("#7d2f1c"), new Color("#3a1a12")],
  slowest: 120,
  fastest: 420,
  size: 6,
  seconds: 0.55,
  fall: 700,
};
/** The splinters of a dead mosquito: dark and white, as its stripes. */
const MOSQUITO_SPLINTERS: Burst = {
  ...ANT_SPLINTERS,
  colors: [new Color("#2a3142"), new Color("#eef0e6"), new Color("#15151c")],
};
/** The bits of a caterpillar that bursts: green and yellow. */
const CATERPILLAR_SPLINTERS: Burst = {
  ...ANT_SPLINTERS,
  count: 16,
  colors: [new Color("#86cf45"), new Color("#5e9e2f"), new Color("#ffd23a")],
};
/** The splinters of a dead earwig: brown pieces of its armor and bright bits of its fans. */
const EARWIG_SPLINTERS: Burst = {
  ...ANT_SPLINTERS,
  count: 14,
  colors: [new Color("#9a5228"), new Color("#3b1d12"), new Color("#f2e7cf")],
};
/** The splinters of a dead beetle: its soft, light body and dark legs. */
const BEETLE_SPLINTERS: Burst = {
  ...ANT_SPLINTERS,
  count: 16,
  colors: [new Color("#e8b99a"), new Color("#c98f70"), new Color("#3a1708")],
};
/** The splinters of a dead bombardier: its orange head, its dark blue covers and their light ribs. */
const BOMBARDIER_SPLINTERS: Burst = {
  ...ANT_SPLINTERS,
  colors: [new Color("#e0621c"), new Color("#1b2446"), new Color("#4a6aa8")],
};
/** The splinters of a dead stink bug: its marbled brown shield, its pale bands and its dark body. */
const STINKBUG_SPLINTERS: Burst = {
  ...ANT_SPLINTERS,
  count: 16,
  colors: [new Color("#8a6a3c"), new Color("#efe2bb"), new Color("#2a1d14")],
};
/** The splinters of a dead wasp: yellow and black, and bits of its amber wings. */
const WASP_SPLINTERS: Burst = {
  ...ANT_SPLINTERS,
  colors: [new Color("#ffc61a"), new Color("#1c1a20"), new Color("#f7e6b4")],
};
/** The splinters of a dead orb weaver: its rust brown back body, its pale cross and its dark legs. */
const WEAVER_SPLINTERS: Burst = {
  ...ANT_SPLINTERS,
  count: 16,
  colors: [new Color("#8a4b26"), new Color("#f3e6c4"), new Color("#24140d")],
};
/** The colors of silk: pale silver and white. They do not glow: silk is no loot. */
const SILK = [new Color("#e4e9ec"), new Color("#c9d0d6"), new Color("#ffffff")];
/** A stone sticks in a web: a few fine flecks of silk. */
const SILK_FLECKS: Burst = {
  count: 3,
  colors: SILK,
  slowest: 30,
  fastest: 140,
  size: 2.5,
  seconds: 0.35,
  fall: 200,
};
/** A cell of a web tears open: shreds of silk flutter down, and the stones in it fall. */
const SILK_SHREDS: Burst = {
  count: 14,
  colors: SILK,
  slowest: 40,
  fastest: 220,
  size: 3.5,
  seconds: 0.9,
  fall: 220,
};
/** A weaver mended a hole: a short shine of fresh silk. */
const FRESH_SILK: Burst = {
  count: 6,
  colors: [glow("#f4f8ff"), new Color("#ffffff")],
  slowest: 20,
  fastest: 90,
  size: 2.5,
  seconds: 0.4,
};
/** The colors of the paper of a wasp nest: grey, light and dark. */
const PAPER = [new Color("#b9b3a6"), new Color("#d3cdbf"), new Color("#8c8576")];
/** A wasp nest breaks: a big burst of paper scraps that flutter down slowly. */
const NEST_BURST: Burst = {
  count: 70,
  colors: PAPER,
  slowest: 120,
  fastest: 620,
  size: 9,
  seconds: 1.3,
  fall: 260,
};
const SPLINTERS: Record<EnemyKindName, Burst> = {
  ant: ANT_SPLINTERS,
  mosquito: MOSQUITO_SPLINTERS,
  caterpillar: CATERPILLAR_SPLINTERS,
  earwig: EARWIG_SPLINTERS,
  beetle: BEETLE_SPLINTERS,
  bombardier: BOMBARDIER_SPLINTERS,
  stinkbug: STINKBUG_SPLINTERS,
  nest: NEST_BURST,
  wasp: WASP_SPLINTERS,
  weaver: WEAVER_SPLINTERS,
};
/** A weapon hits a wasp nest: some scraps of paper fly off and flutter down. */
const PAPER_SCRAPS: Burst = {
  count: 4,
  colors: PAPER,
  slowest: 80,
  fastest: 260,
  size: 6,
  seconds: 0.9,
  fall: 300,
};
/** A wasp crawls out of its nest: a little dust of paper at the hole. */
const HATCH_DUST: Burst = {
  count: 8,
  colors: PAPER,
  slowest: 30,
  fastest: 140,
  size: 5,
  seconds: 0.6,
  fall: 120,
};
/** The nest broke, and its wasps get angry: red sparks fly from each of them. */
const RAGE_SPARKS: Burst = {
  count: 10,
  colors: [glow("#ff5a2a"), glow("#ffb02a")],
  slowest: 120,
  fastest: 380,
  size: 4,
  seconds: 0.45,
};
/** The bang of a bombardier: a hot, bright puff of steam at the tip of its back part. */
const BANG: Burst = {
  count: 12,
  colors: [glow("#fff1a8"), glow("#ffd36b"), new Color("#f4f1ea")],
  slowest: 60,
  fastest: 300,
  size: 7,
  seconds: 0.35,
};
/** A plate of the armor of a beetle breaks off: big, glossy golden brown and black pieces that fall far. */
const ARMOR_PIECES: Burst = {
  count: 18,
  colors: [new Color("#b8741f"), new Color("#f0b860"), new Color("#1d1512")],
  slowest: 160,
  fastest: 520,
  size: 9,
  seconds: 0.7,
  fall: 900,
};
/** A stone hits the armor of an earwig: hard, white sparks that fly fast and go out soon. */
const BOUNCE_SPARKS: Burst = {
  count: 6,
  colors: [glow("#ffffff"), glow("#d9e4ff")],
  slowest: 220,
  fastest: 560,
  size: 3,
  seconds: 0.16,
};
/** The burst of a caterpillar: a cloud of bright acid that flies far, and fades. */
const BLAST_ACID: Burst = {
  count: 44,
  colors: [glow("#d8ff6a"), glow("#a6f03c"), glow("#fff3b0")],
  slowest: 150,
  fastest: 720,
  size: 7,
  seconds: 0.55,
  fall: 250,
};
/** The bright flash of a death. */
const DEATH_SPARKS: Burst = {
  count: 9,
  colors: [glow("#fff3b0"), glow("#ffd36b")],
  slowest: 200,
  fastest: 620,
  size: 5,
  seconds: 0.3,
};
/** Some sparks where a weapon hurts an enemy. */
const HIT_SPARKS: Burst = {
  count: 3,
  colors: [glow("#fff7d1")],
  slowest: 80,
  fastest: 260,
  size: 3.5,
  seconds: 0.2,
};
/** Seven loses a spot: red and black bits, and bright sparks. */
const PLAYER_BITS: Burst = {
  count: 16,
  colors: [new Color("#e0241b"), new Color("#1b1b22"), glow("#ffb3a8")],
  slowest: 150,
  fastest: 560,
  size: 6,
  seconds: 0.5,
  fall: 300,
};
/** Golden sparks where Seven collects pollen. */
const LOOT_SPARKS: Burst = {
  count: 6,
  colors: [glow("#ffe27a"), glow("#ffcf3a")],
  slowest: 60,
  fastest: 300,
  size: 4,
  seconds: 0.35,
};
/** Blue sparks around Seven when a capsule makes his weapons stronger. */
const LEVEL_SPARKS: Burst = {
  count: 26,
  colors: [glow("#7fd0ff"), glow("#2f9bff"), glow("#ffffff")],
  slowest: 120,
  fastest: 520,
  size: 5,
  seconds: 0.5,
};
/** The flash at the end of the barrel. */
const MUZZLE_FLASH: Burst = {
  count: 4,
  colors: [glow("#ffe9a8")],
  slowest: 60,
  fastest: 240,
  size: 5,
  seconds: 0.09,
};

/** The steam of an angry beetle: small white puffs that rise and fade. */
const STEAM: Burst = {
  count: 3,
  colors: [glow("#ffffff"), new Color("#f4f1ea"), new Color("#ffb4a0")],
  slowest: 40,
  fastest: 120,
  size: 8,
  seconds: 0.6,
  fall: -220,
};
/** The stink of a stink bug: murky yellow-green and dark puffs that rise slowly and fade. */
const STINK_PUFFS: Burst = {
  count: 10,
  colors: [new Color("#c9d145"), new Color("#8f9433"), new Color("#5e4d5c")],
  slowest: 30,
  fastest: 140,
  size: 7,
  seconds: 0.6,
  fall: -120,
};
/** The trail of a stink bomb: small, dull puffs. */
const BOMB_TRAIL: Burst = {
  ...STINK_PUFFS,
  count: 1,
  slowest: 5,
  fastest: 30,
  size: 5,
  seconds: 0.45,
};
/** Seven in the stink: green bubbles that rise from him. More of them, the longer he is in it. */
const GAG: Burst = {
  count: 1,
  colors: [new Color("#c9d145"), new Color("#7d8a2a")],
  slowest: 20,
  fastest: 90,
  size: 5,
  seconds: 0.5,
  fall: -260,
};
/** Puffs per second: of the trail of a bomb, of a stink bug that pumps itself up, and of Seven at most. */
const TRAIL_PER_SECOND = 30;
const CHARGE_PER_SECOND = 12;
const GAG_PER_SECOND = 30;
/** The scent glands of a stink bug are this far to the sides of its middle, and this far to its head. */
const GLAND_SIDE = 15;
const GLAND_AHEAD = 5;

/**
 * An angry beetle puffs steam this many times per second. The jets start beside its head: this far in front of
 * its middle, and this far to each side.
 */
const STEAM_PER_SECOND = 6;
const STEAM_REACH = 20;
const STEAM_SIDE = 26;

/** An angry wasp leaves a trail of hot red sparks: this many small bursts per second. */
const RAGE_TRAIL: Burst = {
  count: 3,
  colors: [glow("#ff4a1f"), glow("#ff9a2a")],
  slowest: 20,
  fastest: 110,
  size: 4.5,
  seconds: 0.4,
};
const RAGE_TRAIL_PER_SECOND = 12;

/** The burst of a chestnut rocket: hot sparks that fly far and fast. */
const ROCKET_FIRE: Burst = {
  count: 46,
  colors: [glow("#ffe08a"), glow("#ff9a2a"), glow("#fff6d8")],
  slowest: 200,
  fastest: 900,
  size: 6,
  seconds: 0.45,
};
/** Pieces of the green shell and of the brown nut. They fall. */
const SHELL_PIECES: Burst = {
  count: 22,
  colors: [new Color("#5d9a2c"), new Color("#3f6e1c"), new Color("#7a3a17"), new Color("#cfe27a")],
  slowest: 140,
  fastest: 560,
  size: 7,
  seconds: 0.8,
  fall: 800,
};
/** Dark smoke after the burst of a rocket. It rises slowly. */
const ROCKET_SMOKE: Burst = {
  count: 16,
  colors: [new Color("#4a4540"), new Color("#6b625a"), new Color("#2f2b28")],
  slowest: 30,
  fastest: 200,
  size: 16,
  seconds: 1.1,
  fall: -90,
};
/** The flight of a rocket: smoke and sparks at its back. */
const ROCKET_TRAIL_SMOKE: Burst = {
  count: 1,
  colors: [new Color("#8a8178"), new Color("#b7ada1"), new Color("#5d5650")],
  slowest: 10,
  fastest: 60,
  size: 7,
  seconds: 0.5,
};
const ROCKET_TRAIL_SPARKS: Burst = {
  count: 1,
  colors: [glow("#ffd36b"), glow("#ff8a2a")],
  slowest: 40,
  fastest: 200,
  size: 3,
  seconds: 0.25,
  fall: 600,
};
const ROCKET_SMOKE_PER_SECOND = 70;
const ROCKET_SPARKS_PER_SECOND = 60;
/** The rocket starts: a puff of smoke at the head of Seven. */
const LAUNCH_PUFF: Burst = {
  count: 10,
  colors: [new Color("#b7ada1"), new Color("#e8e2d8"), glow("#ffd36b")],
  slowest: 40,
  fastest: 220,
  size: 7,
  seconds: 0.4,
};
/** The silk bomb leaves a few white fibers on its way. */
const SILK_TRAIL: Burst = {
  count: 1,
  colors: [new Color("#ffffff"), new Color("#e9e6f2")],
  slowest: 5,
  fastest: 40,
  size: 3,
  seconds: 0.4,
  fall: 120,
};
const SILK_TRAIL_PER_SECOND = 24;
/** The net of silk opens: white fibers that float down slowly. */
const SILK_FIBERS: Burst = {
  count: 30,
  colors: [new Color("#ffffff"), new Color("#f4f1ea"), glow("#ffffff")],
  slowest: 60,
  fastest: 420,
  size: 4,
  seconds: 0.7,
  fall: 160,
};
/** The silk of a cocoon tears: white bits fall off the enemy. */
const TORN_SILK: Burst = {
  count: 16,
  colors: [new Color("#ffffff"), new Color("#e9e6f2"), new Color("#d6d2e0")],
  slowest: 40,
  fastest: 220,
  size: 5,
  seconds: 0.7,
  fall: 700,
};

/** The trauma of the screen: 0 is calm, 1 is the strongest shake. An event adds to it, and time takes from it. */
const TRAUMA = {
  rocket: 0.85,
  silk: 0.2,
  bang: 0.1,
  nestBroke: 0.5,
  enemyDied: 0.14,
  armorBroke: 0.25,
  blast: 0.45,
  playerHit: 0.65,
  playerDied: 1,
};
const TRAUMA_PER_SECOND = 1.7;
/** The longest move of the camera, in field units. */
const SHAKE_UNITS = 16;

/** A seed of the "Pusteblume" hits: a few soft white hairs fly off. */
const FLUFF_PUFF: Burst = {
  count: 5,
  colors: [new Color("#fbf9f0"), new Color("#e9e4d4")],
  slowest: 30,
  fastest: 110,
  size: 3,
  seconds: 0.5,
  fall: -40,
};

/** A full lens puffs steam this many times per second, until it is cool. */
const LENS_STEAM_PER_SECOND = 9;
/** The steam of a full lens: a few light puffs that rise from the glass. */
const LENS_STEAM: Burst = {
  count: 2,
  colors: [new Color("#f4f1ea"), new Color("#d9d4cc")],
  slowest: 20,
  fastest: 70,
  size: 7,
  seconds: 0.7,
  fall: -140,
};

/**
 * The number of puffs from `time` to `time + seconds`, at this rate per second. The count comes from the time, not
 * from the frames: the same number per second at each frame rate.
 */
function puffsIn(time: number, seconds: number, perSecond: number): number {
  return Math.floor((time + seconds) * perSecond) - Math.floor(time * perSecond);
}

/** The embers and the smoke at the hot spot of the beam, per second at full focus. */
const BEAM_SPARKS_PER_SECOND = 36;
/** The hot spot throws small glowing embers that fall. */
const EMBERS: Burst = {
  count: 1,
  colors: [glow("#ffd36b"), glow("#ff8a2a"), glow("#fff1c4")],
  slowest: 60,
  fastest: 220,
  size: 3,
  seconds: 0.45,
  fall: 520,
};
/** Thin dark smoke that rises from the hot spot. */
const SMOKE: Burst = {
  count: 1,
  colors: [new Color("#5b524b"), new Color("#3d3631"), new Color("#7a6e62")],
  slowest: 10,
  fastest: 50,
  size: 8,
  seconds: 0.9,
  fall: -160,
};

/**
 * The hot spot of the beam burns: embers and smoke. More focus makes more of them.
 */
function burnBeam(state: GameState, particles: Particles, time: number, seconds: number): void {
  const { beam } = state;
  if (beam === null || (beam.target === null && beam.webCell === null)) return;
  const rate = BEAM_SPARKS_PER_SECOND * (0.3 + 0.7 * beam.focus);
  const count = puffsIn(time, seconds, rate);
  for (let index = 0; index < count; index++) {
    particles.burst(beam.x, beam.toY, index % 3 === 0 ? SMOKE : EMBERS);
  }
}

export function createEffects(seed: number): Effects {
  const particles = createParticles(seed);
  let trauma = 0;
  let time = 0;

  /** The puffs of the stink: the trails of the bombs, the glands of stink bugs that pump themselves up, and Seven in a cloud. */
  const emitStink = (state: GameState, seconds: number) => {
    const trail = puffsIn(time, seconds, TRAIL_PER_SECOND);
    for (const bomb of state.stinkBombs) {
      for (let puff = 0; puff < trail; puff++) particles.burst(bomb.x, bomb.y, BOMB_TRAIL);
    }
    const charge = puffsIn(time, seconds, CHARGE_PER_SECOND);
    for (const enemy of state.enemies) {
      if (enemy.kind !== "stinkbug" || enemy.state !== "charging" || charge === 0) continue;
      for (const side of [-1, 1]) {
        const x = enemy.x + enemy.aimX * GLAND_AHEAD + enemy.aimY * side * GLAND_SIDE;
        const y = enemy.y + enemy.aimY * GLAND_AHEAD - enemy.aimX * side * GLAND_SIDE;
        particles.burst(x, y, { ...BOMB_TRAIL, count: charge });
      }
    }
    const { player } = state;
    const gag = puffsIn(time, seconds, (GAG_PER_SECOND * player.stink) / STINK.hurtSeconds);
    if (gag > 0) particles.burst(player.x, player.y + 20, { ...GAG, count: gag });
  };

  /** The trails of the special shots: smoke and sparks behind a rocket, white fibers behind a silk bomb. */
  const emitTrails = (state: GameState, seconds: number) => {
    const smoke = puffsIn(time, seconds, ROCKET_SMOKE_PER_SECOND);
    const sparks = puffsIn(time, seconds, ROCKET_SPARKS_PER_SECOND);
    const fibers = puffsIn(time, seconds, SILK_TRAIL_PER_SECOND);
    for (const shot of state.specials) {
      if (shot.kind === "silk") {
        if (fibers > 0) particles.burst(shot.x, shot.y, { ...SILK_TRAIL, count: fibers });
        continue;
      }
      // The back of the shell. The smoke stays behind, the sparks fall.
      if (smoke > 0) particles.burst(shot.x, shot.y - 22, { ...ROCKET_TRAIL_SMOKE, count: smoke });
      if (sparks > 0)
        particles.burst(shot.x, shot.y - 18, { ...ROCKET_TRAIL_SPARKS, count: sparks });
    }
  };

  return {
    particles,
    update(state, events, seconds) {
      const { player } = state;
      for (const event of events) {
        switch (event.type) {
          case "enemy-died":
            particles.burst(event.x, event.y, SPLINTERS[event.kind]);
            particles.burst(event.x, event.y, DEATH_SPARKS);
            trauma += event.kind === "nest" ? TRAUMA.nestBroke : TRAUMA.enemyDied;
            if (event.kind === "nest") {
              for (const enemy of state.enemies) {
                if (enemy.kind === "wasp" && enemy.angry) {
                  particles.burst(enemy.x, enemy.y, RAGE_SPARKS);
                }
              }
            }
            break;
          case "blast":
            particles.burst(event.x, event.y, BLAST_ACID);
            trauma += TRAUMA.blast;
            break;
          case "special-fired":
            if (event.kind === "rocket") particles.burst(event.x, event.y, LAUNCH_PUFF);
            break;
          case "rocket-burst":
            particles.burst(event.x, event.y, ROCKET_FIRE);
            particles.burst(event.x, event.y, SHELL_PIECES);
            particles.burst(event.x, event.y, ROCKET_SMOKE);
            trauma += TRAUMA.rocket;
            break;
          case "silk-burst":
            particles.burst(event.x, event.y, SILK_FIBERS);
            trauma += TRAUMA.silk;
            break;
          case "silk-torn":
            particles.burst(event.x, event.y, TORN_SILK);
            break;
          case "enemy-hit": {
            // The beam of the "Brennglas" makes its own embers at its hot spot.
            const enemy = state.enemies.find((candidate) => candidate.id === event.id);
            if (enemy !== undefined && state.beam?.target !== event.id) {
              particles.burst(enemy.x, enemy.y, HIT_SPARKS);
            }
            if (enemy?.kind === "nest") particles.burst(enemy.x, enemy.y, PAPER_SCRAPS);
            break;
          }
          case "wasp-hatched":
            particles.burst(event.x, event.y, HATCH_DUST);
            break;
          case "player-hit":
            particles.burst(player.x, player.y, PLAYER_BITS);
            trauma += TRAUMA.playerHit;
            break;
          case "player-died":
            particles.burst(player.x, player.y, { ...PLAYER_BITS, count: 40, fastest: 800 });
            trauma += TRAUMA.playerDied;
            break;
          case "loot-collected":
            // A bigger clump makes more sparks.
            particles.burst(event.x, event.y, {
              ...LOOT_SPARKS,
              count: LOOT_SPARKS.count + 3 * event.grains,
            });
            break;
          case "capsule-collected":
            particles.burst(player.x, player.y, LEVEL_SPARKS);
            break;
          case "bombard":
            particles.burst(event.x, event.y, BANG);
            trauma += TRAUMA.bang;
            break;
          case "armor-broke": {
            particles.burst(event.x, event.y, ARMOR_PIECES);
            particles.burst(event.x, event.y, DEATH_SPARKS);
            trauma += TRAUMA.armorBroke;
            // The last plate: the beetle gets angry, with a big burst of steam.
            const beetle = state.enemies.find((enemy) => enemy.id === event.id);
            if (beetle?.kind === "beetle" && !hasPlates(beetle)) {
              particles.burst(event.x, event.y, { ...STEAM, count: 24, fastest: 320, size: 13 });
            }
            break;
          }
          case "armor-hit":
            particles.burst(event.x, event.y, BOUNCE_SPARKS);
            break;
          case "stink-bomb":
            particles.burst(event.x, event.y, STINK_PUFFS);
            trauma += TRAUMA.bang;
            break;
          case "stink-cloud":
            // A bigger cloud makes a bigger splash.
            particles.burst(event.x, event.y, {
              ...STINK_PUFFS,
              count: Math.round(event.radius / 5),
              fastest: 60 + event.radius * 1.6,
              size: 9,
            });
            break;
          case "web-hit":
            particles.burst(event.x, event.y, SILK_FLECKS);
            break;
          case "web-torn":
            particles.burst(event.x, event.y, SILK_SHREDS);
            break;
          case "web-mended":
            particles.burst(event.x, event.y, FRESH_SILK);
            break;
          case "seed-shot":
            particles.burst(player.x, player.y + MUZZLE_Y, MUZZLE_FLASH);
            break;
          case "fluff-hit":
            particles.burst(event.x, event.y, FLUFF_PUFF);
            break;
          case "clock-empty":
            // The last seeds leave the clock: a soft white puff at the stalk.
            particles.burst(player.x, player.y + CLOCK.y, {
              ...FLUFF_PUFF,
              count: 12,
              fastest: 160,
            });
            break;
          case "fluff-blown":
            break;
          case "lens-hot":
            // The full lens hisses: a puff of steam comes off the hot glass.
            particles.burst(player.x, player.y + MUZZLE_Y, { ...STEAM, count: 14, fastest: 200 });
            break;
          case "tank-empty":
          case "drum-empty":
          case "special-empty":
          case "wave-cleared":
            break;
        }
      }
      trauma = Math.max(Math.min(trauma, 1) - TRAUMA_PER_SECOND * seconds, 0);
      // An angry beetle (without armor) puffs steam a few times per second, in two jets at the left and the
      // right of its head. The face with the red eyes stays free.
      const puffs = puffsIn(time, seconds, STEAM_PER_SECOND);
      if (puffs > 0) {
        for (const enemy of state.enemies) {
          if (enemy.kind !== "beetle" || hasPlates(enemy) || enemy.state === "waiting") continue;
          for (const side of [-1, 1]) {
            const x = enemy.x + enemy.aimX * STEAM_REACH + enemy.aimY * side * STEAM_SIDE;
            const y = enemy.y + enemy.aimY * STEAM_REACH - enemy.aimX * side * STEAM_SIDE;
            particles.burst(x, y, STEAM);
          }
        }
      }
      burnBeam(state, particles, time, seconds);
      // A full lens steams until it is cool again.
      const steams = puffsIn(time, seconds, LENS_STEAM_PER_SECOND);
      if (steams > 0 && player.weapon === "lens" && player.lensLocked && state.over !== "lost") {
        particles.burst(player.x, player.y + MUZZLE_Y, LENS_STEAM);
      }
      emitStink(state, seconds);
      emitTrails(state, seconds);
      // An angry wasp (its nest is gone) leaves a trail of hot red sparks: the player sees its rage.
      const sparks = puffsIn(time, seconds, RAGE_TRAIL_PER_SECOND);
      if (sparks > 0) {
        for (const enemy of state.enemies) {
          if (enemy.kind === "wasp" && enemy.angry) particles.burst(enemy.x, enemy.y, RAGE_TRAIL);
        }
      }
      time += seconds;
      particles.update(seconds);
    },
    shake() {
      // The square makes a small trauma nearly calm and a large one strong.
      const reach = trauma * trauma * SHAKE_UNITS;
      return { x: Math.sin(time * 61) * reach, y: Math.sin(time * 53 + 1.3) * reach };
    },
    reset() {
      trauma = 0;
      particles.reset();
    },
    dispose: particles.dispose,
  };
}
