import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, test, vi } from "vitest";
import { NEW_PROGRESS, progressBefore } from "../content/campaign.ts";
import { TALISMANS } from "../content/talismans.ts";
import type { Difficulty } from "../content/difficulties.ts";
import type { CampaignProgress } from "../schema.ts";
import { CatalogScreen } from "./catalog-screen.tsx";

function setup(progress: CampaignProgress, difficulty: Difficulty = "normal") {
  const onBack = vi.fn();
  render(<CatalogScreen progress={progress} difficulty={difficulty} onBack={onBack} />);
  return { onBack, user: userEvent.setup() };
}

/** The line of a thing in the table. */
const line = (name: RegExp) => within(screen.getByRole("row", { name }));

describe("the overview of all upgrades", () => {
  test("shows each step of the Seed Spitter with its price in its chapter", () => {
    setup(NEW_PROGRESS);
    expect(screen.getAllByRole("columnheader").map((head) => head.textContent)).toEqual(
      expect.arrayContaining(["Chapter 1 · The Ant Nest", "Chapter 5 · The Vaulted Cellar"]),
    );
    const stones = line(/^Piercing stones/).getAllByRole("cell");
    expect(stones[0]).toHaveTextContent("Step 1Free1 enemy");
    expect(stones[0]).toHaveTextContent("Step 2150 pollen1 enemy, keeps 85 %");
    expect(stones[0]).toHaveTextContent("500 pollen2 enemies, full damage");
    expect(stones[3]).toHaveTextContent("");
    const strength = line(/^More strength/).getAllByRole("cell");
    expect(strength[0]).toHaveTextContent("+20 % damage");
    expect(strength[0]).toHaveTextContent("+40 % damage");
    expect(line(/^Extra charge/).getAllByRole("cell")[1]).toHaveTextContent(
      "4 charges in each level",
    );
    expect(screen.queryByText("You have it")).not.toBeInTheDocument();
  });

  test("shows half of the prices on easy, and no spots for sale", () => {
    setup(NEW_PROGRESS, "easy");
    const stones = line(/^Piercing stones/).getAllByRole("cell");
    expect(stones[0]).toHaveTextContent("Step 1Free");
    expect(stones[0]).toHaveTextContent("Step 275 pollen");
    expect(screen.getByText("Each workshop also sells a new color (5 pollen).")).toBeVisible();
    expect(screen.queryByText(/also sells spots/)).not.toBeInTheDocument();
  });

  test("marks what Seven has, and shows the price of the other way after the fork", () => {
    setup({ ...progressBefore("reeds"), ways: { pierce: 2 } });
    const stones = line(/^Piercing stones/).getAllByRole("cell");
    expect(stones[0]).toHaveTextContent("Step 2You have it");
    expect(stones[0]).not.toHaveTextContent("Step 3You have it");
    expect(line(/^Splitting stones/).getAllByRole("cell")[0]).toHaveTextContent("250 pollen");
  });

  test("shows the special weapons and the talismans, and goes back", async () => {
    const { user, onBack } = setup({
      ...NEW_PROGRESS,
      specials: { owned: ["rocket"], worn: ["rocket"], places: 1 },
      powers: { rocket: 1 },
      talismans: { owned: ["amber"], worn: ["amber"], places: 3 },
    });
    await user.click(screen.getByRole("radio", { name: "Special weapons" }));
    // The rocket itself is its first step. The next ones are its own power.
    const rocket = line(/^Chestnut Rocket/).getAllByRole("cell");
    expect(rocket[0]).toHaveTextContent("Step 1You have itFreeone big blast");
    expect(rocket[0]).toHaveTextContent("Step 2You have it120 pollen+25 % damage, circle +12 %");
    expect(rocket[0]).toHaveTextContent("200 pollen+50 % damage, circle +24 %");
    expect(line(/^Snowberries/).getAllByRole("cell")[2]).toHaveTextContent("120 pollen");
    await user.click(screen.getByRole("radio", { name: "Talismans" }));
    const cards = screen.getAllByRole("listitem");
    // All talismans, and the loop.
    expect(cards).toHaveLength(TALISMANS.length + 1);
    const card = (name: string) => cards.find((candidate) => candidate.textContent.includes(name));
    expect(card("Amber")).toHaveTextContent("You have it");
    // A talisman of a later chapter tells from when on the workshops sell it.
    expect(card("Amber")).not.toHaveTextContent("From chapter");
    expect(card("Stag beetle tooth")).toHaveTextContent("From chapter 6 on");
    expect(cards.at(-1)).toHaveTextContent("From Chapter 3 · The Picnic on, for 250 pollen.");
    await user.click(screen.getByRole("button", { name: /Back/ }));
    expect(onBack).toHaveBeenCalledOnce();
  });
});
