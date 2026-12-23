import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { PinwheelSign } from "./pinwheel-sign.tsx";

test("the sign of the pinwheel shows four sails, two of each color", () => {
  const view = renderToStaticMarkup(
    <svg>
      <PinwheelSign />
    </svg>,
  );
  expect(view.match(/<g transform/gu)).toHaveLength(4);
  expect(view.match(/fill="#b04a35"/gu)).toHaveLength(2);
  expect(view.match(/fill="#e6dcc0" stroke/gu)).toHaveLength(2);
});
