import { Button } from "@pocket-apps/ui/components/button";
import { ToggleGroup, ToggleGroupItem } from "@pocket-apps/ui/components/toggle-group";
import { cn } from "@pocket-apps/ui/lib/utils";
import { useId, useRef } from "react";
import { GALLERY_SPEEDS, figureOf, type Gallery, type GallerySpeed } from "../game/gallery.ts";
import { FIGURES } from "../models/figures.ts";
import { ACTION_FONT } from "./action-font.ts";
import { ActionButton } from "./action-button.tsx";
import { CHOICE_ITEM } from "./choice-style.ts";
import { useTexts } from "./texts.ts";

/** The style of a small label over a group of buttons in the panel. */
const LABEL = cn(ACTION_FONT, "text-[1cqw] tracking-[0.3em] text-[#b9c4b0]");
/** The style of a button in the panel. */
const ITEM = cn(
  CHOICE_ITEM,
  "rounded-[0.6cqw] border-[0.12cqw] px-[0.8cqw] py-[0.35cqw] text-[1.25cqw]",
);

/**
 * The gallery of the figures: one figure of the game, big, in 3D, with its motions. The picture shows the figure at
 * the left. The panel at the right holds the choice of the figure, its name and what it does, its motions, the
 * speed, the front view and the way back to the title. A drag with the mouse on the free area turns the figure.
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
        className="absolute top-[7%] right-[2%] bottom-[5%] flex w-[32cqw] flex-col gap-[1.1cqw] overflow-y-auto rounded-[1.2cqw] border-[0.15cqw] border-[#ff9a1f] bg-[rgb(8_14_10/0.8)] p-[1.6cqw] text-[#f4f7ee]"
      >
        <h2 id={figuresLabel} className={LABEL}>
          {texts.figures}
        </h2>
        <ToggleGroup
          type="single"
          aria-labelledby={figuresLabel}
          className="grid grid-cols-2 gap-[0.5cqw]"
          value={figure.name}
          onValueChange={(name) => {
            // A click on the figure that is already on gives no value. The figure stays.
            if (name !== "") onFigure(name);
          }}
        >
          {FIGURES.map((one) => (
            <ToggleGroupItem key={one.name} value={one.name} className={cn(ITEM, "justify-start")}>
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

        <div className="flex flex-col gap-[0.5cqw]">
          <p id={motionLabel} className={LABEL}>
            {texts.figureMotion}
          </p>
          <ToggleGroup
            type="single"
            aria-labelledby={motionLabel}
            className="flex flex-wrap justify-start gap-[0.5cqw]"
            value={gallery.motion}
            onValueChange={(name) => {
              if (name !== "") onMotion(name);
            }}
          >
            {figure.motions.map((motion) => (
              <ToggleGroupItem key={motion.name} value={motion.name} className={ITEM}>
                {texts.motionNames[motion.name] ?? motion.name}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>

        <div className="flex flex-col gap-[0.5cqw]">
          <p id={speedLabel} className={LABEL}>
            {texts.figureSpeed}
          </p>
          <ToggleGroup
            type="single"
            aria-labelledby={speedLabel}
            className="flex justify-start gap-[0.5cqw]"
            value={speedNames[GALLERY_SPEEDS.indexOf(gallery.speed)] ?? ""}
            onValueChange={(name) => {
              const speed = GALLERY_SPEEDS[speedNames.indexOf(name)];
              if (speed !== undefined) onSpeed(speed);
            }}
          >
            {speedNames.map((name) => (
              <ToggleGroupItem key={name} value={name} className={ITEM}>
                {name}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>

        <div className="flex flex-wrap items-center gap-[1cqw]">
          <Button variant="ghost" onClick={onFront} className={cn(ITEM, "h-auto")}>
            {texts.frontView}
          </Button>
          <p className="text-[1.05cqw] text-[#b9c4b0]">{texts.dragHint}</p>
        </div>
      </section>
      <div className="absolute top-[3%] left-[2%]">
        <ActionButton onClick={onBack}>← {texts.back}</ActionButton>
      </div>
    </>
  );
}
