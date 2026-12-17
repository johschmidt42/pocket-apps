import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { TitleScreen } from "./title-screen.tsx";

it("names the game and leads to the campaign, the setup and the settings", async () => {
  const onCampaign = vi.fn();
  const onFreePlay = vi.fn();
  const onSettings = vi.fn();
  render(<TitleScreen onCampaign={onCampaign} onFreePlay={onFreePlay} onSettings={onSettings} />);
  // The picture shows no logo: the heading keeps the name for screen readers.
  expect(screen.getByRole("heading", { level: 2, name: "Bugfight" })).toBeInTheDocument();

  const user = userEvent.setup();
  await user.click(screen.getByRole("button", { name: "Campaign" }));
  expect(onCampaign).toHaveBeenCalledOnce();
  await user.click(screen.getByRole("button", { name: "Free Play" }));
  expect(onFreePlay).toHaveBeenCalledOnce();
  await user.click(screen.getByRole("button", { name: "Settings" }));
  expect(onSettings).toHaveBeenCalledOnce();
});
