import { mountApp } from "@pocket-apps/core/app-shell";
import { act, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import { GameUpdateButton } from "./game-update-button.tsx";

afterEach(() => {
  vi.unstubAllGlobals();
  Reflect.deleteProperty(navigator, "serviceWorker");
  document.head.innerHTML = "";
  document.body.innerHTML = "";
});

it("shows a new version of the web server, and loads it", async () => {
  document.head.innerHTML = '<meta name="pocket-app-version" content="89.0">';
  document.body.innerHTML = '<div id="root"></div>';
  // The reload waits for the service worker.
  let workerIsReady: () => void = () => undefined;
  const update = () =>
    new Promise<void>((resolve) => {
      workerIsReady = resolve;
    });
  const registration = { update, installing: null, waiting: null };
  Object.defineProperty(navigator, "serviceWorker", {
    configurable: true,
    value: { controller: {}, ready: Promise.resolve(registration) },
  });
  vi.stubGlobal("fetch", () =>
    Promise.resolve(new Response('<meta name="pocket-app-version" content="89.1"><script>')),
  );
  const reload = vi.fn();
  vi.stubGlobal("location", { href: "https://example.org/bugfight.html", reload });

  // The start of the app looks for a new version.
  act(() => {
    mountApp(GameUpdateButton);
  });
  expect(screen.queryByRole("button")).toBeNull();
  await userEvent.click(await screen.findByRole("button", { name: "Update to 89.1" }));
  expect(screen.getByRole("button", { name: "Loading …" })).toBeVisible();
  expect(reload).not.toHaveBeenCalled();
  workerIsReady();
  // The player stopped the reload: the button is there again.
  expect(await screen.findByRole("button", { name: "Update to 89.1" })).toBeVisible();
  expect(reload).toHaveBeenCalledOnce();
});
