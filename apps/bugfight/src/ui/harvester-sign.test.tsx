import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { HarvesterSign } from "./harvester-sign.tsx";

it("draws the sign of the harvester for the map", () => {
  render(
    <svg role="img" aria-label="The Harvester">
      <HarvesterSign />
    </svg>,
  );
  expect(screen.getByRole("img", { name: "The Harvester" }).children.length).toBeGreaterThan(5);
});
