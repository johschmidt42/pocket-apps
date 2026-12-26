import { cn } from "@pocket-apps/ui/lib/utils";
import type { FrameLimit } from "../content/frame-limits.ts";
import type { GraphicsSettings } from "../content/graphics.ts";
import type { SevenLook } from "../content/seven-looks.ts";
import type { BarrelAim } from "../content/barrel-aims.ts";
import type { SaveStatus } from "@pocket-apps/core/data-file";
import { BossDisplay } from "./boss-display.tsx";
import { WorkshopScreen } from "./workshop-screen.tsx";
import { highestFirePower, isClosed, shownLevel, soldBefore } from "../content/campaign.ts";
import { gearInLevel, gearOf } from "../content/gear.ts";
import { DeviceContext } from "./device.ts";
import { openGiftsIn } from "../content/gifts.ts";
import { openChoiceIn, openForkIn, shopOf } from "../content/workshop.ts";
import { WaveBanner } from "./wave-banner.tsx";
import { SideSign } from "./side-sign.tsx";
import { SaveIndicator } from "./save-indicator.tsx";
import { BoostTimers } from "./boost-timers.tsx";
import { TalismanSigns } from "./talisman-signs.tsx";
import type { Language } from "@pocket-apps/core/language";
import type { Fullscreen } from "@pocket-apps/core/use-fullscreen";
import { useEffect, useState, useSyncExternalStore } from "react";
import type { Screen } from "../game/flow.ts";
import { ALL_FIGHTS } from "../game/self-test.ts";
import type { Game } from "../game/game.ts";
import { DebugPanel } from "./debug-panel.tsx";
import { priceIn, startSpots, type Difficulty } from "../content/difficulties.ts";
import { CatalogScreen } from "./catalog-screen.tsx";
import { MusicScreen } from "./music-screen.tsx";
import { CampaignScreen } from "./campaign-screen.tsx";
import { underOf, WAY_PRICE } from "../content/forks.ts";
import { GiftScreen } from "./gift-screen.tsx";
import { ForkChoiceScreen } from "./fork-choice-screen.tsx";
import { GearScreen } from "./gear-screen.tsx";
import { EndScreen } from "./end-screen.tsx";
import { FullscreenButton } from "./fullscreen-button.tsx";
import { SoundSwitches } from "./sound-switches.tsx";
import { FpsCounter } from "./fps-counter.tsx";
import { BenchmarkScreen } from "./benchmark-screen.tsx";
import { Hud } from "./hud.tsx";
import { FiguresScreen } from "./figures-screen.tsx";
import { LessonHint } from "./lesson-hint.tsx";
import { LevelProgress } from "./level-progress.tsx";
import { LevelToast } from "./level-toast.tsx";
import { LogButton } from "./log-button.tsx";
import { PauseScreen } from "./pause-screen.tsx";
import { Score } from "./score.tsx";
import { SelfTestPanel } from "./self-test-panel.tsx";
import { SettingsScreen, type SaveGame } from "./settings-screen.tsx";
import type { SettingsTab } from "./settings-tabs.ts";
import type { SetupTab } from "./setup-tabs.ts";
import { SetupScreen } from "./setup-screen.tsx";
import { PartsScreen } from "./parts-screen.tsx";
import { SpecialsScreen } from "./specials-screen.tsx";
import { TalismansScreen } from "./talismans-screen.tsx";
import { SoundsScreen } from "./sounds-screen.tsx";
import type { SoundPlayer } from "../audio/player.ts";
import type { SoundSettings } from "../audio/game-sounds.ts";
import { TitleScreen } from "./title-screen.tsx";
import type { BenchmarkSave } from "./use-benchmark-file.ts";
import { useUiSound } from "./ui-sound.ts";
import type { CampaignFlow, SoundVolume } from "../schema.ts";

/** The screens of a game: they show the displays and the score. */
const IN_GAME: readonly Screen[] = ["playing", "paused", "won", "lost"];

/** The keys that turn the music or the sounds off and on: the field of the volume that each one switches. */
const SWITCH_KEYS: Partial<Record<string, "musicOn" | "effectsOn">> = {
  m: "musicOn",
  n: "effectsOn",
};

/** All that lies on top of the picture: the displays, the screen of the game flow and the debug panel. */

export function Overlay({
  game,
  fullscreen,
  language,
  onLanguageChange,
  saveGame,
  save,
  soundPlayer,
  soundSettings,
  benchmarkSave,
  onSoundSettings,
  volume,
  onVolume,
  flow,
  onFlow,
  frameLimit,
  onFrameLimit,
  graphics,
  onGraphics,
  sevenLook,
  onSevenLook,
  barrelAim,
  onBarrelAim,
  difficulty,
  onDifficulty,
}: {
  game: Game;
  fullscreen: Fullscreen;
  language: Language;
  onLanguageChange: (language: Language) => void;
  saveGame: SaveGame;
  /** The state of the save: the sign at the bottom right shows it, and a checkpoint of the journey. */
  save: SaveStatus | null;
  soundPlayer: SoundPlayer;
  /** The chosen candidate of each sound, and the variation: the sound lab changes them. */
  soundSettings: SoundSettings;
  /** How far the file of the last benchmark is: the table shows it. */
  benchmarkSave: BenchmarkSave;
  onSoundSettings: (settings: SoundSettings) => void;
  /** The volume of the music and of the sounds, from the save game, and its change. */
  volume: SoundVolume;
  onVolume: (volume: SoundVolume) => void;
  /** The flow of the campaign, from the save game, and its change. */
  flow: CampaignFlow;
  onFlow: (flow: CampaignFlow) => void;
  /** The limit of the frame rate, from the save game, and its change. */
  frameLimit: FrameLimit;
  onFrameLimit: (limit: FrameLimit) => void;
  /** The settings of the picture, from the save game, and their change. */
  graphics: GraphicsSettings;
  onGraphics: (graphics: GraphicsSettings) => void;
  /** The look of Seven, from the save game, and its change. */
  sevenLook: SevenLook;
  onSevenLook: (look: SevenLook) => void;
  /** The aim of the barrels of the "Kernspucker", from the save game, and its change. */
  barrelAim: BarrelAim;
  onBarrelAim: (aim: BarrelAim) => void;
  /** The difficulty of the campaign, from the save game, and its change. */
  difficulty: Difficulty;
  onDifficulty: (difficulty: Difficulty) => void;
}) {
  const info = useSyncExternalStore(game.subscribe, game.info);
  // The chosen fights of the benchmark stay while the page is open: a second run is one click.
  const [benchmark, setBenchmark] = useState(ALL_FIGHTS);
  // The open tab of the settings: back from the benchmark or the jukebox, the same tab is open.
  const [settingsTab, setSettingsTab] = useState<SettingsTab>("game");
  // The open tab of the setup: back from the screen of the talismans or after a game, the same tab is open.
  const [setupTab, setSetupTab] = useState<SetupTab>("location");

  // "#" or F1 opens and closes the debug panel. On a Mac, F1 needs the fn key, thus the second key.
  // The Enter key does the same as the main button of the screen: the campaign, start, fight, resume, a new game, or
  // after a won level of the campaign the map.
  const play = useUiSound();
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent): void {
      // The Enter key on a button that has the focus presses this button.
      if (event.key === "Enter" && !(event.target instanceof HTMLButtonElement)) {
        // A key that the player holds down does not answer the question before a won level starts again.
        if (event.repeat) return;
        const { screen, mode, replayAsked } = game.info();
        if (screen === "title") {
          play("uiClick");
          game.openCampaign();
        }
        if (screen === "campaign" || screen === "setup") {
          game.start();
          // On the map, the game can ask first (`replayAsked`).
          play(game.info().screen === "playing" ? "uiStart" : "uiClick");
        }
        if (screen === "paused") game.resume();
        if (screen === "won" && mode === "campaign" && !replayAsked) game.toMap();
        else if (screen === "won" || screen === "lost") {
          play("uiStart");
          game.again();
        }
        return;
      }
      // The Esc key goes one step back in the menus, as the button "Back" does. On other screens, "back" does
      // nothing: in the game, the controls take the key for the pause.
      if (event.key === "Escape") {
        const before = game.info().screen;
        game.back();
        if (game.info().screen !== before) play("uiBack");
        return;
      }
      // The key M turns the music off and on, the key N the sounds (the user, 2026-12-21).
      const plain = !event.repeat && !event.ctrlKey && !event.metaKey && !event.altKey;
      const switched = plain ? SWITCH_KEYS[event.key.toLowerCase()] : undefined;
      if (switched !== undefined) {
        onVolume({ ...volume, [switched]: !volume[switched] });
        return;
      }
      if (event.key !== "F1" && event.key !== "#") return;
      event.preventDefault();
      game.toggleDebug();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [game, play, volume, onVolume]);

  // The displays of the game show in a game, not in the menus.
  const inGame = IN_GAME.includes(info.screen) || info.gearLocked;
  /** In a level, the pause and the gear show what Seven has there. */
  const levelGear = gearInLevel(info.level, info.progress);
  /** The gear belongs to the chapter of the level on the map. */
  const gearLevel = shownLevel(info.level);
  /** The workshop that is open, or null. The player takes its gift, or one of the two things of a choice, first. */
  const shop = info.screen === "workshop" && info.level?.kind === "workshop" ? info.level : null;
  const gifts = shop === null ? null : openGiftsIn(shop, info.progress);
  const choice = shop === null || gifts !== null ? null : openChoiceIn(shop, info.progress);
  const fork = shop === null ? null : openForkIn(shop, info.progress);
  // The self-test shows its table in place of the screens. While it plays, the displays of the game are a part of the test.
  if (info.selfTest !== null && info.selfTest.step === null)
    return (
      <SelfTestPanel test={info.selfTest} saved={benchmarkSave} onClose={game.closeSelfTest} />
    );
  return (
    <DeviceContext value={info.device}>
      {info.selfTest !== null && (
        <SelfTestPanel test={info.selfTest} saved={benchmarkSave} onClose={game.closeSelfTest} />
      )}
      {/* Behind the gear, the displays of the game stay, but nobody sees them: else they would come in again after it. */}
      <div className={cn("contents", info.gearLocked && "invisible")}>
        {/* The boss first: its cry makes the field dark, but not the displays over it. */}
        {inGame && info.hud.boss !== null && <BossDisplay boss={info.hud.boss} />}
        {inGame && <Hud hud={info.hud} />}
        {inGame && <BoostTimers boosts={info.hud.boosts} />}
        {inGame && <TalismanSigns signs={info.hud.talismans} />}
        {inGame && <Score score={info.hud.pollen} />}
        {/* The waves are inside a level of the campaign: it shows the way to the goal. */}
        {inGame && info.mode === "free" && <WaveBanner wave={info.hud.wave} />}
        {inGame && info.hud.toRight && <SideSign />}
        {info.screen === "playing" && info.hud.lesson !== null && (
          // A new key pops the new hint in.
          <LessonHint key={info.hud.lesson} hint={info.hud.lesson} device={info.device} />
        )}
        {(info.screen === "playing" || info.screen === "paused" || info.gearLocked) &&
          info.hud.progress !== null && (
            <LevelProgress progress={info.hud.progress} color={info.sevenColor} />
          )}
        {/* Only in a running game: a new game sets the level back, and that is no loss. */}
        {(info.screen === "playing" || info.screen === "paused" || info.gearLocked) && (
          <LevelToast level={info.hud.level} weapon={info.hud.weapon} />
        )}
      </div>
      {info.screen === "title" && (
        <TitleScreen
          onCampaign={game.openCampaign}
          onFreePlay={() => {
            // From the title, the setup opens at its first tab.
            setSetupTab("location");
            game.openSetup();
          }}
          onSettings={() => {
            // From the title, the settings open at their first tab.
            setSettingsTab("game");
            game.openSettings();
          }}
        />
      )}
      {info.screen === "campaign" && (
        <CampaignScreen
          progress={info.progress}
          spots={startSpots(difficulty, info.progress.spots)}
          level={info.level}
          sevenColor={info.sevenColor}
          onLevel={game.chooseLevel}
          onSkipTutorial={game.skipTutorial}
          onGear={game.openGear}
          onStart={game.start}
          replayAsked={info.replayAsked}
          onCancelReplay={game.cancelReplay}
          onBack={game.back}
        />
      )}
      {info.screen === "setup" && (
        <SetupScreen
          tab={setupTab}
          onTab={setSetupTab}
          scene={info.scene}
          special={info.special}
          firePower={info.firePower}
          onFirePower={game.setFirePower}
          upgrades={info.freeUpgrades}
          onUpgrade={game.setFreeUpgrade}
          talismans={info.talismans}
          gear={info.freeGear}
          round={info.round}
          shownWave={info.shownWave}
          onScene={game.setScene}
          onRound={game.setRound}
          onSpecials={game.openSpecials}
          onTalismans={game.openTalismans}
          onParts={game.openParts}
          onStart={game.start}
          onBack={game.back}
          device={info.device}
        />
      )}
      {info.screen === "specials" && (
        <SpecialsScreen
          special={info.special}
          step={info.specialStep}
          onSpecial={game.setSpecial}
          onStep={game.setSpecialStep}
          onBack={game.back}
        />
      )}
      {info.screen === "talismans" && (
        <TalismansScreen worn={info.talismans} onToggle={game.toggleTalisman} onBack={game.back} />
      )}
      {info.screen === "parts" && (
        <PartsScreen
          gear={info.freeGear}
          onWay={game.setFreeWay}
          onStep={game.setFreeStep}
          onBack={game.back}
        />
      )}
      {info.screen === "settings" && (
        <SettingsScreen
          tab={settingsTab}
          onTab={setSettingsTab}
          device={info.device}
          language={language}
          onLanguage={onLanguageChange}
          onFigures={game.openFigures}
          onCatalog={game.openCatalog}
          onMusic={game.openMusic}
          onSounds={game.openSounds}
          onBenchmark={game.openBenchmark}
          onBack={game.back}
          saveGame={saveGame}
          volume={volume}
          onVolume={onVolume}
          flow={flow}
          onFlow={onFlow}
          campaignStarted={info.progress.cleared.length > 0}
          onResetCampaign={game.resetCampaign}
          sevenLook={sevenLook}
          onSevenLook={onSevenLook}
          barrelAim={barrelAim}
          onBarrelAim={onBarrelAim}
          difficulty={difficulty}
          onDifficulty={onDifficulty}
          frameLimit={frameLimit}
          onFrameLimit={onFrameLimit}
          graphics={graphics}
          onGraphics={onGraphics}
        />
      )}
      {info.screen === "benchmark" && (
        <BenchmarkScreen
          chosen={benchmark}
          resolution={graphics.resolution}
          onChoose={setBenchmark}
          onStart={() => {
            game.startSelfTest(benchmark);
          }}
          onBack={game.back}
        />
      )}
      {info.screen === "figures" && (
        <FiguresScreen
          gallery={info.gallery}
          onFigure={game.chooseFigure}
          onMotion={game.chooseMotion}
          onSpeed={game.setGallerySpeed}
          onTurn={game.turnFigure}
          onFront={game.frontView}
          onBack={game.back}
        />
      )}
      {info.screen === "catalog" && (
        <CatalogScreen progress={info.progress} difficulty={difficulty} onBack={game.back} />
      )}
      {info.screen === "music" && (
        <MusicScreen piece={info.piece} onPlay={game.playPiece} onBack={game.back} />
      )}
      {info.screen === "sounds" && (
        <SoundsScreen
          player={soundPlayer}
          settings={soundSettings}
          onSettings={onSoundSettings}
          onBack={game.back}
        />
      )}
      {info.screen === "paused" && (
        <PauseScreen
          onResume={game.resume}
          onSetup={game.openSetup}
          onQuit={game.quit}
          onMap={info.mode === "campaign" ? game.toMap : null}
          onGear={info.mode === "campaign" && gearOf(levelGear).length > 1 ? game.openGear : null}
        />
      )}
      {gifts !== null && (
        <GiftScreen
          gifts={gifts}
          onTake={game.buy}
          onHover={game.hoverWorkbench}
          onFriend={game.pickFriend}
        />
      )}
      {shop !== null && choice !== null && (
        <ForkChoiceScreen
          items={choice}
          greeting={shop.greeting ?? "fork"}
          under={fork === null ? null : underOf(fork, info.progress.forks)}
          later={priceIn(difficulty, WAY_PRICE)}
          onTake={game.buy}
          onHover={game.hoverWorkbench}
        />
      )}
      {shop !== null && gifts === null && choice === null && (
        <WorkshopScreen
          greeting={shop.greeting ?? "promise"}
          shop={shopOf(shop, info.progress)}
          before={soldBefore(shop)}
          highest={highestFirePower(shop)}
          difficulty={difficulty}
          progress={info.progress}
          page={info.benchPage}
          wayTaken={info.wayTaken}
          gamepad={info.device === "gamepad"}
          onPage={game.openBenchPage}
          sevenColor={info.sevenColor}
          onBuy={game.buy}
          onPaint={game.paint}
          onGear={game.openGear}
          onHover={game.hoverWorkbench}
          onDone={game.leaveWorkshop}
        />
      )}
      {info.screen === "gear" && gearLevel !== undefined && (
        <GearScreen
          progress={info.gearLocked ? levelGear : info.progress}
          highest={highestFirePower(gearLevel)}
          onWear={info.gearLocked ? null : game.wear}
          onHover={game.hoverWorkbench}
          onBack={game.back}
        />
      )}
      {(info.screen === "won" || info.screen === "lost") && (
        <EndScreen
          won={info.screen === "won"}
          score={info.hud.score}
          campaign={
            info.mode === "campaign"
              ? {
                  result: info.result,
                  spots: startSpots(difficulty, info.progress.spots),
                  color: info.sevenColor,
                  closed: info.level !== null && isClosed(info.level, info.progress),
                  replayAsked: info.replayAsked,
                  onCancelReplay: game.cancelReplay,
                  onMap: game.toMap,
                }
              : null
          }
          onAgain={game.again}
          onSetup={game.openSetup}
          onQuit={game.quit}
        />
      )}
      {/* The switches of the music and of the sounds, and the button of the full screen. During the game, the browser
          keeps the mouse pointer: nobody can click them. The focus of a gamepad does not go there (`data-no-pad`). */}
      {info.screen !== "playing" && (
        <div data-no-pad="" className="absolute top-[1.5%] right-[1%] flex gap-2">
          <SoundSwitches volume={volume} onVolume={onVolume} />
          <FullscreenButton fullscreen={fullscreen} />
        </div>
      )}
      {/* The log of the play (`?log`): a button copies it, while the player has the mouse pointer. */}
      {info.screen !== "playing" && game.playLog() !== null && (
        <div data-no-pad="" className="absolute top-[1.5%] right-[12%]">
          <LogButton textOf={() => game.playLog() ?? ""} />
        </div>
      )}
      {info.fps && (
        <FpsCounter
          fps={info.stats.picturesPerSecond}
          milliseconds={info.stats.pictureMilliseconds}
          pixelFactor={info.stats.pixelFactor}
          playing={info.screen === "playing"}
        />
      )}
      {info.debug && <DebugPanel game={game} info={info} />}
      {/* Over all: the sign of a save, or of a checkpoint of the journey while the game runs. */}
      <SaveIndicator
        save={save}
        checkpoint={info.screen === "playing" ? info.hud.checkpoint : null}
      />
    </DeviceContext>
  );
}
