import { renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { titleDocument, useTitlePicture } from "./title-picture.ts";

/** An image that loads at once. jsdom loads no images. */
class LoadingImage {
  onload: (() => void) | null = null;
  set src(_url: string) {
    queueMicrotask(() => this.onload?.());
  }
}

/** Fakes for the browser: the image loads, the canvas paints, and the picture gets the URL "blob:title". */
function fakeBrowser(context: { drawImage: () => void } | null = { drawImage: vi.fn() }) {
  vi.stubGlobal("Image", LoadingImage);
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(
    context as unknown as CanvasRenderingContext2D,
  );
  const toBlob = vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation((done) => {
    done(new Blob(["png"]));
  });
  const create = vi.fn(() => "blob:title");
  const revoke = vi.fn();
  // jsdom has no object URLs.
  Object.defineProperty(URL, "createObjectURL", { configurable: true, value: create });
  Object.defineProperty(URL, "revokeObjectURL", { configurable: true, value: revoke });
  return { context, toBlob, create, revoke };
}

describe("the document of the title", () => {
  it("has the words in capitals on the bow, with the fire colors and a dark side", () => {
    const document = titleDocument("Level cleared!");
    expect(document).toContain(">LEVEL CLEARED!</textPath>");
    expect(document).toContain('fill="url(#fire)"');
    expect(document).toContain('fill="#5a0717"');
    expect(document.match(/<textPath /g)).toHaveLength(2);
  });

  it("keeps signs of markup as text", () => {
    expect(titleDocument("a<b & c>")).toContain(">A&lt;B &amp; C&gt;</textPath>");
  });
});

describe("the picture of the title", () => {
  it("is not there while the image of the document loads", () => {
    const { result } = renderHook(() => useTitlePicture("Level cleared!"));
    expect(result.current).toBeNull();
  });

  it("is painted once from the document, as large as the field on the screen", async () => {
    const { context, revoke } = fakeBrowser();
    const { result, unmount } = renderHook(() => useTitlePicture("Level cleared!"));
    await waitFor(() => {
      expect(result.current).toBe("blob:title");
    });
    // jsdom: a window 1024 pixels wide with a pixel ratio of 1, thus 6.4 pixels for each unit of the field.
    expect(context?.drawImage).toHaveBeenCalledWith(expect.any(LoadingImage), 0, 0, 1434, 166);
    unmount();
    expect(revoke).toHaveBeenCalledWith("blob:title");
  });

  it("is not there for a new title until its own picture is ready", async () => {
    fakeBrowser();
    const { result, rerender } = renderHook(({ title }) => useTitlePicture(title), {
      initialProps: { title: "Level cleared!" },
    });
    await waitFor(() => {
      expect(result.current).toBe("blob:title");
    });
    rerender({ title: "Part cleared!" });
    expect(result.current).toBeNull();
    await waitFor(() => {
      expect(result.current).toBe("blob:title");
    });
  });

  it("stays away without a canvas to paint on", async () => {
    const { toBlob } = fakeBrowser(null);
    const { result } = renderHook(() => useTitlePicture("Level cleared!"));
    await Promise.resolve();
    await Promise.resolve();
    expect(toBlob).not.toHaveBeenCalled();
    expect(result.current).toBeNull();
  });

  it("makes no URL when the screen closed before the picture was ready", async () => {
    const browser = fakeBrowser();
    browser.toBlob.mockImplementation(() => undefined);
    const { unmount } = renderHook(() => useTitlePicture("Level cleared!"));
    await waitFor(() => {
      expect(browser.toBlob).toHaveBeenCalled();
    });
    const done = browser.toBlob.mock.lastCall?.[0];
    unmount();
    done?.(new Blob(["png"]));
    done?.(null);
    expect(browser.create).not.toHaveBeenCalled();
    expect(browser.revoke).not.toHaveBeenCalled();
  });
});
