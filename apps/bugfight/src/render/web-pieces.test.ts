import { expect, test } from "vitest";
import { newWeb } from "../sim/webs.ts";
import { webPieces } from "./web-view.ts";

test("the web of a wasp spider has a thick zigzag band through the hub, the web of an orb weaver has none", () => {
  const plain = webPieces({ ...newWeb(1, 0, 0), built: 1 });
  const banded = webPieces({ ...newWeb(1, 0, 0, 45), built: 1 });
  const thickest = (pieces: typeof plain) => Math.max(...pieces.map((piece) => piece.width));
  expect(banded.length).toBeGreaterThan(plain.length + 10);
  expect(thickest(banded)).toBeGreaterThan(thickest(plain));
  // The band is near the hub, from the bottom of the web to its top.
  const band = banded.filter((piece) => piece.width === thickest(banded));
  expect(band.every((piece) => Math.abs(piece.ax) < 20 && Math.abs(piece.bx) < 20)).toBe(true);
  expect(Math.min(...band.map((piece) => piece.ay))).toBeLessThan(-60);
  expect(Math.max(...band.map((piece) => piece.by))).toBeGreaterThan(60);
});
