import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import type { SoundName } from "../content/sounds.ts";
import { ActionButton } from "./action-button.tsx";
import { BackButton } from "./back-button.tsx";
import { LevelProgress } from "./level-progress.tsx";
import { MenuChoice } from "./menu-choice.tsx";
import { UiSoundContext } from "./ui-sound.ts";

/** Renders `ui` with a recorder of the sounds of the menus. */
function withSounds(ui: ReactNode) {
  const play = vi.fn<(name: SoundName) => void>();
  const view = render(<UiSoundContext value={play}>{ui}</UiSoundContext>);
  return { play, view, user: userEvent.setup() };
}

describe("the sounds of the menus", () => {
  it("plays a click, its own sound, or none on a button, and back on the back button", async () => {
    const onClick = vi.fn();
    const { play, user } = withSounds(
      <>
        <ActionButton onClick={onClick}>Settings</ActionButton>
        <ActionButton sound="uiStart" onClick={onClick}>
          Start
        </ActionButton>
        <ActionButton sound={null} onClick={onClick}>
          Resume
        </ActionButton>
        <BackButton onBack={onClick} />
      </>,
    );
    for (const name of ["Settings", "Start", "Resume", "← Back"]) {
      await user.click(screen.getByRole("button", { name }));
    }
    expect(play.mock.calls).toEqual([["uiClick"], ["uiStart"], ["uiBack"]]);
    expect(onClick).toHaveBeenCalledTimes(4);
  });

  it("plays a choice when a choice changes, not when it stays", async () => {
    const onChange = vi.fn();
    const { play, user } = withSounds(
      <MenuChoice
        label="Size"
        choices={["small", "big"] as const}
        names={{ small: "Small", big: "Big" }}
        columns={2}
        value="small"
        onChange={onChange}
      />,
    );
    await user.click(screen.getByRole("radio", { name: "Big" }));
    await user.click(screen.getByRole("radio", { name: "Small" }));
    expect(play.mock.calls).toEqual([["uiChoice"]]);
    expect(onChange).toHaveBeenCalledExactlyOnceWith("big");
  });

  it("pops the goal once when Seven reaches it", () => {
    const { play, view } = withSounds(<LevelProgress progress={0.5} color="red" />);
    expect(play).not.toHaveBeenCalled();
    view.rerender(
      <UiSoundContext value={play}>
        <LevelProgress progress={1} color="red" />
      </UiSoundContext>,
    );
    expect(play.mock.calls).toEqual([["goalPop"]]);
  });
});
