import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useSubPage } from "./sub-page.ts";

const root = document.documentElement;

/** Each test starts on the main page, without a hash and without an entry of the hook. */
beforeEach(() => {
  window.history.replaceState(null, "", "/app.html?x=1");
  root.scrollTop = 0;
});

describe("useSubPage", () => {
  it("starts on the main page without a hash", () => {
    const { result } = renderHook(useSubPage);
    expect(result.current.page).toBeNull();
  });

  it("starts on the sub-page of the hash", () => {
    window.history.replaceState(null, "", "/app.html#fran%20x");
    const { result } = renderHook(useSubPage);
    expect(result.current.page).toBe("fran x");
  });

  it("starts on the main page with a broken hash", () => {
    window.history.replaceState(null, "", "/app.html#%E0");
    const { result } = renderHook(useSubPage);
    expect(result.current.page).toBeNull();
  });

  it("opens a sub-page from its top and goes back to the place of the main page", async () => {
    const { result } = renderHook(useSubPage);
    root.scrollTop = 300;

    act(() => {
      result.current.open("murph 2");
    });
    expect(result.current.page).toBe("murph 2");
    expect(window.location.hash).toBe("#murph%202");
    expect(root.scrollTop).toBe(0);

    act(() => {
      result.current.back();
    });
    // At once: a second click on the button cannot go back one more step.
    expect(result.current.page).toBeNull();
    expect(root.scrollTop).toBe(300);
    await waitFor(() => {
      expect(window.location.hash).toBe("");
    });
    expect(window.location.search).toBe("?x=1");
    expect(result.current.page).toBeNull();
    expect(root.scrollTop).toBe(300);
  });

  it("follows the back and forward buttons of the browser", async () => {
    const { result } = renderHook(useSubPage);
    act(() => {
      result.current.open("fran");
    });

    act(() => {
      window.history.back();
    });
    await waitFor(() => {
      expect(result.current.page).toBeNull();
    });

    act(() => {
      window.history.forward();
    });
    await waitFor(() => {
      expect(result.current.page).toBe("fran");
    });
  });

  it("replaces an open sub-page, so that back still shows the main page", async () => {
    const { result } = renderHook(useSubPage);
    root.scrollTop = 300;
    act(() => {
      result.current.open("fran");
    });
    const length = window.history.length;
    root.scrollTop = 50;

    act(() => {
      result.current.open("murph");
    });
    expect(result.current.page).toBe("murph");
    expect(window.location.hash).toBe("#murph");
    expect(window.history.length).toBe(length);
    expect(root.scrollTop).toBe(0);

    act(() => {
      result.current.back();
    });
    await waitFor(() => {
      expect(result.current.page).toBeNull();
    });
    expect(root.scrollTop).toBe(300);
  });

  it("follows a hash that the user types into the address bar", async () => {
    const { result } = renderHook(useSubPage);
    root.scrollTop = 100;

    act(() => {
      window.location.hash = "#cindy";
    });
    await waitFor(() => {
      expect(result.current.page).toBe("cindy");
    });
    expect(root.scrollTop).toBe(0);
  });

  it("puts the main page before a sub-page of a bookmark", async () => {
    window.history.replaceState(null, "", "/app.html?x=1#fran");
    const length = window.history.length;
    const { result } = renderHook(useSubPage);
    expect(result.current.page).toBe("fran");
    expect(window.history.length).toBe(length + 1);

    // Only one level: the next sub-page replaces this one.
    act(() => {
      result.current.open("murph");
    });
    expect(window.history.length).toBe(length + 1);

    act(() => {
      result.current.back();
    });
    await waitFor(() => {
      expect(window.location.hash).toBe("");
    });
    expect(window.location.search).toBe("?x=1");
    expect(result.current.page).toBeNull();
  });

  it("adds no entry after a reload of a sub-page", () => {
    window.history.replaceState({ subPage: true, scrollTop: 0 }, "", "/app.html#fran");
    const length = window.history.length;
    const { result } = renderHook(useSubPage);
    expect(result.current.page).toBe("fran");
    expect(window.history.length).toBe(length);
  });

  it("sets the scroll position itself while it is in use", () => {
    const { unmount } = renderHook(useSubPage);
    expect(window.history.scrollRestoration).toBe("manual");
    unmount();
    expect(window.history.scrollRestoration).toBe("auto");
  });

  describe("data of a sub-page", () => {
    const stateData = () => (window.history.state as { data?: unknown } | null)?.data;

    it("opens a sub-page with data and keeps it in the entry", () => {
      const { result } = renderHook(useSubPage);

      act(() => {
        result.current.open("neu", { title: "Tee" });
      });

      expect(result.current.data).toEqual({ title: "Tee" });
      expect(stateData()).toEqual({ title: "Tee" });
    });

    it("has no data on the main page and on a sub-page without data", () => {
      const { result } = renderHook(useSubPage);
      expect(result.current.data).toBeNull();

      act(() => {
        result.current.open("fran");
      });
      expect(result.current.data).toBeNull();
    });

    it("writes the first change at once, and the next changes soon after", async () => {
      const { result } = renderHook(useSubPage);
      act(() => {
        result.current.open("neu", { title: "" });
      });

      act(() => {
        result.current.setData({ title: "T" });
      });
      expect(stateData()).toEqual({ title: "T" });

      act(() => {
        result.current.setData({ title: "Te" });
        result.current.setData({ title: "Tee" });
      });
      expect(result.current.data).toEqual({ title: "Tee" });
      expect(stateData()).toEqual({ title: "T" });
      await waitFor(() => {
        expect(stateData()).toEqual({ title: "Tee" });
      });
    });

    it("keeps the data when the browser refuses a change, and writes it before a reload", () => {
      const { result } = renderHook(useSubPage);
      act(() => {
        result.current.open("neu", null);
      });
      const replace = vi.spyOn(window.history, "replaceState").mockImplementationOnce(() => {
        throw new DOMException("Too many calls", "SecurityError");
      });

      act(() => {
        result.current.setData({ title: "Tee" });
      });
      expect(replace).toHaveBeenCalledTimes(1);
      expect(result.current.data).toEqual({ title: "Tee" });
      expect(stateData()).toBeNull();

      window.dispatchEvent(new Event("beforeunload"));
      expect(stateData()).toEqual({ title: "Tee" });
    });

    it("writes null at once: a closed form does not come back", () => {
      const { result } = renderHook(useSubPage);
      act(() => {
        result.current.open("neu", null);
      });
      act(() => {
        result.current.setData({ title: "Tee" });
      });

      act(() => {
        result.current.setData(null);
      });

      expect(result.current.data).toBeNull();
      expect(stateData()).toBeNull();
    });

    it("listens to beforeunload only while data waits", () => {
      // The "beforeunload" listeners that hang on the window now.
      const listening = new Set<unknown>();
      const add = window.addEventListener.bind(window);
      const remove = window.removeEventListener.bind(window);
      vi.spyOn(window, "addEventListener").mockImplementation((type, listener, options) => {
        if (type === "beforeunload") listening.add(listener);
        add(type, listener, options);
      });
      vi.spyOn(window, "removeEventListener").mockImplementation((type, listener, options) => {
        if (type === "beforeunload") listening.delete(listener);
        remove(type, listener, options);
      });
      const { result } = renderHook(useSubPage);
      act(() => {
        result.current.open("neu", null);
      });
      expect(listening.size).toBe(0);

      // Written at once: nothing waits.
      act(() => {
        result.current.setData({ title: "T" });
      });
      expect(listening.size).toBe(0);

      act(() => {
        result.current.setData({ title: "Te" });
      });
      expect(listening.size).toBe(1);

      window.dispatchEvent(new Event("beforeunload"));
      expect(stateData()).toEqual({ title: "Te" });
      expect(listening.size).toBe(0);
    });

    it("ignores setData() right after back(), before the browser goes back", () => {
      const { result } = renderHook(useSubPage);
      act(() => {
        result.current.open("neu", { title: "Tee" });
      });

      act(() => {
        result.current.back();
        result.current.setData({ title: "Kaffee" });
      });

      expect(result.current.data).toBeNull();
      expect(stateData()).toEqual({ title: "Tee" });
    });

    it("keeps the data over a reload", () => {
      window.history.replaceState(
        { subPage: true, scrollTop: 0, data: { title: "Tee" } },
        "",
        "/app.html#neu",
      );

      const { result } = renderHook(useSubPage);

      expect(result.current.page).toBe("neu");
      expect(result.current.data).toEqual({ title: "Tee" });
    });

    it("writes the last data before a reload, and when the hook ends", () => {
      const { result, unmount } = renderHook(useSubPage);
      act(() => {
        result.current.open("neu", null);
      });
      // The first change goes into the history at once. The next ones wait.
      act(() => {
        result.current.setData({ title: "T" });
      });

      act(() => {
        result.current.setData({ title: "Tee" });
      });
      window.dispatchEvent(new Event("beforeunload"));
      expect(stateData()).toEqual({ title: "Tee" });

      act(() => {
        result.current.setData({ title: "Kaffee" });
      });
      window.dispatchEvent(new Event("pagehide"));
      expect(stateData()).toEqual({ title: "Kaffee" });

      act(() => {
        result.current.setData({ title: "Kakao" });
      });
      unmount();
      expect(stateData()).toEqual({ title: "Kakao" });
    });

    it("writes the last data before back(), and gives it back after forward", async () => {
      const { result } = renderHook(useSubPage);
      act(() => {
        result.current.open("neu", { title: "" });
      });
      act(() => {
        result.current.setData({ title: "Tee" });
      });

      act(() => {
        result.current.back();
      });
      expect(result.current.data).toBeNull();
      await waitFor(() => {
        expect(window.location.hash).toBe("");
      });

      act(() => {
        window.history.forward();
      });
      await waitFor(() => {
        expect(result.current.page).toBe("neu");
      });
      expect(result.current.data).toEqual({ title: "Tee" });
    });

    it("loses data that is not written yet when the browser goes back at once", async () => {
      const { result } = renderHook(useSubPage);
      act(() => {
        result.current.open("neu", { title: "" });
      });
      act(() => {
        result.current.setData({ title: "T" });
        result.current.setData({ title: "Tee" });
      });

      act(() => {
        window.history.back();
      });
      await waitFor(() => {
        expect(result.current.page).toBeNull();
      });
      // Not into the entry of the main page.
      expect(stateData()).toBeUndefined();

      act(() => {
        window.history.forward();
      });
      await waitFor(() => {
        expect(result.current.page).toBe("neu");
      });
      expect(result.current.data).toEqual({ title: "T" });
    });

    it("gives the next sub-page its own data", () => {
      const { result } = renderHook(useSubPage);
      act(() => {
        result.current.open("neu", { title: "Tee" });
      });

      act(() => {
        result.current.open("a1");
      });

      expect(result.current.data).toBeNull();
      expect(stateData()).toBeNull();
    });

    it("ignores setData() on the main page", () => {
      const { result } = renderHook(useSubPage);

      act(() => {
        result.current.setData({ title: "Tee" });
      });
      window.dispatchEvent(new Event("pagehide"));

      expect(result.current.data).toBeNull();
      expect(window.history.state).toBeNull();
    });

    it("writes nothing into an entry that is not its own", () => {
      const { result } = renderHook(useSubPage);
      act(() => {
        result.current.open("neu", null);
      });
      act(() => {
        result.current.setData({ title: "T" });
        result.current.setData({ title: "Tee" });
      });
      // Other code changed the entry (not allowed, but the hook must not break it).
      window.history.replaceState({ other: true }, "");

      window.dispatchEvent(new Event("pagehide"));

      expect(window.history.state).toEqual({ other: true });
    });
  });
});
