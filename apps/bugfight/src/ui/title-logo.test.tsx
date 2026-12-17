import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { SEVEN_COLORS, SHELL_COLORS } from "../content/seven-colors.ts";
import { TitleLogo } from "./title-logo.tsx";

it("paints the name in the colors of Seven", () => {
  const { rerender } = render(<TitleLogo color="red" />);
  // The light top of the red lacquer, and black spots.
  expect(screen.getByTestId("title-lacquer")).toHaveAttribute("stop-color", "#ff7a55");
  expect(screen.getByTestId("title-spots")).toHaveAttribute("fill", SHELL_COLORS.red.spots);

  // A black Seven with yellow spots has black letters with yellow spots.
  rerender(<TitleLogo color="black-yellow" />);
  expect(screen.getByTestId("title-lacquer")).toHaveAttribute("stop-color", "#5a5560");
  expect(screen.getByTestId("title-spots")).toHaveAttribute(
    "fill",
    SHELL_COLORS["black-yellow"].spots,
  );
});

it.each(SEVEN_COLORS)("gives the spots of the name the spots of Seven: %s", (color) => {
  render(<TitleLogo color={color} />);
  expect(screen.getByTestId("title-spots")).toHaveAttribute("fill", SHELL_COLORS[color].spots);
});
