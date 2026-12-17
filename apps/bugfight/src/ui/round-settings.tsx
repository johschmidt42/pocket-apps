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
 * pollen and the drops (in their bubbles) that they drop. Each has three steps: one, two or three ants,
 * shields, grains of pollen or bubbles. Only the icons show: four labels and four names do not fit in one row. The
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
    // A gap with a thin line between two settings, as between the weapons and the special weapons: the player sees
    // which buttons belong together.
    <div className="grid grid-cols-[1fr_auto_1fr_auto_1fr_auto_1fr] gap-[0.6cqw]">
      {SETTINGS.map((setting, index) => [
        index > 0 && (
          <div
            key={`line-${setting}`}
            aria-hidden="true"
            className="w-[0.12cqw] self-stretch bg-[#ff9a1f]/40"
          />
        ),
        <MenuChoice
          key={setting}
          label={texts.settingNames[setting]}
          choices={STEPS}
          names={texts.stepNames[setting]}
          icons={iconsOf(setting)}
          iconsOnly
          nameNextToLabel={false}
          tips={{
            texts: texts.stepTexts[setting],
            // The row is at the bottom of the panel: the boards are over it. The two at the right end at its right edge.
            place: { side: "above", align: index < 2 ? "left" : "right" },
          }}
          columns={3}
          value={round.settings[setting]}
          onChange={(step) => {
            onChange(withStep(round, setting, step));
          }}
        />,
      ])}
    </div>
  );
}
