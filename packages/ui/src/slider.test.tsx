import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { Slider } from "./slider.tsx";

it("gives its thumb a name and a value text, and moves with the arrow keys", async () => {
  const onValueChange = vi.fn();
  render(
    <Slider label="Music" value={70} valueText="70 %" step={5} onValueChange={onValueChange} />,
  );
  const thumb = screen.getByRole("slider", { name: "Music" });
  expect(thumb.getAttribute("aria-valuenow")).toBe("70");
  expect(thumb.getAttribute("aria-valuetext")).toBe("70 %");
  const user = userEvent.setup();
  thumb.focus();
  await user.keyboard("{ArrowRight}");
  expect(onValueChange).toHaveBeenLastCalledWith(75);
  await user.keyboard("{Home}");
  expect(onValueChange).toHaveBeenLastCalledWith(0);
});
