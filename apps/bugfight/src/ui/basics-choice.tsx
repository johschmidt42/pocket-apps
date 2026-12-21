import { MOST_FIRE_POWER } from "../content/tuning.ts";
import {
  magazineOf,
  NO_UPGRADES,
  UPGRADES,
  type FreeUpgrade,
  type FreeUpgrades,
} from "../content/upgrades.ts";
import { MAGAZINE_SPECS, SPECIAL } from "../content/weapons.ts";
import { StripeStepper } from "./stripe-stepper.tsx";
import { useTexts } from "./texts.ts";

/**
 * The basics of the workshop in the free play, on the setup screen, under the buttons of the gear (the user,
 * 2026-12-21: "we actually need the firepower and magazine level from the workshop"): the fire power at the start (the
 * strength of the workshop), the magazine of the "Kernspucker" and the charges of each special weapon. Each one is a
 * stepper with as many steps as the workshops sell.
 */
export function BasicsChoice({
  firePower,
  upgrades,
  onFirePower,
  onUpgrade,
}: {
  firePower: number;
  upgrades: FreeUpgrades;
  onFirePower: (level: number) => void;
  onUpgrade: (name: FreeUpgrade, steps: number) => void;
}) {
  const texts = useTexts();
  const rounds = magazineOf(MAGAZINE_SPECS.seeds, { ...NO_UPGRADES, ...upgrades }).rounds;
  const charges = SPECIAL.charges + upgrades.charges;
  const magazineSteps = UPGRADES.magazine.prices.length;
  const chargeSteps = UPGRADES.charges.prices.length;
  return (
    // The same columns as the buttons of the gear over them.
    <div className="grid grid-cols-3 gap-[0.8cqw]">
      <StripeStepper
        label={texts.firePowerChoice}
        shown={texts.levelShort(firePower)}
        described={texts.firePower(firePower, MOST_FIRE_POWER)}
        less={texts.firePowerLess}
        more={texts.firePowerMore}
        level={firePower}
        least={1}
        most={MOST_FIRE_POWER}
        onChange={onFirePower}
      />
      <StripeStepper
        label={texts.magazineChoice}
        shown={texts.magazineShots(rounds)}
        described={texts.magazineSteps(rounds, upgrades.magazine, magazineSteps)}
        less={texts.magazineLess}
        more={texts.magazineMore}
        level={upgrades.magazine}
        least={0}
        most={magazineSteps}
        onChange={(steps) => {
          onUpgrade("magazine", steps);
        }}
      />
      <StripeStepper
        label={texts.chargesChoice}
        shown={texts.chargesCount(charges)}
        described={texts.chargesSteps(charges, upgrades.charges, chargeSteps)}
        less={texts.chargesLess}
        more={texts.chargesMore}
        level={upgrades.charges}
        least={0}
        most={chargeSteps}
        onChange={(steps) => {
          onUpgrade("charges", steps);
        }}
      />
    </div>
  );
}
