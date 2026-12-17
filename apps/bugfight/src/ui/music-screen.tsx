import { Button } from "@pocket-apps/ui/components/button";
import { cn } from "@pocket-apps/ui/lib/utils";
import { Music, Volume2 } from "lucide-react";
import type { ReactNode } from "react";
import { BOSS_MUSIC, MAP_MUSIC, MENU_MUSIC, piecesOf, type MusicPiece } from "../content/music.ts";
import { SCENES } from "../content/scenes.ts";
import { BOSS_CHOICES } from "../content/waves.ts";
import { MENU_ITEM, MENU_LABEL } from "./choice-style.ts";
import { MenuScreen } from "./menu-screen.tsx";
import { useTexts } from "./texts.ts";

/**
 * The music page, after "Music" in the settings (the user's wish, 2026-12-15): each piece of music of the game, in three
 * groups: the menus, the places with their variations, and the bosses. A click plays a piece. The piece that plays is
 * gold.
 */
export function MusicScreen({
  piece,
  onPlay,
  onBack,
}: {
  /** The piece that plays now. */
  piece: MusicPiece;
  onPlay: (piece: MusicPiece) => void;
  onBack: () => void;
}) {
  const texts = useTexts();
  /** The button of one piece: gold while it plays. */
  const pieceButton = (name: MusicPiece, label: string, children: ReactNode, className: string) => {
    const on = name === piece;
    return (
      <Button
        key={name}
        variant="ghost"
        aria-label={label}
        aria-pressed={on}
        data-state={on ? "on" : "off"}
        onClick={() => {
          onPlay(name);
        }}
        className={cn(MENU_ITEM, "gap-[0.5cqw] pointer-coarse:min-h-8", className)}
      >
        {on ? (
          <Volume2 aria-hidden="true" className="size-[1.3cqw] shrink-0" />
        ) : (
          <Music aria-hidden="true" className="size-[1.3cqw] shrink-0" />
        )}
        {children}
      </Button>
    );
  };
  return (
    <MenuScreen title={texts.music} onBack={onBack} wide>
      <section className="flex flex-col gap-[0.5cqw]">
        <h3 className={MENU_LABEL}>{texts.musicGroups.menus}</h3>
        <div className="grid grid-cols-3 gap-[0.7cqw]">
          {MENU_MUSIC.map((name) =>
            pieceButton(
              name,
              texts.musicOther[name],
              <span className="truncate">{texts.musicOther[name]}</span>,
              "justify-start",
            ),
          )}
        </div>
      </section>
      <section className="flex flex-col gap-[0.5cqw]">
        <h3 className={MENU_LABEL}>{texts.musicGroups.maps}</h3>
        <div className="grid grid-cols-3 gap-[0.7cqw]">
          {Object.values(MAP_MUSIC).map((name) =>
            pieceButton(
              name,
              texts.musicOther[name],
              <span className="truncate">{texts.musicOther[name]}</span>,
              "justify-start",
            ),
          )}
        </div>
      </section>
      <section className="flex flex-col gap-[0.5cqw]">
        <h3 className={MENU_LABEL}>{texts.musicGroups.places}</h3>
        <p className="text-[1.05cqw] text-[#e6d2ad]">{texts.musicPlaces}</p>
        <ul className="grid grid-cols-3 gap-[0.7cqw]">
          {SCENES.map((scene) => (
            <li
              key={scene}
              className="flex items-center justify-between gap-[0.5cqw] rounded-[0.6cqw] border-[0.12cqw] border-[#e6d2ad]/25 bg-black/30 px-[0.6cqw] py-[0.3cqw]"
            >
              <span className="truncate text-[1.2cqw] font-bold">{texts.sceneNames[scene]}</span>
              <span className="flex gap-[0.4cqw]">
                {piecesOf(scene).map((name, index) =>
                  pieceButton(
                    name,
                    texts.musicPiece(texts.sceneNames[scene], index + 1),
                    String(index + 1),
                    "px-[0.6cqw]",
                  ),
                )}
              </span>
            </li>
          ))}
        </ul>
      </section>
      <section className="flex flex-col gap-[0.5cqw]">
        <h3 className={MENU_LABEL}>{texts.musicGroups.bosses}</h3>
        <p className="text-[1.05cqw] text-[#e6d2ad]">{texts.musicBosses}</p>
        <div className="grid grid-cols-4 gap-[0.7cqw]">
          {BOSS_CHOICES.map((boss) =>
            pieceButton(
              BOSS_MUSIC[boss],
              texts.bossNames[boss],
              <span className="flex min-w-0 flex-col items-start leading-tight">
                <span className="max-w-full truncate">{texts.bossNames[boss]}</span>
                <span className="max-w-full truncate text-[0.85cqw] opacity-75">
                  {texts.bossTitles[boss]}
                </span>
              </span>,
              "justify-start text-left",
            ),
          )}
        </div>
      </section>
    </MenuScreen>
  );
}
