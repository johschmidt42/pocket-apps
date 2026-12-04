import { Button } from "@pocket-apps/ui/components/button";
import { ToggleGroup, ToggleGroupItem } from "@pocket-apps/ui/components/toggle-group";
import { cn } from "@pocket-apps/ui/lib/utils";
import { useId, useRef } from "react";
import { GALLERY_SPEEDS, figureOf, type Gallery, type GallerySpeed } from "../game/gallery.ts";
import { FIGURES } from "../models/figures.ts";
import { ACTION_FONT } from "./action-font.ts";
import { BackButton } from "./back-button.tsx";
import { MENU_ITEM, MENU_LABEL, MENU_PANEL, MENU_SCROLL } from "./choice-style.ts";
import { useTexts } from "./texts.ts";
import { useUiSound } from "./ui-sound.ts";

/**
 * The gallery of the figures: one figure of the game, big, in 3D, with its motions. The picture shows the figure at
 * the left. The panel at the right holds the choice of the figure, its name and what it does, its motions, the
 * speed, the front view and the way back to the settings. A drag with the mouse on the free area turns the figure.
 */
export function FiguresScreen({
  gallery,
  onFigure,
  onMotion,
  onSpeed,
  onTurn,
  onFront,
  onBack,
}: {
  gallery: Gallery;
  onFigure: (name: string) => void;
  onMotion: (name: string) => void;
  onSpeed: (speed: GallerySpeed) => void;
  onTurn: (dx: number, dy: number) => void;
  onFront: () => void;
  onBack: () => void;
}) {
  const play = useUiSound();
  const texts = useTexts();
  const figure = figureOf(gallery);
  const figuresLabel = useId();
  const motionLabel = useId();
  const speedLabel = useId();
  /** The last place of the pointer while the player drags. `null` when the player does not drag. */
  const dragFrom = useRef<{ x: number; y: number } | null>(null);
  const speedNames = GALLERY_SPEEDS.map((speed) => `${String(speed)}×`);

  return (
    <>
      {/* The free area over the figure: a drag with the mouse turns it. It is only for the look, so it has no keys. */}
      <div
        aria-hidden="true"
        data-testid="figure-turn"
        className="absolute inset-y-0 right-[35cqw] left-0 cursor-grab touch-none active:cursor-grabbing"
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          dragFrom.current = { x: event.clientX, y: event.clientY };
        }}
        onPointerMove={(event) => {
          const from = dragFrom.current;
          if (from === null) return;
          onTurn(event.clientX - from.x, event.clientY - from.y);
          dragFrom.current = { x: event.clientX, y: event.clientY };
        }}
        onPointerUp={() => {
          dragFrom.current = null;
        }}
      />
      <section
        aria-labelledby={figuresLabel}
        className={cn(MENU_PANEL, "absolute top-[7%] right-[2%] bottom-[5%] w-[32cqw]")}
      >
        <div className={MENU_SCROLL}>
          <h2 id={figuresLabel} className={MENU_LABEL}>
            {texts.figures}
          </h2>
          <ToggleGroup
            type="single"
            aria-labelledby={figuresLabel}
            className="grid grid-cols-2 gap-[0.5cqw]"
            value={figure.name}
            onValueChange={(name) => {
              // A click on the figure that is already on gives no value. The figure stays.
              if (name === "") return;
              play("uiChoice");
              onFigure(name);
            }}
          >
            {FIGURES.map((one) => (
              <ToggleGroupItem
                key={one.name}
                value={one.name}
                className={cn(MENU_ITEM, "justify-start")}
              >
                {texts.figureNames[one.name] ?? one.name}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>

          <div className="flex flex-col gap-[0.4cqw]">
            <p
              className={cn(
                ACTION_FONT,
                "-skew-x-6 text-[2.4cqw] leading-none text-[#ffd83a] italic",
              )}
            >
              {texts.figureNames[figure.name] ?? figure.name}
            </p>
            <p className="text-[1.15cqw] leading-snug">{texts.figureInfos[figure.name] ?? ""}</p>
          </div>

          <div className="flex flex-col gap-[0.35cqw]">
            <p id={motionLabel} className={MENU_LABEL}>
              {texts.figureMotion}
            </p>
            <ToggleGroup
              type="single"
              aria-labelledby={motionLabel}
              className="flex flex-wrap justify-start gap-[0.5cqw]"
              value={gallery.motion}
              onValueChange={(name) => {
                if (name === "") return;
                play("uiChoice");
                onMotion(name);
              }}
            >
              {figure.motions.map((motion) => (
                <ToggleGroupItem key={motion.name} value={motion.name} className={MENU_ITEM}>
                  {texts.motionNames[motion.name] ?? motion.name}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </div>

          <div className="flex flex-col gap-[0.35cqw]">
            <p id={speedLabel} className={MENU_LABEL}>
              {texts.figureSpeed}
            </p>
            <ToggleGroup
              type="single"
              aria-labelledby={speedLabel}
              className="flex justify-start gap-[0.5cqw]"
              value={speedNames[GALLERY_SPEEDS.indexOf(gallery.speed)] ?? ""}
              onValueChange={(name) => {
                const speed = GALLERY_SPEEDS[speedNames.indexOf(name)];
                if (speed === undefined) return;
                play("uiChoice");
                onSpeed(speed);
              }}
            >
              {speedNames.map((name) => (
                <ToggleGroupItem key={name} value={name} className={MENU_ITEM}>
                  {name}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </div>

          <div className="flex flex-wrap items-center gap-[1cqw]">
            <Button
              variant="ghost"
              onClick={() => {
                play("uiClick");
                onFront();
              }}
              className={cn(MENU_ITEM, "h-auto")}
            >
              {texts.frontView}
            </Button>
            <p className="text-[1.05cqw] text-[#e6d2ad]">{texts.dragHint}</p>
          </div>
        </div>
      </section>
      <BackButton onBack={onBack} />
    </>
  );
}
