import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import { TitleScreen } from "./title-screen.tsx";

afterEach(() => {
  delete document.documentElement.dataset.window;
});

const HANDLERS = { onCampaign: vi.fn(), onFreePlay: vi.fn(), onSettings: vi.fn() };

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

it("has no exit in the browser: the header leads back to the other apps", () => {
  render(<TitleScreen {...HANDLERS} />);
  expect(screen.queryByRole("button", { name: "Exit" })).toBeNull();
});

it("closes the installed game, and shows a hint when the device does not allow that", async () => {
  document.documentElement.dataset.window = "app-only";
  const close = vi.spyOn(window, "close").mockReturnValue();
  render(<TitleScreen {...HANDLERS} />);
  await userEvent.click(screen.getByRole("button", { name: "Exit" }));
  expect(close).toHaveBeenCalledOnce();
  expect(screen.getByRole("status")).toBeEmptyDOMElement();
  expect(await screen.findByText(/swipe up from the bottom edge/)).toBeVisible();
  // The player closes it. When they come back, the hint is gone.
  act(() => {
    document.dispatchEvent(new Event("visibilitychange"));
  });
  expect(screen.getByRole("status")).toBeEmptyDOMElement();
});

it.each([
  [
    "the device sends the game to the background",
    () => document.dispatchEvent(new Event("visibilitychange")),
  ],
  [
    "the browser asks about a change that is not saved",
    () => window.dispatchEvent(new Event("beforeunload")),
  ],
])("shows no hint when %s", async (_, onClose) => {
  document.documentElement.dataset.window = "app-only";
  vi.spyOn(window, "close").mockImplementation(() => {
    onClose();
  });
  render(<TitleScreen {...HANDLERS} />);
  await userEvent.click(screen.getByRole("button", { name: "Exit" }));
  await new Promise((resolve) => setTimeout(resolve, 900));
  expect(screen.getByRole("status")).toBeEmptyDOMElement();
});
