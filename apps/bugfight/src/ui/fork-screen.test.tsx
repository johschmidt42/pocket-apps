import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { BARREL_FORK, STONE_FORK, type Fork } from "../content/forks.ts";
import { ForkScreen } from "./fork-screen.tsx";

function fork(shown: Fork = STONE_FORK) {
  const calls = { onTake: vi.fn(), onHover: vi.fn() };
  render(<ForkScreen fork={shown} greeting="fork" {...calls} />);
  return calls;
}

it("shows the two ways and says that the player gets only one of them for free", () => {
  fork();
  expect(screen.getByRole("heading", { name: "Choose one of two" })).toBeVisible();
  expect(screen.getByRole("status")).toHaveTextContent(
    "One is yours for free. The other one costs 250 pollen from then on.",
  );
  expect(screen.getAllByRole("radio")).toHaveLength(2);
  expect(screen.getAllByText("Free")).toHaveLength(2);
  // Without a pick, there is no button that goes on.
  expect(screen.queryByRole("button", { name: "I take it!" })).not.toBeInTheDocument();
});

it("picks a way with a click, shows the price of the other one, and takes the way only with the button", async () => {
  const { onTake, onHover } = fork();
  const user = userEvent.setup();
  const pierce = screen.getByRole("radio", { name: /^Piercing stones/ });
  const split = screen.getByRole("radio", { name: /^Splitting stones/ });
  await user.click(pierce);
  expect(pierce).toBeChecked();
  expect(split).toHaveTextContent("Later 250 pollen");
  // He changes his mind. A second click on the same way keeps it.
  await user.click(split);
  await user.click(split);
  expect(split).toBeChecked();
  expect(pierce).toHaveTextContent("Later 250 pollen");
  // The picked way stays big in the picture.
  await user.unhover(split);
  expect(onHover).toHaveBeenLastCalledWith("split");
  expect(onTake).not.toHaveBeenCalled();
  await user.click(screen.getByRole("button", { name: "I take it!" }));
  expect(onTake).toHaveBeenCalledExactlyOnceWith("split");
  expect(onHover).toHaveBeenLastCalledWith(null);
});

it("shows the two barrels at their fork", () => {
  fork(BARREL_FORK);
  expect(screen.getByRole("radio", { name: /^Double barrel/ })).toBeVisible();
  expect(screen.getByRole("radio", { name: /^Long barrel/ })).toBeVisible();
});
