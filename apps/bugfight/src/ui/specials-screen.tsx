import { SPECIAL_WEAPONS, type SpecialWeapon } from "../content/weapons.ts";
import { MenuChoice } from "./menu-choice.tsx";
import { MenuScreen } from "./menu-screen.tsx";
import { PercentText } from "./percent-text.tsx";
import { PickBoard } from "./pick-board.tsx";
import { stepValues } from "./step-values.ts";
import { useTexts } from "./texts.ts";
import { SPECIAL_ICONS } from "./weapon-icons.tsx";

/** The steps of the power, as the names of the choices: 0 is the weapon itself. */
const STEPS = ["0", "1", "2", "3"] as const;

/**
 * The special weapon of the free play, in its own screen from the setup: one of eight, with what each one does. Under them, its
 * step, with what the step gives: the last one is its feature.
 */
export function SpecialsScreen({
  special,
  step,
  onSpecial,
  onStep,
  onBack,
}: {
  special: SpecialWeapon;
  step: number;
  onSpecial: (special: SpecialWeapon) => void;
  onStep: (step: number) => void;
  onBack: () => void;
}) {
  const texts = useTexts();
  return (
    <MenuScreen title={texts.specialTitle} onBack={onBack}>
      <PickBoard
        label={texts.special}
        items={SPECIAL_WEAPONS}
        names={texts.specialNames}
        icons={SPECIAL_ICONS}
        texts={texts.itemTexts}
        chosen={[special]}
        columns={4}
        onPick={onSpecial}
      />
      <div className="grid grid-cols-[2fr_3fr] items-end gap-[1.2cqw]">
        <MenuChoice
          label={texts.freeStep}
          choices={STEPS}
          names={texts.specialStepNames}
          columns={4}
          value={String(step)}
          onChange={(next) => {
            onStep(Number(next));
          }}
        />
        <p className="pb-[0.6cqw] text-[1.15cqw] text-[#ffd83a]">
          <PercentText text={stepValues(texts, special)?.[step] ?? ""} />
        </p>
      </div>
    </MenuScreen>
  );
}
