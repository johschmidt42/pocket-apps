import { SETTINGS, STEPS, withStep, type Round, type Setting } from "../content/rounds.ts";
import { MenuChoice } from "./menu-choice.tsx";
import { stepIcon } from "./step-icons.tsx";
import { useTexts } from "./texts.ts";

/** The icons of the three steps of a setting. */
const iconsOf = (setting: Setting) => ({
  low: stepIcon(setting, "low"),
  normal: stepIcon(setting, "normal"),
  high: stepIcon(setting, "high"),
});

/**
 * The four settings of the round on the setup screen, side by side: the amount of the enemies, their toughness, the
 * pollen and the upgrades (the weapon capsules) that they drop. Each has three steps: one, two or three ants,
 * shields, grains of pollen or blue drops. Only the icons show: four labels and four names do not fit in one row. The
 * name of a step shows as a tooltip under the mouse. Thus the player can test a wave with many weak enemies, or with
 * few tough ones.
 */
export function RoundSettings({
  round,
  onChange,
}: {
  round: Round;
  onChange: (round: Round) => void;
}) {
  const texts = useTexts();
  return (
    <div className="grid grid-cols-4 gap-[0.8cqw]">
      {SETTINGS.map((setting) => (
        <MenuChoice
          key={setting}
          label={texts.settingNames[setting]}
          choices={STEPS}
          names={texts.stepNames[setting]}
          icons={iconsOf(setting)}
          iconsOnly
          nameNextToLabel={false}
          columns={3}
          value={round.settings[setting]}
          onChange={(step) => {
            onChange(withStep(round, setting, step));
          }}
        />
      ))}
    </div>
  );
}
