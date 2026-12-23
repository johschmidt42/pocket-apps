import { render, screen, waitFor } from "@testing-library/react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@pocket-apps/ui/components/tabs";
import { useRef, useState } from "react";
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
    // The field has no role: the test finds it by its test ID.
    <div ref={field} data-testid="field">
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
      <div data-no-pad="">
        <button type="button" data-left={300} data-top={0}>
          Corner
        </button>
      </div>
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
  // The button in the corner is not for the gamepad: the focus stays.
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

it("presses the main button with A, not a button in the corner that the mouse clicked before", async () => {
  const { clicks } = setup();
  screen.getByRole("button", { name: "Corner" }).focus();
  fake.press("a");
  await waitFor(() => {
    expect(clicks).toEqual(["Middle"]);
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

it("hides the pointer of the mouse while the player uses the gamepad, and shows it after a move of the mouse", async () => {
  setup();
  const field = screen.getByTestId("field");
  await frames();
  expect(field).not.toHaveAttribute("data-pad");
  fake.press("a");
  await waitFor(() => {
    expect(field).toHaveAttribute("data-pad");
  });
  fake.release("a");
  await frames();
  // A move without a distance: the page changed under the still pointer.
  window.dispatchEvent(new PointerEvent("pointermove", { movementX: 0, movementY: 0 }));
  expect(field).toHaveAttribute("data-pad");
  window.dispatchEvent(new PointerEvent("pointermove", { movementX: 3, movementY: 0 }));
  expect(field).not.toHaveAttribute("data-pad");
});

/** A menu with a slider and a button under it. The slider writes the arrow keys that it gets. */
function SliderMenu({ keys }: { keys: string[] }) {
  const field = useRef<HTMLDivElement>(null);
  useGamepadMenu(game, field);
  return (
    <div ref={field}>
      <span
        role="slider"
        aria-label="Music"
        aria-valuenow={50}
        tabIndex={0}
        data-left={0}
        data-top={0}
        onKeyDown={(event) => {
          keys.push(event.key);
        }}
      />
      <button type="button" data-left={0} data-top={100}>
        Below
      </button>
    </div>
  );
}

it("moves a slider with the focus to the sides, and the focus up and down", async () => {
  const keys: string[] = [];
  render(<SliderMenu keys={keys} />);
  const slider = screen.getByRole("slider", { name: "Music" });
  slider.focus();
  fake.press("right");
  await waitFor(() => {
    expect(keys).toEqual(["ArrowRight"]);
  });
  fake.release("right");
  await frames();
  fake.press("left");
  await waitFor(() => {
    expect(keys).toEqual(["ArrowRight", "ArrowLeft"]);
  });
  expect(slider).toHaveFocus();
  fake.release("left");
  await frames();
  fake.press("down");
  await waitFor(() => {
    expect(screen.getByRole("button", { name: "Below" })).toHaveFocus();
  });
});

/** A menu with three tabs. */
function TabsMenu() {
  const field = useRef<HTMLDivElement>(null);
  const [tab, setTab] = useState("one");
  useGamepadMenu(game, field);
  return (
    <div ref={field}>
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList data-left={0} data-top={0}>
          {["one", "two", "three"].map((name, index) => (
            <TabsTrigger key={name} value={name} data-left={index * 100} data-top={0}>
              {name}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
      <button type="button" data-left={200} data-top={100}>
        Thing
      </button>
    </div>
  );
}

it("opens the next tab with RB and the tab before with LB, and goes round", async () => {
  render(<TabsMenu />);
  const selected = (name: string) =>
    expect(screen.getByRole("tab", { name })).toHaveAttribute("aria-selected", "true");
  fake.press("rb");
  await waitFor(() => {
    selected("two");
  });
  fake.release("rb");
  await frames();
  fake.press("lb");
  await waitFor(() => {
    selected("one");
  });
  fake.release("lb");
  await frames();
  fake.press("lb");
  await waitFor(() => {
    selected("three");
  });
  expect(screen.getByRole("tab", { name: "three" })).toHaveFocus();
});

it("goes up from a thing to the open tab, not to the tab over the thing, and from there to the sides", async () => {
  render(<TabsMenu />);
  // The thing lies under the third tab, and the first one is open.
  screen.getByRole("button", { name: "Thing" }).focus();
  fake.press("up");
  await waitFor(() => {
    expect(screen.getByRole("tab", { name: "one", selected: true })).toHaveFocus();
  });
  fake.release("up");
  await frames();
  fake.press("right");
  await waitFor(() => {
    expect(screen.getByRole("tab", { name: "two", selected: true })).toHaveFocus();
  });
  fake.release("right");
  await frames();
  fake.press("down");
  await waitFor(() => {
    expect(screen.getByRole("button", { name: "Thing" })).toHaveFocus();
  });
  expect(screen.getByRole("tab", { name: "two", selected: true })).toBeVisible();
});

/** A menu whose tabs open only with LB and RB, with one thing on each page. */
function ShoulderMenu() {
  const field = useRef<HTMLDivElement>(null);
  const [tab, setTab] = useState("one");
  useGamepadMenu(game, field);
  return (
    <div ref={field}>
      <Tabs value={tab} onValueChange={setTab}>
        <div data-no-pad="">
          <TabsList data-left={0} data-top={0}>
            {["one", "two"].map((name, index) => (
              <TabsTrigger key={name} value={name} data-left={index * 100} data-top={0}>
                {name}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>
        {["one", "two"].map((name) => (
          <TabsContent key={name} value={name}>
            <button type="button" data-left={0} data-top={100}>
              Thing {name}
            </button>
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}

it("opens some tabs only with LB and RB: the focus goes to the page, and no direction reaches the tabs", async () => {
  render(<ShoulderMenu />);
  fake.press("rb");
  await waitFor(() => {
    expect(screen.getByRole("button", { name: "Thing two" })).toHaveFocus();
  });
  expect(screen.getByRole("tab", { name: "two", selected: true })).toBeVisible();
  fake.release("rb");
  await frames();
  fake.press("up");
  await frames();
  expect(screen.getByRole("button", { name: "Thing two" })).toHaveFocus();
});

/** A menu with the buttons that have their own button on the gamepad. */
function KeyMenu({ onClick }: { onClick: (name: string) => void }) {
  const field = useRef<HTMLDivElement>(null);
  useGamepadMenu(game, field);
  return (
    <div ref={field}>
      {(["lb", "rb"] as const).map((name, index) => (
        <button
          key={name}
          type="button"
          data-pad-key={name}
          data-left={index * 100}
          data-top={0}
          onClick={() => {
            onClick(name);
          }}
        >
          {name}
        </button>
      ))}
      <button type="button" data-left={300} data-top={0}>
        Level
      </button>
    </div>
  );
}

it("presses the buttons with their own button on the gamepad, and gives them no focus", async () => {
  const clicks: string[] = [];
  render(<KeyMenu onClick={(name) => clicks.push(name)} />);
  for (const name of ["lb", "rb"] as const) {
    fake.press(name);
    await waitFor(() => {
      expect(clicks.at(-1)).toBe(name);
    });
    fake.release(name);
    await frames();
  }
  fake.press("right");
  await waitFor(() => {
    expect(screen.getByRole("button", { name: "Level" })).toHaveFocus();
  });
  fake.release("right");
  await frames();
  fake.press("left");
  await frames();
  expect(screen.getByRole("button", { name: "Level" })).toHaveFocus();
});

/** A menu with the button of the gear. */
function GearMenu({ onGear }: { onGear: () => void }) {
  const field = useRef<HTMLDivElement>(null);
  useGamepadMenu(game, field);
  return (
    <div ref={field}>
      <div data-gear="">
        <button type="button" data-left={0} data-top={0} onClick={onGear}>
          Gear
        </button>
      </div>
    </div>
  );
}

it("presses the button of the gear with View, and the button is a choice as the others", async () => {
  const onGear = vi.fn();
  render(<GearMenu onGear={onGear} />);
  fake.press("view");
  await waitFor(() => {
    expect(onGear).toHaveBeenCalledOnce();
  });
  fake.release("view");
  await frames();
  fake.press("down");
  await waitFor(() => {
    expect(screen.getByRole("button", { name: "Gear" })).toHaveFocus();
  });
});

it("closes the gear with View, as with the Esc key", async () => {
  const { keys, stop } = setup();
  shown = "gear";
  fake.press("view");
  await waitFor(() => {
    expect(keys).toEqual(["Escape"]);
  });
  stop();
});
