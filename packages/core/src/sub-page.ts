import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { z } from "zod";

/** What the hook keeps in `history.state` of each entry of the browser history. */
const entrySchema = z.object({
  /** true: the entry of a sub-page. The entry before it is the main page of the app. */
  subPage: z.boolean(),
  /** The scroll position of the page when the user left this entry. */
  scrollTop: z.number(),
  /** The data of the app for this sub-page (`open()`, `setData()`). Missing: none. */
  data: z.unknown().optional(),
});
type Entry = z.infer<typeof entrySchema>;

/**
 * Browsers slow down or stop a page that changes its history entry very often (Safari allows 100
 * changes in 30 seconds). Thus `setData()` writes at once, and then at most once in this time.
 */
const WRITE_DELAY_MS = 300;

export type SubPage = {
  /** The open sub-page, for example the ID of a workout. `null`: the main page. */
  page: string | null;
  /**
   * The data that the app keeps for the open sub-page, with `open()` or `setData()`. `null`: none,
   * or the main page. It comes from the browser history: check it with zod before you use it.
   */
  data: unknown;
  /**
   * Shows a sub-page from its top, with `data` (default `null`). From the main page, this adds an
   * entry to the browser history. From a sub-page, the new sub-page replaces the open one.
   */
  open: (page: string, data?: unknown) => void;
  /** Shows the main page, and goes back in the browser history like the back button of the browser. */
  back: () => void;
  /**
   * Keeps `data` for the open sub-page, for example a form while the user types. `data` changes at
   * once. The browser history gets it at once, or within 300 ms after the last write: a reload and
   * the back and forward buttons then give it back. Only JSON values (no functions, no class
   * instances). Does nothing on the main page.
   */
  setData: (data: unknown) => void;
};

/**
 * One sub-page of an app (for example the detail of a workout), in the browser history.
 * The hash of the URL holds the sub-page: `trainingsbuch.html#fran`. Thus the back button of the
 * browser closes the sub-page, and a reload shows the same sub-page again. When the main page
 * shows again, it scrolls to the place where the user left it. Only the scroll position of the
 * window stays, not the scroll position of inner scroll areas.
 *
 * - Show the sub-page if `page` is not `null`. If no item has the ID (for example an old
 *   bookmark), show the main page. The hash then stays in the URL until the next `open()` or
 *   `back()`.
 * - There is only one level: `back()` and the back button of the browser always show the main
 *   page. If the tab starts on a sub-page (a bookmark or a link), the hook puts an entry of the
 *   main page before it. Thus the back button does not leave the app.
 * - Give `back` to the button back to the main page. Call it also after the user deletes the
 *   item of the open sub-page.
 * - Use the hook once per app, for one kind of sub-page. It owns the hash and `history.state`.
 *   Other code must not change them, and the app must not use `#anchor` links.
 * - `data` keeps a draft of the sub-page (for example a form) over a reload, without browser
 *   storage. It is gone when the tab closes. If the user presses the back button of the browser
 *   less than 300 ms after a change, that change is lost; `back()` and a reload keep it.
 *
 * Unit tests: open the sub-page with a click, then call `window.history.back()` in `act()` and
 * wait with `findBy…` queries. To test a reload or a bookmark, set the hash before the render:
 * `window.history.replaceState(null, "", "/#fran")`. Example: `apps/trainingsbuch/src/logbook-view.tsx`.
 */
export function useSubPage(): SubPage {
  const [view, setView] = useState<{ page: string | null; data: unknown }>(() => {
    const page = pageFromHash(window.location.hash);
    return { page, data: page === null ? null : (readEntry()?.data ?? null) };
  });
  // The page that shows now. `setData()` reads it: the state of the last render can be old, for
  // example right after `back()`.
  const shown = useRef(view.page);
  // The scroll position of the main page when the last sub-page opened.
  const mainScroll = useRef(0);
  // The data that `setData()` did not write to the browser history yet.
  const [writer] = useState(createWriter);

  useEffect(() => {
    // The tab started on a sub-page without an entry of the app before it (a bookmark or a link).
    // An entry of the main page goes before it. Then "back" shows the main page, not another site.
    if (pageFromHash(window.location.hash) !== null && readEntry()?.subPage !== true) {
      const main: Entry = { subPage: false, scrollTop: 0 };
      const sub: Entry = { subPage: true, scrollTop: 0 };
      const hash = window.location.hash;
      window.history.replaceState(main, "", window.location.pathname + window.location.search);
      window.history.pushState(sub, "", hash);
    }
    // The hook sets the scroll position itself, after the page shows its content.
    window.history.scrollRestoration = "manual";
    function onPopState(): void {
      // The browser shows another entry already: the data that is not written belongs to the
      // entry before. It is lost.
      dropPending(writer);
      const entry = readEntry();
      show(pageFromHash(window.location.hash), entry?.scrollTop ?? 0, entry?.data ?? null);
    }
    // A closed tab or a reload: write the last change first. (A data change that waits also has a
    // "beforeunload" listener: Chrome keeps a change for a reload only before that event ends.)
    function onPageHide(): void {
      writePending(writer);
    }
    window.addEventListener("pagehide", onPageHide);
    window.addEventListener("popstate", onPopState);
    return () => {
      writePending(writer);
      window.removeEventListener("pagehide", onPageHide);
      window.removeEventListener("popstate", onPopState);
      window.history.scrollRestoration = "auto";
    };
  }, [writer]);

  /** Shows the page at once, then scrolls. Without `flushSync`, the old page would scroll. */
  function show(next: string | null, scrollTop: number, data: unknown): void {
    shown.current = next;
    flushSync(() => {
      setView({ page: next, data: next === null ? null : data });
    });
    document.documentElement.scrollTop = scrollTop;
  }

  function open(next: string, data: unknown = null): void {
    writePending(writer);
    const hash = `#${encodeURIComponent(next)}`;
    const entry = readEntry();
    if (entry?.subPage === true) {
      // Only one level: the new sub-page replaces the open one. "Back" still shows the main page.
      window.history.replaceState({ ...entry, data }, "", hash);
    } else {
      mainScroll.current = document.documentElement.scrollTop;
      const main: Entry = { subPage: false, scrollTop: mainScroll.current };
      const sub: Entry = { subPage: true, scrollTop: 0, data };
      window.history.replaceState(main, "");
      window.history.pushState(sub, "", hash);
    }
    show(next, 0, data);
  }

  function back(): void {
    writePending(writer);
    // The main page shows at once: a second click cannot go back one more step.
    show(null, mainScroll.current, null);
    // The "popstate" event then shows the page of the entry before, at its scroll position.
    window.history.back();
  }

  function setData(data: unknown): void {
    if (shown.current === null) return;
    setView((current) => ({ ...current, data }));
    holdPending(writer, data);
    // `null` closes a form: at once, so that "back, then forward" cannot show it again.
    if (data === null) {
      writePending(writer);
      return;
    }
    // A planned write takes the newest data.
    if (writer.timer !== null) return;
    const wait = writer.lastWrite + WRITE_DELAY_MS - performance.now();
    if (wait <= 0) {
      writePending(writer);
      return;
    }
    writer.timer = setTimeout(() => {
      writePending(writer);
    }, wait);
  }

  return { page: view.page, data: view.data, open, back, setData };
}

/** The data of `setData()` that is not in the browser history yet, and the timer of the write. */
type Writer = {
  pending: { data: unknown } | null;
  timer: ReturnType<typeof setTimeout> | null;
  /** The time of the last write (`performance.now()`). */
  lastWrite: number;
  /** Writes the data before a reload. It listens only while data waits (Firefox keeps a page
   * with a "beforeunload" listener out of its back-forward cache). */
  onBeforeUnload: () => void;
};

function createWriter(): Writer {
  const writer: Writer = {
    pending: null,
    timer: null,
    lastWrite: -Infinity,
    onBeforeUnload: () => {
      writePending(writer);
    },
  };
  return writer;
}

/** Keeps data for the next write. */
function holdPending(writer: Writer, data: unknown): void {
  writer.pending = { data };
  window.addEventListener("beforeunload", writer.onBeforeUnload);
}

function dropPending(writer: Writer): void {
  if (writer.timer !== null) clearTimeout(writer.timer);
  writer.timer = null;
  writer.pending = null;
  window.removeEventListener("beforeunload", writer.onBeforeUnload);
}

/** Writes the data of `setData()` into the entry of the open sub-page. */
function writePending(writer: Writer): void {
  const write = writer.pending;
  dropPending(writer);
  const entry = readEntry();
  if (write === null || entry?.subPage !== true) return;
  try {
    window.history.replaceState({ ...entry, data: write.data }, "");
    writer.lastWrite = performance.now();
  } catch {
    // Too many changes (Safari). The data waits for the next change, or for the reload.
    holdPending(writer, write.data);
  }
}

function readEntry(): Entry | null {
  const entry = entrySchema.safeParse(window.history.state);
  return entry.success ? entry.data : null;
}

/** "#fran" → "fran". An empty or broken hash (for example "#%E0") is the main page. */
function pageFromHash(hash: string): string | null {
  const text = hash.replace(/^#/, "");
  if (text === "") return null;
  try {
    return decodeURIComponent(text);
  } catch {
    return null;
  }
}
