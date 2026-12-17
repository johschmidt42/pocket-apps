import { render, screen, waitFor } from "@testing-library/react";
import { useRef } from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { connectFakePad, type FakePad } from "../game/fake-gamepad.ts";
import type { GameInfo } from "../game/game.ts";
import { useGamepadMenu } from "./gamepad-menu.ts";

let fake: FakePad;
let shown: GameInfo["screen"];
let device: GameInfo["device"];
let resumed = 0;
let used = 0;
const game = {
  info: () => ({ screen: shown, device }),
  resume: () => {
    resumed += 1;
  },
  gamepadUsed: () => {
    used += 1;
  },
};

beforeEach(() => {
  fake = connectFakePad();
  shown = "title";
  device = "mouse";
  resumed = 0;
  used = 0;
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

/**
 * A menu with three buttons in a row, the middle one is the main button (with `main`), and one button that is not
 * shown.
 */
function Menu({ onClick, main = true }: { onClick: (name: string) => void; main?: boolean }) {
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
          data-main={main && name === "Middle" ? "" : undefined}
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

function setup({ main = true } = {}) {
  const clicks: string[] = [];
  const keys: string[] = [];
  const onKey = (event: KeyboardEvent) => {
    keys.push(event.key);
  };
  window.addEventListener("keydown", onKey);
  render(<Menu main={main} onClick={(name) => clicks.push(name)} />);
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
  // The repeat comes after 0.42 second: a slow computer needs more time.
  await waitFor(
    () => {
      expect(screen.getByRole("button", { name: "Left" })).toHaveFocus();
    },
    { timeout: 3000 },
  );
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

it("presses the main button for A with no focus, and tells the game that the player uses the gamepad", async () => {
  const { clicks } = setup();
  fake.press("a");
  await waitFor(() => {
    expect(clicks).toEqual(["Middle"]);
  });
  expect(used).toBeGreaterThan(0);
});

it("gives the focus to the main button at once while the player uses the gamepad, but not with the mouse", async () => {
  setup();
  await frames();
  expect(document.body).toHaveFocus();
  device = "gamepad";
  await waitFor(() => {
    expect(screen.getByRole("button", { name: "Middle" })).toHaveFocus();
  });
});

it("gives the focus to the first button for A with no focus on a screen without a main button", async () => {
  const { clicks } = setup({ main: false });
  fake.press("a");
  await waitFor(() => {
    expect(screen.getByRole("button", { name: "Left" })).toHaveFocus();
  });
  expect(clicks).toEqual([]);
});

it("sends the Enter key for Start and the Esc key for B", async () => {
  const { keys, stop } = setup();
  fake.press("start");
  await waitFor(() => {
    expect(keys).toEqual(["Enter"]);
  });
  fake.press("b");
  await waitFor(() => {
    expect(keys).toEqual(["Enter", "Escape"]);
  });
  stop();
});

it("goes on with B in the pause", async () => {
  const { keys, stop } = setup();
  shown = "paused";
  fake.press("b");
  await waitFor(() => {
    expect(resumed).toBe(1);
  });
  expect(keys).toEqual([]);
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
