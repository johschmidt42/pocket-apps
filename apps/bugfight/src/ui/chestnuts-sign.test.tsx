import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { ChestnutsSign } from "./chestnuts-sign.tsx";

test("the sign of the chestnut rain shows a chestnut in a husk with 14 spines", () => {
  const view = renderToStaticMarkup(
    <svg>
      <ChestnutsSign />
    </svg>,
  );
  expect(view.match(/<path d="M20 8/gu)).toHaveLength(14);
  expect(view).toContain('fill="#7a3a1c"');
});
