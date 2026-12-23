import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { COMPANIONS } from "../content/gifts.ts";
import { FOLLOW_SECONDS } from "../render/friend-choice.ts";
import { GiftScreen } from "./gift-screen.tsx";

it("shows the gift with the words of the mentor, and the one button takes it", async () => {
  const onTake = vi.fn();
  render(<GiftScreen gifts={["holster"]} onTake={onTake} onHover={vi.fn()} onFriend={vi.fn()} />);
  expect(screen.getByRole("heading", { name: "A gift" })).toBeVisible();
  expect(screen.getByRole("heading", { name: "Double holster" })).toBeVisible();
  expect(screen.getByText(/wore this belt/)).toBeVisible();
  expect(screen.getAllByRole("button")).toHaveLength(1);
  await userEvent.click(screen.getByRole("button", { name: "Thank you!" }));
  expect(onTake).toHaveBeenCalledWith("holster");
});

it("lets the player choose one of the two companions, and the other one stays with the mentor", async () => {
  const calls = { onTake: vi.fn(), onHover: vi.fn(), onFriend: vi.fn() };
  render(<GiftScreen gifts={COMPANIONS} {...calls} />);
  expect(screen.getByRole("heading", { name: "Choose a friend" })).toBeVisible();
  expect(screen.getByText(/sat in a jam jar/)).toBeVisible();
  const user = userEvent.setup();
  await user.click(screen.getByRole("radio", { name: /^Little butterfly/ }));
  expect(screen.getByRole("radio", { name: /^Little firefly/ })).toHaveTextContent(
    "Stays with the scarab",
  );
  await user.click(screen.getByRole("button", { name: "Come with me!" }));
  // First it flies to Seven. Then he has it.
  expect(calls.onFriend.mock.calls).toEqual([
    [{ kind: "butterfly", stage: "picked" }],
    [{ kind: "butterfly", stage: "follows" }],
  ]);
  expect(calls.onTake).not.toHaveBeenCalled();
  expect(screen.getByRole("heading", { name: "A new friend!" })).toBeVisible();
  expect(screen.queryByRole("radio")).toBeNull();
  await waitFor(
    () => {
      expect(calls.onTake).toHaveBeenCalledExactlyOnceWith("butterfly");
    },
    { timeout: 2 * FOLLOW_SECONDS * 1000 },
  );
}, 15_000);

it("shows nothing without a gift", () => {
  const { container } = render(
    <GiftScreen gifts={[]} onTake={vi.fn()} onHover={vi.fn()} onFriend={vi.fn()} />,
  );
  expect(container).toBeEmptyDOMElement();
});

it("says how to change between the two special weapons of the double holster", () => {
  render(<GiftScreen gifts={["holster"]} onTake={vi.fn()} onHover={vi.fn()} onFriend={vi.fn()} />);
  expect(screen.getByText(/mouse wheel, key E, or LB and RB/)).toBeVisible();
});
