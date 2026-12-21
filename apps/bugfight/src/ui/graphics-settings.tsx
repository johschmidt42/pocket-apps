import { FRAME_LIMITS, type FrameLimit } from "../content/frame-limits.ts";
import { RESOLUTIONS, type GraphicsSettings } from "../content/graphics.ts";
import { ActionButton } from "./action-button.tsx";
import { SETTING_INFO } from "./choice-style.ts";
import { MenuChoice } from "./menu-choice.tsx";
import { ON_OFF } from "./on-off.ts";
import { useTexts } from "./texts.ts";

/**
 * The tab of the picture in the settings: the frame rate, the resolution, the glow and the counter of the frames (the
 * user's wish, 2026-12-18: the test options of the address also as settings), and the way to the benchmark.
 */
export function GraphicsSettings({
  frameLimit,
  onFrameLimit,
  graphics,
  onGraphics,
  onBenchmark,
}: {
  /** The limit of the frame rate: the rate of the screen, or 60 to save the battery. */
  frameLimit: FrameLimit;
  onFrameLimit: (limit: FrameLimit) => void;
  graphics: GraphicsSettings;
  onGraphics: (graphics: GraphicsSettings) => void;
  /** Opens the benchmark: the game plays by itself and measures this device. */
  onBenchmark: () => void;
}) {
  const texts = useTexts();
  return (
    <>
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
        <p className={SETTING_INFO}>{texts.resolutionInfo}</p>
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
        <ActionButton onClick={onBenchmark}>{texts.selfTest.title}</ActionButton>
        <p className={SETTING_INFO}>{texts.selfTest.info}</p>
      </div>
    </>
  );
}
