import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { CheckpointBanner } from "./checkpoint-banner.tsx";

it("shows the word of a checkpoint of the journey", () => {
  render(<CheckpointBanner checkpoint={2} />);
  expect(screen.getByRole("status")).toHaveTextContent("Checkpoint");
});
