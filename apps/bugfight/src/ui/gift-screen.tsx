import { isOneOf } from "@pocket-apps/core/one-of";
import { cn } from "@pocket-apps/ui/lib/utils";
import { useState } from "react";
import { COMPANIONS, type CompanionKind, type Gift } from "../content/gifts.ts";
import type { WorkbenchItem } from "../content/workshop.ts";
import { ACTION_FONT } from "./action-font.ts";
import { ActionButton } from "./action-button.tsx";
import { BenchBubble } from "./bench-bubble.tsx";
import { BenchHead } from "./bench-head.tsx";
import { ChoiceScreen } from "./choice-screen.tsx";
import type { FriendPick } from "../render/friend-choice.ts";
import { FriendFollows } from "./friend-follows.tsx";
import { useTexts } from "./texts.ts";

/**
 * The gift of the mentor, before the workshop sells anything (`content/gifts.ts`). It lies alone on the workbench, big, on
 * its mat (`GIFT_MAT` in `render/bench-places.ts`), and the old scarab stands in the place of the mechanic. There is nothing
 * to choose: one button takes it. Of the two companions of chapter 3, the player chooses one (`ChoiceScreen`), and it flies to Seven (`FriendFollows`). Then the mechanic
 * comes, and the workshop opens.
 */
export function GiftScreen({
  gifts,
  onTake,
  onHover,
  onFriend,
}: {
  /** One gift, or two to choose from (`openGiftsIn()`). */
  gifts: readonly Gift[];
  /** Seven gets the gift. */
  onTake: (gift: Gift) => void;
  /** The gift that grows and glows in the picture, or null. */
  onHover: (item: WorkbenchItem | null) => void;
  /** The companion that the player picked, or that flies to Seven now: the picture shows it. */
  onFriend: (pick: FriendPick) => void;
}) {
  const texts = useTexts();
  const [follows, setFollows] = useState<CompanionKind | null>(null);
  const [gift, ...others] = gifts;
  if (gift === undefined) return null;
  if (follows !== null) return <FriendFollows friend={follows} onArrival={onTake} />;
  const words = isOneOf(COMPANIONS, gift) ? texts.giftWords.companion : texts.giftWords.holster;
  const friends = COMPANIONS.filter((kind) => gifts.includes(kind));
  if (others.length > 0) {
    return (
      <ChoiceScreen
        items={friends}
        title={texts.friendTitle}
        hint={texts.friendRule}
        line={null}
        words={words}
        tags={{ free: texts.friendFree, other: texts.friendStays }}
        take={{ label: texts.friendTake, sound: "giftTaken" }}
        onTake={(kind) => {
          onFriend({ kind, stage: "follows" });
          setFollows(kind);
        }}
        onHover={onHover}
        onPick={(kind) => {
          onFriend({ kind, stage: "picked" });
        }}
      />
    );
  }
  return (
    <section className="absolute inset-0">
      <BenchHead title={texts.giftTitle} hint={texts.giftHint} line={null} />
      <BenchBubble name={null} text={words} />
      <div className="absolute top-[23.33%] left-[15.63%] flex h-[61.11%] w-[40%] flex-col items-center justify-end gap-[0.8cqw] px-[3cqw] pb-[3.6cqw] text-center text-[#fdf6e3]">
        <h3
          className={cn(
            ACTION_FONT,
            "-skew-x-6 text-[2.4cqw] leading-none italic [text-shadow:0_0.15cqw_0.4cqw_rgb(0_0_0/0.8)]",
          )}
        >
          {texts.itemNames[gift]}
        </h3>
        <p className="text-[1.3cqw] leading-snug font-bold">{texts.itemTexts[gift]}</p>
      </div>
      <div className="absolute bottom-[1.2cqw] left-[35.63%] -translate-x-1/2">
        <ActionButton
          main
          sound="giftTaken"
          onClick={() => {
            onTake(gift);
          }}
        >
          {texts.giftTake}
        </ActionButton>
      </div>
    </section>
  );
}
