import { FRAME_LIMITS, type FrameLimit } from "../content/frame-limits.ts";
import { RESOLUTIONS, type GraphicsSettings } from "../content/graphics.ts";
import { ActionButton } from "./action-button.tsx";
import { MenuChoice } from "./menu-choice.tsx";
import { ON_OFF } from "./on-off.ts";
import { MenuScreen } from "./menu-screen.tsx";
import { useTexts } from "./texts.ts";

/**
 * The settings of the picture, from the settings: the frame rate, the resolution, the glow and the counter of the
 * frames (the user's wish, 2026-12-18: the test options of the address also as settings).
 */
export function GraphicsScreen({
  frameLimit,
  onFrameLimit,
  graphics,
  onGraphics,
  onSelfTest,
  onBack,
}: {
  /** The limit of the frame rate: the rate of the screen, or 60 to save the battery. */
  frameLimit: FrameLimit;
  onFrameLimit: (limit: FrameLimit) => void;
  graphics: GraphicsSettings;
  onGraphics: (graphics: GraphicsSettings) => void;
  /** Starts the self-test: the game plays for about three minutes and measures this device. */
  onSelfTest: () => void;
  onBack: () => void;
}) {
  const texts = useTexts();
  return (
    <MenuScreen title={texts.graphics} onBack={onBack}>
      <MenuChoice
        label={texts.frameLimit}
        choices={FRAME_LIMITS}
        names={texts.frameLimitNames}
        columns={2}
        value={frameLimit}
        onChange={onFrameLimit}
      />
      <div className="flex flex-col gap-[0.35cqw]">
        <MenuChoice
          label={texts.resolution}
          choices={RESOLUTIONS}
          names={texts.resolutionNames}
          columns={3}
          value={graphics.resolution}
          onChange={(resolution) => {
            onGraphics({ ...graphics, resolution });
          }}
        />
        <p className="text-[1.15cqw] text-[#e6d2ad]">{texts.resolutionInfo}</p>
      </div>
      {/* Two short choices side by side, so that the panel stays low. */}
      <div className="grid grid-cols-2 gap-[1.2cqw]">
        <MenuChoice
          label={texts.glow}
          choices={ON_OFF}
          names={texts.onOffNames}
          columns={2}
          value={graphics.glow ? "on" : "off"}
          onChange={(value) => {
            onGraphics({ ...graphics, glow: value === "on" });
          }}
        />
        <MenuChoice
          label={texts.showFps}
          choices={ON_OFF}
          names={texts.onOffNames}
          columns={2}
          value={graphics.showFps ? "on" : "off"}
          onChange={(value) => {
            onGraphics({ ...graphics, showFps: value === "on" });
          }}
        />
      </div>
      <div className="flex items-center gap-[1.2cqw]">
        <ActionButton onClick={onSelfTest}>{texts.selfTest.start}</ActionButton>
        <p className="text-[1.15cqw] text-[#e6d2ad]">{texts.selfTest.startInfo}</p>
      </div>
    </MenuScreen>
  );
}
