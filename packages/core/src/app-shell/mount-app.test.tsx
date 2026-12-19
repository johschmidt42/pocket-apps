import { act, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { mountApp } from "./mount-app.tsx";
import { applyTheme, readSavedTheme, saveTheme } from "./theme.ts";

function Hello() {
  return <p>Hallo</p>;
}

afterEach(() => {
  delete document.documentElement.dataset.window;
  document.body.innerHTML = "";
  localStorage.clear();
  applyTheme("light");
});

describe("mountApp", () => {
  it("applies the saved theme and renders the app into #root", () => {
    document.body.innerHTML = '<div id="root"></div>';
    saveTheme("dark");

    act(() => {
      mountApp(Hello);
    });

    expect(screen.getByText("Hallo")).toBeInTheDocument();
    expect(document.documentElement).toHaveClass("dark");
  });

  it("is dark in a window with only the app, and keeps the saved theme", () => {
    document.body.innerHTML = '<div id="root"></div>';
    document.documentElement.dataset.window = "app-only";
    saveTheme("light");

    act(() => {
      mountApp(Hello);
    });

    expect(document.documentElement).toHaveClass("dark");
    expect(readSavedTheme()).toBe("light");
  });

  it("fails with a clear message without #root", () => {
    expect(() => {
      mountApp(Hello);
    }).toThrow("#root is missing");
  });
});
