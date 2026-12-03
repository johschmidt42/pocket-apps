import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { SEVEN_COLORS, SHELL_COLORS } from "../content/seven-colors.ts";
import { TitleScreen } from "./title-screen.tsx";

it("shows the name of the game and leads to the campaign, the setup and the settings", async () => {
  const onCampaign = vi.fn();
  const onFreePlay = vi.fn();
  const onSettings = vi.fn();
  render(
    <TitleScreen
      sevenColor="red"
      onCampaign={onCampaign}
      onFreePlay={onFreePlay}
      onSettings={onSettings}
    />,
  );
  // The logo is a picture: the heading keeps the name as text.
  expect(screen.getByRole("heading", { level: 2, name: "Bugfight" })).toBeVisible();

  const user = userEvent.setup();
  await user.click(screen.getByRole("button", { name: "Campaign" }));
  expect(onCampaign).toHaveBeenCalledOnce();
  await user.click(screen.getByRole("button", { name: "Free Play" }));
  expect(onFreePlay).toHaveBeenCalledOnce();
  await user.click(screen.getByRole("button", { name: "Settings" }));
  expect(onSettings).toHaveBeenCalledOnce();
});

it("paints the name in the colors of Seven", () => {
  const { rerender } = render(
    <TitleScreen sevenColor="red" onCampaign={vi.fn()} onFreePlay={vi.fn()} onSettings={vi.fn()} />,
  );
  // The light top of the red lacquer, and black spots.
  expect(screen.getByTestId("title-lacquer")).toHaveAttribute("stop-color", "#ff7a55");
  expect(screen.getByTestId("title-spots")).toHaveAttribute("fill", SHELL_COLORS.red.spots);

  // A black Seven with yellow spots has black letters with yellow spots.
  rerender(
    <TitleScreen
      sevenColor="black-yellow"
      onCampaign={vi.fn()}
      onFreePlay={vi.fn()}
      onSettings={vi.fn()}
    />,
  );
  expect(screen.getByTestId("title-lacquer")).toHaveAttribute("stop-color", "#5a5560");
  expect(screen.getByTestId("title-spots")).toHaveAttribute(
    "fill",
    SHELL_COLORS["black-yellow"].spots,
  );
});

it.each(SEVEN_COLORS)("gives the spots of the name the spots of Seven: %s", (color) => {
  render(
    <TitleScreen
      sevenColor={color}
      onCampaign={vi.fn()}
      onFreePlay={vi.fn()}
      onSettings={vi.fn()}
    />,
  );
  expect(screen.getByTestId("title-spots")).toHaveAttribute("fill", SHELL_COLORS[color].spots);
});
