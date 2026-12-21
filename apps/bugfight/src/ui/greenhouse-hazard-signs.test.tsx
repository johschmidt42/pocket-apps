import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { HeatSign } from "./heat-sign.tsx";
import { PoisonSign } from "./poison-sign.tsx";

test("the sign of the poison shows the green sprayer and a cloud of the dull poison", () => {
  const view = renderToStaticMarkup(
    <svg>
      <PoisonSign />
    </svg>,
  );
  expect(view).toContain("#5d8a48");
  expect(view).toContain("#a2a65e");
});

test("the sign of the midday heat shows the sun, the drop and the burning spot", () => {
  const view = renderToStaticMarkup(
    <svg>
      <HeatSign />
    </svg>,
  );
  expect(view).toContain("#ffc94a");
  expect(view).toContain("#9cc4d2");
  expect(view).toContain("#ffb347");
});
