import { render } from "@testing-library/react";
import { expect, test } from "vitest";
import { BottleRunSign } from "./bottle-run-sign.tsx";

test("the sign of the bottle run shows two bottles of different colors", () => {
  const { container } = render(
    <svg>
      <BottleRunSign />
    </svg>,
  );
  const bottles = [...container.querySelectorAll("g > path:first-child")];
  expect(new Set(bottles.map((bottle) => bottle.getAttribute("fill"))).size).toBe(2);
});
