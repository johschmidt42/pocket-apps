import { render, screen, within } from "@testing-library/react";
import { expect, it } from "vitest";
import { createSelfTest } from "../game/self-test.ts";
import { SelfTestPanel } from "./self-test-panel.tsx";

it("shows the running step, and at the end a table with a line for each step", () => {
  const test = createSelfTest();
  const { rerender } = render(<SelfTestPanel test={test.info()} />);
  expect(screen.getByText("Self-test 1 / 12")).toBeVisible();
  expect(screen.queryByRole("table")).toBeNull();
  while (test.info().step !== null) test.end({ done: 18.26, sent: 3 });
  rerender(<SelfTestPanel test={test.info()} />);
  const rows = within(screen.getByRole("table")).getAllByRole("row");
  expect(rows).toHaveLength(13);
  const line = screen.getByRole("row", { name: /^No glow/ });
  expect(within(line).getByText("18.3")).toBeVisible();
});
