import { AdditiveBlending, Color, Group, Mesh, MeshBasicMaterial, PlaneGeometry } from "three";
import { SWITCHED } from "../content/lamps.ts";
import { ROACH_LIGHT } from "../content/roachking.ts";
import { clamp, smooth } from "../sim/curves.ts";
import { TICK_SECONDS } from "../sim/field.ts";
import { roachKingOf } from "../sim/roachking.ts";
import type { GameState, Lamp } from "../sim/state.ts";
import { textureOf } from "./canvas-of.ts";
import { flicker } from "./dark-view.ts";
import { createGlowTexture } from "./glow-texture.ts";
import {
  BALL_PICTURE,
  DENT_PICTURE,
  HALL_LAMP_PICTURE,
  HALL_SIDE,
  HALL_TOP,
  paintBall,
  paintDent,
  paintHallLamp,
  paintHallSide,
  paintHallTop,
  paintHotSide,
  paintHotTop,
} from "./roachking-painter.ts";
import { LAYER } from "./stage.ts";

/**
 * The hall of the Cockroach King (`sim/roachking.ts`): his boiler and the hot pipes around the field with the holes of his
 * court and the valves, and his big lamp with the ball at its cord. All comes in with the ground and stays when he is dead.
 * The ball shines while the switch is ready. In phase 3 the pipes glow red, and each run of his body against the boiler
 * leaves a dent. The pictures are painted when the hall shows the first time.
 */
export type RoachKingHallView = {
  object: Group;
  /** `arrival`: the way of the ground that is still to come, in field units. */
  update: (state: GameState, seconds: number, arrival: number) => void;
  /** A new game: the boiler has no dents and is cold again. */
  reset: () => void;
  dispose: () => void;
};

const FLOOR = LAYER.mark - 8;
/** The lamp and its cord hang over the figures and the antennas, and under the shots. */
const LAMP_DEPTH = 130;
/** The pictures of the hall lie over the dark of the cellar: they get their own light. */
const DIM = new Color("#9c8b86");
const BRIGHT = new Color("#fff3dc");
const CORD = "#e9dfc8";
/** The ball is a help for the player: it shines golden. At rest it is dull. */
const READY = "#ffce5a";
const DULL = new Color("#59617a");
/** The dents, one after the other: their places on the boiler and their turns. */
const DENTS = [
  { x: -18, y: 296, turn: 0 },
  { x: 62, y: 318, turn: 1.9 },
  { x: -88, y: 322, turn: 4 },
  { x: 24, y: 356, turn: 2.8 },
] as const;

/** The swing of the ball after a pull: sideways, in field units. It gets less and less. */
function swingOf(lamp: Lamp): number {
  const left = (lamp.swingTicks * TICK_SECONDS) / SWITCHED.swingSeconds;
  return Math.sin((1 - left) * 19) * 34 * left * left;
}

export function createRoachKingHallView(): RoachKingHallView {
  const object = new Group();
  object.name = "roachking-hall";
  object.visible = false;
  let parts: ReturnType<typeof paint> | null = null;
  let time = 0;
  let heat = 0;
  let dents = 0;

  const paint = () => {
    const planes: PlaneGeometry[] = [];
    const glowTexture = createGlowTexture();
    const textures = [glowTexture];
    const materials: MeshBasicMaterial[] = [];
    const place = (
      map: typeof glowTexture | null,
      [width, height]: readonly [number, number],
      [x, y, z]: readonly [number, number, number],
      additive = false,
    ) => {
      const plane = new PlaneGeometry(width, height);
      const material = new MeshBasicMaterial({
        ...{ map, transparent: true, depthWrite: false },
        ...(additive ? { blending: AdditiveBlending } : {}),
      });
      const mesh = new Mesh(plane, material);
      mesh.position.set(x, y, z);
      object.add(mesh);
      planes.push(plane);
      materials.push(material);
      return mesh;
    };
    const picture = (canvas: HTMLCanvasElement) => {
      const texture = textureOf(canvas);
      textures.push(texture);
      return texture;
    };
    const side = [HALL_SIDE.width, HALL_SIDE.height] as const;
    const top = [HALL_TOP.width, HALL_TOP.height] as const;
    const hotSide = picture(paintHotSide());
    const floor = [
      place(picture(paintHallSide(-1)), side, [-HALL_SIDE.x, 0, FLOOR]),
      place(picture(paintHallSide(1)), side, [HALL_SIDE.x, 0, FLOOR]),
      place(picture(paintHallTop()), top, [0, HALL_TOP.y, FLOOR + 0.5]),
    ];
    const hot = [
      place(hotSide, side, [-HALL_SIDE.x, 0, FLOOR + 0.2], true),
      place(hotSide, side, [HALL_SIDE.x, 0, FLOOR + 0.2], true),
      place(picture(paintHotTop()), top, [0, HALL_TOP.y, FLOOR + 1], true),
    ];
    const dent = picture(paintDent());
    const hollows = DENTS.map(({ x, y, turn }) => {
      const mesh = place(dent, [DENT_PICTURE, DENT_PICTURE], [x, y, FLOOR + 0.8]);
      mesh.rotation.z = turn;
      return mesh;
    });
    const cordEdge = place(null, [1, 1], [0, 0, LAMP_DEPTH - 3]);
    cordEdge.material.color.set("#1a0d10");
    const cord = place(null, [1, 1], [0, 0, LAMP_DEPTH - 2]);
    const shine = place(glowTexture, [1, 1], [0, 0, LAMP_DEPTH - 4], true);
    shine.material.color.set(READY);
    const ball = place(picture(paintBall()), [BALL_PICTURE, BALL_PICTURE], [0, 0, LAMP_DEPTH - 1]);
    const halo = place(glowTexture, [1, 1], [0, 0, LAMP_DEPTH - 5], true);
    halo.material.color.set("#ffdf9e");
    const lampSize = [HALL_LAMP_PICTURE, HALL_LAMP_PICTURE] as const;
    const lamp = place(picture(paintHallLamp()), lampSize, [0, 0, LAMP_DEPTH]);
    return {
      planes,
      textures,
      materials,
      floor,
      hot,
      hollows,
      cord,
      cordEdge,
      shine,
      ball,
      halo,
      lamp,
    };
  };

  /** The lamp, its cord and the ball. */
  const hang = (view: NonNullable<typeof parts>, lamp: Lamp) => {
    const ball = lamp.ball ?? ROACH_LIGHT.ball;
    const ready = lamp.flareTicks === 0 && lamp.restTicks === 0;
    const light = smooth(lamp.shine);
    const beat = flicker("hall", lamp.id, time);
    const swing = swingOf(lamp);
    const at = { x: ball.x + swing, y: ball.y - Math.abs(swing) * 0.15 };
    // The whole hall moves with the ground: in it, the lamp hangs still.
    const lampY = lamp.homeY;
    view.lamp.position.x = lamp.x;
    view.lamp.position.y = lampY;
    view.lamp.rotation.z = swing * 0.0016;
    view.lamp.material.color.setScalar(0.46 + 0.54 * light);
    view.halo.position.x = lamp.x;
    view.halo.position.y = lampY;
    view.halo.scale.setScalar(640 + 240 * light);
    view.halo.material.opacity = 0.95 * light * beat;
    // The cord goes from the rim of the lamp to the ball.
    const from = { x: lamp.x - 34, y: lampY - 60 };
    const long = Math.hypot(at.x - from.x, at.y - from.y);
    for (const [cord, wide] of [
      [view.cord, 4],
      [view.cordEdge, 9],
    ] as const) {
      cord.position.x = (from.x + at.x) / 2;
      cord.position.y = (from.y + at.y) / 2;
      cord.rotation.z = Math.atan2(at.y - from.y, at.x - from.x);
      cord.scale.set(long, wide, 1);
    }
    view.cord.material.color.set(CORD).multiplyScalar(ready ? 1 : 0.6);
    const pulse = 0.5 + 0.5 * Math.sin(time * 4.2);
    view.ball.position.x = at.x;
    view.ball.position.y = at.y;
    view.ball.scale.setScalar(ready ? 1.12 + 0.07 * pulse : 0.94);
    if (ready) view.ball.material.color.set("#ffffff");
    else view.ball.material.color.copy(DULL).lerp(BRIGHT, light * 0.8);
    view.shine.position.x = at.x;
    view.shine.position.y = at.y;
    view.shine.scale.setScalar(150 + 34 * pulse);
    view.shine.material.opacity = ready ? 0.6 + 0.3 * pulse : 0;
    return light;
  };

  return {
    object,
    update(state, seconds, arrival) {
      // The waiting boss of a new game behind the map of the campaign brings no hall.
      const boss = roachKingOf(state);
      object.visible = state.wave.roachKing !== undefined && boss?.state !== "waiting";
      if (!object.visible) return;
      parts ??= paint();
      time += seconds;
      object.position.y = arrival;
      const [lamp] = state.lamps;
      const light = lamp === undefined ? 0 : hang(parts, lamp);
      const beat = 0.5 + 0.5 * Math.sin(time * 3.1);
      for (const { material } of parts.floor) material.color.copy(DIM).lerp(BRIGHT, light);
      // The boiler gets too hot in his last phase. When he is dead, it cools down.
      const hot = boss?.phase === 3 && boss.state !== "raging" ? 1 : 0;
      heat = clamp(heat + Math.sign(hot - heat) * seconds * 0.6, 0, 1);
      for (const mesh of parts.hot) {
        // The first pictures show the glow once, so that no frame of the fight waits for it.
        mesh.visible = heat > 0 || arrival > 0;
        mesh.material.opacity = heat * (0.38 + 0.24 * beat);
      }
      dents = Math.max(dents, boss?.dents ?? 0);
      parts.hollows.forEach((mesh, index) => {
        mesh.visible = index < dents;
        mesh.material.color.copy(DIM).lerp(BRIGHT, light);
      });
    },
    reset() {
      heat = 0;
      dents = 0;
    },
    dispose() {
      if (parts === null) return;
      for (const each of [...parts.planes, ...parts.textures, ...parts.materials]) each.dispose();
    },
  };
}
