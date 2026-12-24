import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { FrostSign } from "./frost-sign.tsx";

test("the sign of the first frost shows ice in four corners around one lantern", () => {
  const view = renderToStaticMarkup(
    <svg>
      <FrostSign />
    </svg>,
  );
  expect(view.match(/stroke="#c3ccc2"/gu)).toHaveLength(1);
  expect(view.match(/fill="#b3582c"/gu)).toHaveLength(1);
  expect(view.match(/<path/gu)).toHaveLength(9);
});
