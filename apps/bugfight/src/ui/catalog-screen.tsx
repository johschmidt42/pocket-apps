import { useState } from "react";
import { NEW_PROGRESS } from "../content/campaign.ts";
import {
  stepsOfSpecial,
  stepsOfUpgrade,
  stepsOfWay,
  type CatalogStep,
} from "../content/catalog.ts";
import { FORKS, WAY_PRICE } from "../content/forks.ts";
import { hasAllSpots, priceIn, type Difficulty } from "../content/difficulties.ts";
import { PAINT_PRICE } from "../content/seven-colors.ts";
import { PLAYER } from "../content/tuning.ts";
import {
  LEAST_SPOTS,
  spotPrice,
  UPGRADE_NAMES,
  UPGRADES,
  type UpgradeName,
} from "../content/upgrades.ts";
import { SPECIAL_WEAPONS } from "../content/weapons.ts";
import type { CampaignProgress } from "../schema.ts";
import { CatalogTable, type CatalogGroup, type CatalogRow } from "./catalog-table.tsx";
import { CatalogTalismans } from "./catalog-talismans.tsx";
import { MenuChoice } from "./menu-choice.tsx";
import { MenuScreen } from "./menu-screen.tsx";
import { stepsHad, stepValues, upgradeValue } from "./step-values.ts";
import { useTexts } from "./texts.ts";
import { SPECIAL_ICONS } from "./weapon-icons.tsx";

const PAGES = ["weapon", "special", "talisman"] as const;

/**
 * The overview, after "All upgrades" in the settings (the user's wish, 2026-12-14): each upgrade, each way of a fork, each
 * special weapon and each talisman, with what it does, its steps, its prices and the chapter in which it comes. The things
 * that Seven has are gold.
 */
export function CatalogScreen({
  progress,
  difficulty,
  onBack,
}: {
  progress: CampaignProgress;
  /** The difficulty changes the prices. */
  difficulty: Difficulty;
  onBack: () => void;
}) {
  const texts = useTexts();
  const [page, setPage] = useState<(typeof PAGES)[number]>("weapon");

  const costs = (price: number) => priceIn(difficulty, price);
  const withPrices = (steps: CatalogStep[]) =>
    steps.map((step) => ({ ...step, price: costs(step.price) }));
  /** What an upgrade gives with this number of steps, without other things of Seven. */
  const valueOf = (name: UpgradeName, steps: number): string =>
    upgradeValue(texts, NEW_PROGRESS, name, { ...NEW_PROGRESS.upgrades, [name]: steps });
  const upgradeRow = (name: UpgradeName): CatalogRow => ({
    id: name,
    name: texts.itemNames[name],
    text: texts.itemTexts[name],
    steps: withPrices(stepsOfUpgrade(name)),
    values: UPGRADES[name].prices.map((_, index) => valueOf(name, index + 1)),
    has: progress.upgrades[name],
  });

  const weapon: CatalogGroup[] = [
    {
      id: "upgrades",
      title: texts.benchZones.basics,
      rule: null,
      rows: UPGRADE_NAMES.map(upgradeRow),
    },
    ...FORKS.map((fork) => ({
      id: fork.id,
      title: texts.weaponPartNames[fork.id],
      rule: texts.catalogFork(costs(WAY_PRICE)),
      rows: fork.ways.map((way) => ({
        id: way,
        name: texts.itemNames[way],
        text: texts.itemTexts[way],
        steps: withPrices(stepsOfWay(way, progress.ways)),
        values: texts.wayValues[way],
        has: stepsHad(progress, way),
      })),
    })),
  ];
  const special: CatalogGroup[] = [
    {
      id: "specials",
      title: texts.catalogPages.special,
      rule: texts.catalogSpecials,
      rows: SPECIAL_WEAPONS.map((name) => ({
        id: name,
        name: texts.itemNames[name],
        text: texts.itemTexts[name],
        icon: (
          <svg viewBox="0 0 40 40" aria-hidden="true" className="size-[3cqw] shrink-0">
            {SPECIAL_ICONS[name]}
          </svg>
        ),
        steps: withPrices(stepsOfSpecial(name, progress.specials.owned)),
        values: stepValues(texts, name) ?? [],
        has: stepsHad(progress, name),
      })),
    },
  ];

  return (
    <MenuScreen title={texts.catalog} onBack={onBack} wide>
      <MenuChoice
        label={texts.catalogPage}
        choices={PAGES}
        names={texts.catalogPages}
        columns={3}
        value={page}
        onChange={setPage}
      />
      {page === "weapon" && <CatalogTable groups={weapon} />}
      {page === "special" && <CatalogTable groups={special} />}
      {page === "talisman" && <CatalogTalismans progress={progress} difficulty={difficulty} />}
      <p className="text-[1.05cqw] text-[#e6d2ad]">
        {hasAllSpots(difficulty)
          ? texts.catalogPaint(costs(PAINT_PRICE))
          : texts.catalogSpots(
              spotPrice(LEAST_SPOTS),
              spotPrice(PLAYER.spots - 1),
              costs(PAINT_PRICE),
            )}
      </p>
    </MenuScreen>
  );
}
