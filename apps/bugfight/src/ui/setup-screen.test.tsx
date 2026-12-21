import { act, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { useState } from "react";
import { expect, it } from "vitest";
import { DEFAULT_ROUND, type Round } from "../content/rounds.ts";
import { toggleFreeTalisman, type Talisman } from "../content/talismans.ts";
import type { Device } from "../game/controls.ts";
import { SetupScreen } from "./setup-screen.tsx";
import { TEXTS, TextsContext, type Texts } from "./texts.ts";

/** The setup screen in a language, with a round that the screen can change. Other handlers do nothing. */
function renderSetup(texts: Texts, first: Round = DEFAULT_ROUND, device: Device = "mouse") {
  const ignore = () => undefined;
  const rounds: Round[] = [];
  const powers: number[] = [];
  function Setup() {
    const [round, setRound] = useState(first);
    const [shown, setShown] = useState(0);
    const [power, setPower] = useState(1);
    const [talismans, setTalismans] = useState<Talisman[]>([]);
    return (
      <SetupScreen
        scene="night"
        weapon="lens"
        special="silk"
        firePower={power}
        onFirePower={(next) => {
          powers.push(next);
          setPower(next);
        }}
        talismans={talismans}
        onTalisman={(talisman) => {
          setTalismans((worn) => toggleFreeTalisman(worn, talisman));
        }}
        round={round}
        shownWave={shown}
        onScene={ignore}
        onWeapon={ignore}
        onSpecial={ignore}
        onRound={(next, wave) => {
          rounds.push(next);
          setRound(next);
          setShown(wave);
        }}
        onStart={ignore}
        onBack={ignore}
        onParts={ignore}
        device={device}
      />
    );
  }
  render(
    <TextsContext value={texts}>
      <Setup />
    </TextsContext>,
  );
  return { rounds, powers, user: userEvent.setup() };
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
  Weapon: ["Burning Glass", "Seed Spitter", "Dandelion"],
  Special: [
    "Chestnut Rocket",
    "Silk Bomb",
    "Snowberries",
    "Touch-me-not",
    "Champagne Cork",
    "Bark Doll",
  ],
  Amount: ["Few", "Normal", "Many"],
  Toughness: ["Soft", "Normal", "Tough"],
  Pollen: ["Little", "Normal", "Lots"],
  Drops: ["Rare", "Normal", "Often"],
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
  ],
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
  const { user } = renderSetup(TEXTS.en);
  for (const [label, names] of Object.entries(CHOICES)) {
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
  for (const name of ["Flyers", "Beetles", "Crawlers", "Ants"] as const) {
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
  const { user } = renderSetup(TEXTS.de);
  expect(screen.getByRole("radio", { name: "Nacht" })).toBeChecked();
  expect(screen.getByRole("radio", { name: "Ameisenbau" })).not.toBeChecked();
  expect(screen.getByRole("radio", { name: "Brennglas" })).toBeChecked();
  expect(screen.getByRole("radio", { name: "Seidenbombe" })).toBeChecked();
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
  const { rounds, user } = renderSetup(TEXTS.en);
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
  const { rounds, user } = renderSetup(TEXTS.en);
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
  await user.click(screen.getByRole("radio", { name: "Rare" }));
  expect(rounds.at(-1)!.settings).toEqual({
    amount: "normal",
    toughness: "high",
    pollen: "high",
    drops: "low",
  });
  // A click on the wave that is on changes nothing.
  const before = rounds.length;
  await user.click(screen.getByRole("radio", { name: "Wave 3: Wasps" }));
  expect(rounds).toHaveLength(before);
});

it("makes a wave random with the dice, and a full wave still takes the dice", async () => {
  const { rounds, user } = renderSetup(TEXTS.en);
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
  const { user } = renderSetup(TEXTS.en);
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
  const { user } = renderSetup(TEXTS.en);
  const often = screen.getByRole("radio", { name: "Often" });
  // No tooltip of the browser: the text is the description of the item, and the board shows it.
  expect(often).not.toHaveAttribute("title");
  expect(often).toHaveAccessibleDescription(TEXTS.en.stepTexts.drops.high);
  const board = (text: string) => screen.queryByText(text, { ignore: "[hidden], script, style" });
  expect(board(TEXTS.en.stepTexts.drops.high)).toBeNull();
  await user.hover(often);
  expect(board(TEXTS.en.stepTexts.drops.high)).toBeInTheDocument();
  await user.unhover(often);
  expect(board(TEXTS.en.stepTexts.drops.high)).toBeNull();
  // A click gives no board. The keyboard does.
  const tough = screen.getByRole("radio", { name: "Tough" });
  await user.click(tough);
  await user.unhover(tough);
  expect(board(TEXTS.en.stepTexts.toughness.high)).toBeNull();
  await user.keyboard("{ArrowLeft}");
  expect(board(TEXTS.en.stepTexts.toughness.normal)).toBeInTheDocument();
  // The special weapons have a board too.
  await user.hover(screen.getByRole("radio", { name: "Champagne Cork" }));
  expect(board(TEXTS.en.itemTexts.cork)).toBeInTheDocument();
  // The row of the settings has no names next to its labels. Only the location and the special weapon (rows of icons)
  // show the name of their choice next to their label: `renderSetup` gives the scene "night".
  const names = screen.queryAllByText(/.+/, { selector: "p + span[aria-hidden='true']" });
  expect(names.map((name) => name.textContent)).toEqual(["Night", "Champagne Cork"]);
  // The other choices keep no tooltip.
  expect(screen.getByRole("radio", { name: "Pond" })).not.toHaveAttribute("title");
});

it("chooses the fire power at the start: from 1 up to 7, with minus and plus", async () => {
  const { powers, user } = renderSetup(TEXTS.en);
  const firePower = screen.getByRole("group", { name: "Firepower" });
  expect(within(firePower).getByRole("img", { name: "Firepower: level 1 of 7" })).toBeVisible();
  expect(within(firePower).getByRole("button", { name: "Less firepower" })).toBeDisabled();
  for (let step = 0; step < 6; step++) {
    await user.click(within(firePower).getByRole("button", { name: "More firepower" }));
  }
  expect(powers).toEqual([2, 3, 4, 5, 6, 7]);
  expect(within(firePower).getByRole("button", { name: "More firepower" })).toBeDisabled();
  await user.click(within(firePower).getByRole("button", { name: "Less firepower" }));
  expect(powers.at(-1)).toBe(6);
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

it("puts up to three talismans on Seven: a fourth one takes the place of the oldest one", async () => {
  const { user } = renderSetup(TEXTS.en);
  const group = screen.getByRole("toolbar", { name: "Talismans 0/3" });
  const item = (name: string) => within(group).getByRole("button", { name });
  // The pollen pouch and the old key do nothing in the free play.
  expect(within(group).queryByRole("button", { name: "Pollen pouch" })).toBeNull();
  expect(within(group).queryByRole("button", { name: "Old key" })).toBeNull();
  for (const name of ["Rubber ring", "Royal jelly", "Maple seed", "Diving bell"]) {
    await user.click(item(name));
  }
  expect(screen.getByRole("toolbar", { name: "Talismans 3/3" })).toBeInTheDocument();
  const pressed = within(group)
    .getAllByRole("button", { pressed: true })
    .map((button) => button.textContent);
  // The rubber ring was the oldest one. The items keep their order on the screen.
  expect(pressed).toEqual(["Royal jelly", "Maple seed", "Diving bell"]);
  await user.click(item("Maple seed"));
  expect(item("Maple seed")).toHaveAttribute("aria-pressed", "false");
  expect(screen.getByRole("toolbar", { name: "Talismans 2/3" })).toBeInTheDocument();
});

it("shows what a talisman does on a board under the row, for the mouse and for the keyboard", async () => {
  const { user } = renderSetup(TEXTS.en);
  const group = screen.getByRole("toolbar", { name: "Talismans 0/3" });
  const cherries = within(group).getByRole("button", { name: "Twin cherries" });
  expect(cherries).toHaveAccessibleDescription(TEXTS.en.itemTexts.cherries);
  // The board, not the hidden description of the item.
  const board = () =>
    screen.queryByText(TEXTS.en.itemTexts.cherries, { ignore: "[hidden], script, style" });
  // No board yet.
  expect(board()).toBeNull();
  await user.hover(cherries);
  expect(board()).toBeInTheDocument();
  await user.unhover(cherries);
  expect(board()).toBeNull();
  // A click gives the focus to the item, but only the keyboard focus shows the board.
  await user.click(cherries);
  await user.unhover(cherries);
  expect(board()).toBeNull();
  await user.tab();
  await user.tab({ shift: true });
  expect(cherries).toHaveFocus();
  expect(board()).toBeInTheDocument();
});
