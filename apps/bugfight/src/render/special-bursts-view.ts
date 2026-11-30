import {
  AdditiveBlending,
  Color,
  ConeGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  RingGeometry,
  type BufferGeometry,
} from "three";
import { CHESTNUT_ROCKET, SILK_BOMB, type SpecialWeapon } from "../content/weapons.ts";
import { ease } from "../models/pose.ts";
import type { SimEvent } from "../sim/events.ts";
import { createGlowTexture } from "./glow-texture.ts";
import { GLOW, LAYER } from "./stage.ts";

/**
 * The bursts of the special weapons.
 * - The chestnut rocket: a white-hot flash, a ring of fire that flies out to the edge of the burst, and the spines of
 *   the shell that fly out in all directions.
 * - The silk bomb: a web of silk that opens fast to the size of the net, stays for a moment and fades.
 * The sparks, the smoke and the bits come from `effects.ts`.
 */
export type SpecialBurstsView = {
  object: Group;
  update: (events: SimEvent[], seconds: number) => void;
  /** Removes all bursts. For a new game. */
  reset: () => void;
  dispose: () => void;
};

/** The flash and the ring of the rocket last this long. */
const FLASH_SECONDS = 0.16;
const RING_SECONDS = 0.32;
/** The spines fly this long, and start with this speed (field units per second). They get slower. */
const SPINE_SECONDS = 0.5;
const SPINE_SPEED = 1000;
const SPINES = 18;
/** The web opens in this time, stays, and fades until its end. */
const WEB_OPEN_SECONDS = 0.16;
const WEB_SECONDS = 0.9;
/** The web has this many spokes and rings. The rings are polygons, as in a real web. */
const SPOKES = 12;
const RINGS = 4;
/** The width of a thread of the web, in field units. */
const THREAD = 2.4;

const FLASH = new Color("#fff4d6").multiplyScalar(GLOW);
const FIRE = new Color("#ffb24a").multiplyScalar(GLOW);
const SPINE = new Color("#d8ec7f").multiplyScalar(2.2);
/** Silk is a little brighter than white: it shines softly in the glow. */
const SILK = new Color("#ffffff").multiplyScalar(1.35);

/** One spine of the shell that flies out: its direction and its speed at the start. */
type Spine = { mesh: Mesh; angle: number; speed: number };

type Burst = {
  kind: SpecialWeapon;
  group: Group;
  materials: MeshBasicMaterial[];
  /** The rocket: the flash, the ring of fire and the spines. The silk bomb has none of them. */
  flash: Mesh | null;
  ring: Mesh | null;
  spines: Spine[];
  seconds: number;
};

export function createSpecialBurstsView(): SpecialBurstsView {
  const object = new Group();
  object.name = "special-bursts";
  object.position.z = LAYER.particles - 5;

  const glowTexture = createGlowTexture();
  const square = new PlaneGeometry(2, 2);
  const ring: BufferGeometry = new RingGeometry(0.86, 1, 64);
  const spine: BufferGeometry = new ConeGeometry(2.2, 24, 6);
  /** The web: one geometry per ring, in field units. The spokes are long thin squares. */
  const radius = SILK_BOMB.netRadius;
  const webRings = Array.from({ length: RINGS }, (_, index) => {
    const middle = (radius * (index + 1)) / RINGS;
    return new RingGeometry(middle - THREAD / 2, middle + THREAD / 2, SPOKES, 1, Math.PI / SPOKES);
  });
  const spoke = new PlaneGeometry(THREAD, radius);
  let bursts: Burst[] = [];

  const remove = (burst: Burst) => {
    object.remove(burst.group);
    for (const material of burst.materials) material.dispose();
  };
  const clear = () => {
    for (const burst of bursts) remove(burst);
    bursts = [];
  };

  const material = (color: Color, glowing: boolean) =>
    new MeshBasicMaterial({
      color,
      transparent: true,
      depthWrite: false,
      ...(glowing ? { map: glowTexture, blending: AdditiveBlending } : {}),
    });

  const addRocket = (x: number, y: number) => {
    const group = new Group();
    group.position.set(x, y, 0);
    const flash = material(FLASH, true);
    const fire = material(FIRE, false);
    const spines = material(SPINE, false);
    const glow = new Mesh(square, flash);
    const shock = new Mesh(ring, fire);
    group.add(glow, shock);
    const pieces: Spine[] = [];
    for (let index = 0; index < SPINES; index++) {
      const mesh = new Mesh(spine, spines);
      // The spines are not quite even: a little shift of the angle and of the speed for each one.
      const angle = ((index + 0.35 * ((index * 5) % 3)) / SPINES) * 2 * Math.PI;
      // The cone points along +y: the turn points it away from the middle.
      mesh.rotation.z = angle - Math.PI / 2;
      group.add(mesh);
      pieces.push({ mesh, angle, speed: SPINE_SPEED * (0.75 + 0.125 * ((index * 7) % 5)) });
    }
    object.add(group);
    bursts.push({
      kind: "rocket",
      group,
      materials: [flash, fire, spines],
      flash: glow,
      ring: shock,
      spines: pieces,
      seconds: 0,
    });
  };

  const addSilk = (x: number, y: number) => {
    const group = new Group();
    group.position.set(x, y, 0);
    const silk = material(SILK, false);
    for (const geometry of webRings) group.add(new Mesh(geometry, silk));
    for (let index = 0; index < SPOKES; index++) {
      const thread = new Mesh(spoke, silk);
      const angle = (index / SPOKES) * 2 * Math.PI;
      // The square stands along +y from the middle: half its length out.
      thread.position.set((-Math.sin(angle) * radius) / 2, (Math.cos(angle) * radius) / 2, 0);
      thread.rotation.z = angle;
      group.add(thread);
    }
    // A web is never quite round: it turns a little at random places.
    group.rotation.z = (x * 0.013 + y * 0.007) % (Math.PI / SPOKES);
    object.add(group);
    bursts.push({
      kind: "silk",
      group,
      materials: [silk],
      flash: null,
      ring: null,
      spines: [],
      seconds: 0,
    });
  };

  const moveRocket = (burst: Burst) => {
    const [flash, fire, spines] = burst.materials;
    const flashPart = Math.min(burst.seconds / FLASH_SECONDS, 1);
    const ringPart = Math.min(burst.seconds / RING_SECONDS, 1);
    const spinePart = Math.min(burst.seconds / SPINE_SECONDS, 1);
    const blast = CHESTNUT_ROCKET.blastRadius;
    burst.flash?.scale.setScalar(blast * (0.5 + 0.7 * ease(flashPart)));
    // Fast at first, slow at the end, to the edge of the burst.
    burst.ring?.scale.setScalar(blast * (0.25 + 0.8 * (1 - (1 - ringPart) ** 2)));
    for (const { mesh, angle, speed } of burst.spines) {
      // A spine gets slower: its way is speed × time × (1 - part / 2), with the part of its life.
      const way = speed * SPINE_SECONDS * spinePart * (1 - spinePart / 2);
      mesh.position.set(Math.cos(angle) * way, Math.sin(angle) * way, 0);
    }
    if (flash !== undefined) flash.opacity = 1 - flashPart;
    if (fire !== undefined) fire.opacity = 1 - ringPart;
    if (spines !== undefined) spines.opacity = 1 - spinePart * spinePart;
    return burst.seconds < Math.max(RING_SECONDS, SPINE_SECONDS);
  };

  const moveSilk = (burst: Burst) => {
    const open = ease(Math.min(burst.seconds / WEB_OPEN_SECONDS, 1));
    // A small overshoot: the web snaps open.
    burst.group.scale.setScalar(0.15 + 0.85 * open + 0.06 * Math.sin(open * Math.PI));
    const fade = Math.min(Math.max((burst.seconds - 0.35) / (WEB_SECONDS - 0.35), 0), 1);
    const [silk] = burst.materials;
    if (silk !== undefined) silk.opacity = 0.9 * (1 - fade * fade);
    return burst.seconds < WEB_SECONDS;
  };

  return {
    object,
    update(events, seconds) {
      for (const event of events) {
        if (event.type === "rocket-burst") addRocket(event.x, event.y);
        if (event.type === "silk-burst") addSilk(event.x, event.y);
      }
      bursts = bursts.filter((burst) => {
        burst.seconds += seconds;
        const alive = burst.kind === "rocket" ? moveRocket(burst) : moveSilk(burst);
        if (!alive) remove(burst);
        return alive;
      });
    },
    reset: clear,
    dispose() {
      clear();
      glowTexture.dispose();
      square.dispose();
      ring.dispose();
      spine.dispose();
      for (const geometry of webRings) geometry.dispose();
      spoke.dispose();
    },
  };
}
