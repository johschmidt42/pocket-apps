import type { Migration } from "@pocket-apps/core/data-file";
import { z } from "zod";

/** The data of schema version 24 (Bugfight 103.0). The other fields go through as they are. */
const v24 = z.looseObject({
  setup: z.looseObject({
    round: z.looseObject({ waves: z.array(z.array(z.string())) }),
  }),
});

/**
 * Version 25: the whiteflies are out of the game, and the potato beetles come in their place. A free play with whiteflies gets
 * the potato beetles.
 */
export const toV25: Migration = (data) => {
  const { setup, ...rest } = v24.parse(data);
  const { round } = setup;
  const waves = round.waves.map((wave) =>
    wave.map((choice) => (choice === "whiteflies" ? "potatobeetles" : choice)),
  );
  return { ...rest, setup: { ...setup, round: { ...round, waves } } };
};
