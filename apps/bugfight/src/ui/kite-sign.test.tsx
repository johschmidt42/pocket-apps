import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { KiteSign } from "./kite-sign.tsx";

test("the sign of the kite shows two eyes and three bows", () => {
  const view = renderToStaticMarkup(
    <svg>
      <KiteSign />
    </svg>,
  );
  expect(view.match(/fill="#e6d5b4"/gu)).toHaveLength(2);
  expect(view.match(/translate/gu)).toHaveLength(3);
});
