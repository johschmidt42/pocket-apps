import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { BalesSign } from "./bales-sign.tsx";

test("the sign of the rolling bales shows a round bale of straw and the lines of the storm", () => {
  const view = renderToStaticMarkup(
    <svg>
      <BalesSign />
    </svg>,
  );
  expect(view).toContain("#d2a850");
  expect(view).toContain("#cbb98a");
});
