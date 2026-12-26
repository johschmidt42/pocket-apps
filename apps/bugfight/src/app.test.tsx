import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { saveLanguage } from "@pocket-apps/core/language";
import type { FolderHost } from "@pocket-apps/core/data-file";
import { createMemoryFolder, createMemoryFolderHost } from "@pocket-apps/core/data-file/testing";
import { afterEach, describe, expect, it, onTestFinished, vi } from "vitest";
import { App } from "./app.tsx";
import type { SoundPlayer } from "./audio/player.ts";
import type { View, ViewFactory } from "./render/view.ts";

/** A picture without WebGL. It records what the app asks for. */
function fakeFactory(supported = true) {
  const views: ReturnType<typeof fakeView>[] = [];
  function fakeView(container: HTMLElement) {
    const canvas = document.createElement("canvas");
    container.append(canvas);
    return {
      canvas,
      update: vi.fn<View["update"]>(),
      draw: vi.fn<View["draw"]>(),
      reset: vi.fn<View["reset"]>(),
      setScene: vi.fn<View["setScene"]>(),
      passTo: vi.fn<View["passTo"]>(),
      setSevenColor: vi.fn<View["setSevenColor"]>(),
      setSevenLook: vi.fn<View["setSevenLook"]>(),
      hideFigures: vi.fn<View["hideFigures"]>(),
      setPicture: vi.fn<View["setPicture"]>(),
      pixelFactor: () => 1,
      dispose: vi.fn<View["dispose"]>(),
    } satisfies View;
  }
  const factory: ViewFactory = {
    supported: () => supported,
    create: (container) => {
      const view = fakeView(container);
      views.push(view);
      return view;
    },
  };
  return { factory, views };
}

/**
 * jsdom has no Fullscreen API. This copy acts like Chrome: it sets the full-screen element
 * and sends "fullscreenchange". `refuse` makes the browser say no.
 */
function fakeFullscreen({ refuse = false } = {}) {
  let element: Element | null = null;
  function change(next: Element | null) {
    element = next;
    document.dispatchEvent(new Event("fullscreenchange"));
  }
  Object.defineProperty(document, "fullscreenEnabled", { configurable: true, value: true });
  Object.defineProperty(document, "fullscreenElement", { configurable: true, get: () => element });
  document.documentElement.requestFullscreen = vi.fn(() => {
    if (refuse) return Promise.reject(new Error("The browser refused."));
    change(document.documentElement);
    return Promise.resolve();
  });
  document.exitFullscreen = vi.fn(() => {
    change(null);
    return Promise.resolve();
  });
}

function setup(options: { supported?: boolean; folderHost?: FolderHost } = {}) {
  const { factory, views } = fakeFactory(options.supported);
  const user = userEvent.setup();
  // Without a folder host of the test: the first visit, with no data folder.
  const folderHost = options.folderHost ?? createMemoryFolderHost();
  // jsdom has no Web Audio: the game plays its sounds into a fake.
  const play = vi.fn<SoundPlayer["play"]>();
  const setVolume = vi.fn<SoundPlayer["setVolume"]>();
  const { unmount } = render(
    <App
      viewFactory={factory}
      folderHost={folderHost}
      soundPlayer={{
        play,
        sustain: vi.fn(),
        setPace: vi.fn(),
        setVolume,
        duck: vi.fn(),
        muffle: vi.fn(),
      }}
    />,
  );
  return { user, views, unmount, play, setVolume };
}

type User = ReturnType<typeof userEvent.setup>;

const lives = (count: number) => screen.findByText(`Lives: ${String(count)} of 7 spots`);

/** "Free Play" on the title, then "Fight!" on the setup screen. */
async function startGame(user: User) {
  await user.click(await screen.findByRole("button", { name: "Free Play" }));
  await user.click(await screen.findByRole("button", { name: "Fight!" }));
}

describe("bugfight", () => {
  it("shows the header of the app and the title of the game", async () => {
    setup();
    expect(screen.getByRole("heading", { level: 1, name: "Test-App" })).toBeVisible();
    expect(await screen.findByRole("heading", { level: 2, name: "Bugfight" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Free Play" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Settings" })).toBeVisible();
    // The title has only the name and its buttons. The choices come after "Free Play".
    expect(screen.queryByRole("radiogroup")).not.toBeInTheDocument();
    // The displays of the game come with the game.
    expect(screen.queryByRole("progressbar")).not.toBeInTheDocument();
  });

  it("starts the game after the setup and shows the spots, the stones and the score", async () => {
    const { user } = setup();
    await startGame(user);
    expect(await lives(7)).toBeInTheDocument();
    // Seven starts with the "Kernspucker", the default primary weapon.
    expect(screen.getByText("Seeds: 24 of 24")).toBeInTheDocument();
    expect(screen.getByLabelText("Pollen: 0")).toBeVisible();
    expect(screen.queryByRole("heading", { name: "Bugfight" })).not.toBeInTheDocument();
  });

  it("starts with the Enter key, pauses with Esc and goes on with the button", async () => {
    const { user } = setup();
    await screen.findByRole("button", { name: "Free Play" });
    // The main button of the title is the campaign: the map, and its main button starts the first level.
    await user.keyboard("{Enter}");
    expect(await screen.findByRole("heading", { level: 2, name: "Campaign" })).toBeVisible();
    await user.keyboard("{Enter}");
    await lives(7);

    await user.keyboard("{Escape}");
    expect(await screen.findByRole("heading", { level: 2, name: "Paused" })).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Resume" }));
    await waitFor(() => {
      expect(screen.queryByRole("heading", { name: "Paused" })).not.toBeInTheDocument();
    });
    expect(await lives(7)).toBeInTheDocument();
  });

  it("goes back to the title from the setup with the button and with Esc", async () => {
    const { user } = setup();
    await user.click(await screen.findByRole("button", { name: "Free Play" }));
    await user.click(await screen.findByRole("button", { name: "← Back" }));
    expect(await screen.findByRole("heading", { name: "Bugfight" })).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Free Play" }));
    await screen.findByRole("heading", { name: "Choose your fight" });
    await user.keyboard("{Escape}");
    expect(await screen.findByRole("heading", { name: "Bugfight" })).toBeVisible();
  });

  it("goes back to the title from the pause", async () => {
    const { user } = setup();
    await startGame(user);
    await user.keyboard("{Escape}");
    await user.click(await screen.findByRole("button", { name: "Main menu" }));
    expect(await screen.findByRole("heading", { name: "Bugfight" })).toBeVisible();
    expect(screen.queryByRole("progressbar")).not.toBeInTheDocument();
  });

  it("goes back to the setup from the pause of the free play, with the choices of the setup", async () => {
    const { user } = setup();
    await startGame(user);
    await user.keyboard("{Escape}");
    await user.click(await screen.findByRole("button", { name: "Choose fight" }));
    expect(await screen.findByRole("heading", { name: "Choose your fight" })).toBeVisible();
    // The setup comes back with the tab that was open, the first one.
    expect(screen.getByRole("radiogroup", { name: "Location" })).toBeVisible();
    // A new game starts from there.
    await user.click(screen.getByRole("button", { name: "Fight!" }));
    expect(await lives(7)).toBeInTheDocument();
  });

  it("presses a button that has the focus with the Enter key, and not the main button", async () => {
    const { user } = setup();
    await startGame(user);
    await user.keyboard("{Escape}");
    (await screen.findByRole("button", { name: "Main menu" })).focus();
    await user.keyboard("{Enter}");
    expect(await screen.findByRole("heading", { name: "Bugfight" })).toBeVisible();
  });

  it("shows the tank of the gas after the key 2, and the primary weapon again after the key 1", async () => {
    const { user } = setup();
    await startGame(user);
    await lives(7);
    await user.keyboard("2");
    expect(await screen.findByRole("progressbar", { name: "Tank pressure" })).toBeVisible();
    await user.keyboard("1");
    expect(await screen.findByText("Seeds: 24 of 24")).toBeInTheDocument();
  });

  it("has only the Seed Spitter as the primary weapon in the free play", async () => {
    const { user } = setup();
    await user.click(await screen.findByRole("button", { name: "Free Play" }));
    expect(screen.queryByRole("radiogroup", { name: "Weapon" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Fight!" }));
    expect(await screen.findByText(/^Seeds: /)).toBeInTheDocument();
  });

  it("starts with the burning glass from the address, and changes to the gas and back", async () => {
    window.history.replaceState(null, "", "?weapon=lens");
    onTestFinished(() => {
      window.history.replaceState(null, "", "/");
    });
    const { user } = setup();
    await user.click(await screen.findByRole("button", { name: "Free Play" }));
    await user.click(screen.getByRole("button", { name: "Fight!" }));
    expect(await screen.findByRole("progressbar", { name: "Lens heat" })).toHaveAttribute(
      "aria-valuenow",
      "0",
    );
    expect(screen.queryByText(/Seeds/)).not.toBeInTheDocument();
    await user.keyboard("2");
    expect(await screen.findByRole("progressbar", { name: "Tank pressure" })).toBeVisible();
    await user.keyboard("1");
    expect(await screen.findByRole("progressbar", { name: "Lens heat" })).toBeVisible();
  });

  it("lets the player choose the silk bomb as the special weapon, and fires it with the right mouse button", async () => {
    const { user, views } = setup();
    await user.click(await screen.findByRole("button", { name: "Free Play" }));
    await user.click(await screen.findByRole("tab", { name: "Gear" }));
    // The button of the special weapon opens its screen. "Back" goes back to the setup, to the same tab.
    await user.click(await screen.findByRole("button", { name: "Special: Chestnut Rocket" }));
    expect(screen.getByRole("radio", { name: "Chestnut Rocket" })).toBeChecked();
    await user.click(screen.getByRole("radio", { name: "Silk Bomb" }));
    expect(screen.getByRole("radio", { name: "Silk Bomb" })).toBeChecked();
    await user.click(screen.getByRole("button", { name: /Back/ }));
    expect(await screen.findByRole("button", { name: "Special: Silk Bomb" })).toBeVisible();
    // The controls tell the player the key.
    expect(screen.getByText(/Right click or F: special/)).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Fight!" }));
    expect(await screen.findByRole("img", { name: "Silk Bomb: 3 of 3" })).toBeVisible();
    await user.pointer({ keys: "[MouseRight]", target: views[0]!.canvas });
    expect(await screen.findByRole("img", { name: "Silk Bomb: 2 of 3" })).toBeVisible();
    // The key F fires the next charge, after the short pause between two shots.
    await new Promise((resolve) => setTimeout(resolve, 600));
    await user.keyboard("f");
    expect(await screen.findByRole("img", { name: "Silk Bomb: 1 of 3" })).toBeVisible();
  });

  it("opens the debug panel with the key # and uses its tools", async () => {
    const { user } = setup();
    await screen.findByRole("button", { name: "Free Play" });
    expect(screen.queryByRole("complementary", { name: "Debug" })).not.toBeInTheDocument();
    await user.keyboard("#");
    const panel = await screen.findByRole("complementary", { name: "Debug" });
    expect(panel).toHaveTextContent("Enemies40");
    expect(panel).toHaveTextContent("Mouse pointerfree");
    // The choice of the sounds is only in the sound lab of the settings (the user, 2026-12-17).
    expect(within(panel).queryByRole("group", { name: "Sound lab" })).not.toBeInTheDocument();

    const immortal = screen.getByRole("checkbox", { name: "God mode" });
    await user.click(immortal);
    expect(immortal).toBeChecked();
    const areas = screen.getByRole("checkbox", { name: "Show hitboxes" });
    await user.click(areas);
    expect(areas).toBeChecked();

    await user.click(screen.getByRole("button", { name: "0.5×" }));
    expect(screen.getByRole("button", { name: "0.5×" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "1×" })).toHaveAttribute("aria-pressed", "false");
    await user.click(screen.getByRole("button", { name: "7" }));
    expect(screen.getByRole("button", { name: "7" })).toHaveAttribute("aria-pressed", "true");
    // The button gives Seven all charges of the special weapon again.
    await user.click(screen.getByRole("button", { name: "Refill specials" }));

    // A single tick is only possible in the pause.
    const tick = screen.getByRole("button", { name: "Step one tick" });
    expect(tick).toBeDisabled();
    await startGame(user);
    await user.keyboard("{Escape}");
    await screen.findByRole("heading", { name: "Paused" });
    expect(tick).toBeEnabled();
    const before = panel.textContent;
    await user.click(tick);
    expect(panel.textContent).not.toBe(before);

    await user.keyboard("{F1}");
    expect(screen.queryByRole("complementary", { name: "Debug" })).not.toBeInTheDocument();
  });

  it("shows the figures of the game in 3D from the settings, with their motions, and goes back", async () => {
    // jsdom has no pointer capture. The drag on the figure needs it: this test gives it, and removes it at its end.
    Object.defineProperty(HTMLElement.prototype, "setPointerCapture", {
      value: vi.fn(),
      configurable: true,
    });
    onTestFinished(() => {
      Reflect.deleteProperty(HTMLElement.prototype, "setPointerCapture");
    });
    const { user, views } = setup();
    await user.click(await screen.findByRole("button", { name: "Settings" }));
    await user.click(await screen.findByRole("tab", { name: "Extras" }));
    await user.click(await screen.findByRole("button", { name: "Figures" }));
    expect(await screen.findByRole("heading", { name: "Figures" })).toBeVisible();
    // Seven is first, with his motions.
    expect(screen.getByRole("radio", { name: "Seven" })).toBeChecked();
    expect(screen.getByRole("radio", { name: "Spray" })).toBeVisible();

    await user.click(screen.getByRole("radio", { name: "Rhino Beetle" }));
    expect(screen.getByText(/Three plates of armor/)).toBeVisible();
    await user.click(screen.getByRole("radio", { name: "Ram" }));
    await user.click(screen.getByRole("radio", { name: "0.25×" }));
    await user.click(screen.getByRole("radio", { name: "Ram" }));
    expect(screen.getByRole("radio", { name: "Ram" })).toBeChecked();
    expect(screen.getByRole("radio", { name: "0.25×" })).toBeChecked();
    await vi.waitFor(() => {
      const moment = views[0]!.update.mock.lastCall![1];
      expect(moment.gallery).toMatchObject({ motion: "ram", speed: 0.25 });
      expect(moment.gallery?.figure.name).toBe("beetle");
    });

    // A drag on the free area turns the figure. "Front view" turns it back. The area is only for the mouse and is
    // hidden from screen readers, so it has no role or label: the test finds it by its test ID.
    const area = screen.getByTestId("figure-turn");
    await user.pointer([
      { keys: "[MouseLeft>]", target: area, coords: { clientX: 100, clientY: 100 } },
      { target: area, coords: { clientX: 200, clientY: 100 } },
      { keys: "[/MouseLeft]", target: area },
      { target: area, coords: { clientX: 300, clientY: 100 } },
    ]);
    await vi.waitFor(() => {
      expect(views[0]!.update.mock.lastCall![1].gallery?.turnY).toBeCloseTo(1, 5);
    });
    await user.click(screen.getByRole("button", { name: "Front view" }));
    await vi.waitFor(() => {
      expect(views[0]!.update.mock.lastCall![1].gallery?.turnY).toBe(0);
    });

    // "Back" goes to the settings. Esc goes one more step back, to the title.
    await user.click(screen.getByRole("button", { name: "← Back" }));
    expect(await screen.findByRole("heading", { name: "Settings" })).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Figures" }));
    await screen.findByRole("heading", { name: "Figures" });
    await user.keyboard("{Escape}");
    expect(await screen.findByRole("heading", { name: "Settings" })).toBeVisible();
    await user.keyboard("{Escape}");
    expect(await screen.findByRole("button", { name: "Free Play" })).toBeVisible();
  });

  it("sets the music and the sounds in the settings, and the keys M and N turn each one off and on", async () => {
    const { user, setVolume } = setup();
    await user.click(await screen.findByRole("button", { name: "Settings" }));
    await user.click(await screen.findByRole("tab", { name: "Sound" }));
    const on = { music: 1, effects: 1, musicOn: true, effectsOn: true };
    expect(setVolume).toHaveBeenLastCalledWith(on);
    // The slider of the music: the arrow keys move it in steps of 5 %.
    const music = screen.getByRole("slider", { name: "Music volume" });
    expect(music).toHaveAttribute("aria-valuetext", "100 %");
    music.focus();
    await user.keyboard("{ArrowLeft}{ArrowLeft}");
    expect(setVolume).toHaveBeenLastCalledWith({ ...on, music: 0.9 });
    expect(screen.getByRole("slider", { name: "Music volume" })).toHaveAttribute(
      "aria-valuetext",
      "90 %",
    );
    // M turns the music off, and N the sounds. The switch of the row and the switch at the top right show it.
    await user.keyboard("m");
    expect(setVolume).toHaveBeenLastCalledWith({ ...on, music: 0.9, musicOn: false });
    for (const button of screen.getAllByRole("button", { name: "Music" })) {
      expect(button).toHaveAttribute("aria-pressed", "false");
    }
    await user.keyboard("n");
    expect(setVolume).toHaveBeenLastCalledWith({
      ...on,
      music: 0.9,
      musicOn: false,
      effectsOn: false,
    });
    expect(screen.getByRole("slider", { name: "Sound volume" })).toHaveAttribute(
      "aria-valuetext",
      "100 %, Off",
    );
    // The switch of the row turns the sounds on again. A move of the slider of the music turns the music on.
    const [rowSwitch] = screen.getAllByRole("button", { name: "Sounds" });
    await user.click(rowSwitch!);
    expect(setVolume).toHaveBeenLastCalledWith({ ...on, music: 0.9, musicOn: false });
    screen.getByRole("slider", { name: "Music volume" }).focus();
    await user.keyboard("{ArrowRight}");
    const after = { ...on, music: 0.95 };
    expect(setVolume).toHaveBeenLastCalledWith(after);
    // With a key for the browser, M does nothing.
    await user.keyboard("{Meta>}m{/Meta}");
    await user.keyboard("{Control>}m{/Control}");
    expect(setVolume).toHaveBeenLastCalledWith(after);
  });

  it("sets the flow of the campaign in the settings: level by level first, then one flight", async () => {
    const { user } = setup();
    await user.click(await screen.findByRole("button", { name: "Settings" }));
    const flow = screen.getByRole("radiogroup", { name: "Campaign" });
    expect(within(flow).getByRole("radio", { name: "Level by level" })).toBeChecked();
    await user.click(within(flow).getByRole("radio", { name: "One flight" }));
    expect(within(flow).getByRole("radio", { name: "One flight" })).toBeChecked();
  });

  it("sets the limit of the frame rate on the page of the graphics: 60 first, then the maximum", async () => {
    const { user } = setup();
    await user.click(await screen.findByRole("button", { name: "Settings" }));
    await user.click(await screen.findByRole("tab", { name: "Graphics" }));
    const limit = screen.getByRole("radiogroup", { name: "Frame rate" });
    expect(within(limit).getByRole("radio", { name: "60" })).toBeChecked();
    await user.click(within(limit).getByRole("radio", { name: "Maximum" }));
    expect(within(limit).getByRole("radio", { name: "Maximum" })).toBeChecked();
  });

  it("sets the resolution, the glow and the counter of the frames on the page of the graphics, and goes back", async () => {
    const { user, views } = setup();
    await user.click(await screen.findByRole("button", { name: "Settings" }));
    await user.click(await screen.findByRole("tab", { name: "Graphics" }));
    expect(screen.getByRole("tab", { name: "Graphics" })).toHaveAttribute("aria-selected", "true");
    const resolution = screen.getByRole("radiogroup", { name: "Resolution" });
    expect(within(resolution).getByRole("radio", { name: "Auto" })).toBeChecked();
    expect(screen.queryByLabelText(/Frames per second/)).not.toBeInTheDocument();
    // Always sharp, no glow, and the counter at the top right.
    await user.click(within(resolution).getByRole("radio", { name: "Full" }));
    const glow = screen.getByRole("radiogroup", { name: "Glow" });
    await user.click(within(glow).getByRole("radio", { name: "Off" }));
    const fps = screen.getByRole("radiogroup", { name: "Show FPS" });
    await user.click(within(fps).getByRole("radio", { name: "On" }));
    expect(views.at(-1)!.setPicture).toHaveBeenLastCalledWith({ pixels: 1, glow: false });
    expect(await screen.findByLabelText(/Frames per second/)).toBeInTheDocument();
    // Half the pixels.
    await user.click(within(resolution).getByRole("radio", { name: "Half" }));
    expect(views.at(-1)!.setPicture).toHaveBeenLastCalledWith({ pixels: 0.5, glow: false });
    // Esc goes back to the title. From there, the settings open at their first tab.
    await user.keyboard("{Escape}");
    await user.click(await screen.findByRole("button", { name: "Settings" }));
    expect(await screen.findByRole("tab", { name: "Game" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
  });

  it("sets the look of Seven in the settings: classic first, then new", async () => {
    const { user } = setup();
    await user.click(await screen.findByRole("button", { name: "Settings" }));
    const look = screen.getByRole("radiogroup", { name: "Seven's look" });
    expect(within(look).getByRole("radio", { name: "Classic" })).toBeChecked();
    await user.click(within(look).getByRole("radio", { name: "New" }));
    expect(within(look).getByRole("radio", { name: "New" })).toBeChecked();
  });

  it("sets the aim of the barrels in the settings: straight first, then swivel", async () => {
    const { user } = setup();
    await user.click(await screen.findByRole("button", { name: "Settings" }));
    const aim = screen.getByRole("radiogroup", { name: "Barrels" });
    expect(within(aim).getByRole("radio", { name: "Straight" })).toBeChecked();
    await user.click(within(aim).getByRole("radio", { name: "Swivel" }));
    expect(within(aim).getByRole("radio", { name: "Swivel" })).toBeChecked();
  });

  it("sets the difficulty in the settings: normal first, and says what each one changes", async () => {
    const { user } = setup();
    await user.click(await screen.findByRole("button", { name: "Settings" }));
    const difficulty = screen.getByRole("radiogroup", { name: "Difficulty of the campaign" });
    expect(within(difficulty).getByRole("radio", { name: "Normal" })).toBeChecked();
    await user.click(within(difficulty).getByRole("radio", { name: "Easy" }));
    expect(within(difficulty).getByRole("radio", { name: "Easy" })).toBeChecked();
    expect(screen.getByText(/You start each level with all 7 spots/)).toBeVisible();
  });

  it("opens the overview of all upgrades from the settings, and goes back", async () => {
    const { user } = setup();
    await user.click(await screen.findByRole("button", { name: "Settings" }));
    await user.click(await screen.findByRole("tab", { name: "Extras" }));
    await user.click(await screen.findByRole("button", { name: "All upgrades" }));
    expect(await screen.findByRole("heading", { name: "All upgrades" })).toBeVisible();
    expect(screen.getByRole("row", { name: /^Piercing stones/ })).toBeVisible();
    await user.keyboard("{Escape}");
    expect(await screen.findByRole("heading", { name: "Settings" })).toBeVisible();
  });

  it("opens the music page from the settings, and goes back", async () => {
    const { user } = setup();
    await user.click(await screen.findByRole("button", { name: "Settings" }));
    await user.click(await screen.findByRole("tab", { name: "Sound" }));
    await user.click(await screen.findByRole("button", { name: "Jukebox" }));
    expect(await screen.findByRole("heading", { name: "Jukebox" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Title and menus" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await user.click(screen.getByRole("button", { name: "The Ant Queen" }));
    expect(await screen.findByRole("button", { name: "The Ant Queen" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await user.keyboard("{Escape}");
    expect(await screen.findByRole("heading", { name: "Settings" })).toBeVisible();
  });

  it("opens the sound lab from the settings, and goes back", async () => {
    const { user } = setup();
    await user.click(await screen.findByRole("button", { name: "Settings" }));
    await user.click(await screen.findByRole("tab", { name: "Sound" }));
    await user.click(await screen.findByRole("button", { name: "Sound lab" }));
    expect(await screen.findByRole("heading", { name: "Sound lab" })).toBeVisible();
    expect(screen.getByRole("radiogroup", { name: "Kernspucker" })).toBeVisible();
    await user.keyboard("{Escape}");
    expect(await screen.findByRole("heading", { name: "Settings" })).toBeVisible();
  });

  it("shows only the location with ?hide_ui=true: no title, no menus, no figures", async () => {
    window.history.replaceState(null, "", "?hide_ui=true&scene=cave");
    onTestFinished(() => {
      window.history.replaceState(null, "", "/");
    });
    const { views } = setup();
    await waitFor(() => {
      expect(views.at(-1)?.hideFigures).toHaveBeenCalled();
    });
    expect(screen.queryByRole("button", { name: "Free Play" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Settings" })).not.toBeInTheDocument();
  });

  it("lets the player build the round on the setup screen", async () => {
    window.history.replaceState(null, "", "?debug");
    const { user } = setup();
    const panel = await screen.findByRole("complementary", { name: "Debug" });
    await user.click(screen.getByRole("button", { name: "Free Play" }));
    await user.click(await screen.findByRole("tab", { name: "Enemies" }));
    const grid = await screen.findByRole("toolbar", { name: "Enemies of wave 1 (1/3)" });
    expect(grid).toBeVisible();
    expect(screen.getByRole("button", { name: "Ants" })).toHaveAttribute("aria-pressed", "true");
    expect(panel).toHaveTextContent("Enemies40");

    // Mosquitoes into the first wave, the ants out of it.
    await user.click(screen.getByRole("radio", { name: "Flyers" }));
    await user.click(screen.getByRole("button", { name: "Mosquitoes" }));
    await user.click(screen.getByRole("radio", { name: "Ants" }));
    await user.click(screen.getByRole("button", { name: "Ants" }));
    await user.click(screen.getByRole("radio", { name: "Flyers" }));
    expect(screen.getByRole("button", { name: "Mosquitoes" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(panel).toHaveTextContent("Enemies16");
    // Many of them.
    await user.click(screen.getByRole("radio", { name: "Many" }));
    expect(panel).toHaveTextContent("Enemies24");
  });

  it("lets the player add a second wave on the setup screen", async () => {
    window.history.replaceState(null, "", "?debug");
    const { user } = setup();
    const panel = await screen.findByRole("complementary", { name: "Debug" });
    await user.click(screen.getByRole("button", { name: "Free Play" }));
    await user.click(await screen.findByRole("tab", { name: "Enemies" }));
    // The first wave stays the first one in the game.
    await user.click(await screen.findByRole("radio", { name: "Wave 2: empty" }));
    await user.click(screen.getByRole("radio", { name: "Beetles" }));
    await user.click(screen.getByRole("button", { name: "Stink Bugs" }));
    expect(screen.getByRole("radio", { name: "Wave 2: Stink Bugs" })).toBeChecked();
    expect(panel).toHaveTextContent("Enemies40");

    // The choice is only on the setup screen.
    await user.click(screen.getByRole("button", { name: "Fight!" }));
    await lives(7);
    expect(screen.queryByRole("toolbar")).not.toBeInTheDocument();
  });

  it("lets the player choose the location on the setup screen", async () => {
    const { user, views } = setup();
    await user.click(await screen.findByRole("button", { name: "Free Play" }));
    const choice = await screen.findByRole("radiogroup", { name: "Location" });
    expect(choice).toBeVisible();
    expect(screen.getByRole("radio", { name: "Garden" })).toBeChecked();

    await user.click(screen.getByRole("radio", { name: "Pond" }));
    expect(screen.getByRole("radio", { name: "Pond" })).toBeChecked();
    expect(views.at(-1)!.setScene).toHaveBeenCalledExactlyOnceWith("pond");
    // A click on the location that is on keeps it.
    await user.click(screen.getByRole("radio", { name: "Pond" }));
    expect(screen.getByRole("radio", { name: "Pond" })).toBeChecked();
    // The third location is the sunflower field.
    await user.click(screen.getByRole("radio", { name: "Sunflowers" }));
    expect(screen.getByRole("radio", { name: "Sunflowers" })).toBeChecked();
    expect(screen.getByRole("radio", { name: "Pond" })).not.toBeChecked();
    expect(views.at(-1)!.setScene).toHaveBeenLastCalledWith("sunflowers");
    // The fourth location is the autumn garden.
    await user.click(screen.getByRole("radio", { name: "Autumn" }));
    expect(screen.getByRole("radio", { name: "Autumn" })).toBeChecked();
    expect(screen.getByRole("radio", { name: "Sunflowers" })).not.toBeChecked();
    expect(views.at(-1)!.setScene).toHaveBeenLastCalledWith("autumn");
    // The fifth location is the greenhouse.
    await user.click(screen.getByRole("radio", { name: "Greenhouse" }));
    expect(screen.getByRole("radio", { name: "Greenhouse" })).toBeChecked();
    expect(screen.getByRole("radio", { name: "Autumn" })).not.toBeChecked();
    expect(views.at(-1)!.setScene).toHaveBeenLastCalledWith("greenhouse");
    // The sixth location is the vaulted cellar.
    await user.click(screen.getByRole("radio", { name: "Cellar" }));
    expect(screen.getByRole("radio", { name: "Cellar" })).toBeChecked();
    expect(screen.getByRole("radio", { name: "Greenhouse" })).not.toBeChecked();
    expect(views.at(-1)!.setScene).toHaveBeenLastCalledWith("cellar");
    // The seventh location is the ant nest.
    await user.click(screen.getByRole("radio", { name: "Ant Nest" }));
    expect(screen.getByRole("radio", { name: "Ant Nest" })).toBeChecked();
    expect(screen.getByRole("radio", { name: "Cellar" })).not.toBeChecked();
    expect(views.at(-1)!.setScene).toHaveBeenLastCalledWith("antnest");
    // The eighth location is the picnic.
    await user.click(screen.getByRole("radio", { name: "Picnic" }));
    expect(screen.getByRole("radio", { name: "Picnic" })).toBeChecked();
    expect(views.at(-1)!.setScene).toHaveBeenLastCalledWith("picnic");
    // The ninth location is the forest floor.
    await user.click(screen.getByRole("radio", { name: "Forest Floor" }));
    expect(screen.getByRole("radio", { name: "Forest Floor" })).toBeChecked();
    expect(screen.getByRole("radio", { name: "Picnic" })).not.toBeChecked();
    expect(views.at(-1)!.setScene).toHaveBeenLastCalledWith("forest");
    // The tenth location is the cave.
    await user.click(screen.getByRole("radio", { name: "Cave" }));
    expect(screen.getByRole("radio", { name: "Cave" })).toBeChecked();
    expect(screen.getByRole("radio", { name: "Forest Floor" })).not.toBeChecked();
    expect(views.at(-1)!.setScene).toHaveBeenLastCalledWith("cave");
    // The eleventh location is the garden at night.
    await user.click(screen.getByRole("radio", { name: "Night" }));
    expect(screen.getByRole("radio", { name: "Night" })).toBeChecked();
    expect(screen.getByRole("radio", { name: "Cave" })).not.toBeChecked();
    expect(views.at(-1)!.setScene).toHaveBeenLastCalledWith("night");

    // The choice is only on the setup screen.
    await user.click(screen.getByRole("button", { name: "Fight!" }));
    await lives(7);
    expect(screen.queryByRole("radiogroup", { name: "Location" })).not.toBeInTheDocument();
  });

  it("reads the options from the address", async () => {
    window.history.replaceState(null, "", "?debug&weapon=spray&spots=3");
    const { user } = setup();
    expect(await screen.findByRole("complementary", { name: "Debug" })).toBeVisible();
    await startGame(user);
    expect(await lives(3)).toBeInTheDocument();
    expect(screen.getByRole("progressbar", { name: "Tank pressure" })).toBeVisible();
  });

  it("shows a message in a browser with no WebGL 2", async () => {
    const { views } = setup({ supported: false });
    expect(await screen.findByText("The game needs WebGL 2")).toBeVisible();
    expect(screen.queryByRole("button", { name: "Free Play" })).not.toBeInTheDocument();
    expect(views).toHaveLength(0);
  });

  it("frees the picture when the app closes", async () => {
    const { views, unmount } = setup();
    await screen.findByRole("button", { name: "Free Play" });
    unmount();
    expect(views[0]?.dispose).toHaveBeenCalledOnce();
  });
});

describe("the language", () => {
  afterEach(() => {
    // Back to the default language for the next test.
    saveLanguage("en");
  });

  it("speaks English first, and German after a click on Deutsch in the settings, also after a new start", async () => {
    const { user, unmount } = setup();
    await user.click(await screen.findByRole("button", { name: "Settings" }));
    const english = await screen.findByRole("radio", { name: "English" });
    expect(english).toBeChecked();
    expect(english).toHaveAttribute("lang", "en");
    expect(screen.getByRole("main")).toHaveAttribute("lang", "en");

    await user.click(screen.getByRole("radio", { name: "Deutsch" }));
    expect(screen.getByRole("radio", { name: "Deutsch" })).toBeChecked();
    expect(screen.getByRole("main")).toHaveAttribute("lang", "de");
    expect(screen.getByRole("heading", { name: "Einstellungen" })).toBeVisible();
    expect(screen.getByRole("radiogroup", { name: "Sprache" })).toBeVisible();
    // A click on the language that is already on changes nothing.
    await user.click(screen.getByRole("radio", { name: "Deutsch" }));
    expect(screen.getByRole("radio", { name: "Deutsch" })).toBeChecked();

    // The setup is in German too.
    await user.click(screen.getByRole("button", { name: "← Zurück" }));
    await user.click(await screen.findByRole("button", { name: "Freies Spiel" }));
    expect(await screen.findByRole("heading", { name: "Wähle deinen Kampf" })).toBeVisible();
    await user.click(screen.getByRole("tab", { name: "Gegner" }));
    expect(screen.getByRole("radiogroup", { name: "Wellen" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Ameisen" })).toBeVisible();
    await user.click(screen.getByRole("tab", { name: "Ort" }));
    expect(screen.getByRole("radiogroup", { name: "Ort" })).toBeVisible();
    expect(screen.getByRole("radio", { name: "Teich" })).toBeVisible();
    expect(screen.getByRole("radio", { name: "Sonnenblumen" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Los!" })).toBeVisible();

    // The browser remembers the choice.
    unmount();
    setup();
    expect(await screen.findByRole("button", { name: "Einstellungen" })).toBeVisible();
  });

  it("shows the displays of the game in German", async () => {
    const { user } = setup();
    await user.click(await screen.findByRole("button", { name: "Settings" }));
    await user.click(await screen.findByRole("radio", { name: "Deutsch" }));
    await user.click(screen.getByRole("button", { name: "← Zurück" }));
    await user.click(await screen.findByRole("button", { name: "Freies Spiel" }));
    await user.click(await screen.findByRole("button", { name: "Los!" }));
    expect(await screen.findByText("Lebenspunkte: 7 von 7")).toBeInTheDocument();
    expect(screen.getByText("Kerne: 24 von 24")).toBeInTheDocument();

    await user.keyboard("{Escape}");
    expect(await screen.findByRole("button", { name: "Weiter" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Hauptmenü" })).toBeVisible();
  });

  it("shows the message for a browser with no WebGL 2 in the saved language", async () => {
    saveLanguage("de");
    setup({ supported: false });
    expect(await screen.findByText("Das Spiel braucht WebGL 2")).toBeVisible();
  });
});

describe("the save game", () => {
  const FILE = "bugfight/bugfight.json";

  it("plays the benchmark of the graphics without a change of the saved setup", async () => {
    const folder = createMemoryFolder();
    const { user } = setup({ folderHost: createMemoryFolderHost({ saved: folder }) });
    await user.click(await screen.findByRole("button", { name: "Free Play" }));
    await user.click(await screen.findByRole("radio", { name: "Cave" }));
    await waitFor(
      () => {
        expect(folder.files.get(FILE)?.text).toContain('"scene": "cave"');
      },
      { timeout: 5000 },
    );
    const before = folder.files.get(FILE)?.text;
    await user.keyboard("{Escape}");
    await user.click(await screen.findByRole("button", { name: "Settings" }));
    await user.click(await screen.findByRole("tab", { name: "Graphics" }));
    await user.click(await screen.findByRole("button", { name: "Benchmark" }));
    // The choice of the fights: none, one, and the start.
    await user.click(await screen.findByRole("button", { name: "None" }));
    expect(screen.queryByRole("button", { name: "Start" })).toBeNull();
    await user.click(screen.getByRole("button", { name: "The Queen" }));
    expect(screen.getByText("About 10 seconds")).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Start" }));
    expect(await screen.findByText("Benchmark 1 / 1")).toBeVisible();
    await user.keyboard("{Escape}");
    // The choice comes back, and it is the same.
    expect(await screen.findByRole("button", { name: "The Queen", pressed: true })).toBeVisible();
    expect(screen.getByRole("button", { name: "The Flood", pressed: false })).toBeVisible();
    await user.click(screen.getByRole("button", { name: "All" }));
    expect(screen.getByText("About 4 minutes")).toBeVisible();
    // Back in the settings, the tab of the picture is still open.
    await user.keyboard("{Escape}");
    expect(await screen.findByRole("tab", { name: "Graphics" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    // Longer than the store waits before it saves a change. A save in the middle would show too: it changes `savedAt`.
    await new Promise((resolve) => setTimeout(resolve, 1500));
    expect(folder.files.get(FILE)?.text).toBe(before);
  });

  it("keeps the setup in the data folder and shows it again at the next start", async () => {
    window.history.replaceState(null, "", "/");
    const folder = createMemoryFolder();
    const host = createMemoryFolderHost({ saved: folder });
    const first = setup({ folderHost: host });
    await first.user.click(await screen.findByRole("button", { name: "Free Play" }));
    await first.user.click(await screen.findByRole("radio", { name: "Cave" }));
    await vi.waitFor(
      () => {
        expect(folder.files.get(FILE)?.text).toContain('"scene": "cave"');
      },
      { timeout: 3000 },
    );
    first.unmount();

    const second = setup({ folderHost: host });
    await second.user.click(await screen.findByRole("button", { name: "Free Play" }));
    expect(await screen.findByRole("radio", { name: "Cave" })).toBeChecked();
  });

  it("skips the tutorial on the map and starts the campaign again in the settings, also over a reload", async () => {
    window.history.replaceState(null, "", "/");
    const folder = createMemoryFolder();
    const host = createMemoryFolderHost({ saved: folder });
    const saved = async (text: RegExp) => {
      await vi.waitFor(
        () => {
          expect(folder.files.get(FILE)?.text).toMatch(text);
        },
        { timeout: 3000 },
      );
    };
    const first = setup({ folderHost: host });
    await first.user.click(await screen.findByRole("button", { name: "Campaign" }));
    await first.user.click(await screen.findByRole("button", { name: "Skip tutorial" }));
    // The map goes on to chapter 1.
    expect(await screen.findByText("Chapter 1 · The Ant Nest")).toBeVisible();
    expect(screen.queryByRole("button", { name: "Skip tutorial" })).not.toBeInTheDocument();
    await saved(/"mini-boss"/);
    first.unmount();

    const second = setup({ folderHost: host });
    await second.user.click(await screen.findByRole("button", { name: "Settings" }));
    await second.user.click(await screen.findByRole("tab", { name: "Save game" }));
    // The first click only asks.
    await second.user.click(await screen.findByRole("button", { name: "Restart campaign" }));
    await second.user.click(screen.getByRole("button", { name: "Cancel" }));
    await second.user.click(screen.getByRole("button", { name: "Restart campaign" }));
    expect(screen.getByText(/^Delete all progress of the campaign/)).toBeVisible();
    await second.user.click(screen.getByRole("button", { name: "Yes, delete" }));
    expect(screen.getByRole("button", { name: "Restart campaign" })).toBeDisabled();
    await saved(/"cleared": \[\]/);
    second.unmount();

    const third = setup({ folderHost: host });
    await third.user.click(await screen.findByRole("button", { name: "Campaign" }));
    expect(await screen.findByRole("radio", { name: "Level 1: First Wings" })).toBeChecked();
    expect(screen.getByRole("button", { name: "Skip tutorial" })).toBeVisible();
  });

  it("saves nothing on a page with options in its address", async () => {
    window.history.replaceState(null, "", "?scene=cave");
    onTestFinished(() => {
      window.history.replaceState(null, "", "/");
    });
    const folder = createMemoryFolder();
    const { user } = setup({ folderHost: createMemoryFolderHost({ saved: folder }) });
    await user.click(await screen.findByRole("button", { name: "Free Play" }));
    await user.click(await screen.findByRole("radio", { name: "Pond" }));
    await new Promise((resolve) => setTimeout(resolve, 800));
    expect(folder.files.get(FILE)).toBeUndefined();
  });

  it("loads the saved campaign when the player picks the folder after the start: it does not keep the empty one", async () => {
    window.history.replaceState(null, "", "/");
    const folder = createMemoryFolder("Spiele");
    const first = setup({ folderHost: createMemoryFolderHost({ saved: folder }) });
    await first.user.click(await screen.findByRole("button", { name: "Campaign" }));
    await first.user.click(await screen.findByRole("button", { name: "Skip tutorial" }));
    await vi.waitFor(
      () => {
        expect(folder.files.get(FILE)?.text).toMatch(/first-wings/);
      },
      { timeout: 3000 },
    );
    first.unmount();

    // Another browser: the game starts without the folder, with a new campaign.
    const host = createMemoryFolderHost();
    host.nextPick = folder;
    const { user } = setup({ folderHost: host });
    await user.click(await screen.findByRole("button", { name: "Campaign" }));
    expect(await screen.findByRole("button", { name: "Skip tutorial" })).toBeVisible();
    await user.click(screen.getByRole("button", { name: /Back/ }));
    await user.click(await screen.findByRole("button", { name: "Settings" }));
    await user.click(await screen.findByRole("tab", { name: "Save game" }));
    await user.click(screen.getByRole("button", { name: "Choose storage" }));
    await user.click(await screen.findByRole("button", { name: "Ordner wählen …" }));

    // The store loads the file, and the game starts again with its campaign.
    await user.click(await screen.findByRole("button", { name: "Campaign" }));
    expect(await screen.findByText("Chapter 1 · The Ant Nest")).toBeVisible();
    expect(screen.queryByRole("button", { name: "Skip tutorial" })).not.toBeInTheDocument();
  });

  it("offers the storage in the settings, and shows the records after the choice", async () => {
    const host = createMemoryFolderHost();
    host.nextPick = createMemoryFolder("Spiele");
    const { user } = setup({ folderHost: host });
    await user.click(await screen.findByRole("button", { name: "Settings" }));
    await user.click(await screen.findByRole("tab", { name: "Save game" }));
    expect(screen.getByText("Not saved. Choose where your data lives.")).toBeVisible();
    // No card above the field: the settings offer the storage.
    expect(
      screen.queryByRole("region", { name: "Wo sollen deine Daten liegen?" }),
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Choose storage" }));
    await user.click(await screen.findByRole("button", { name: "Ordner wählen …" }));

    // With the folder, the game starts again with the data of the file.
    await user.click(await screen.findByRole("button", { name: "Settings" }));
    await user.click(await screen.findByRole("tab", { name: "Save game" }));
    expect(await screen.findByText("Saved in your data folder.")).toBeVisible();
    expect(screen.getByText("0 games, 0 won, best: 0 pollen")).toBeVisible();
    expect(screen.getByRole("button", { name: "Change storage" })).toBeVisible();
  });
});

describe("the full screen", () => {
  it("has no button in a browser with no Fullscreen API", async () => {
    Object.defineProperty(document, "fullscreenEnabled", { configurable: true, value: false });
    setup();
    await screen.findByRole("button", { name: "Free Play" });
    expect(screen.queryByRole("button", { name: "Fullscreen" })).not.toBeInTheDocument();
  });

  it("covers the page with the game, and a button leads back", async () => {
    fakeFullscreen();
    const { user } = setup();
    await user.click(await screen.findByRole("button", { name: "Fullscreen" }));
    expect(await screen.findByRole("button", { name: "Exit fullscreen" })).toBeVisible();
    expect(screen.getByRole("main")).toHaveClass("fixed");

    await user.click(screen.getByRole("button", { name: "Exit fullscreen" }));
    expect(await screen.findByRole("button", { name: "Fullscreen" })).toBeVisible();
    expect(screen.getByRole("main")).not.toHaveClass("fixed");
  });

  it("stays in the page when the browser refuses", async () => {
    fakeFullscreen({ refuse: true });
    const { user } = setup();
    await user.click(await screen.findByRole("button", { name: "Fullscreen" }));
    expect(screen.getByRole("button", { name: "Fullscreen" })).toBeVisible();
    expect(screen.getByRole("main")).not.toHaveClass("fixed");
  });

  it("has no button during the game, because the browser keeps the mouse pointer", async () => {
    fakeFullscreen();
    const { user } = setup();
    await startGame(user);
    await lives(7);
    expect(screen.queryByRole("button", { name: "Fullscreen" })).not.toBeInTheDocument();
  });
});
