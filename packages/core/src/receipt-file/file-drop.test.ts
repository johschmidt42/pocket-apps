import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { firstReceiptFile, isReceiptFile, pastedFile, useFileDrop } from "./file-drop.ts";

describe("file drop", () => {
  it("takes only photos and PDF files", () => {
    expect(isReceiptFile({ type: "application/pdf" })).toBe(true);
    expect(isReceiptFile({ type: "image/png" })).toBe(true);
    expect(isReceiptFile({ type: "application/msword" })).toBe(false);
  });

  it("finds the first photo or PDF file of a list", () => {
    const word = new File(["x"], "brief.docx", { type: "application/msword" });
    const scan = new File(["x"], "scan.png", { type: "image/png" });
    expect(firstReceiptFile([word, scan])).toBe(scan);
    expect(firstReceiptFile([word])).toBeNull();
    expect(firstReceiptFile(null)).toBeNull();
  });

  it("takes a pasted file only from a clipboard without a text", () => {
    const shot = new File(["x"], "image.png", { type: "image/png" });
    expect(pastedFile({ types: ["Files"], files: [shot] as unknown as FileList })).toBe(shot);
    expect(
      pastedFile({ types: ["text/plain", "Files"], files: [shot] as unknown as FileList }),
    ).toBeNull();
    expect(pastedFile(null)).toBeNull();
  });
});

/** jsdom has no `DragEvent`: a normal event with the data of the drag or the paste. */
function send(type: string, field: "dataTransfer" | "clipboardData", data: unknown): Event {
  const event = new Event(type, { bubbles: true, cancelable: true });
  Object.defineProperty(event, field, { value: data });
  act(() => {
    window.dispatchEvent(event);
  });
  return event;
}

const drag = (type: string, data: unknown) => send(type, "dataTransfer", data);

describe("useFileDrop", () => {
  const pdf = new File(["x"], "bon.pdf", { type: "application/pdf" });
  const withFile = { types: ["Files"], files: [pdf] };
  const withText = { types: ["text/plain"], files: [] };

  it("is true while files are over the page, and gives the dropped file", () => {
    const onFile = vi.fn();
    const { result } = renderHook(() => useFileDrop(onFile));
    drag("dragenter", withFile);
    drag("dragenter", withFile);
    drag("dragleave", withFile);
    expect(result.current).toBe(true);
    drag("dragleave", withFile);
    expect(result.current).toBe(false);

    drag("dragenter", withFile);
    expect(drag("dragover", withFile).defaultPrevented).toBe(true);
    expect(drag("drop", withFile).defaultPrevented).toBe(true);
    expect(result.current).toBe(false);
    expect(onFile).toHaveBeenCalledExactlyOnceWith(pdf);
  });

  it("ignores a drag without files, and a drop without a photo or a PDF file", () => {
    const onFile = vi.fn();
    const { result } = renderHook(() => useFileDrop(onFile));
    for (const type of ["dragenter", "dragover", "dragleave", "drop"]) {
      expect(drag(type, withText).defaultPrevented).toBe(false);
      expect(drag(type, null).defaultPrevented).toBe(false);
    }
    expect(result.current).toBe(false);
    drag("drop", { types: ["Files"], files: [] });
    expect(onFile).not.toHaveBeenCalled();
  });

  it("gives a pasted file, and leaves a pasted text alone", () => {
    const onFile = vi.fn();
    renderHook(() => useFileDrop(onFile));
    expect(send("paste", "clipboardData", withText).defaultPrevented).toBe(false);
    expect(send("paste", "clipboardData", withFile).defaultPrevented).toBe(true);
    expect(onFile).toHaveBeenCalledExactlyOnceWith(pdf);
  });

  it("does nothing with `null`, but the browser does not open the file", () => {
    const { result, unmount } = renderHook(() => useFileDrop(null));
    drag("dragenter", withFile);
    expect(result.current).toBe(false);
    expect(drag("drop", withFile).defaultPrevented).toBe(true);
    unmount();
    expect(drag("drop", withFile).defaultPrevented).toBe(false);
  });
});
