import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { BossBar } from "../sim/boss-bar.ts";
import { BossDisplay } from "./boss-display.tsx";
import { TEXTS, TextsContext } from "./texts.ts";

const BAR: BossBar = {
  boss: "bigcaterpillar",
  life: 100,
  trail: 100,
  hit: false,
  phase: 1,
  desperate: false,
  notches: [200 / 3, 100 / 3],
  card: false,
  cry: null,
};

function renderBoss(boss: BossBar, texts = TEXTS.en) {
  return render(
    <TextsContext value={texts}>
      <BossDisplay boss={boss} />
    </TextsContext>,
  );
}

describe("the displays of a boss", () => {
  it("show the bar of its life with its name", () => {
    renderBoss({ ...BAR, life: 64, phase: 2 });
    const bar = screen.getByRole("progressbar", { name: "The Big Caterpillar" });
    expect(bar).toHaveAttribute("aria-valuenow", "64");
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("show its name card during its entrance, in German too", () => {
    renderBoss({ ...BAR, card: true }, TEXTS.de);
    expect(screen.getByRole("status")).toHaveTextContent("Tutorial · Mini-Boss");
    expect(screen.getByRole("status")).toHaveTextContent("Die große Raupe");
  });

  it("draw its cry over the field only while it cries", () => {
    // jsdom has no canvas: a fake 2D context gets the soft light of the cry.
    const drawImage = vi.fn();
    const context = new Proxy(
      { drawImage },
      {
        get: (target, key) => (key in target ? target[key as "drawImage"] : () => undefined),
        set: () => true,
      },
    );
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(
      context as unknown as CanvasRenderingContext2D,
    );
    const { rerender } = renderBoss(BAR);
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    rerender(
      <TextsContext value={TEXTS.en}>
        <BossDisplay boss={{ ...BAR, cry: { seconds: 0.5, length: 1.8, x: 0, y: 240 } }} />
      </TextsContext>,
    );
    expect(screen.getByRole("img", { name: "The Big Caterpillar cries out" })).toBeInTheDocument();
    // Four layers of soft light, each once as a blurred shadow.
    expect(drawImage).toHaveBeenCalledTimes(4);
  });
});
