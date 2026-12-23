import type { Migration } from "@pocket-apps/core/data-file";
import { z } from "zod";

const names = z.array(z.string());

/** The data of schema version 22 (Bugfight 98.0 and 99.0). The other fields go through as they are. */
const v22 = z.looseObject({
  campaign: z.looseObject({
    cleared: names,
    specials: z.looseObject({ owned: names, worn: names, places: z.number() }),
  }),
});

/** The workshops with a gift: the first level of chapter 3 and of chapter 6. */
const FIREFLY_LEVEL = "drum-workshop";
const HOLSTER_LEVEL = "potting-workshop";
const HOLSTER_PLACES = 2;

/**
 * Version 23 (100.0): the gifts of the campaign, the little firefly and the double holster. A player who was in their
 * workshop already has them. Then he also carries a second special weapon, if he owns one. The drum of his weapon stays.
 */
export const toV23: Migration = (data) => {
  const { campaign, ...rest } = v22.parse(data);
  const { cleared, specials } = campaign;
  const firefly = cleared.includes(FIREFLY_LEVEL);
  const holster = cleared.includes(HOLSTER_LEVEL);
  const second = specials.owned.filter((special) => !specials.worn.includes(special)).slice(0, 1);
  return {
    ...rest,
    campaign: {
      ...campaign,
      gifts: [...(firefly ? ["firefly"] : []), ...(holster ? ["holster"] : [])],
      specials:
        holster && specials.places < HOLSTER_PLACES
          ? { ...specials, worn: [...specials.worn, ...second], places: HOLSTER_PLACES }
          : specials,
    },
  };
};
