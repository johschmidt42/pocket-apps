import { cn } from "@pocket-apps/ui/lib/utils";
import type { WeaponName } from "../content/weapons.ts";
import type { Hud as HudValues, HudGauge } from "../game/game.ts";
import { ACTION_FONT } from "./action-font.ts";
import { DARK_WOOD, NAILS } from "./wood-style.ts";
import { HeatGauge } from "./heat-gauge.tsx";
import { LevelStripes } from "./level-stripes.tsx";
import { MouseButton } from "./mouse-button.tsx";
import { PressureGauge } from "./pressure-gauge.tsx";
import { SpecialCharges } from "./special-charges.tsx";
import { SpotsBadge } from "./spots-badge.tsx";
import { useTexts } from "./texts.ts";
import { WEAPON_UI } from "./weapon-ui.ts";

/**
 * The weapons that Seven carries, in the order of their keys: the primary weapon and the gas. With only the primary
 * weapon, the gas is not there.
 */
function carriedOf(hud: HudValues): WeaponName[] {
  return hud.onlyPrimary ? [hud.primary] : [hud.primary, "spray"];
}

/**
 * The gauge of the weapon that Seven carries: one look for each kind of gauge. A magazine also has a look for each
 * weapon (`magazineLook` in `weapon-ui.ts`): the drum of a revolver, or the dandelion clock.
 */
function WeaponGauge({ gauge }: { gauge: HudGauge }) {
  switch (gauge.kind) {
    case "heat":
      return <HeatGauge heat={gauge.percent} locked={gauge.locked} />;
    case "magazine": {
      const Look = WEAPON_UI[gauge.weapon].magazineLook;
      return <Look rounds={gauge.rounds} full={gauge.full} locked={gauge.locked} />;
    }
    case "tank":
      return <PressureGauge pressure={gauge.percent} locked={gauge.locked} />;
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
        DARK_WOOD,
        NAILS,
        "absolute bottom-[2%] left-[1.2%] flex items-center gap-[1cqw] rounded-[1cqw] border-[0.2cqw] px-[1cqw] py-[0.6cqw] tracking-wider",
      )}
    >
      <SpotsBadge spots={hud.spots} color={hud.color} />
      <div className="flex flex-col items-center gap-[0.3cqw]">
        <WeaponGauge gauge={hud.gauge} />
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
              {index + 1} {texts.weaponLabels[name]}
            </span>
          ))}
        </p>
      </div>
      {!hud.onlyPrimary && (
        <SpecialCharges
          special={hud.special}
          charges={hud.charges}
          emptyPresses={hud.emptyPresses}
        />
      )}
      <LevelStripes level={hud.level} weapon={hud.weapon} />
    </div>
  );
}
