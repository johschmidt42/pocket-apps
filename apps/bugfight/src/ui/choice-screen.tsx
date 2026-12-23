import { isOneOf } from "@pocket-apps/core/one-of";
import { ToggleGroup, ToggleGroupItem } from "@pocket-apps/ui/components/toggle-group";
import { cn } from "@pocket-apps/ui/lib/utils";
import { Check } from "lucide-react";
import { useState } from "react";
import type { WorkbenchItem } from "../content/workshop.ts";
import type { SoundName } from "../content/sounds.ts";
import { ACTION_FONT, FIRE_LETTERS } from "./action-font.ts";
import { ActionButton } from "./action-button.tsx";
import { BenchBubble } from "./bench-bubble.tsx";
import { BenchHead } from "./bench-head.tsx";
import { stepValues } from "./step-values.ts";
import { useTexts } from "./texts.ts";
import { useUiSound } from "./ui-sound.ts";
import { PercentText } from "./percent-text.tsx";

/** The card of each thing: over its mat in the picture (`CHOICE_MATS` in `render/bench-places.ts`). */
const CARDS = ["left-[5%]", "left-[38.75%]"];

/**
 * The choice between two things, before the workshop sells anything: the ways of a fork (the user, 2026-12-13: "Es muss dem Nutzer klar werden, dass man sich zwischen 2 Sachen entscheiden muss"), or the two companions of the mentor. Both lie big on the
 * workbench, with "or" between them. A click on one only picks it: its card lights up, the other one goes dark and says
 * what comes of it. The big button takes it, and the workshop opens.
 */
export function ChoiceScreen<Item extends WorkbenchItem>({
  items,
  title,
  hint,
  line,
  words,
  tags,
  take,
  onTake,
  onHover,
  onPick,
}: {
  items: readonly Item[];
  title: string;
  /** The rule of the choice. */
  hint: string;
  /** One more line under the title, or null. */
  line: string | null;
  /** What the figure at the bench says. */
  words: string;
  /** The tag of a thing that the player can still take, and of the one that he did not pick. */
  tags: { free: string; other: string };
  /** The button that takes the picked thing, and its sound. */
  take: { label: string; sound: SoundName };
  /** Seven gets this thing, for free. */
  onTake: (item: Item) => void;
  /** The thing that grows and glows in the picture, or null. */
  onHover: (item: WorkbenchItem | null) => void;
  /** The player picked this thing. He can still take the other one. */
  onPick?: (item: Item) => void;
}) {
  const texts = useTexts();
  const play = useUiSound();
  const [picked, setPicked] = useState<Item | null>(null);
  return (
    <section className="absolute inset-0">
      <BenchHead title={title} hint={hint} line={line} />
      <BenchBubble name={null} text={words} />
      <ToggleGroup
        type="single"
        aria-label={title}
        className="static"
        value={picked ?? ""}
        onValueChange={(next) => {
          // A second click on the same thing gives no value. It stays.
          if (!isOneOf(items, next)) return;
          play("uiChoice");
          setPicked(next);
          onHover(next);
          onPick?.(next);
        }}
      >
        {items.map((item, index) => {
          const other = picked !== null && picked !== item;
          return (
            <ToggleGroupItem
              key={item}
              value={item}
              onPointerEnter={() => {
                onHover(item);
              }}
              onPointerLeave={() => {
                onHover(picked);
              }}
              className={cn(
                "absolute top-[23.33%] flex h-[61.11%] w-[27.5%] flex-col items-center justify-start gap-[0.8cqw] rounded-[1.6cqw] bg-transparent px-[1.8cqw] pt-[17.2cqw] text-center whitespace-normal text-[#fdf6e3] outline-[0.35cqw] outline-transparent transition-all outline-solid hover:bg-white/5 hover:text-[#fdf6e3] hover:outline-[#ffe9a8]/70 focus-visible:outline-[#ffe9a8] data-[state=on]:bg-[#ffd83a]/10 data-[state=on]:outline-[#ffc933]",
                CARDS[index],
                other && "bg-black/55 text-[#fdf6e3]/70 hover:bg-black/30",
              )}
            >
              <span
                className={cn(
                  ACTION_FONT,
                  "-skew-x-6 text-[2.2cqw] leading-none italic [text-shadow:0_0.15cqw_0.4cqw_rgb(0_0_0/0.8)]",
                )}
              >
                {texts.itemNames[item]}
              </span>
              <span className="text-[1.15cqw] leading-snug font-bold">
                <PercentText text={texts.itemTexts[item]} />
              </span>
              {/* The first step is the text above. The later ones cost pollen: he sees where it goes. */}
              <span className="grid grid-cols-[max-content_1fr] items-center gap-x-[0.6cqw] gap-y-[0.3cqw] text-left text-[1cqw] leading-normal font-bold whitespace-nowrap">
                {stepValues(texts, item)
                  ?.slice(1)
                  .map((value, at) => (
                    <span key={value} className="contents">
                      <span className="rounded-[0.4cqw] bg-[#fdf6e3]/20 px-[0.5cqw]">
                        {texts.catalogStep(at + 2)}
                      </span>
                      <span>
                        <PercentText text={value} />
                      </span>
                    </span>
                  ))}
              </span>
              <span
                className={cn(
                  "absolute -bottom-[1.1cqw] rounded-full px-[1.4cqw] py-[0.25cqw] text-[1.4cqw] leading-tight font-bold",
                  other ? "bg-[#a89c88] text-[#3a2f24]" : "bg-[#ffd84a] text-[#2a1405]",
                )}
              >
                {other ? tags.other : tags.free}
              </span>
              {picked === item && (
                <span className="absolute -top-[1.2cqw] -right-[1.2cqw] rounded-full bg-[#2f7d23] p-[0.5cqw] text-white shadow-[0_0.2cqw_0.6cqw_rgb(0_0_0/0.6)]">
                  <Check className="size-[2cqw]" />
                </span>
              )}
            </ToggleGroupItem>
          );
        })}
      </ToggleGroup>
      <p
        aria-hidden="true"
        className="absolute top-[53.9%] left-[35.63%] z-10 flex size-[6.4cqw] -translate-1/2 items-center justify-center rounded-full border-[0.3cqw] border-[#1a0508] bg-[#3a2111] shadow-[0_0.4cqw_1cqw_rgb(0_0_0/0.6)]"
      >
        <span className={cn(ACTION_FONT, FIRE_LETTERS, "text-[2.4cqw]")}>{texts.choiceOr}</span>
      </p>
      {picked !== null && (
        <div className="absolute bottom-[1.2cqw] left-[35.63%] -translate-x-1/2">
          <ActionButton
            main
            sound={take.sound}
            onClick={() => {
              onHover(null);
              onTake(picked);
            }}
          >
            {take.label}
          </ActionButton>
        </div>
      )}
    </section>
  );
}
