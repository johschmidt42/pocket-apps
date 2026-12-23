import { Group, PlaneGeometry } from "three";
import { ant } from "../models/ant.ts";
import type { Figure } from "../models/model.ts";
import type { Point } from "../sim/enemy-helpers.ts";
import type { SimEvent } from "../sim/events.ts";
import { FRONT_FIELD, type Field } from "../sim/field.ts";
import { cosmeticRandom } from "./cosmetic-random.ts";
import { createFigureView, type FigureView, type PartPlace } from "./figure-view.ts";
import { slidOf } from "./enemies-view.ts";
import { createInstances, MARK_VERTEX } from "./mark-instances.ts";
import {
  fadeOf,
  fallSize,
  flown,
  pieceOf,
  remainsOf,
  REMAINS_LOOK,
  spreadOf,
  stainCode,
  type Remains,
} from "./remains.ts";
import { LAYER } from "./stage.ts";

/**
 * The remains of shot enemies (`remains.ts`): the legs and the wings that hits tore off, and the stains where enemies
 * died. A part flies away from the body, turns, and falls to the ground. There it lies, and it goes with the ground.
 * A stain splashes on the ground a moment after the death, when the body is down, and goes with the ground too.
 */
export type RemainsView = {
  object: Group;
  /** A part tore off the figure `figure` of an enemy: it is at `place`, and the middle of the enemy is at `body`. */
  shed: (figure: Figure, part: string, place: PartPlace, body: Point, push: Point) => void;
  /**
   * The size of the figure of an enemy that died now (`FigureView.bodySize()`), before the update with its death: its
   * stain gets as large as it looked.
   */
  measured: (id: number, size: number) => void;
  /** `flow`: the way of the ground since the last update, in field units. `seconds` since then. */
  update: (events: SimEvent[], flow: number, seconds: number, field?: Field) => void;
  reset: () => void;
  dispose: () => void;
};

/** A flying part goes this much nearer to the camera than the ground: over the shade of the clouds, under the enemies. */
const FLYING_Z = LAYER.weather + 30;
/** A part on the ground, and the stains under it. */
const LANDED_Z = LAYER.workers - 2;
const STAIN_Z = LAYER.workers - 4;
/** A part or a stain that the ground took this far under the field is gone. */
const GONE_BELOW = 80;

/**
 * A stain. `vLook`: how far it spread (0 to 1), how clear it is, its seed, and its color (`stainCode()`). A
 * blob with a wavy edge and drops around it. The edge is darker (it dries first), and the wet middle shines. The
 * haze of the scene lies over it, as over the ground.
 */
const STAIN_FRAGMENT = /* glsl */ `
  uniform float time;
  varying vec2 vUv;
  varying vec4 vLook;
  float hash(float n) {
    return fract(sin(n) * 43758.5453);
  }
  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    float spread = vLook.x;
    float seed = vLook.z;
    float angle = atan(p.y, p.x);
    float far = length(p);
    // A round middle with a soft wobble, and some narrow spikes where the juice splashed out.
    float rim = 0.38 + 0.05 * sin(2.0 * angle + seed * 6.0) + 0.03 * sin(5.0 * angle + seed * 11.0);
    float drops = 0.0;
    for (int i = 0; i < 6; i++) {
      float n = float(i);
      float spikeAngle = seed * 40.0 + n * 1.0472 + (hash(seed + n) - 0.5) * 0.9;
      float gap = atan(sin(angle - spikeAngle), cos(angle - spikeAngle));
      // Some spikes are long, the others are only a bump of the edge.
      float long_ = hash(seed * 3.1 + n);
      float reach = long_ > 0.45 ? 0.1 + 0.34 * (long_ - 0.45) / 0.55 : 0.04 * long_;
      rim += reach * exp(-pow(gap * (5.0 + 5.0 * hash(seed * 5.7 + n)), 2.0));
      // A drop at the end of the spike, and a smaller one farther out.
      vec2 way = vec2(cos(spikeAngle), sin(spikeAngle));
      float size = 0.035 + 0.045 * hash(seed * 7.3 + n);
      drops = max(drops, 1.0 - smoothstep(size - 0.015, size + 0.005, length(p - way * (0.36 + reach + size * 1.6) * spread)));
      float far_ = 0.5 * size;
      drops = max(drops, 1.0 - smoothstep(far_ - 0.012, far_ + 0.004, length(p - way * (0.5 + reach + size * 3.5) * spread)));
    }
    rim *= spread;
    float body = 1.0 - smoothstep(rim - 0.03, rim + 0.008, far);
    // The color in 6 bits for each of red, green and blue. The edge is darker. Then from sRGB to the linear colors.
    float code = floor(vLook.w + 0.5);
    vec3 wet = vec3(floor(code / 4096.0), mod(floor(code / 64.0), 64.0), mod(code, 64.0)) / 63.0;
    vec3 dry = pow(wet * 0.45, vec3(2.2));
    wet = pow(wet, vec3(2.2));
    // The edge is darker (it dries first). The wet middle is lighter, and it shines.
    float deep = clamp((rim - far) / 0.1, 0.0, 1.0);
    vec3 color = mix(dry, wet, body > 0.5 ? smoothstep(0.0, 1.0, deep) : 0.4);
    float gloss = 1.0 - smoothstep(0.02, 0.12 * spread, length(p - vec2(-0.1, 0.12) * spread));
    color = mix(color, vec3(1.0), gloss * body * 0.55);
    float alpha = max(body, drops) * vLook.y * 0.9;
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(color, alpha);
    #include <colorspace_fragment>
  }
`;

type Piece = {
  figure: FigureView;
  /** Where it came off, and its direction and speed away from the body. */
  from: Point;
  aim: Point;
  speed: number;
  /** Its place on the ground after it landed. */
  x: number;
  y: number;
  turn: number;
  spin: number;
  size: number;
  seconds: number;
};

type Stain = {
  x: number;
  y: number;
  size: number;
  turn: number;
  seed: number;
  /** Its color, for the shader (`stainCode()`). */
  code: number;
  seconds: number;
};

/** The width of a stain: from the size of the figure, if the view knows it and the kind is no boss. */
function widthOf(remains: Remains, size: number | undefined): number {
  return remains.splash !== null && size !== undefined && size > 0
    ? remains.splash * size
    : remains.size;
}

export function createRemainsView(seed: number): RemainsView {
  const object = new Group();
  object.name = "remains";
  const random = cosmeticRandom(seed);
  const time = { value: 0 };
  const plane = new PlaneGeometry(1, 1);
  const stainShapes = createInstances(
    plane,
    REMAINS_LOOK.mostStains,
    MARK_VERTEX,
    STAIN_FRAGMENT,
    time,
  );
  stainShapes.mesh.name = "stains";
  stainShapes.mesh.position.z = STAIN_Z;
  object.add(stainShapes.mesh);
  // A piece that nobody sees, see-through as a piece on the ground. The view prepares the programs of its scene at
  // the start (`view.ts`), and the programs of a figure stay (`FigureView.dispose`). Else the first piece that fades
  // compiles them, in the middle of the fight.
  const sample = pieceOf(ant, "leg-mid-left");
  const sampleView = sample === null ? null : createFigureView(sample);
  if (sampleView !== null) {
    sampleView.fade(REMAINS_LOOK.landedOpacity);
    sampleView.object.visible = false;
    sampleView.object.name = "remains-sample";
    object.add(sampleView.object);
  }
  let pieces: Piece[] = [];
  /** Under this height, all is gone: the lower edge of the field of the last update. */
  let lowest = FRONT_FIELD.bottom - GONE_BELOW;
  let stains: Stain[] = [];
  /** The sizes of the figures of the enemies that died since the last update (`measured()`). */
  const sizes = new Map<number, number>();

  const remove = (piece: Piece) => {
    object.remove(piece.figure.object);
    piece.figure.dispose();
  };

  const movePiece = (piece: Piece, flow: number, seconds: number): boolean => {
    piece.seconds += seconds;
    const { flySeconds, landedShade, lieSeconds, fadeSeconds } = REMAINS_LOOK;
    const { object: shown } = piece.figure;
    if (piece.seconds < flySeconds) {
      const way = flown(piece.speed, piece.seconds);
      piece.x = piece.from.x + piece.aim.x * way;
      piece.y = piece.from.y + piece.aim.y * way;
      piece.turn += piece.spin * seconds * (1 - piece.seconds / flySeconds);
      // It tumbles in the air: at times, a wing shows its thin edge.
      shown.rotation.x = Math.sin(piece.seconds * 17) * 1.1 * (1 - piece.seconds / flySeconds);
      shown.position.z = FLYING_Z;
    } else {
      piece.y -= flow;
      shown.rotation.x = 0;
      shown.position.z = LANDED_Z;
      piece.figure.shade(landedShade);
    }
    shown.position.x = piece.x;
    shown.position.y = piece.y;
    shown.rotation.z = piece.turn;
    shown.scale.setScalar(piece.size * fallSize(piece.seconds));
    const clear = fadeOf(piece.seconds, flySeconds + lieSeconds, fadeSeconds);
    // On the ground, it is a little see-through: it does not shine as a thing in the air.
    piece.figure.fade(clear * (piece.seconds < flySeconds ? 1 : REMAINS_LOOK.landedOpacity));
    return clear > 0 && piece.y > lowest;
  };

  return {
    object,
    shed(figure, part, place, body, push) {
      const shape = pieceOf(figure, part);
      if (shape === null) return;
      const view = createFigureView(shape);
      // Away from the middle of the body, a little to one side, and with the blow that hit it.
      const out = Math.atan2(place.y - body.y, place.x - body.x) + (random() - 0.5) * 1.2;
      const speed = REMAINS_LOOK.slowest + (REMAINS_LOOK.fastest - REMAINS_LOOK.slowest) * random();
      const toX = Math.cos(out) * speed + push.x;
      const toY = Math.sin(out) * speed + push.y;
      const total = Math.hypot(toX, toY);
      const piece: Piece = {
        figure: view,
        from: { x: place.x, y: place.y },
        aim: total > 0 ? { x: toX / total, y: toY / total } : { x: 0, y: 1 },
        speed: total,
        x: place.x,
        y: place.y,
        turn: place.turn,
        spin: (random() < 0.5 ? -1 : 1) * REMAINS_LOOK.spin * (0.6 + 0.8 * random()),
        size: place.size,
        seconds: 0,
      };
      object.add(view.object);
      movePiece(piece, 0, 0);
      pieces.push(piece);
      while (pieces.length > REMAINS_LOOK.mostPieces) {
        const oldest = pieces.shift();
        if (oldest !== undefined) remove(oldest);
      }
    },
    measured(id, size) {
      sizes.set(id, size);
    },
    update(events, flow, seconds, field = FRONT_FIELD) {
      lowest = field.bottom - GONE_BELOW;
      time.value += seconds;
      for (const event of events) {
        if (event.type !== "enemy-died") continue;
        const remains = remainsOf(event.kind);
        if (remains === null) continue;
        // The body slides on with the blow of the hit until it is down (`enemies-view.ts`).
        const slid = slidOf(event.push ?? { x: 0, y: 0 }, remains.stainDelay);
        stains.push({
          x: event.x + slid.x,
          y: event.y + slid.y,
          size: widthOf(remains, sizes.get(event.id)) * (0.85 + 0.3 * random()),
          turn: random() * Math.PI * 2,
          seed: random() * 10,
          code: stainCode(remains.stain),
          seconds: -remains.stainDelay,
        });
      }
      sizes.clear();
      while (stains.length > REMAINS_LOOK.mostStains) stains.shift();
      pieces = pieces.filter((piece) => {
        const stays = movePiece(piece, flow, seconds);
        if (!stays) remove(piece);
        return stays;
      });
      const { stainSeconds, stainFadeSeconds } = REMAINS_LOOK;
      stains = stains.filter((stain) => {
        stain.seconds += seconds;
        if (stain.seconds > 0) stain.y -= flow;
        return stain.y > lowest && fadeOf(stain.seconds, stainSeconds, stainFadeSeconds) > 0;
      });
      stainShapes.clear();
      for (const stain of stains) {
        if (stain.seconds <= 0) continue;
        stainShapes.add([stain.x, stain.y, stain.size, stain.size], stain.turn, [
          spreadOf(stain.seconds),
          fadeOf(stain.seconds, stainSeconds, stainFadeSeconds),
          stain.seed,
          stain.code,
        ]);
      }
      stainShapes.done();
    },
    reset() {
      for (const piece of pieces) remove(piece);
      pieces = [];
      stains = [];
      sizes.clear();
      stainShapes.clear();
      stainShapes.done();
    },
    dispose() {
      for (const piece of pieces) piece.figure.dispose();
      stainShapes.dispose();
      plane.dispose();
    },
  };
}
