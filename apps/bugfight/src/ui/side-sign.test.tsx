import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { SideSign } from "./side-sign.tsx";

it("says at the start of a level from the side that it goes to the right", () => {
  render(<SideSign />);
  expect(screen.getByRole("status")).toHaveTextContent("Off to the right, into the wind!");
});
