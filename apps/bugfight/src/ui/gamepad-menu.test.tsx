import { render, screen, waitFor } from "@testing-library/react";
import { useRef } from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { connectFakePad, type FakePad } from "../game/fake-gamepad.ts";
import type { GameInfo } from "../game/game.ts";
import { useGamepadMenu } from "./gamepad-menu.ts";

let fake: FakePad;
let shown: GameInfo["screen"];
const game = { info: () => ({ screen: shown }) };

beforeEach(() => {
  fake = connectFakePad();
  shown = "title";
  // jsdom has no layout: each button has the box of its data attributes.
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (
    this: HTMLElement,
  ) {
    const left = Number(this.dataset.left ?? 0);
    const top = Number(this.dataset.top ?? 0);
    const size = this.dataset.left === undefined ? 0 : 40;
    return {
      x: left,
      y: top,
      left,
      top,
      right: left + size,
      bottom: top + size,
      width: size,
      height: size,
      toJSON: () => ({}),
    };
  });
});

afterEach(() => {
  fake.disconnect();
});

/** A menu with three buttons in a row, the middle one is the main button, and one button that is not shown. */
function Menu({ onClick }: { onClick: (name: string) => void }) {
  const field = useRef<HTMLDivElement>(null);
  useGamepadMenu(game, field);
  return (
    <div ref={field}>
      {(["Left", "Middle", "Right"] as const).map((name, index) => (
        <button
          key={name}
          type="button"
          data-left={index * 100}
          data-top={0}
          data-main={name === "Middle" ? "" : undefined}
          onClick={() => {
            onClick(name);
          }}
        >
          {name}
        </button>
      ))}
      <button type="button">Hidden</button>
    </div>
  );
}

function setup() {
  const clicks: string[] = [];
  const keys: string[] = [];
  const onKey = (event: KeyboardEvent) => {
    keys.push(event.key);
  };
  window.addEventListener("keydown", onKey);
  render(<Menu onClick={(name) => clicks.push(name)} />);
  const stop = () => {
    window.removeEventListener("keydown", onKey);
  };
  return { clicks, keys, stop };
}

/** Waits for some frames of the browser, so that the menu reads the gamepad. */
async function frames(count = 3) {
  for (let index = 0; index < count; index += 1) {
    await new Promise((resolve) => requestAnimationFrame(resolve));
  }
}

it("gives the focus to the main button first, then moves it in the direction of the cross", async () => {
  setup();
  fake.press("down");
  await waitFor(() => {
    expect(screen.getByRole("button", { name: "Middle" })).toHaveFocus();
  });
  fake.release("down");
  await frames();
  fake.press("right");
  await waitFor(() => {
    expect(screen.getByRole("button", { name: "Right" })).toHaveFocus();
  });
  fake.release("right");
  await frames();
  // There is nothing more to the right: the focus stays.
  fake.press("right");
  await frames();
  expect(screen.getByRole("button", { name: "Right" })).toHaveFocus();
  fake.release("right");
  await frames();
  fake.stick(-1, 0);
  await waitFor(() => {
    expect(screen.getByRole("button", { name: "Middle" })).toHaveFocus();
  });
});

it("moves the focus again while the player holds a direction", async () => {
  setup();
  fake.press("left");
  await waitFor(() => {
    expect(screen.getByRole("button", { name: "Middle" })).toHaveFocus();
  });
  await waitFor(() => {
    expect(screen.getByRole("button", { name: "Left" })).toHaveFocus();
  });
});

it("presses the button with the focus with A", async () => {
  const { clicks } = setup();
  fake.press("down");
  await waitFor(() => {
    expect(screen.getByRole("button", { name: "Middle" })).toHaveFocus();
  });
  fake.press("a");
  await waitFor(() => {
    expect(clicks).toEqual(["Middle"]);
  });
});

it("sends the Enter key for A with no focus and for Start, and the Esc key for B", async () => {
  const { keys, stop } = setup();
  fake.press("a");
  await waitFor(() => {
    expect(keys).toEqual(["Enter"]);
  });
  fake.release("a");
  fake.press("start");
  await waitFor(() => {
    expect(keys).toEqual(["Enter", "Enter"]);
  });
  fake.press("b");
  await waitFor(() => {
    expect(keys).toEqual(["Enter", "Enter", "Escape"]);
  });
  stop();
});

it("does nothing in a running game, and the Start that paused the game does not go on at once", async () => {
  const { clicks, keys, stop } = setup();
  shown = "playing";
  fake.press("a", "right");
  await frames();
  expect(clicks).toEqual([]);
  expect(document.body).toHaveFocus();
  // The game takes Start and pauses, in the same frame, before the menu reads the gamepad.
  fake.release("a", "right");
  await frames();
  fake.press("start");
  shown = "paused";
  await frames();
  expect(keys).toEqual([]);
  stop();
});
