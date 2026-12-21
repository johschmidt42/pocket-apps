import {
  choicesOf,
  SEED_PARTS,
  WAY_STEPS,
  type FreeGear,
  type SeedPart,
} from "../content/forks.ts";
import { MenuChoice } from "./menu-choice.tsx";
import { MenuScreen } from "./menu-screen.tsx";
import { useTexts } from "./texts.ts";

/** The steps of a way, as the names of the choices. */
const STEPS = ["1", "2", "3"] as const;

/**
 * The parts of the "Kernspucker" in the free play, from the setup (the user, 2026-12-21: "I want to be able to test
 * things"): for each part with a fork (the stones, the coating, the barrel, the drum, the attachment), its way and its
 * step. Before its fork, a part has its plain way ("Plain", "None", "Single"). The next games of the free play use them.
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
  const names: Record<string, string> = { ...texts.itemNames, ...texts.freeBaseNames };
  return (
    <MenuScreen title={texts.freeParts} onBack={onBack}>
      {SEED_PARTS.map((part) => (
        // The way and its step side by side: one row for each part.
        <div key={part} className="grid grid-cols-[5fr_2fr] gap-[1.2cqw]">
          <MenuChoice
            label={texts.freePartNames[part]}
            choices={choicesOf(part)}
            names={names}
            columns={3}
            value={gear.forks[part]}
            onChange={(way) => {
              onWay(part, way);
            }}
          />
          <MenuChoice
            label={`${texts.freePartNames[part]} · ${texts.freeStep}`}
            choices={STEPS.slice(0, WAY_STEPS)}
            names={texts.freeStepNames}
            columns={WAY_STEPS}
            value={String(gear.steps[part])}
            onChange={(step) => {
              onStep(part, Number(step));
            }}
          />
        </div>
      ))}
      <p className="text-[1.15cqw] text-[#e6d2ad]">{texts.freePartsInfo}</p>
    </MenuScreen>
  );
}
