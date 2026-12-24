import type { ReactNode } from "react";
import {
  choicesOf,
  FORK_OF_PART,
  freeWayOf,
  NO_FORKS,
  SEED_PARTS,
  wayStepsOf,
  type FreeGear,
  type SeedPart,
} from "../content/forks.ts";
import type { TipPlace } from "./item-tip.tsx";
import { MenuChoice } from "./menu-choice.tsx";
import { MenuScreen } from "./menu-screen.tsx";
import { useTexts, type Texts } from "./texts.ts";
import { BASE_ICONS, WAY_ICONS } from "./way-icons.tsx";

/** The steps of a way, as the names of the choices. */
const STEPS = ["1", "2", "3", "4"] as const;

/** The tips of the first three rows show under the row, the tips of the last three over it: they stay in the panel. */
const placeOf = (part: SeedPart): TipPlace =>
  part === "drum" || part === "top" || part === "trigger"
    ? { side: "above", align: "item" }
    : { side: "below", align: "item" };

/**
 * The tips of the steps end at the right edge of their row: it is at the right edge of the panel, and narrower than a tip (the
 * user, 2026-12-22: the panel cut the tip).
 */
const stepPlaceOf = (part: SeedPart): TipPlace => ({ ...placeOf(part), align: "right" });

/** The name, the icon and the tip of each choice of a part: its plain way first, then the ways of its fork. */
function choiceParts(texts: Texts, part: SeedPart) {
  const base = NO_FORKS[part];
  const names: Record<string, string> = { [base]: texts.freeBaseNames[part] };
  const icons: Record<string, ReactNode> = { [base]: BASE_ICONS[part] };
  const tips: Record<string, string> = { [base]: texts.freeBaseTexts[part] };
  for (const way of FORK_OF_PART[part].ways) {
    names[way] = texts.freeWayNames[way];
    icons[way] = WAY_ICONS[way];
    tips[way] = texts.itemTexts[way];
  }
  return { names, icons, tips };
}

/**
 * The parts of the "Kernspucker" in the free play, from the setup (the user, 2026-12-21: "I want to be able to test
 * things"): for each part with a fork (the stones, the coating, the barrel, the drum, the attachment, the trigger), its way and its
 * step. Before its fork, a part has its plain way ("Plain", "None", "Single"). Each choice has an icon and a tip, as
 * the talismans; the tip of a step tells its values. The next games of the free play use them.
 */
export function PartsScreen({
  gear,
  onWay,
  onStep,
  onBack,
}: {
  gear: FreeGear;
  onWay: (part: SeedPart, way: string) => void;
  onStep: (part: SeedPart, step: number) => void;
  onBack: () => void;
}) {
  const texts = useTexts();
  return (
    <MenuScreen title={texts.freeParts} onBack={onBack}>
      {SEED_PARTS.map((part) => {
        const { names, icons, tips } = choiceParts(texts, part);
        const way = gear.forks[part];
        const forkWay = freeWayOf(gear, part);
        // The values of the steps of the chosen way. The plain way has no steps.
        const all = wayStepsOf(FORK_OF_PART[part].id);
        const values: readonly string[] | null = forkWay === null ? null : texts.wayValues[forkWay];
        const what = forkWay === null ? "" : texts.itemBriefs[forkWay];
        return (
          // The way and its step side by side: one row for each part.
          <div key={part} className="grid grid-cols-[5fr_2fr] items-end gap-[1.2cqw]">
            <MenuChoice
              label={texts.freePartNames[part]}
              choices={choicesOf(part)}
              names={names}
              icons={icons}
              tips={{ texts: tips, place: placeOf(part) }}
              columns={3}
              value={way}
              onChange={(next) => {
                onWay(part, next);
              }}
            />
            <MenuChoice
              label={`${texts.freePartNames[part]} · ${texts.freeStep}`}
              choices={STEPS.slice(0, all)}
              names={texts.freeStepNames}
              {...(values === null
                ? {}
                : {
                    tips: {
                      // The line of the bubble in the workshop first: "the last 2 stones" alone does not say what they do.
                      texts: Object.fromEntries(
                        values.map((value, index) => [String(index + 1), `${what} ${value}`]),
                      ),
                      names: Object.fromEntries(
                        STEPS.map((step) => [step, `${texts.freeStep} ${step}`]),
                      ),
                      place: stepPlaceOf(part),
                    },
                  })}
              columns={all > 3 ? 4 : 3}
              value={String(gear.steps[part])}
              onChange={(step) => {
                onStep(part, Number(step));
              }}
            />
          </div>
        );
      })}
      <p className="text-[1.15cqw] text-[#e6d2ad]">{texts.freePartsInfo}</p>
    </MenuScreen>
  );
}
