import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { PearlSign } from "./pearl-sign.tsx";

test("the sign of the water pearl shows the drop on its leaf", () => {
  const view = renderToStaticMarkup(
    <svg>
      <PearlSign />
    </svg>,
  );
  expect(view).toContain("#4aa5e0");
  expect(view).toContain("#4d9f80");
});
