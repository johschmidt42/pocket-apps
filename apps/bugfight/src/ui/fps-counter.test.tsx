import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { FpsCounter } from "./fps-counter.tsx";

it("shows the pictures per second, in green, yellow or red, and in the corner during the game", () => {
  const { rerender } = render(
    <FpsCounter fps={60} milliseconds={9.26} pixelFactor={0.75} playing />,
  );
  const counter = screen.getByLabelText("Frames per second: 60");
  expect(counter).toHaveTextContent("60 FPS · 9.3 ms JS · 75 %");
  expect(counter).toHaveClass("top-[1.5%]");
  expect(screen.getByText("60")).toHaveClass("text-[#7ee06a]");
  rerender(<FpsCounter fps={40} milliseconds={0} pixelFactor={1} playing={false} />);
  expect(screen.getByLabelText("Frames per second: 40")).toHaveClass("top-[8.5%]");
  expect(screen.getByText("40")).toHaveClass("text-[#ffd83a]");
  rerender(<FpsCounter fps={20} milliseconds={0} pixelFactor={1} playing />);
  expect(screen.getByText("20")).toHaveClass("text-[#ff6b5a]");
});
