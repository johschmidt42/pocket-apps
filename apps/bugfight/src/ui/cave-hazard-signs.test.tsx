import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { CurtainSign } from "./curtain-sign.tsx";
import { EchoSign } from "./echo-sign.tsx";
import { OrganSign } from "./organ-sign.tsx";

const markup = (sign: ReactNode) => renderToStaticMarkup(<svg>{sign}</svg>);

test("the sign of the organ shows four pipes, one of them full of light", () => {
  const view = markup(<OrganSign />);
  expect(view.match(/<ellipse/gu)).toHaveLength(4);
  expect(view.match(/fill="#a6ebae"/gu)).toHaveLength(1);
});

test("the sign of the curtain shows five threads and their beads", () => {
  const view = markup(<CurtainSign />);
  expect(view.match(/<g>/gu)).toHaveLength(5);
  expect(view.match(/fill="#a6ebc0"/gu)).toHaveLength(23);
});

test("the sign of the echo shows a crystal in rings of light, and two eyes", () => {
  const view = markup(<EchoSign />);
  expect(view.match(/stroke="#bfe0b4"/gu)).toHaveLength(2);
  expect(view.match(/fill="#ffd778"/gu)).toHaveLength(2);
});
