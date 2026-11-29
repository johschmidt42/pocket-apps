import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { saveLanguage } from "@pocket-apps/core/language";
import { afterEach, describe, expect, it, onTestFinished, vi } from "vitest";
import { App } from "./app.tsx";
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

function setup(options: { supported?: boolean } = {}) {
  const { factory, views } = fakeFactory(options.supported);
  const user = userEvent.setup();
  const { unmount } = render(<App viewFactory={factory} />);
  return { user, views, unmount };
}

const lives = (count: number) =>
  screen.findByRole("img", { name: `Lives: ${String(count)} of 7 spots` });

describe("bugfight", () => {
  it("shows the header of the app and the title of the game", async () => {
    setup();
    expect(screen.getByRole("heading", { level: 1, name: "Test-App" })).toBeVisible();
    expect(await screen.findByRole("heading", { level: 2, name: "Bugfight" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Start" })).toBeVisible();
    // The displays of the game come with the game.
    expect(screen.queryByRole("progressbar")).not.toBeInTheDocument();
  });

  it("starts the game with the button and shows the spots, the stones and the score", async () => {
    const { user } = setup();
    await user.click(await screen.findByRole("button", { name: "Start" }));
    expect(await lives(7)).toBeVisible();
    // Seven starts with the "Kernspucker".
    expect(screen.getByRole("img", { name: "Seeds: 24 of 24" })).toBeVisible();
    expect(screen.getByLabelText("Pollen: 0")).toBeVisible();
    expect(screen.queryByRole("heading", { name: "Bugfight" })).not.toBeInTheDocument();
  });

  it("starts with the Enter key, pauses with Esc and goes on with the button", async () => {
    const { user } = setup();
    await screen.findByRole("button", { name: "Start" });
    await user.keyboard("{Enter}");
    await lives(7);

    await user.keyboard("{Escape}");
    expect(await screen.findByRole("heading", { level: 2, name: "Paused" })).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Resume" }));
    await waitFor(() => {
      expect(screen.queryByRole("heading", { name: "Paused" })).not.toBeInTheDocument();
    });
    expect(await lives(7)).toBeVisible();
  });

  it("goes back to the title from the pause", async () => {
    const { user } = setup();
    await user.click(await screen.findByRole("button", { name: "Start" }));
    await user.keyboard("{Escape}");
    await user.click(await screen.findByRole("button", { name: "Main menu" }));
    expect(await screen.findByRole("heading", { name: "Bugfight" })).toBeVisible();
    expect(screen.queryByRole("progressbar")).not.toBeInTheDocument();
  });

  it("presses a button that has the focus with the Enter key, and not the main button", async () => {
    const { user } = setup();
    await user.click(await screen.findByRole("button", { name: "Start" }));
    await user.keyboard("{Escape}");
    (await screen.findByRole("button", { name: "Main menu" })).focus();
    await user.keyboard("{Enter}");
    expect(await screen.findByRole("heading", { name: "Bugfight" })).toBeVisible();
  });

  it("shows the tank of the gas after the key 2, and the stones again after the key 1", async () => {
    const { user } = setup();
    await user.click(await screen.findByRole("button", { name: "Start" }));
    await lives(7);
    await user.keyboard("2");
    expect(await screen.findByRole("progressbar", { name: "Tank pressure" })).toBeVisible();
    expect(screen.queryByRole("img", { name: /^Seeds/ })).not.toBeInTheDocument();
    await user.keyboard("1");
    expect(await screen.findByRole("img", { name: "Seeds: 24 of 24" })).toBeVisible();
    expect(screen.queryByRole("progressbar")).not.toBeInTheDocument();
  });

  it("opens the debug panel with the key # and uses its tools", async () => {
    const { user } = setup();
    await screen.findByRole("button", { name: "Start" });
    expect(screen.queryByRole("complementary", { name: "Debug" })).not.toBeInTheDocument();
    await user.keyboard("#");
    const panel = await screen.findByRole("complementary", { name: "Debug" });
    expect(panel).toHaveTextContent("Enemies40");
    expect(panel).toHaveTextContent("Mouse pointerfree");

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

    // A single tick is only possible in the pause.
    const tick = screen.getByRole("button", { name: "Step one tick" });
    expect(tick).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Start" }));
    await user.keyboard("{Escape}");
    await screen.findByRole("heading", { name: "Paused" });
    expect(tick).toBeEnabled();
    const before = panel.textContent;
    await user.click(tick);
    expect(panel.textContent).not.toBe(before);

    await user.keyboard("{F1}");
    expect(screen.queryByRole("complementary", { name: "Debug" })).not.toBeInTheDocument();
  });

  it("shows the figures of the game in 3D, with their motions, and goes back to the title", async () => {
    // jsdom has no pointer capture. The drag on the figure needs it: this test gives it, and removes it at its end.
    Object.defineProperty(HTMLElement.prototype, "setPointerCapture", {
      value: vi.fn(),
      configurable: true,
    });
    onTestFinished(() => {
      Reflect.deleteProperty(HTMLElement.prototype, "setPointerCapture");
    });
    const { user, views } = setup();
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

    // German names, and back to the title.
    await user.click(screen.getByRole("radio", { name: "DE – Deutsch" }));
    expect(screen.getByRole("radio", { name: "Nashornkäfer" })).toBeChecked();
    await user.click(screen.getByRole("button", { name: "← Zurück" }));
    expect(await screen.findByRole("button", { name: "Start" })).toBeVisible();
    // The browser keeps the language: the next tests start in English again.
    await user.click(screen.getByRole("radio", { name: "EN – English" }));

    // The Esc key also goes back to the title.
    await user.click(screen.getByRole("button", { name: "Figures" }));
    expect(await screen.findByRole("heading", { name: "Figures" })).toBeVisible();
    await user.keyboard("{Escape}");
    expect(await screen.findByRole("button", { name: "Start" })).toBeVisible();
  });

  it("lets the player choose the enemies on the title", async () => {
    window.history.replaceState(null, "", "?debug");
    const { user } = setup();
    const panel = await screen.findByRole("complementary", { name: "Debug" });
    const choice = screen.getByRole("radiogroup", { name: "Enemies" });
    expect(choice).toBeVisible();
    expect(screen.getByRole("radio", { name: "Ants" })).toBeChecked();
    expect(panel).toHaveTextContent("Enemies40");

    await user.click(screen.getByRole("radio", { name: "Mosquitoes" }));
    expect(screen.getByRole("radio", { name: "Mosquitoes" })).toBeChecked();
    expect(panel).toHaveTextContent("Enemies16");
    await user.click(screen.getByRole("radio", { name: "All" }));
    expect(panel).toHaveTextContent("Enemies51");
    await user.click(screen.getByRole("radio", { name: "Caterpillars" }));
    expect(panel).toHaveTextContent("Enemies14");
    await user.click(screen.getByRole("radio", { name: "Earwigs" }));
    expect(panel).toHaveTextContent("Enemies6");
    await user.click(screen.getByRole("radio", { name: "Rhino Beetles" }));
    expect(panel).toHaveTextContent("Enemies3");
    await user.click(screen.getByRole("radio", { name: "All" }));
    // A click on the choice that is on keeps it.
    await user.click(screen.getByRole("radio", { name: "All" }));
    expect(screen.getByRole("radio", { name: "All" })).toBeChecked();

    // The choice is only on the title.
    await user.click(screen.getByRole("button", { name: "Start" }));
    await lives(7);
    expect(screen.queryByRole("radiogroup", { name: "Enemies" })).not.toBeInTheDocument();
  });

  it("lets the player choose the scene on the title", async () => {
    const { user, views } = setup();
    const choice = await screen.findByRole("radiogroup", { name: "Scene" });
    expect(choice).toBeVisible();
    expect(screen.getByRole("radio", { name: "Garden" })).toBeChecked();

    await user.click(screen.getByRole("radio", { name: "Pond" }));
    expect(screen.getByRole("radio", { name: "Pond" })).toBeChecked();
    expect(views.at(-1)!.setScene).toHaveBeenCalledExactlyOnceWith("pond");
    // A click on the scene that is on keeps it.
    await user.click(screen.getByRole("radio", { name: "Pond" }));
    expect(screen.getByRole("radio", { name: "Pond" })).toBeChecked();

    // The choice is only on the title.
    await user.click(screen.getByRole("button", { name: "Start" }));
    await lives(7);
    expect(screen.queryByRole("radiogroup", { name: "Scene" })).not.toBeInTheDocument();
  });

  it("reads the options from the address", async () => {
    window.history.replaceState(null, "", "?debug&weapon=spray&spots=3");
    const { user } = setup();
    expect(await screen.findByRole("complementary", { name: "Debug" })).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Start" }));
    expect(await lives(3)).toBeVisible();
    expect(screen.getByRole("progressbar", { name: "Tank pressure" })).toBeVisible();
  });

  it("shows a message in a browser with no WebGL 2", () => {
    const { views } = setup({ supported: false });
    expect(screen.getByText("The game needs WebGL 2")).toBeVisible();
    expect(screen.queryByRole("button", { name: "Start" })).not.toBeInTheDocument();
    expect(views).toHaveLength(0);
  });

  it("frees the picture when the app closes", async () => {
    const { views, unmount } = setup();
    await screen.findByRole("button", { name: "Start" });
    unmount();
    expect(views[0]?.dispose).toHaveBeenCalledOnce();
  });
});

describe("the language", () => {
  afterEach(() => {
    // Back to the default language for the next test.
    saveLanguage("en");
  });

  it("speaks English first, and German after a click on DE, also after a new start", async () => {
    const { user, unmount } = setup();
    const english = await screen.findByRole("radio", { name: "EN – English" });
    expect(english).toBeChecked();
    expect(screen.getByRole("main")).toHaveAttribute("lang", "en");
    expect(screen.getByText("Seven spots. Zero mercy.")).toBeVisible();

    await user.click(screen.getByRole("radio", { name: "DE – Deutsch" }));
    expect(screen.getByRole("radio", { name: "DE – Deutsch" })).toBeChecked();
    expect(screen.getByRole("main")).toHaveAttribute("lang", "de");
    expect(screen.getByText("Sieben Punkte. Null Gnade.")).toBeVisible();
    expect(screen.getByRole("radiogroup", { name: "Sprache" })).toBeVisible();
    expect(screen.getByRole("radiogroup", { name: "Gegner" })).toBeVisible();
    expect(screen.getByRole("radio", { name: "Mücken" })).toBeVisible();
    expect(screen.getByRole("radiogroup", { name: "Szene" })).toBeVisible();
    expect(screen.getByRole("radio", { name: "Teich" })).toBeVisible();

    // A click on the language that is already on changes nothing.
    await user.click(screen.getByRole("radio", { name: "DE – Deutsch" }));
    expect(screen.getByRole("radio", { name: "DE – Deutsch" })).toBeChecked();

    // The browser remembers the choice.
    unmount();
    setup();
    expect(await screen.findByRole("radio", { name: "DE – Deutsch" })).toBeChecked();
    expect(screen.getByText("Sieben Punkte. Null Gnade.")).toBeVisible();
  });

  it("shows the displays of the game in German", async () => {
    const { user } = setup();
    await user.click(await screen.findByRole("radio", { name: "DE – Deutsch" }));
    await user.click(screen.getByRole("button", { name: "Start" }));
    expect(await screen.findByRole("img", { name: "Leben: 7 von 7 Punkten" })).toBeVisible();
    expect(screen.getByRole("img", { name: "Kerne: 24 von 24" })).toBeVisible();
    expect(screen.getByRole("img", { name: "Feuerkraft: Stufe 1 von 10" })).toBeVisible();
    // In the game, the browser keeps the mouse pointer: the language switch is not there.
    expect(screen.queryByRole("radiogroup", { name: "Sprache" })).not.toBeInTheDocument();

    await user.keyboard("{Escape}");
    expect(await screen.findByRole("button", { name: "Weiter" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Hauptmenü" })).toBeVisible();
    // The language switch is in the pause menu too.
    expect(screen.getByRole("radiogroup", { name: "Sprache" })).toBeVisible();
  });

  it("shows the message for a browser with no WebGL 2 in the saved language", () => {
    saveLanguage("de");
    setup({ supported: false });
    expect(screen.getByText("Das Spiel braucht WebGL 2")).toBeVisible();
  });
});

describe("the full screen", () => {
  it("has no button in a browser with no Fullscreen API", async () => {
    Object.defineProperty(document, "fullscreenEnabled", { configurable: true, value: false });
    setup();
    await screen.findByRole("button", { name: "Start" });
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
    await user.click(await screen.findByRole("button", { name: "Start" }));
    await lives(7);
    expect(screen.queryByRole("button", { name: "Fullscreen" })).not.toBeInTheDocument();
  });
});
