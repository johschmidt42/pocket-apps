import { expect, it } from "vitest";
import { CAMPAIGN, PARTS_WITHOUT_PICTURE } from "../content/campaign.ts";
import { MAP_PICTURES } from "./map-pictures.ts";

it("knows the parts whose map has no painted picture: the game draws its scene behind them", () => {
  const without = CAMPAIGN.map(({ id }) => id).filter((id) => MAP_PICTURES[id] === undefined);
  expect(without).toEqual(PARTS_WITHOUT_PICTURE);
});
