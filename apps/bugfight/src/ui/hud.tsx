import { cn } from "@pocket-apps/ui/lib/utils";
import type { WeaponName } from "../content/weapons.ts";
import type { Hud as HudValues } from "../game/game.ts";
import { ACTION_FONT } from "./action-font.ts";
import { ClockGauge } from "./clock-gauge.tsx";
import { DrumGauge } from "./drum-gauge.tsx";
import { HeatGauge } from "./heat-gauge.tsx";
import { LevelStripes } from "./level-stripes.tsx";
import { MouseButton } from "./mouse-button.tsx";
import { PressureGauge } from "./pressure-gauge.tsx";
import { SpecialCharges } from "./special-charges.tsx";
import { SpotsBadge } from "./spots-badge.tsx";
import { useTexts, type Texts } from "./texts.ts";

/** The short name of each weapon in the cockpit. */
function labelOf(weapon: WeaponName, texts: Texts): string {
  switch (weapon) {
    case "lens":
      return texts.weaponLens;
    case "seeds":
      return texts.weaponSeeds;
    case "dandelion":
      return texts.weaponDandelion;
    case "spray":
      return texts.weaponGas;
  }
}

/** The two weapons that Seven carries, in the order of their keys: the primary weapon and the gas. */
function carriedOf(hud: HudValues): WeaponName[] {
  return [hud.primary, "spray"];
}

/** The gauge of the weapon that Seven carries. */
function WeaponGauge({ hud }: { hud: HudValues }) {
  switch (hud.weapon) {
    case "lens":
      return <HeatGauge heat={hud.heat} locked={hud.lensLocked} />;
    case "seeds":
      return <DrumGauge seeds={hud.seeds} locked={hud.drumLocked} />;
    case "dandelion":
      return <ClockGauge seeds={hud.clock} locked={hud.clockLocked} />;
    case "spray":
      return <PressureGauge pressure={hud.pressure} locked={hud.tankLocked} />;
  }
}

/**
 * The cockpit of Seven, at the bottom left of the field. It has four instruments:
 * a small ladybug whose spots are the lives, the gauge of the weapon that he carries
 * (the heat of the lens, the drum with the stones, or the pressure of the gas tank), the charges of the special
 * weapon, and the level of the fire power.
 * The colors are fixed, as the colors of the picture are.
 */
export function Hud({ hud }: { hud: HudValues }) {
  const texts = useTexts();
  return (
    <div
      className={cn(
        ACTION_FONT,
        "absolute bottom-[2%] left-[1.2%] flex items-center gap-[1cqw] rounded-[1cqw] border-t-[0.25cqw] border-[#ff9a1f] bg-[rgb(8_14_10/0.62)] px-[1cqw] py-[0.6cqw] tracking-wider shadow-[0_0_1.6cqw_rgb(255_122_26/0.3)]",
      )}
    >
      <SpotsBadge spots={hud.spots} color={hud.color} />
      <div className="flex flex-col items-center gap-[0.3cqw]">
        <WeaponGauge hud={hud} />
        {/* The weapons with their keys. The weapon that Seven carries is bright. A locked weapon shows only
            in its gauge: it pulses red. The user wants no words for it here. */}
        <p className="flex items-center gap-[0.7cqw] text-[1cqw]">
          {/* The left mouse button fires the weapon that Seven carries. */}
          <MouseButton side="left" />
          <span className="sr-only">{texts.fireKey}</span>
          {/* The two weapons of Seven: the primary weapon on the key 1, the gas on the key 2. */}
          {carriedOf(hud).map((name, index) => (
            <span
              key={name}
              aria-current={name === hud.weapon}
              className={name === hud.weapon ? "text-[#ffd83a]" : "text-[#6f8075]"}
            >
              {index + 1} {labelOf(name, texts)}
            </span>
          ))}
        </p>
      </div>
      <SpecialCharges special={hud.special} charges={hud.charges} emptyPresses={hud.emptyPresses} />
      <LevelStripes level={hud.level} weapon={hud.weapon} />
    </div>
  );
}
