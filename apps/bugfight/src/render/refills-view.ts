import {
  AdditiveBlending,
  Color,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  SphereGeometry,
} from "three";
import type { SimEvent } from "../sim/events.ts";
import type { GameState } from "../sim/state.ts";
import { createGlowTexture } from "./glow-texture.ts";
import { LAYER } from "./stage.ts";

/**
 * The stones that come back to the refill drum (`SeedDrum` "refill"): at each kill, its stones fly from the enemy in
 * a bow to Seven, one after the other, and glow. At Seven, each one pops into his drum. The player sees where his
 * stones come from. The sim gave them back already; this is only the picture.
 */
export type RefillsView = {
  object: Group;
  update: (state: GameState, events: SimEvent[], seconds: number) => void;
  /** Forgets the stones in flight: a new game starts. */
  reset: () => void;
  dispose: () => void;
};

/** The time of the flight of a stone, and the time between two stones of one kill. */
const FLIGHT_SECONDS = 0.45;
const STAGGER_SECONDS = 0.08;
/** The height of the bow of a flight, to the side of its line. */
const BOW = 70;
/** The size of a stone and of its glow. */
const STONE = 6;
const GLOW = 26;

type Flight = { fromX: number; fromY: number; age: number; side: number; group: Group };

export function createRefillsView(): RefillsView {
  const object = new Group();
  object.name = "refills";
  object.position.z = LAYER.shots + 10;
  const ball = new SphereGeometry(1, 12, 8);
  const plane = new PlaneGeometry(1, 1);
  const glowTexture = createGlowTexture();
  const stone = new MeshBasicMaterial({ color: new Color("#ffe6a8").multiplyScalar(1.8) });
  const glow = new MeshBasicMaterial({
    map: glowTexture,
    color: "#ffc24a",
    transparent: true,
    opacity: 0.85,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  const flights: Flight[] = [];

  const launch = (x: number, y: number, stones: number) => {
    for (let index = 0; index < stones; index++) {
      const group = new Group();
      const halo = new Mesh(plane, glow);
      halo.scale.setScalar(GLOW);
      const body = new Mesh(ball, stone);
      body.scale.set(STONE * 0.8, STONE * 1.1, STONE * 0.8);
      group.add(halo, body);
      group.visible = false;
      object.add(group);
      // The stones of one kill fly in bows to both sides, and start one after the other.
      flights.push({
        fromX: x,
        fromY: y,
        age: -index * STAGGER_SECONDS,
        side: index % 2 === 0 ? 1 : -1,
        group,
      });
    }
  };

  return {
    object,
    update(state, events, seconds) {
      for (const event of events) {
        if (event.type === "stones-back") launch(event.x, event.y, event.stones);
      }
      const { x, y } = state.player;
      for (let index = flights.length - 1; index >= 0; index--) {
        const flight = flights[index];
        if (flight === undefined) continue;
        flight.age += seconds;
        const part = flight.age / FLIGHT_SECONDS;
        if (part >= 1) {
          object.remove(flight.group);
          flights.splice(index, 1);
          continue;
        }
        flight.group.visible = part >= 0;
        if (part < 0) continue;
        // It flies faster at the end: it falls into the drum.
        const along = part * part;
        const dx = x - flight.fromX;
        const dy = y - flight.fromY;
        const length = Math.hypot(dx, dy) || 1;
        const bow = Math.sin(along * Math.PI) * BOW * flight.side;
        flight.group.position.set(
          flight.fromX + dx * along + (-dy / length) * bow,
          flight.fromY + dy * along + (dx / length) * bow,
          0,
        );
        // At the end it gets smaller: it goes into the drum.
        flight.group.scale.setScalar(part > 0.85 ? (1 - part) / 0.15 : 1);
      }
    },
    reset() {
      for (const flight of flights) object.remove(flight.group);
      flights.length = 0;
    },
    dispose() {
      for (const flight of flights) object.remove(flight.group);
      flights.length = 0;
      ball.dispose();
      plane.dispose();
      glowTexture.dispose();
      stone.dispose();
      glow.dispose();
    },
  };
}
