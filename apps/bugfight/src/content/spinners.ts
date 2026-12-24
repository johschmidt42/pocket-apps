/**
 * Two spiders of the cave (chapter 8): the whip spider and the spitting spider. None of them flies: the whip spider rides
 * on a slab of slate that hangs in silk, the spitting spider walks on a rope of silk across the field. All lengths are in
 * field units, all times in seconds, all speeds in field units per second. The hit points are for the gear of Seven at the
 * start of chapter 8 (the end gear of chapter 7): the chapter needs no more factor for them.
 */

/** The whip spiders of a wave: how many, and the height of the highest slab. */
export type WhipSpiderGroup = { count: number; top: number };

/** The spitting spiders of a wave: how many, and the height of the highest rope. */
export type SpitterGroup = { count: number; top: number };

/**
 * The whip spider ("Geißelspinne", Amblypygi): flat and wide as a crab, with two front legs that are several times as long
 * as its body. It sees badly: it feels its way with them, slowly, in the dark. In the game, its thin legs feel over the
 * field. A leg that touches Seven tells it where he is: then it strikes next. It lets its slab down, draws one leg back and
 * cracks it as a whip in a wide arc. The whip hurts along its line, and its tip throws a curved row of drops.
 */
export const WHIP_SPIDER = {
  radius: 33,
  hitPoints: 820,
  /** Its slab comes down out of the top edge, this far apart in time. */
  entryGapSeconds: 0.55,
  entrySeconds: 1.5,
  /** The places of the slabs: `width` of the field, and each second one `rowGap` lower. They swing slowly. */
  width: 0.78,
  rowGap: 105,
  swing: { side: 58, sideSeconds: 7.4, up: 13, upSeconds: 4.3 },
  /**
   * The two legs feel over the field: each one goes to and fro between `inner` and `outer` (radians from the front of the
   * spider) in `seconds`. A tip that is nearer than `touch` to Seven touches him: it hurts nothing, but the spider
   * strikes next.
   */
  feel: { long: 285, inner: 0.12, outer: 1.25, seconds: 5.2, touch: 58 },
  /** The strikes: each `everySeconds`, the next spider strikes, and at most `most` strike at the same time. */
  strike: { firstSeconds: 1.6, everySeconds: 1.05, touchedSeconds: 0.12, most: 2 },
  /**
   * The warning: it draws one leg back for `seconds`. For the first part (`aimPart`), the arc follows Seven, then it is
   * fixed. Meanwhile its slab comes down so far that Seven is at `near` of the reach of the whip, but at most `lower`.
   */
  coil: { seconds: 0.95, aimPart: 0.5, near: 0.72, lower: 300, back: 0.62, long: 0.5 },
  /**
   * The crack: the whip is `long`, and it sweeps `spread` radians to each side of its aim in `seconds`. Its line hurts:
   * `half` is half its width. Its tip throws `drops` drops.
   */
  crack: { long: 470, spread: 0.92, seconds: 0.4, half: 9, drops: 8 },
  /** A drop flies away from the spider with `out`, and with the whip with `along`. */
  drop: { out: 235, along: 105, radius: 9 },
  /** After the crack, the leg lies limp for `seconds`: the spider takes `damage` times the damage. */
  limp: { seconds: 1.5, damage: 1.7 },
  /** The slab goes up again in this time. */
  hoistSeconds: 1.1,
};

/**
 * The spitting spider ("Speispinne", Scytodes): a slow spider with a high, spotted dome. The dome holds glue. It shakes its
 * head fast from side to side and spits two threads of glue in a zigzag, in a part of a second. In the game, the zigzag
 * stays in the air for some seconds as a sticky ribbon: it hurts at a touch, and it holds nobody. Stones cut it piece by
 * piece. Several spiders make a maze that changes.
 */
export const SPITTER = {
  radius: 29,
  hitPoints: 580,
  entryGapSeconds: 0.5,
  /**
   * The ropes: one for each `share` spiders, `rowGap` under the last one. Each rope hangs `slant` lower at one side, and in
   * its middle `sag` lower.
   */
  rope: { share: 2, rowGap: 105, slant: 46, sag: 30, inSeconds: 0.9 },
  /** Its walk on the rope: `speed`, to `edge` before the side edge. Two spiders on a rope turn at the distance `room`. */
  walk: { speed: 74, edge: 150, room: 125 },
  /** The spits: each `everySeconds`, the next spider spits. With `fewFrom` or fewer, it is `fewSeconds`. */
  spit: { firstSeconds: 1.4, everySeconds: 1.3, fewFrom: 2, fewSeconds: 1.9 },
  /** The warning: its dome swells for `seconds`. After the part `aimPart`, its aim is fixed, and a fine line shows it. */
  swell: { seconds: 0.8, aimPart: 0.45 },
  /** Each second ribbon goes this far to a side of Seven: it closes a way, and it does not hit him. */
  aside: 235,
  /**
   * The ribbon: it flies out with `speed`, `past` farther than Seven, but at least `least` and at most `most` long. It has a
   * corner each `step`, `wide` to each side. `half` is half its thickness. It sinks slowly with `sink`.
   */
  ribbon: {
    speed: 1500,
    past: 120,
    least: 300,
    most: 780,
    step: 62,
    wide: 47,
    half: 8,
    sink: 13,
    /** It is sticky for `seconds`, then it is dry (it hurts no more) and falls apart in `drySeconds`. */
    seconds: 4.6,
    drySeconds: 0.7,
    /** A piece between two corners takes this much damage. Then it is cut. */
    pieceHitPoints: 18,
  },
  /** It rests on its rope after a spit. */
  restSeconds: 0.7,
};
