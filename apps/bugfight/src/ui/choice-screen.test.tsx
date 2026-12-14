import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import type { underOf } from "../content/forks.ts";
import {
  BARREL_FORK,
  COATING_FORK,
  DRUM_FORK,
  STONE_FORK,
  type Fork,
  TOP_FORK,
} from "../content/forks.ts";
import { FIRST_SPECIALS } from "../content/gear.ts";
import { ChoiceScreen } from "./choice-screen.tsx";

function fork(shown: Fork = STONE_FORK, under: ReturnType<typeof underOf> = null) {
  const calls = { onTake: vi.fn(), onHover: vi.fn() };
  render(<ChoiceScreen items={shown.ways} greeting="fork" under={under} later={250} {...calls} />);
  return calls;
}

it("shows the two ways and says that the player gets only one of them for free", () => {
  fork();
  expect(screen.getByRole("heading", { name: "Choose one of two" })).toBeVisible();
  expect(screen.getByRole("status")).toHaveTextContent(
    "Only one works at a time. The other one costs 250 pollen later.",
  );
  expect(screen.getAllByRole("radio")).toHaveLength(2);
  expect(screen.getAllByText("Free")).toHaveLength(2);
  // He keeps a way for long: its later steps stand on the card too.
  expect(screen.getByRole("radio", { name: /^Piercing stones/ })).toHaveTextContent(
    /Step 2through 2 enemies, keeps 85 %Step 3through 3 enemies, full damage/,
  );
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

it("shows the two drums at their fork", () => {
  fork(DRUM_FORK);
  expect(screen.getByRole("radio", { name: /^Refill drum/ })).toBeVisible();
  expect(screen.getByRole("radio", { name: /^Finale drum/ })).toBeVisible();
});

it("says at the fork of the coating that it goes on top of his stones", async () => {
  const { onTake } = fork(COATING_FORK, { fork: "coating", way: "split" });
  expect(
    screen.getByText("You keep your splitting stones. The coating comes on top of them."),
  ).toBeVisible();
  const user = userEvent.setup();
  await user.click(screen.getByRole("radio", { name: /^Resin coating/ }));
  await user.click(screen.getByRole("button", { name: "I take it!" }));
  expect(onTake).toHaveBeenCalledExactlyOnceWith("resin");
});

it("says at the fork of the attachment that it goes on top of his barrel", () => {
  fork(TOP_FORK, { fork: "top", way: "long" });
  expect(
    screen.getByText("You keep your long barrel. The attachment comes on top of it."),
  ).toBeVisible();
  expect(screen.getByRole("radio", { name: /^Fan attachment/ })).toBeVisible();
  expect(screen.getByRole("radio", { name: /^Crank attachment/ })).toBeVisible();
});

it("gives Seven his first special weapon, and shows the steps of each one", async () => {
  const onTake = vi.fn();
  render(
    <ChoiceScreen
      items={FIRST_SPECIALS}
      greeting="gift"
      under={null}
      later={90}
      onTake={onTake}
      onHover={vi.fn()}
    />,
  );
  expect(screen.getByText(/^You tried the chestnut rocket and the silk bomb/)).toBeVisible();
  const silk = screen.getByRole("radio", { name: /^Silk Bomb/ });
  expect(silk).toHaveTextContent(/Step 23\.8 s in the silk, net \+12 %/);
  const user = userEvent.setup();
  await user.click(silk);
  expect(screen.getByRole("radio", { name: /^Chestnut Rocket/ })).toHaveTextContent(
    "Later 90 pollen",
  );
  await user.click(screen.getByRole("button", { name: "I take it!" }));
  expect(onTake).toHaveBeenCalledExactlyOnceWith("silk");
});
