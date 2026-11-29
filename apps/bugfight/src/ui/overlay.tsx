import type { Language } from "@pocket-apps/core/language";
import type { Fullscreen } from "@pocket-apps/core/use-fullscreen";
import { useEffect, useSyncExternalStore } from "react";
import type { Screen } from "../game/flow.ts";
import type { Game } from "../game/game.ts";
import { DebugPanel } from "./debug-panel.tsx";
import { EndScreen } from "./end-screen.tsx";
import { FullscreenButton } from "./fullscreen-button.tsx";
import { Hud } from "./hud.tsx";
import { LanguageSwitch } from "./language-switch.tsx";
import { SceneChoiceSwitch } from "./scene-choice.tsx";
import { LevelToast } from "./level-toast.tsx";
import { PauseScreen } from "./pause-screen.tsx";
import { Score } from "./score.tsx";
import { FiguresScreen } from "./figures-screen.tsx";
import { TitleScreen } from "./title-screen.tsx";

/** The screens of a game: they show the displays and the score. */
const IN_GAME: readonly Screen[] = ["playing", "paused", "won", "lost"];

/** All that lies on top of the picture: the displays, the screen of the game flow and the debug panel. */
export function Overlay({
  game,
  fullscreen,
  language,
  onLanguageChange,
}: {
  game: Game;
  fullscreen: Fullscreen;
  language: Language;
  onLanguageChange: (language: Language) => void;
}) {
  const info = useSyncExternalStore(game.subscribe, game.info);

  // "#" or F1 opens and closes the debug panel. On a Mac, F1 needs the fn key, thus the second key.
  // The Enter key does the same as the main button of the screen: start, resume or a new game.
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent): void {
      // The Enter key on a button that has the focus presses this button.
      if (event.key === "Enter" && !(event.target instanceof HTMLButtonElement)) {
        const { screen } = game.info();
        if (screen === "title") game.start();
        if (screen === "paused") game.resume();
        if (screen === "won" || screen === "lost") game.again();
        return;
      }
      // The Esc key goes back from the gallery to the title, as the button "Back" does.
      if (event.key === "Escape" && game.info().screen === "figures") {
        game.quit();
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
  }, [game]);

  // The displays of the game show in a game, not on the title and not in the gallery of the figures.
  const inGame = IN_GAME.includes(info.screen);
  return (
    <>
      {inGame && <Hud hud={info.hud} />}
      {inGame && <Score score={info.hud.score} />}
      {/* Only in a running game: a new game sets the level back, and that is no loss. */}
      {(info.screen === "playing" || info.screen === "paused") && (
        <LevelToast level={info.hud.level} weapon={info.hud.weapon} />
      )}
      {info.screen === "title" && (
        <TitleScreen
          enemies={info.enemies}
          onEnemiesChange={game.setEnemies}
          onStart={game.start}
          onFigures={game.openFigures}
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
          onBack={game.quit}
        />
      )}
      {info.screen === "paused" && <PauseScreen onResume={game.resume} onQuit={game.quit} />}
      {(info.screen === "won" || info.screen === "lost") && (
        <EndScreen
          won={info.screen === "won"}
          score={info.hud.score}
          onAgain={game.again}
          onQuit={game.quit}
        />
      )}
      {/* The buttons of the menus. During the game, the browser keeps the mouse pointer: nobody can click them. */}
      {info.screen !== "playing" && (
        <div className="absolute top-[1.5%] right-[1%] flex items-center gap-2">
          {/* The scene is a setting, as the language: it stands here, so that the choice of the enemies has the
              whole width between the figures of the title. It changes only on the title. */}
          {info.screen === "title" && (
            <SceneChoiceSwitch scene={info.scene} onChange={game.setScene} />
          )}
          <LanguageSwitch language={language} onChange={onLanguageChange} />
          <FullscreenButton fullscreen={fullscreen} />
        </div>
      )}
      {info.debug && <DebugPanel game={game} info={info} />}
    </>
  );
}
