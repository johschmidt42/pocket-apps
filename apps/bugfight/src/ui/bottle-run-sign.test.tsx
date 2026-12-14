import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { BottleRunSign } from "./bottle-run-sign.tsx";

test("the sign of the bottle run shows two bottles of different colors", () => {
  const view = renderToStaticMarkup(
    <svg>
      <BottleRunSign />
    </svg>,
  );
  expect(view).toContain("#2c8a50");
  expect(view).toContain("#2a6f8c");
});
