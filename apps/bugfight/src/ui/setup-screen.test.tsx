import { act, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { useState } from "react";
import { expect, it } from "vitest";
import { DEFAULT_ROUND, type Round } from "../content/rounds.ts";
import { NO_FREE_GEAR } from "../content/forks.ts";
import {
  magazineOf,
  NO_FREE_UPGRADES,
  NO_UPGRADES,
  type FreeUpgrades,
} from "../content/upgrades.ts";
import { MAGAZINE_SPECS, SPECIAL } from "../content/weapons.ts";
import type { Device } from "../game/controls.ts";
import { SetupScreen } from "./setup-screen.tsx";
import type { SetupTab } from "./setup-tabs.ts";
import { TEXTS, TextsContext, type Texts } from "./texts.ts";

/** The setup screen in a language, with a round that the screen can change. Other handlers do nothing. */
function renderSetup(texts: Texts, first: Round = DEFAULT_ROUND, device: Device = "mouse") {
  const ignore = () => undefined;
  const rounds: Round[] = [];
  const powers: number[] = [];
  const opened: string[] = [];
  const upgraded: FreeUpgrades[] = [];
  let started = 0;
  function Setup() {
    const [round, setRound] = useState(first);
    const [shown, setShown] = useState(0);
    const [power, setPower] = useState(1);
    const [upgrades, setUpgrades] = useState(NO_FREE_UPGRADES);
    const [tab, setTab] = useState<SetupTab>("location");
    return (
      <SetupScreen
        tab={tab}
        onTab={setTab}
        scene="night"
        special="silk"
        firePower={power}
        onFirePower={(next) => {
          powers.push(next);
          setPower(next);
        }}
        upgrades={upgrades}
        onUpgrade={(name, steps) => {
          const next = { ...upgrades, [name]: steps };
          upgraded.push(next);
          setUpgrades(next);
        }}
        talismans={["maple", "cherries"]}
        gear={{ ...NO_FREE_GEAR, forks: { ...NO_FREE_GEAR.forks, core: "pierce", top: "fan" } }}
        onSpecials={() => opened.push("specials")}
        onTalismans={() => opened.push("talismans")}
        round={round}
        shownWave={shown}
        onScene={ignore}
        onRound={(next, wave) => {
          rounds.push(next);
          setRound(next);
          setShown(wave);
        }}
        onStart={() => {
          started += 1;
        }}
        onBack={ignore}
        onParts={() => opened.push("parts")}
        device={device}
      />
    );
  }
  render(
    <TextsContext value={texts}>
      <Setup />
    </TextsContext>,
  );
  const user = userEvent.setup();
  /** Opens a tab of the setup, as the player does. */
  const openTab = (name: string) => user.click(screen.getByRole("tab", { name }));
  return { rounds, powers, upgraded, opened, starts: () => started, user, openTab };
}

/** The names of the items of each choice on the setup screen, in English. */
const CHOICES = {
  Location: [
    "Garden",
    "Pond",
    "Sunflowers",
    "Autumn",
    "Greenhouse",
    "Cellar",
    "Ant Nest",
    "Picnic",
    "Forest Floor",
    "Cave",
    "Night",
  ],
  Amount: ["Few", "Normal", "Many"],
  Toughness: ["Soft", "Normal", "Tough"],
  Pollen: ["Little", "Normal", "Lots"],
};

/** The enemies of each family, in the order of the grid. The dice is at the end of each family. */
const ENEMIES = {
  Ants: [
    "Ants",
    "Carpenter Ants",
    "Fire Ants",
    "Leafcutter Ants",
    "Wood Ants",
    "Army Ants",
    "Kamikaze Ants",
    "Trap-Jaw Ants",
    "Guard Ants",
  ],
  Flyers: [
    "Hover Flies",
    "Mosquitoes",
    "Malaria Mosquitoes",
    "Wasps",
    "Hornets",
    "Cuckoo Wasps",
    "House Flies",
    "Fruit Flies",
    "Greenbottles",
    "Damselflies",
    "Mayflies",
    "Meal Moths",
    "Fungus Gnats",
    "Owl Butterflies",
  ],
  Beetles: [
    "Rhino Beetles",
    "Rose Chafers",
    "Bombardiers",
    "Mortar Beetles",
    "Stink Bugs",
    "Harlequins",
    "Fireflies",
    "Glowworms",
    "Diving Beetles",
    "Water Scorpions",
    "Whirligigs",
    "Water Striders",
    "Froghoppers",
    "Potato Beetles",
  ],
  Crawlers: [
    "Caterpillars",
    "Peacock Larvae",
    "Processionaries",
    "Earwigs",
    "Orb Weavers",
    "Wasp Spiders",
    "Spider Mothers",
    "Cellar Spiders",
    "Woodlice",
    "Cockroaches",
    "Millipedes",
    "Silverfish",
    "Mealybugs",
  ],
  Field: ["Locusts", "Click Beetles", "Crab Spiders", "Robber Flies", "Cicadas"],
  Cave: ["Springtails", "Cave Crickets", "Trapdoor Spiders", "Whip Spiders", "Spitting Spiders"],
  Autumn: ["Red Admirals", "Acorn Weevils", "Ivy Bees", "Crane Flies", "Winter Moths"],
};

/** The button of a family of enemies. */
const family = (name: keyof typeof ENEMIES) =>
  within(screen.getByRole("radiogroup", { name: "Families of the enemies" })).getByRole("radio", {
    name,
  });

/** The grid of the enemies of the wave that is on. */
const enemyGrid = (wave = 1) =>
  screen.getByRole("toolbar", { name: `Enemies of wave ${String(wave)} (1/3)` });

it("shows an icon in each item of each choice, and the name stays the name of the item", async () => {
  const { user, openTab } = renderSetup(TEXTS.en);
  for (const [label, names] of Object.entries(CHOICES)) {
    // The locations are in their own tab, the settings of the round with the enemies.
    await openTab(label === "Location" ? "Location" : "Enemies");
    const radios = within(screen.getByRole("radiogroup", { name: label })).getAllByRole("radio");
    expect(radios.map((radio) => radio.textContent)).toEqual(names);
    for (const [index, radio] of radios.entries()) {
      expect(radio).toHaveAccessibleName(names[index]);
      // One picture per item. It is hidden from a screen reader.
      const icon = within(radio).getByRole("presentation", { hidden: true });
      expect(icon).toHaveAttribute("aria-hidden", "true");
      expect(icon).not.toBeEmptyDOMElement();
    }
  }
  // One family at a time: at first the one of the enemies of the wave.
  expect(family("Ants")).toBeChecked();
  for (const name of ["Flyers", "Beetles", "Crawlers", "Field", "Ants"] as const) {
    await user.click(family(name));
    const enemies = within(enemyGrid()).getAllByRole("button");
    expect(enemies.map((enemy) => enemy.textContent)).toEqual([...ENEMIES[name], "Random"]);
  }
  // A click on the family that is on keeps it.
  await user.click(family("Ants"));
  expect(family("Ants")).toBeChecked();
  // "All" is not a choice: the player builds a wave of up to 3 enemies.
  expect(screen.queryByRole("button", { name: "All" })).not.toBeInTheDocument();
});

it("keeps the German names as the names of the items", async () => {
  const { user, openTab } = renderSetup(TEXTS.de);
  expect(screen.getByRole("radio", { name: "Nacht" })).toBeChecked();
  expect(screen.getByRole("radio", { name: "Ameisenbau" })).not.toBeChecked();
  await openTab("Ausrüstung");
  expect(screen.getByRole("button", { name: "Spezial: Seidenbombe" })).toBeVisible();
  await openTab("Gegner");
  expect(screen.getByRole("button", { name: "Ameisen" })).toHaveAttribute("aria-pressed", "true");
  await user.click(screen.getByRole("radio", { name: "Käfer" }));
  expect(screen.getByRole("button", { name: "Bombardierkäfer" })).toHaveAttribute(
    "aria-pressed",
    "false",
  );
  expect(screen.getByRole("radio", { name: "Viele" })).not.toBeChecked();
  expect(screen.getByRole("radio", { name: "Welle 1: Ameisen" })).toBeChecked();
  expect(screen.getByRole("radio", { name: "Welle 2: leer" })).not.toBeChecked();
});

it("switches between the waves and the bosses: a click on a boss chooses it, and the waves stay", async () => {
  const { openTab, rounds, user } = renderSetup(TEXTS.en);
  await openTab("Enemies");
  const fight = screen.getByRole("radiogroup", { name: "Fight" });
  await user.click(within(fight).getByRole("radio", { name: "Bosses" }));
  expect(rounds.at(-1)).toMatchObject({ fight: "boss", waves: DEFAULT_ROUND.waves });
  // The grid of the bosses replaces the grid of the enemies and the row of the waves.
  expect(screen.queryByRole("radiogroup", { name: "Waves" })).not.toBeInTheDocument();
  const bosses = screen.getByRole("radiogroup", { name: "Boss of the fight" });
  const boss = within(bosses).getByRole("radio", { name: "The Big Caterpillar" });
  expect(boss).toBeChecked();
  // The row shows the name of the boss.
  expect(screen.getAllByText("The Big Caterpillar").length).toBeGreaterThan(1);
  // A click on the boss that is on keeps it.
  await user.click(boss);
  expect(rounds.at(-1)!.boss).toBe("bigcaterpillar");
  await user.click(within(fight).getByRole("radio", { name: "Waves" }));
  expect(rounds.at(-1)!.fight).toBe("waves");
  expect(screen.getByRole("radiogroup", { name: "Waves" })).toBeInTheDocument();
});

it("builds a round: up to 3 enemies in a wave, and up to 5 waves", async () => {
  const { openTab, rounds, user } = renderSetup(TEXTS.en);
  await openTab("Enemies");
  // Wave 1 has the ants. Two more enemies make it full: the others are off, its own enemies stay on.
  await user.click(family("Flyers"));
  await user.click(within(enemyGrid()).getByRole("button", { name: "Mosquitoes" }));
  await user.click(family("Beetles"));
  await user.click(screen.getByRole("button", { name: "Rhino Beetles" }));
  await user.click(family("Flyers"));
  const grid = screen.getByRole("toolbar", { name: "Enemies of wave 1 (3/3)" });
  expect(within(grid).getByRole("button", { name: "Wasps" })).toHaveAttribute(
    "aria-disabled",
    "true",
  );
  expect(within(grid).getByRole("button", { name: "Mosquitoes" })).toHaveAttribute(
    "aria-disabled",
    "false",
  );
  // A click on an enemy that is off changes nothing.
  const full = rounds.length;
  await user.click(within(grid).getByRole("button", { name: "Wasps" }));
  expect(rounds.at(-1)!.waves[0]).toEqual(["ants", "mosquitoes", "beetles"]);
  expect(rounds.length).toBeGreaterThanOrEqual(full);
  expect(
    screen.getByRole("radio", { name: "Wave 1: Ants, Mosquitoes, Rhino Beetles" }),
  ).toBeChecked();
  // One out again.
  await user.click(within(grid).getByRole("button", { name: "Mosquitoes" }));
  expect(rounds.at(-1)!.waves[0]).toEqual(["ants", "beetles"]);
  // Wave 3: empty at first, then the wasps.
  await user.click(screen.getByRole("radio", { name: "Wave 3: empty" }));
  expect(screen.getByRole("toolbar", { name: "Enemies of wave 3 (0/3)" })).toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Wasps" }));
  expect(rounds.at(-1)!.waves).toEqual([["ants", "beetles"], [], ["wasps"], [], []]);
  // The settings of the round.
  await user.click(screen.getByRole("radio", { name: "Tough" }));
  await user.click(screen.getByRole("radio", { name: "Lots" }));
  expect(rounds.at(-1)!.settings).toEqual({
    amount: "normal",
    toughness: "high",
    pollen: "high",
  });
  // A click on the wave that is on changes nothing.
  const before = rounds.length;
  await user.click(screen.getByRole("radio", { name: "Wave 3: Wasps" }));
  expect(rounds).toHaveLength(before);
});

it("makes a wave random with the dice, and a full wave still takes the dice", async () => {
  const { openTab, rounds, user } = renderSetup(TEXTS.en);
  await openTab("Enemies");
  await user.click(screen.getByRole("button", { name: "Random" }));
  expect(rounds.at(-1)!.waves[0]).toEqual(["random"]);
  expect(screen.getByRole("radio", { name: "Wave 1: Random" })).toBeChecked();
  // An enemy replaces the dice.
  await user.click(family("Flyers"));
  await user.click(screen.getByRole("button", { name: "Hornets" }));
  expect(rounds.at(-1)!.waves[0]).toEqual(["hornets"]);
  await user.click(screen.getByRole("button", { name: "Wasps" }));
  await user.click(screen.getByRole("button", { name: "Mosquitoes" }));
  expect(screen.getByRole("button", { name: "Random" })).toHaveAttribute("aria-disabled", "false");
  await user.click(screen.getByRole("button", { name: "Random" }));
  expect(rounds.at(-1)!.waves[0]).toEqual(["random"]);
});

it("shows the name of the enemy under the mouse or under the keyboard at the end of the row of the waves", async () => {
  const { openTab, user } = renderSetup(TEXTS.en);
  await openTab("Enemies");
  const shown = () =>
    screen.getByText(/.*/, { selector: "span[aria-hidden='true'].truncate" }).textContent;
  expect(shown()).toBe("");
  await user.click(family("Crawlers"));
  await user.hover(screen.getByRole("button", { name: "Wasp Spiders" }));
  expect(shown()).toBe("Wasp Spiders");
  await user.unhover(screen.getByRole("button", { name: "Wasp Spiders" }));
  expect(shown()).toBe("");
  await user.click(family("Flyers"));
  act(() => {
    screen.getByRole("button", { name: "Hornets" }).focus();
  });
  expect(shown()).toBe("Hornets");
  await user.keyboard("{ArrowRight}");
  expect(shown()).toBe("Cuckoo Wasps");
  act(() => {
    screen.getByRole("button", { name: "Cuckoo Wasps" }).blur();
  });
  expect(shown()).toBe("");
});

it("shows what a step of a setting does on a board, and no name next to the label", async () => {
  const { openTab, user } = renderSetup(TEXTS.en);
  await openTab("Enemies");
  const often = screen.getByRole("radio", { name: "Lots" });
  // No tooltip of the browser: the text is the description of the item, and the board shows it.
  expect(often).not.toHaveAttribute("title");
  expect(often).toHaveAccessibleDescription(TEXTS.en.stepTexts.pollen.high);
  const board = (text: string) => screen.queryByText(text, { ignore: "[hidden], script, style" });
  expect(board(TEXTS.en.stepTexts.pollen.high)).toBeNull();
  await user.hover(often);
  expect(board(TEXTS.en.stepTexts.pollen.high)).toBeInTheDocument();
  await user.unhover(often);
  expect(board(TEXTS.en.stepTexts.pollen.high)).toBeNull();
  // A click gives no board. The keyboard does.
  const tough = screen.getByRole("radio", { name: "Tough" });
  await user.click(tough);
  await user.unhover(tough);
  expect(board(TEXTS.en.stepTexts.toughness.high)).toBeNull();
  await user.keyboard("{ArrowLeft}");
  expect(board(TEXTS.en.stepTexts.toughness.normal)).toBeInTheDocument();
  // The row of the settings has no names next to its labels. The basics show their values.
  const shown = (selector: string) =>
    screen.queryAllByText(/.+/, { selector }).map((name) => name.textContent);
  expect(shown("p + span[aria-hidden='true']")).toEqual([]);
  await openTab("Gear");
  expect(shown("p + span[aria-hidden='true']")).toEqual([
    "Level 1",
    TEXTS.en.magazineShots(MAGAZINE_SPECS.seeds.rounds),
    TEXTS.en.chargesCount(SPECIAL.charges),
  ]);
  // The locations keep no tooltip: each one shows its name.
  await openTab("Location");
  expect(screen.getByRole("radio", { name: "Pond" })).not.toHaveAttribute("title");
  expect(screen.getByRole("radio", { name: "Pond" })).toHaveTextContent("Pond");
});

it("chooses the fire power at the start: from 1 up to 9, with minus and plus", async () => {
  const { openTab, powers, user } = renderSetup(TEXTS.en);
  await openTab("Gear");
  const firePower = screen.getByRole("group", { name: "Firepower" });
  expect(within(firePower).getByRole("img", { name: "Firepower: level 1 of 9" })).toBeVisible();
  expect(within(firePower).getByRole("button", { name: "Less firepower" })).toBeDisabled();
  for (let step = 0; step < 8; step++) {
    await user.click(within(firePower).getByRole("button", { name: "More firepower" }));
  }
  expect(powers).toEqual([2, 3, 4, 5, 6, 7, 8, 9]);
  expect(within(firePower).getByRole("button", { name: "More firepower" })).toBeDisabled();
  await user.click(within(firePower).getByRole("button", { name: "Less firepower" }));
  expect(powers.at(-1)).toBe(8);
});

it("chooses the steps of the magazine and of the charges that the workshops sell", async () => {
  const { openTab, upgraded, user } = renderSetup(TEXTS.en);
  await openTab("Gear");
  const magazine = screen.getByRole("group", { name: "Magazine" });
  const base = MAGAZINE_SPECS.seeds.rounds;
  expect(
    within(magazine).getByRole("img", { name: `Magazine: ${String(base)} shots, step 0 of 5` }),
  ).toBeVisible();
  expect(within(magazine).getByRole("button", { name: "Smaller magazine" })).toBeDisabled();
  for (let step = 0; step < 5; step++) {
    await user.click(within(magazine).getByRole("button", { name: "Bigger magazine" }));
  }
  expect(within(magazine).getByRole("button", { name: "Bigger magazine" })).toBeDisabled();
  const most = magazineOf(MAGAZINE_SPECS.seeds, { ...NO_UPGRADES, magazine: 5 }).rounds;
  expect(within(magazine).getByText(`${String(most)} shots`)).toBeInTheDocument();
  const charges = screen.getByRole("group", { name: "Charges" });
  await user.click(within(charges).getByRole("button", { name: "More charges" }));
  await user.click(within(charges).getByRole("button", { name: "More charges" }));
  expect(within(charges).getByRole("button", { name: "More charges" })).toBeDisabled();
  expect(
    within(charges).getByRole("img", {
      name: `Charges: ${String(SPECIAL.charges + 2)} for each special weapon, step 2 of 2`,
    }),
  ).toBeVisible();
  expect(upgraded.at(-1)).toEqual({ magazine: 5, charges: 2 });
});

it("orders the setup in three tabs: the location, the gear and the enemies, with the fight under them", async () => {
  const { openTab } = renderSetup(TEXTS.en);
  expect(screen.getAllByRole("tab").map((tab) => tab.textContent)).toEqual([
    "Location",
    "Gear",
    "Enemies",
  ]);
  expect(screen.getByRole("tab", { name: "Location" })).toHaveAttribute("aria-selected", "true");
  await openTab("Gear");
  expect(
    within(screen.getByRole("tabpanel", { name: "Gear" })).getByRole("group", {
      name: "Firepower",
    }),
  ).toBeVisible();
  await openTab("Enemies");
  expect(
    within(screen.getByRole("tabpanel", { name: "Enemies" })).getByRole("radiogroup", {
      name: "Toughness",
    }),
  ).toBeVisible();
  // The button that starts the fight is under the tabs, in each one.
  expect(screen.getByRole("button", { name: "Fight!" })).toBeVisible();
});

it("takes out the last enemy too: then the fight cannot start, and a line tells why", async () => {
  const { openTab, starts, user } = renderSetup(TEXTS.en);
  await openTab("Enemies");
  const fight = screen.getByRole("button", { name: "Fight!" });
  expect(fight).toBeEnabled();
  await user.click(within(enemyGrid()).getByRole("button", { name: "Ants" }));
  expect(screen.getByRole("toolbar", { name: "Enemies of wave 1 (0/3)" })).toBeInTheDocument();
  expect(fight).toBeDisabled();
  expect(screen.getByRole("status")).toHaveTextContent("Choose at least one enemy.");
  expect(screen.queryByText(/Left click: fire/)).not.toBeInTheDocument();
  // A boss fight needs no enemy in the waves.
  await user.click(screen.getByRole("radio", { name: "Bosses" }));
  expect(fight).toBeEnabled();
  await user.click(fight);
  expect(starts()).toBe(1);
});

it("names the mouse and the keys in the line of the controls", () => {
  renderSetup(TEXTS.en);
  expect(screen.getByText(/Left click: fire/)).toBeInTheDocument();
});

it("names the buttons of the gamepad in the line of the controls when the player used a gamepad last", () => {
  renderSetup(TEXTS.en, DEFAULT_ROUND, "gamepad");
  expect(screen.getByText(/RT or A: fire/)).toBeInTheDocument();
  expect(screen.queryByText(/Left click/)).not.toBeInTheDocument();
});

it("shows the gear of the free play as three buttons that open their screens, and no choice of the primary weapon", async () => {
  const { openTab, user, opened } = renderSetup(TEXTS.en);
  await openTab("Gear");
  expect(screen.queryByRole("radiogroup", { name: "Weapon" })).not.toBeInTheDocument();
  expect(screen.queryByRole("radio", { name: "Burning Glass" })).not.toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Special: Silk Bomb" }));
  await user.click(
    screen.getByRole("button", { name: "Talismans 2/3: Maple seed, Twin cherries" }),
  );
  await user.click(
    screen.getByRole("button", {
      name: "Seed Spitter parts: Piercing, None, Single, Plain, Fan, Plain",
    }),
  );
  expect(opened).toEqual(["specials", "talismans", "parts"]);
});
