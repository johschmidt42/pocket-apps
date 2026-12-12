import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { LogButton } from "./log-button.tsx";

it("copies the log of the play, and says so", async () => {
  // `userEvent.setup()` gives jsdom a clipboard.
  const user = userEvent.setup();
  render(<LogButton textOf={() => "START rain"} />);
  await user.click(screen.getByRole("button", { name: "Copy log" }));
  expect(await screen.findByRole("button", { name: "Log copied" })).toBeVisible();
  expect(await navigator.clipboard.readText()).toBe("START rain");
});

it("says when the browser does not let it copy", async () => {
  const user = userEvent.setup();
  vi.spyOn(navigator.clipboard, "writeText").mockRejectedValue(new Error("no"));
  render(<LogButton textOf={() => "START rain"} />);
  await user.click(screen.getByRole("button", { name: "Copy log" }));
  expect(
    await screen.findByRole("button", { name: "The browser did not copy the log" }),
  ).toBeVisible();
});
