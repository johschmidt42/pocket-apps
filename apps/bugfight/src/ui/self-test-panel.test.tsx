import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { createSelfTest, FIGHTS } from "../game/self-test.ts";
import { SelfTestPanel } from "./self-test-panel.tsx";

it("shows the running step, and at the end a table with a line for each fight and a way back", async () => {
  const test = createSelfTest("screen");
  const onClose = vi.fn();
  const { rerender } = render(<SelfTestPanel test={test.info()} saved={null} onClose={onClose} />);
  expect(screen.getByText(`Benchmark 1 / ${String(FIGHTS.length + 1)}`)).toBeVisible();
  expect(screen.queryByRole("table")).toBeNull();
  while (test.info().step !== null) test.end();
  rerender(<SelfTestPanel test={test.info()} saved="saved" onClose={onClose} />);
  const rows = within(screen.getByRole("table")).getAllByRole("row");
  // Two rows are the head of the table. The last fight is the first one again.
  expect(rows).toHaveLength(FIGHTS.length + 3);
  expect(screen.getByRole("columnheader", { name: "90 % pixels" })).toBeVisible();
  expect(screen.getByRole("heading")).toHaveTextContent("Frame rate: Maximum");
  const last = screen.getByRole("row", { name: /, again/ });
  expect(rows.at(-1)).toBe(last);
  expect(within(last).getAllByRole("cell")).toHaveLength(10);
  expect(screen.getByRole("status")).toHaveTextContent("The result is in your data folder.");
  await userEvent.click(screen.getByRole("button", { name: /Back/ }));
  expect(onClose).toHaveBeenCalledOnce();
});
