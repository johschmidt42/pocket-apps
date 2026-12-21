import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { FeedingSign } from "./feeding-sign.tsx";
import { HeatSign } from "./heat-sign.tsx";
import { JungleSign } from "./jungle-sign.tsx";
import { PitcherSign } from "./pitcher-sign.tsx";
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

test("the sign of the feeding time shows the open flytrap with its red inside", () => {
  const view = renderToStaticMarkup(
    <svg>
      <FeedingSign />
    </svg>,
  );
  expect(view).toContain("#7aa23c");
  expect(view).toContain("#c8423a");
});

test("the sign of the jungle shows two large leaves and the eyes between them", () => {
  const view = renderToStaticMarkup(
    <svg>
      <JungleSign />
    </svg>,
  );
  expect(view).toContain("#4f8a3a");
  expect(view).toContain("#ffd25a");
});

test("the sign of the bog bench shows a pitcher plant with its red mouth and a sundew leaf", () => {
  const view = renderToStaticMarkup(
    <svg>
      <PitcherSign />
    </svg>,
  );
  expect(view).toContain("#b8402e");
  expect(view).toContain("#e86a6a");
});
