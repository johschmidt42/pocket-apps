import type { Migration } from "@pocket-apps/core/data-file";
import { z } from "zod";

const names = z.array(z.string());

/** The data of schema version 21 (Bugfight 94.0 to 97.2). The other fields go through as they are. */
const v21 = z.looseObject({
  setup: z.looseObject({ talismans: names }),
  campaign: z.looseObject({
    pollen: z.number(),
    talismans: z.looseObject({ owned: names, worn: names }),
    shelf: names.nullable(),
    seenTalismans: names,
  }),
});

const KEY = "key";
/** What the old key cost. */
const KEY_PRICE = 120;

const without = (talismans: readonly string[]) => talismans.filter((one) => one !== KEY);

/**
 * Version 22 (98.0): the old key is gone (the user, 2026-12-22: Seven wore it in each workshop and never else, thus it was no
 * choice). Who owns it gets its price back. Its place is empty then.
 */
export const toV22: Migration = (data) => {
  const { setup, campaign, ...rest } = v21.parse(data);
  const { talismans, shelf, seenTalismans, pollen } = campaign;
  return {
    ...rest,
    setup: { ...setup, talismans: without(setup.talismans) },
    campaign: {
      ...campaign,
      pollen: talismans.owned.includes(KEY) ? pollen + KEY_PRICE : pollen,
      talismans: {
        ...talismans,
        owned: without(talismans.owned),
        worn: without(talismans.worn),
      },
      shelf: shelf === null ? null : without(shelf),
      seenTalismans: without(seenTalismans),
    },
  };
};
