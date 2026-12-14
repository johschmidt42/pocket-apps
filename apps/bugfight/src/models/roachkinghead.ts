import { ROACH_KING, ROACH_KING_HEAD } from "../content/roachking.ts";
import { ANGRY, bossFlash, DAZED, FURIOUS, mixMood, SURPRISED } from "./boss-face.ts";
import { type Figure, type FigureInput, type FigurePose, type Part } from "./model.ts";
import { addPoses, bothSides, ease, wave, type Pose } from "./pose.ts";
import { KING_SIZE, kingFace, kingHead, moustache, PALE } from "./roachking-parts.ts";

// The head of the Cockroach King without its body (phase 2). It stands on its long antennas (`render/roachking-feelers.ts`),
// hops, curses and gives orders. It has no crown: that stays on the neck. `sick` in the input is its confusion (0 to 1).

const STAR = "#cfefff";

const root: Part = {
  name: "figure",
  parts: [
    {
      name: "body",
      parts: [
        kingHead([0, 7, 0]),
        {
          // The end of its neck.
          name: "neck",
          at: [0, 11, -3],
          shape: { kind: "sphere", size: [6, 4, 4] },
          color: PALE,
        },
        {
          name: "stars",
          at: [0, 2, 26],
          parts: [0, 1, 2].map((index): Part => ({
            name: `star-${String(index)}`,
            at: [
              Math.cos((index * 2 * Math.PI) / 3) * 18,
              Math.sin((index * 2 * Math.PI) / 3) * 11,
              0,
            ],
            parts: [0, 1].map((bar): Part => ({
              name: `star-${String(index)}-${String(bar)}`,
              turn: [0, 0, (bar * Math.PI) / 2],
              shape: { kind: "sphere", size: [1.4, 5, 0.6] },
              color: STAR,
              surface: "flat",
              outline: false,
              shines: true,
            })),
          })),
        },
      ],
    },
  ],
};

/** The head on its stilts: it sways, and its moustache twitches. `stars` shows its confusion. */
function base(input: FigureInput, stars: number): Pose {
  const { time } = input;
  return addPoses(moustache(time, 0, 2), {
    figure: { grow: KING_SIZE },
    crown: { grow: 0 },
    stars: { grow: stars, turn: [0, 0, time * (3 + 4 * stars)] },
    body: { turn: [0, 0, 0.06 * wave(time, 0.9)], move: [0, 0.8 * wave(time, 1.8), 0] },
  });
}

function poseOf(input: FigureInput): Pose {
  const t = input.motionTime;
  const { time } = input;
  const confused = input.sick ?? 0;
  const still = base(input, confused > 0.25 ? confused : 0);
  switch (input.motion) {
    case "pop": {
      // It turns over once in the air, with a very surprised face.
      const part = Math.min(t / ROACH_KING_HEAD.popSeconds, 1);
      return addPoses(still, kingFace(input, SURPRISED, 0.9), moustache(time, 1, 8), {
        figure: {
          turn: [0, 0, 2 * Math.PI * ease(part)],
          grow: 1 + 0.5 * Math.sin(part * Math.PI),
        },
      });
    }
    case "hop": {
      const part = Math.min(t / ROACH_KING_HEAD.hopSeconds, 1);
      const high = Math.sin(part * Math.PI);
      return addPoses(still, kingFace(input, ANGRY, 0.2 * high), {
        figure: { grow: 1 + 0.17 * high },
        body: { grow: [1 - 0.06 * high, 1 + 0.08 * high, 1] },
      });
    }
    case "point": {
      const shout = 0.4 + 0.5 * Math.abs(wave(t, 3.4));
      return addPoses(still, kingFace(input, FURIOUS, shout), moustache(time, 0.7, 8), {
        body: { move: [0, -2 * shout, 0], grow: 1 + 0.06 * shout },
      });
    }
    case "confused":
      return addPoses(
        base(input, 1),
        kingFace(input, SURPRISED, 0.5),
        bothSides("pupil-right", {
          move: [2.6 * wave(t, 1.6), 2.6 * wave(t, 1.6, 0.25), 0],
        }),
        { body: { turn: [0, 0, 0.35 * wave(t, 1.1)] } },
      );
    case "blinded":
      return addPoses(
        still,
        kingFace(input, DAZED, 0.6 + 0.2 * wave(t, 5)),
        bothSides("eye-right", { grow: [1, 0.2, 1] }),
        moustache(time, -0.5, 8),
        { body: { move: [wave(t, 12), -3, 0], turn: [0, 0, 0.12 * wave(t, 1.4)] } },
      );
    case "curse": {
      const { warnSeconds, everySeconds } = ROACH_KING.curse;
      const spits = Math.max(wave(t - warnSeconds, 1 / everySeconds, 0.25), 0);
      const swell = t < warnSeconds ? ease(t / warnSeconds) : spits;
      return addPoses(still, kingFace(input, FURIOUS, swell), moustache(time, swell, 9), {
        body: { grow: [1 + 0.13 * swell, 1 + 0.08 * swell, 1], move: [wave(t, 15), 0, 0] },
      });
    }
    default:
      return addPoses(still, kingFace(input, mixMood(ANGRY, FURIOUS, 0.3)), {
        body: { turn: [0, 0, 0.05 * wave(time, 2.2)] },
      });
  }
}

const pose = (input: FigureInput): FigurePose => ({
  parts: poseOf(input),
  flash: bossFlash(0, input),
});

export const roachKingHead: Figure = {
  name: "roachkinghead",
  label: "Kopf des Schabenkönigs",
  spec: { root, shine: 0.7 },
  motions: [
    { name: "stand", label: "Stehen", seconds: null },
    { name: "pop", label: "Abspringen", seconds: null },
    { name: "hop", label: "Hüpfen", seconds: null },
    { name: "point", label: "Befehl", seconds: null },
    { name: "confused", label: "Verwirrt", seconds: null },
    { name: "blinded", label: "Geblendet", seconds: null },
    { name: "curse", label: "Fluchen", seconds: null },
    { name: "death", label: "Tod", seconds: 0.5 },
  ],
  pose,
};
