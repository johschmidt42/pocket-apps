import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CHECK_MARKS_KEY_PREFIX, useCheckMarks } from "./check-marks.ts";

afterEach(() => {
  // First the real storage again: breakStorage() replaces it.
  vi.restoreAllMocks();
  localStorage.clear();
});

const KEY = `${CHECK_MARKS_KEY_PREFIX}rezepte/a1`;

function breakStorage() {
  vi.spyOn(window, "localStorage", "get").mockImplementation(() => {
    throw new DOMException("Storage is not available.", "SecurityError");
  });
}

describe("useCheckMarks", () => {
  it("starts without checks", () => {
    const { result } = renderHook(() => useCheckMarks("rezepte/a1"));

    expect(result.current.checked).toEqual([]);
  });

  it("checks items, removes a check and keeps them in the browser", () => {
    const { result } = renderHook(() => useCheckMarks("rezepte/a1"));

    act(() => {
      result.current.setChecked("i1", true);
    });
    act(() => {
      result.current.setChecked("s2", true);
    });
    act(() => {
      result.current.setChecked("i1", true);
    });
    expect(result.current.checked).toEqual(["s2", "i1"]);
    expect(localStorage.getItem(KEY)).toBe('["s2","i1"]');

    act(() => {
      result.current.setChecked("s2", false);
    });
    expect(result.current.checked).toEqual(["i1"]);
  });

  it("reads the checks of an earlier visit", () => {
    localStorage.setItem(KEY, '["i3"]');

    const { result } = renderHook(() => useCheckMarks("rezepte/a1"));

    expect(result.current.checked).toEqual(["i3"]);
  });

  it("removes all checks and the storage entry", () => {
    localStorage.setItem(KEY, '["i3","i4"]');
    const { result } = renderHook(() => useCheckMarks("rezepte/a1"));

    act(() => {
      result.current.clear();
    });

    expect(result.current.checked).toEqual([]);
    expect(localStorage.getItem(KEY)).toBeNull();
  });

  it("shows the checks of another list when the list changes", () => {
    localStorage.setItem(`${CHECK_MARKS_KEY_PREFIX}rezepte/b2`, '["x"]');
    const { result, rerender } = renderHook(({ list }) => useCheckMarks(list), {
      initialProps: { list: "rezepte/a1" },
    });
    act(() => {
      result.current.setChecked("i1", true);
    });

    rerender({ list: "rezepte/b2" });
    expect(result.current.checked).toEqual(["x"]);
    act(() => {
      result.current.setChecked("y", true);
    });
    expect(localStorage.getItem(`${CHECK_MARKS_KEY_PREFIX}rezepte/b2`)).toBe('["x","y"]');

    rerender({ list: "rezepte/a1" });
    expect(result.current.checked).toEqual(["i1"]);
  });

  it.each(["no json", '{"i1":true}', "[1,2]"])("ignores a broken entry %s", (text) => {
    localStorage.setItem(KEY, text);

    const { result } = renderHook(() => useCheckMarks("rezepte/a1"));

    expect(result.current.checked).toEqual([]);
  });

  it("works without storage until a reload", () => {
    breakStorage();
    const { result } = renderHook(() => useCheckMarks("rezepte/a1"));

    act(() => {
      result.current.setChecked("i1", true);
    });

    expect(result.current.checked).toEqual(["i1"]);
  });
});
