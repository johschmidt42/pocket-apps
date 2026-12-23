import { useEffect } from "react";
import type { CompanionKind } from "../content/gifts.ts";
import { FOLLOW_SECONDS } from "../render/friend-choice.ts";
import { BenchBubble } from "./bench-bubble.tsx";
import { BenchHead } from "./bench-head.tsx";
import { useTexts } from "./texts.ts";

/** The new friend flies to Seven (`render/friend-choice.ts`): the cards are gone, and the mentor is glad. Then Seven has it. */
export function FriendFollows({
  friend,
  onArrival,
}: {
  friend: CompanionKind;
  /** The flight is over. */
  onArrival: (friend: CompanionKind) => void;
}) {
  const texts = useTexts();
  useEffect(() => {
    const timer = setTimeout(() => {
      onArrival(friend);
    }, FOLLOW_SECONDS * 1000);
    return () => {
      clearTimeout(timer);
    };
  }, [friend, onArrival]);
  return (
    <section className="absolute inset-0">
      <BenchHead title={texts.friendComes} hint={texts.itemNames[friend]} line={null} />
      <BenchBubble name={null} text={texts.giftWords.follows} />
    </section>
  );
}
