import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { PercentText } from "./percent-text.tsx";

it("shows each percentage of a text in its own color, and the rest as plain text", () => {
  const { container } = render(
    <p>
      <PercentText text="You hurt bosses 15 % more, but all other enemies 20 % less." />
    </p>,
  );
  expect(container).toHaveTextContent(
    "You hurt bosses 15 % more, but all other enemies 20 % less.",
  );
  expect(screen.getByText("15 %")).toHaveClass("text-[#ffb02e]");
  expect(screen.getByText("20 %")).toHaveClass("text-[#ffb02e]");
});

it("has a darker color on the light paper of a bubble, and finds signs and commas", () => {
  render(<PercentText text="+25 % damage, −2,5 % speed" tone="light" />);
  expect(screen.getByText("+25 %")).toHaveClass("text-[#c2410c]");
  expect(screen.getByText("−2,5 %")).toHaveClass("text-[#c2410c]");
});
