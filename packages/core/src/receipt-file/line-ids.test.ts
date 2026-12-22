import { expect, it } from "vitest";
import { lineIds } from "./line-ids.ts";

it("gives each old ID once to a line with the same text, and new IDs to the others", () => {
  const idOf = lineIds([
    { id: "a", text: "Brot" },
    { id: "b", text: "BROT " },
    { id: "c", text: "Milch" },
  ]);
  expect([idOf("brot"), idOf("Brot")]).toEqual(["a", "b"]);
  expect(idOf("Brot")).toMatch(/^[0-9a-f]{16}$/);
  expect(idOf("Käse")).toMatch(/^[0-9a-f]{16}$/);
});
