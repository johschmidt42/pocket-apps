import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { createSelfTest } from "../game/self-test.ts";
import { SelfTestPanel } from "./self-test-panel.tsx";

it("shows the running step, and at the end a table with a line for each step and a way back", async () => {
  const test = createSelfTest();
  const onClose = vi.fn();
  const { rerender } = render(<SelfTestPanel test={test.info()} saved={null} onClose={onClose} />);
  expect(screen.getByText("Benchmark 1 / 11")).toBeVisible();
  expect(screen.queryByRole("table")).toBeNull();
  while (test.info().step !== null) test.end({ done: 18.26, sent: 3 });
  rerender(<SelfTestPanel test={test.info()} saved="saved" onClose={onClose} />);
  const rows = within(screen.getByRole("table")).getAllByRole("row");
  expect(rows).toHaveLength(12);
  const line = screen.getByRole("row", { name: /^No glow/ });
  expect(within(line).getByText("18.3")).toBeVisible();
  expect(screen.getByRole("status")).toHaveTextContent("The result is in your data folder.");
  await userEvent.click(screen.getByRole("button", { name: /Back/ }));
  expect(onClose).toHaveBeenCalledOnce();
});
