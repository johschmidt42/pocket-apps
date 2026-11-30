import { cn } from "@pocket-apps/ui/lib/utils";
import type { WeaponName } from "../content/weapons.ts";
import type { Hud as HudValues } from "../game/game.ts";
import { ACTION_FONT } from "./action-font.ts";
import { DrumGauge } from "./drum-gauge.tsx";
import { HeatGauge } from "./heat-gauge.tsx";
import { LevelStripes } from "./level-stripes.tsx";
import { PressureGauge } from "./pressure-gauge.tsx";
import { SpotsBadge } from "./spots-badge.tsx";
import { useTexts, type Texts } from "./texts.ts";

/** The weapons with their keys, in the order of the keys. */
const WEAPONS: { name: WeaponName; key: string; label: (texts: Texts) => string }[] = [
  { name: "lens", key: "1", label: (texts) => texts.weaponLens },
  { name: "seeds", key: "2", label: (texts) => texts.weaponSeeds },
  { name: "spray", key: "3", label: (texts) => texts.weaponGas },
];

/** The gauge of the weapon that Seven carries. */
function WeaponGauge({ hud }: { hud: HudValues }) {
  switch (hud.weapon) {
    case "lens":
      return <HeatGauge heat={hud.heat} locked={hud.lensLocked} />;
    case "seeds":
      return <DrumGauge seeds={hud.seeds} locked={hud.drumLocked} />;
    case "spray":
      return <PressureGauge pressure={hud.pressure} locked={hud.tankLocked} />;
  }
}

/** The words under the gauge of a locked weapon. */
function lockedText(hud: HudValues, texts: Texts): string | null {
  switch (hud.weapon) {
    case "lens":
      return hud.lensLocked ? texts.lensHot : null;
    case "seeds":
      return hud.drumLocked ? texts.reloading : null;
    case "spray":
      return hud.tankLocked ? texts.tankEmpty : null;
  }
}

/**
 * The cockpit of Seven, at the bottom left of the field. It has three instruments:
 * a small ladybug whose spots are the lives, the gauge of the weapon that he carries
 * (the heat of the lens, the drum with the stones, or the pressure of the gas tank), and the level of the fire power.
 * The colors are fixed, as the colors of the picture are.
 */
export function Hud({ hud }: { hud: HudValues }) {
  const texts = useTexts();
  const locked = lockedText(hud, texts);
  return (
    <div
      className={cn(
        ACTION_FONT,
        "absolute bottom-[2%] left-[1.2%] flex items-center gap-[1cqw] rounded-[1cqw] border-t-[0.25cqw] border-[#ff9a1f] bg-[rgb(8_14_10/0.62)] px-[1cqw] py-[0.6cqw] tracking-wider shadow-[0_0_1.6cqw_rgb(255_122_26/0.3)]",
      )}
    >
      <SpotsBadge spots={hud.spots} />
      <div className="flex flex-col items-center gap-[0.3cqw]">
        <WeaponGauge hud={hud} />
        {locked !== null ? (
          <p className="animate-pulse text-[1cqw] text-[#ff5a4a]">{locked}</p>
        ) : (
          // The weapons with their keys. The weapon that Seven carries is bright.
          <p className="flex gap-[0.7cqw] text-[1cqw]">
            {WEAPONS.map(({ name, key, label }) => (
              <span
                key={name}
                aria-current={name === hud.weapon}
                className={name === hud.weapon ? "text-[#ffd83a]" : "text-[#6f8075]"}
              >
                {key} {label(texts)}
              </span>
            ))}
          </p>
        )}
      </div>
      <LevelStripes level={hud.level} weapon={hud.weapon} />
    </div>
  );
}
