import { render, screen, within } from "@testing-library/react";
import { expect, it } from "vitest";
import { TalismanSigns } from "./talisman-signs.tsx";

it("shows no signs without talismans", () => {
  render(<TalismanSigns signs={[]} />);
  expect(screen.queryByRole("list")).not.toBeInTheDocument();
});

it("shows a sign for each worn talisman, and the name of one that just worked", () => {
  render(
    <TalismanSigns
      signs={[
        { talisman: "cherries", lit: 2, fresh: true, on: false },
        { talisman: "horn", lit: 0, fresh: false, on: true },
      ]}
    />,
  );
  const list = screen.getByRole("list", { name: "Your talismans" });
  const [cherries, horn] = within(list).getAllByRole("listitem");
  expect(cherries).toHaveTextContent("Twin cherries");
  // The name shows two times: once for a screen reader, and once on the board for a moment.
  expect(within(cherries!).getAllByText("Twin cherries")).toHaveLength(2);
  expect(within(horn!).getAllByText(/horn/i)).toHaveLength(1);
});

it("pops a sign again when its talisman worked again, and keeps one sign", () => {
  const sign = (lit: number) => [{ talisman: "rubber" as const, lit, fresh: true, on: false }];
  const { rerender } = render(<TalismanSigns signs={sign(1)} />);
  rerender(<TalismanSigns signs={sign(2)} />);
  rerender(<TalismanSigns signs={sign(3)} />);
  const [rubber] = screen.getAllByRole("listitem");
  expect(screen.getAllByRole("listitem")).toHaveLength(1);
  expect(within(rubber!).getAllByText("Rubber ring")).toHaveLength(2);
});
