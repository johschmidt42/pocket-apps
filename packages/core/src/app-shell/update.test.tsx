import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { testAppInfo } from "../testing.ts";

const HOUR = 60 * 60 * 1000;

/** The start of an app file, as the build writes it. */
function appFile(version: string): string {
  return `<!doctype html><html><head><meta name="pocket-app-name" content="demo"><meta name="pocket-app-version" content="${version}"><title>Demo</title><script type="module">…</script>`;
}

/** An answer in small parts: a part can end in the middle of the meta tag. */
function inParts(text: string): Response {
  const bytes = new TextEncoder().encode(text);
  return new Response(
    new ReadableStream({
      start(controller) {
        for (let from = 0; from < bytes.length; from += 50) {
          controller.enqueue(bytes.slice(from, from + 50));
        }
        controller.close();
      },
    }),
  );
}

/** Acts like the browser: a page of version `running` and the answers of the web server. */
function openPage(
  running: string | null,
  answer: () => Response | Promise<Response>,
  worker: "active" | "none" | "unsupported" = "active",
  registration: object = { update: () => Promise.resolve(), installing: null, waiting: null },
) {
  document.head.innerHTML =
    running === null ? "" : `<meta name="pocket-app-version" content="${running}">`;
  if (worker !== "unsupported") {
    Object.defineProperty(navigator, "serviceWorker", {
      configurable: true,
      value: {
        controller: worker === "active" ? {} : null,
        ready: Promise.resolve(registration),
      },
    });
  }
  const fetch = vi.fn((url: string, init: RequestInit) => {
    expect(init.cache).toBe("no-cache");
    expect(url).not.toMatch(/[?#]/);
    return Promise.resolve().then(answer);
  });
  const reload = vi.fn();
  vi.stubGlobal("fetch", fetch);
  vi.stubGlobal("location", { href: "https://example.org/demo.html?code=1#sub", reload });
  return { fetch, reload };
}

/** The module keeps the found version, as one page does. Each test is a new page. */
async function loadModules() {
  vi.resetModules();
  const update = await import("./update.ts");
  const { AppHeader } = await import("./app-header.tsx");
  return { ...update, AppHeader };
}

/** The user leaves the app and comes back to it. */
async function comeBack() {
  for (const state of ["hidden", "visible"] as const) {
    vi.spyOn(document, "visibilityState", "get").mockReturnValue(state);
    await act(async () => {
      document.dispatchEvent(new Event("visibilitychange"));
      await Promise.resolve();
    });
  }
}

beforeEach(() => {
  sessionStorage.clear();
});

afterEach(() => {
  document.head.innerHTML = "";
  Reflect.deleteProperty(navigator, "serviceWorker");
});

describe("update button", () => {
  it("offers a newer version and reloads on a click", async () => {
    const { reload } = openPage("9.4", () => inParts(appFile("10.2")));
    const { listenForUpdate, AppHeader } = await loadModules();
    render(<AppHeader app={testAppInfo()} />);
    expect(screen.queryByRole("button", { name: /Update/ })).not.toBeInTheDocument();

    listenForUpdate();
    await userEvent.click(await screen.findByRole("button", { name: "Update auf 10.2" }));

    expect(reload).toHaveBeenCalledOnce();
  });

  it.each([
    ["the same version", () => inParts(appFile("9.4"))],
    ["an older version (a web server with an old file)", () => inParts(appFile("9.3"))],
    ["an older major version", () => inParts(appFile("8.9"))],
    ["a page without a version", () => inParts("<html><head><script>")],
    ["an empty page", () => inParts("")],
    ["an error", () => new Response("Not found", { status: 404 })],
    ["an answer without a body", () => new Response(null)],
  ])("does not show for %s", async (_, answer) => {
    const { fetch } = openPage("9.4", answer);
    const { listenForUpdate, AppHeader } = await loadModules();
    render(<AppHeader app={testAppInfo()} />);

    await act(async () => {
      listenForUpdate();
      await new Promise((resolve) => setTimeout(resolve, 20));
    });

    expect(fetch).toHaveBeenCalledOnce();
    expect(screen.queryByRole("button", { name: /Update/ })).not.toBeInTheDocument();
  });

  it.each(["none", "unsupported"] as const)(
    "does not ask when the page does not come from a copy (worker: %s)",
    async (worker) => {
      const { fetch } = openPage("9.4", () => inParts(appFile("9.5")), worker);
      const { updateNow } = await loadModules();

      expect(await updateNow({ again: false })).toBe(false);
      expect(fetch).not.toHaveBeenCalled();
    },
  );

  it("checks again when the user comes back, at most once per hour", async () => {
    let version = "9.4";
    const { fetch } = openPage("9.4", () => inParts(appFile(version)));
    const now = vi.spyOn(Date, "now").mockReturnValue(1000);
    const { listenForUpdate, AppHeader } = await loadModules();
    render(<AppHeader app={testAppInfo()} />);
    listenForUpdate();
    // A second call adds no second listener and no second check.
    listenForUpdate();
    version = "9.5";

    await comeBack();
    expect(fetch).toHaveBeenCalledTimes(1);

    now.mockReturnValue(1000 + HOUR);
    await comeBack();

    expect(await screen.findByRole("button", { name: "Update auf 9.5" })).toBeInTheDocument();
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it("checks at the next visit when there was no connection", async () => {
    let online = false;
    openPage("9.4", () =>
      online ? inParts(appFile("9.5")) : Promise.reject(new TypeError("offline")),
    );
    const { listenForUpdate, AppHeader } = await loadModules();
    render(<AppHeader app={testAppInfo()} />);
    await act(async () => {
      listenForUpdate();
      await new Promise((resolve) => setTimeout(resolve, 20));
    });

    online = true;
    await comeBack();

    expect(await screen.findByRole("button", { name: "Update auf 9.5" })).toBeInTheDocument();
  });
});

describe("updateNow", () => {
  it("reloads once for each new version, and again only when the user asks", async () => {
    let version = "9.5";
    const { reload } = openPage("9.4", () => inParts(appFile(version)));
    const { updateNow } = await loadModules();

    expect(await updateNow({ again: false })).toBe(true);
    // The page came back with the old version. No loop of reloads.
    expect(await updateNow({ again: false })).toBe(false);
    expect(reload).toHaveBeenCalledTimes(1);

    expect(await updateNow({ again: true })).toBe(true);
    version = "9.6";
    expect(await updateNow({ again: false })).toBe(true);
    expect(reload).toHaveBeenCalledTimes(3);

    // Another app in the same tab can have the same version number.
    vi.stubGlobal("location", { href: "https://example.org/other.html", reload });
    expect(await updateNow({ again: false })).toBe(true);
  });

  it("does not reload without a newer version or without a connection", async () => {
    const { reload } = openPage("9.4", () => inParts(appFile("9.4")));
    const { updateNow } = await loadModules();
    expect(await updateNow({ again: true })).toBe(false);

    openPage("9.4", () => Promise.reject(new TypeError("offline")));
    expect(await updateNow({ again: true })).toBe(false);

    openPage(null, () => inParts(appFile("9.5")));
    expect(await updateNow({ again: true })).toBe(false);
    expect(reload).not.toHaveBeenCalled();
  });

  it("waits for a new service worker before the reload", async () => {
    const next = Object.assign(new EventTarget(), { state: "installing" });
    const { reload } = openPage("9.4", () => inParts(appFile("9.5")), "active", {
      update: () => Promise.resolve(),
      installing: null,
      waiting: next,
    });
    const { updateNow } = await loadModules();

    const updating = updateNow({ again: false });
    for (const state of ["activating", "activated"]) {
      await new Promise((resolve) => setTimeout(resolve, 20));
      expect(reload).not.toHaveBeenCalled();
      next.state = state;
      next.dispatchEvent(new Event("statechange"));
    }

    expect(await updating).toBe(true);
    expect(reload).toHaveBeenCalledOnce();
  });

  it("also reloads when the browser cannot look for a new service worker", async () => {
    const { reload } = openPage("9.4", () => inParts(appFile("9.5")), "active", {
      update: () => Promise.reject(new TypeError("offline")),
    });
    const { updateNow } = await loadModules();

    expect(await updateNow({ again: false })).toBe(true);
    expect(reload).toHaveBeenCalledOnce();
  });
});
