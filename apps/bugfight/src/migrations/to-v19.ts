import type { Migration } from "@pocket-apps/core/data-file";
import { z } from "zod";

/** The data of schema version 18 (Bugfight 87.0 to 89.2). The fields go through as they are. */
const v18 = z.looseObject({
  setup: z.looseObject({}),
  graphics: z.looseObject({}),
  sound: z.object({ music: z.number(), effects: z.number(), muted: z.boolean() }),
  campaign: z.looseObject({
    specials: z.object({
      owned: z.array(z.string()),
      worn: z.array(z.string()),
      places: z.number(),
    }),
  }),
});

/**
 * Version 19 (90.0): the aim of the barrels is a setting (`barrelAim`, the user's wish, 2026-12-21): straight, or the
 * swivel barrels that turn to the side to which Seven flies. An old file gets the straight barrels, as before. And the
 * setup keeps the parts of the "Kernspucker" in the free play (`setup.gear`, the user's wish, 2026-12-21): an old file
 * gets no way on any part, as the free play had before. The setup also keeps the steps of the magazine and of the
 * charges in the free play (`setup.upgrades`, the user's wish, 2026-12-21): an old file gets no step. The setting of
 * the drops of the round is gone (the talismans do this now): the schema drops the old field. The music and the sounds
 * have a switch each (`musicOn`, `effectsOn`, the user's wish, 2026-12-21: the key M for the music, the key N for the
 * sounds): an old file that was muted gets both off. Seven has the silk bomb from the start of the campaign (the user's
 * wish, 2026-12-21: no choice in the tutorial): an old file in which he owns no special weapon yet gets the silk bomb.
 */
export const toV19: Migration = (data) => {
  const old = v18.parse(data);
  const { muted, ...volume } = old.sound;
  const { specials } = old.campaign;
  return {
    ...old,
    campaign: {
      ...old.campaign,
      specials:
        specials.owned.length > 0 ? specials : { ...specials, owned: ["silk"], worn: ["silk"] },
    },
    sound: { ...volume, musicOn: !muted, effectsOn: !muted },
    setup: {
      ...old.setup,
      gear: {
        forks: { core: "plain", coat: "none", barrel: "single", drum: "plain", top: "none" },
        steps: { core: 1, coat: 1, barrel: 1, drum: 1, top: 1 },
      },
      upgrades: { magazine: 0, charges: 0 },
    },
    barrelAim: "straight",
  };
};
