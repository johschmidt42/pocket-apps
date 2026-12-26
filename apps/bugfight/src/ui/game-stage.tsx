import { readSavedLanguage, saveLanguage, type Language } from "@pocket-apps/core/language";
import { useFullscreen } from "@pocket-apps/core/use-fullscreen";
import { Alert, AlertDescription, AlertTitle } from "@pocket-apps/ui/components/alert";
import { cn } from "@pocket-apps/ui/lib/utils";
import { useEffect, useRef, useState } from "react";
import { createGame, readOptions, savesWith, type Game } from "../game/game.ts";
import { recordsAfter, sameSetup, setupOf } from "../game/saved.ts";
import { useDataFile, type BugfightData } from "../schema.ts";
import type { ViewFactory } from "../render/view.ts";
import { withoutEffects, type SoundPlayer } from "../audio/player.ts";
import {
  createGameSounds,
  playChosen,
  DEFAULT_SOUND_SETTINGS,
  type SoundSettings,
} from "../audio/game-sounds.ts";
import type { SoundName } from "../content/sounds.ts";
import { UiSoundContext } from "./ui-sound.ts";
import { useBenchmarkFile } from "./use-benchmark-file.ts";
import { Overlay } from "./overlay.tsx";
import { useGamepadMenu } from "./gamepad-menu.ts";
import { DEFAULT_LANGUAGE, TEXTS, TextsContext } from "./texts.ts";

/** The settings in the save game that the settings screen changes. */
type SettingKey =
  "sound" | "flow" | "frameLimit" | "sevenLook" | "graphics" | "barrelAim" | "difficulty";

/**
 * A setting of the save game and its change: with a data folder, in the save game; without one, only in this tab
 * (`update` saves nothing then).
 */
function useSetting<Key extends SettingKey>(
  key: Key,
): [BugfightData[Key], (next: BugfightData[Key]) => void] {
  const { data, update, hasFolder } = useDataFile();
  const [inTab, setInTab] = useState<BugfightData[Key] | null>(null);
  const value = hasFolder ? data[key] : (inTab ?? data[key]);
  const change = (next: BugfightData[Key]) => {
    if (hasFolder) update((current) => ({ ...current, [key]: next }));
    else setInTab(next);
  };
  return [value, change];
}

/**
 * The game: the picture of the field, and the screens and displays on top of it.
 * The field keeps its shape (16:9) and is as large as its area allows.
 * The game speaks English or German. The header of the page around it stays German, as in all apps.
 */
export function GameStage({
  viewFactory,
  soundPlayer,
}: {
  viewFactory: ViewFactory;
  soundPlayer: SoundPlayer;
}) {
  const [supported] = useState(() => viewFactory.supported());
  const container = useRef<HTMLDivElement>(null);
  /** The field with the picture and the menus over it: a gamepad chooses among the buttons in it. */
  const field = useRef<HTMLDivElement>(null);
  const [game, setGame] = useState<Game | null>(null);
  useGamepadMenu(game, field);
  const fullscreen = useFullscreen();
  const [language, setLanguage] = useState(() => readSavedLanguage(DEFAULT_LANGUAGE));
  const { data, update, hasFolder, files, chooseFolder, save } = useDataFile();
  const [savesHere] = useState(() => savesWith(window.location.search));
  // The game reads the saved setup once, when it starts. Later, the latest data is in the ref: the game changes it.
  // This effect comes before the effect that starts the game: React runs them in this order.
  const latest = useRef(data);
  useEffect(() => {
    latest.current = data;
  }, [data]);
  // With `?hide_ui=true`, the field shows only the location: no screens, menus and cockpit on top.
  const [hideUi] = useState(() => readOptions(window.location.search).hideUi === true);
  const texts = TEXTS[language];
  // The choice of the sounds lives only in this tab: it is a tool to choose the sounds, not a setting of the player.
  // The game reads the latest choice from the ref in each picture.
  const [soundSettings, setSoundSettings] = useState(DEFAULT_SOUND_SETTINGS);
  const latestSounds = useRef<SoundSettings>(soundSettings);
  useEffect(() => {
    latestSounds.current = soundSettings;
  }, [soundSettings]);
  // The menus play their sounds with this function. It must stay the same function: the jar and the goal play their
  // sound in an effect, and a new function would run the effect again and play the sound again.
  const latestPlayer = useRef(soundPlayer);
  useEffect(() => {
    latestPlayer.current = soundPlayer;
  }, [soundPlayer]);
  // The settings of the save game: the volume, the flow of the campaign, the limit of the frame rate, the look of
  // Seven, the graphics, the aim of the barrels and the difficulty.
  const [volume, changeVolume] = useSetting("sound");
  const [flow, changeFlow] = useSetting("flow");
  const [frameLimit, changeFrameLimit] = useSetting("frameLimit");
  const [sevenLook, changeSevenLook] = useSetting("sevenLook");
  const [graphics, changeGraphics] = useSetting("graphics");
  const [barrelAim, changeBarrelAim] = useSetting("barrelAim");
  const [difficulty, changeDifficulty] = useSetting("difficulty");
  // The flow, the limit, the look, the graphics, the aim and the difficulty go to the game: the game is an external system.
  useEffect(() => {
    game?.setFlow(flow);
  }, [game, flow]);
  useEffect(() => {
    game?.setFrameLimit(frameLimit);
  }, [game, frameLimit]);
  useEffect(() => {
    game?.setSevenLook(sevenLook);
  }, [game, sevenLook]);
  useEffect(() => {
    game?.setGraphics(graphics);
  }, [game, graphics]);
  useEffect(() => {
    game?.setBarrelAim(barrelAim);
  }, [game, barrelAim]);
  useEffect(() => {
    game?.setDifficulty(difficulty);
  }, [game, difficulty]);
  const benchmarkSave = useBenchmarkFile(game, files);
  // The volume goes to the player: the player is an external system.
  useEffect(() => {
    soundPlayer.setVolume(volume);
  }, [soundPlayer, volume]);
  const [playUi] = useState(() => (name: SoundName) => {
    playChosen(latestPlayer.current, latestSounds.current, name);
  });

  function changeLanguage(next: Language): void {
    setLanguage(next);
    saveLanguage(next);
  }

  // The game is an external system: it runs in requestAnimationFrame and draws with WebGL.
  useEffect(() => {
    if (container.current === null) return;
    const options = readOptions(window.location.search);
    const created = createGame(
      container.current,
      options,
      viewFactory.create,
      latest.current.setup,
      latest.current.campaign,
      createGameSounds(
        options.effects === false ? withoutEffects(soundPlayer) : soundPlayer,
        () => latestSounds.current,
        () => performance.now() / 1000,
      ),
    );
    setGame(created);
    return () => {
      created.dispose();
      setGame(null);
    };
  }, [viewFactory, soundPlayer]);

  // The data file keeps the choices of the setup, the records and the progress of the campaign (an external system).
  // Only with a folder, and only a real change goes to the store: the game tells its listeners of each picture. `sent`
  // is the setup that the store has or will have: the next pictures do not send it again before the data comes back.
  // The game makes a new progress object only when the player wins a level of the campaign. The records come from the
  // data of the store itself, in the updater.
  // A page with options in its address saves nothing (only `?log` does, see `savesWith()`): the options are for tests and the developer, and `?scene=` or
  // a game of the bot must not change the save game.
  useEffect(() => {
    if (game === null || !hasFolder || !savesHere) return;
    let screen = game.info().screen;
    let sent = latest.current.setup;
    let progress = game.info().progress;
    return game.subscribe(() => {
      const info = game.info();
      // The self-test plays its own setup: it is not the setup of the player.
      if (info.selfTest !== null) return;
      const from = screen;
      screen = info.screen;
      const setup = setupOf(info);
      const ended = from !== screen && (screen === "won" || screen === "lost");
      if (sameSetup(sent, setup) && !ended && info.progress === progress) return;
      sent = setup;
      progress = info.progress;
      update((current) => ({
        ...current,
        setup,
        // The records are for the free play: the campaign has its progress.
        records:
          info.mode === "free"
            ? recordsAfter(current.records, from, screen, info.hud.score)
            : current.records,
        campaign: info.progress,
      }));
    });
  }, [game, update, hasFolder, savesHere]);

  if (!supported) {
    return (
      <main lang={language} className="mx-auto max-w-xl p-4">
        <Alert>
          <AlertTitle>{texts.noWebGlTitle}</AlertTitle>
          <AlertDescription>{texts.noWebGlText}</AlertDescription>
        </Alert>
      </main>
    );
  }

  return (
    <main
      // The page is German. The game has the language that the player picked.
      lang={language}
      className={cn(
        // The area is a size container: the field measures itself against its width and height.
        "[container-type:size] grid min-h-0 flex-1 place-items-center bg-[#070b08]",
        // While the player uses the gamepad, the pointer of the mouse hides, also over the bars beside the field
        // (`gamepad-menu.ts` marks the field).
        "has-data-pad:cursor-none has-data-pad:**:cursor-none",
        // The whole page is in full screen, and the game covers it.
        fullscreen.active && "fixed inset-0 z-40",
      )}
    >
      {/* The field is a size container too: the texts on it use its width as their unit. */}
      <div
        ref={field}
        className="[container-type:size] relative aspect-video w-[min(100cqw,calc(100cqh*16/9))] overflow-hidden text-[#f4f7ee] select-none"
      >
        <div
          ref={container}
          className="size-full data-[screen=playing]:cursor-none [&_canvas]:block"
        />
        {game !== null && !hideUi && (
          <TextsContext value={texts}>
            <UiSoundContext value={playUi}>
              <Overlay
                game={game}
                fullscreen={fullscreen}
                language={language}
                onLanguageChange={changeLanguage}
                saveGame={{ saved: hasFolder, records: data.records, onChoose: chooseFolder }}
                save={save}
                soundPlayer={soundPlayer}
                soundSettings={soundSettings}
                benchmarkSave={benchmarkSave}
                onSoundSettings={setSoundSettings}
                volume={volume}
                onVolume={changeVolume}
                flow={flow}
                onFlow={changeFlow}
                frameLimit={frameLimit}
                onFrameLimit={changeFrameLimit}
                graphics={graphics}
                onGraphics={changeGraphics}
                sevenLook={sevenLook}
                onSevenLook={changeSevenLook}
                barrelAim={barrelAim}
                onBarrelAim={changeBarrelAim}
                difficulty={difficulty}
                onDifficulty={changeDifficulty}
              />
            </UiSoundContext>
          </TextsContext>
        )}
      </div>
    </main>
  );
}
