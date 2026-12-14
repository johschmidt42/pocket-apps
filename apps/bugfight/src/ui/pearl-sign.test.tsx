import { render } from "@testing-library/react";
import { expect, test } from "vitest";
import { PearlSign } from "./pearl-sign.tsx";

test("the sign of the water pearl shows the drop on its leaf", () => {
  const { container } = render(
    <svg>
      <PearlSign />
    </svg>,
  );
  expect(container.querySelectorAll("circle")).toHaveLength(1);
  expect(container.querySelectorAll("path").length).toBeGreaterThan(2);
});
