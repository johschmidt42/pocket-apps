import { cn } from "@pocket-apps/ui/lib/utils";
import { PLAYER } from "../content/tuning.ts";
import type { Hud as HudValues, HudGauge } from "../game/game.ts";
import { DARK_WOOD } from "./wood-style.ts";
import { SpecialCharges } from "./special-charges.tsx";
import { useTexts } from "./texts.ts";

/**
 * The gauge of the weapon that Seven carries, only for a screen reader. The eye sees it on Seven himself: the stones
 * in the drum, the seeds of the dandelion clock, the glow of the hot lens and the gas in the tank.
 */
function GaugeText({ gauge }: { gauge: HudGauge }) {
  const texts = useTexts();
  switch (gauge.kind) {
    case "heat":
    case "tank":
      return (
        <span
          role="progressbar"
          aria-label={gauge.kind === "heat" ? texts.lensHeat : texts.tankPressure}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={gauge.percent}
        />
      );
    case "magazine":
      return (
        <span>
          {gauge.weapon === "seeds"
            ? texts.seedsLeft(gauge.rounds, gauge.full)
            : texts.clockSeeds(gauge.rounds, gauge.full)}
        </span>
      );
  }
}

/**
 * The cockpit of Seven, at the bottom left of the field: only the charges of the special weapon, on a small board.
 * All else shows on Seven himself, where the eyes of the player are (the user's wish): the spots on his back are his
 * lives, and his weapon shows its gauge. A screen reader reads the lives and the gauge from hidden text.
 */
export function Hud({ hud }: { hud: HudValues }) {
  const texts = useTexts();
  return (
    <>
      <p className="sr-only">
        <span>{texts.lives(hud.spots, PLAYER.spots)}</span> <GaugeText gauge={hud.gauge} />
      </p>
      {!hud.onlyPrimary && (
        <div
          className={cn(
            DARK_WOOD,
            "absolute bottom-[2%] left-[1.2%] rounded-[0.8cqw] border-[0.2cqw] px-[1.2cqw] py-[0.5cqw]",
          )}
        >
          <SpecialCharges
            special={hud.special}
            charges={hud.charges}
            full={hud.fullCharges}
            spare={hud.spareSpecials}
            emptyPresses={hud.emptyPresses}
          />
        </div>
      )}
    </>
  );
}
