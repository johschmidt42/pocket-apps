import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { createSelfTest, FIGHTS } from "../game/self-test.ts";
import { SelfTestPanel } from "./self-test-panel.tsx";

it("shows the running step, and at the end a table with a line for each fight and a way back", async () => {
  const test = createSelfTest({ limit: "screen", resolution: "auto", glow: true });
  const onClose = vi.fn();
  const { rerender } = render(<SelfTestPanel test={test.info()} saved={null} onClose={onClose} />);
  expect(screen.getByText(`Benchmark 1 / ${String(FIGHTS.length + 1)}`)).toBeVisible();
  expect(screen.queryByRole("table")).toBeNull();
  while (test.info().step !== null) test.end(0.8);
  rerender(<SelfTestPanel test={test.info()} saved="saved" onClose={onClose} />);
  const rows = within(screen.getByRole("table")).getAllByRole("row");
  // The first row is the head of the table. The last fight is the first one again.
  expect(rows).toHaveLength(FIGHTS.length + 2);
  expect(screen.getByRole("columnheader", { name: "Pixels" })).toBeVisible();
  expect(screen.getByText("Frame rate: Maximum · Resolution: Auto")).toBeVisible();
  const last = screen.getByRole("row", { name: /, again/ });
  expect(rows.at(-1)).toBe(last);
  expect(within(last).getAllByRole("cell")).toHaveLength(6);
  expect(within(last).getByRole("cell", { name: "80 %" })).toBeVisible();
  expect(screen.getByRole("status")).toHaveTextContent("The result is in your data folder.");
  await userEvent.click(screen.getByRole("button", { name: /Back/ }));
  expect(onClose).toHaveBeenCalledOnce();
});
