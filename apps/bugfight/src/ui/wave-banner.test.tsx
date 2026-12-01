import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { WaveBanner } from "./wave-banner.tsx";

it("shows the number of the wave and of all waves only when the sim says so", () => {
  const { rerender } = render(<WaveBanner wave={{ number: 2, count: 5, banner: false }} />);
  expect(screen.queryByRole("status")).not.toBeInTheDocument();
  rerender(<WaveBanner wave={{ number: 2, count: 5, banner: true }} />);
  expect(screen.getByRole("status")).toHaveTextContent("Wave 2 / 5");
});
