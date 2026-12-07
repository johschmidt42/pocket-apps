import { isOneOf } from "@pocket-apps/core/one-of";
import { useEffect, useRef, useState } from "react";
import { bubblePlace, type BubblePlace } from "./bubble-place.ts";
import { RESOLVED_SIDES } from "./layout.ts";

/** The attribute that marks a card. Its value is the ID of the entry of the card. */
export const CARD_ATTRIBUTE = "data-entry-id";
/** The attribute of a card with its outer side: `left` or `right`. */
export const OUTWARD_ATTRIBUTE = "data-outward";
/** The attribute of a branch (and of the ring of a point). Its value is the ID of the entry. */
export const BRANCH_ATTRIBUTE = "data-branch-of";
/**
 * The attribute of a button in a card with its own action, for example the eye button. A tap on
 * it does not make the card active.
 */
export const ACTION_ATTRIBUTE = "data-card-action";
/** The attribute that marks a tooltip that lets the mouse through: a description bubble or a hint. */
export const BUBBLE_ATTRIBUTE = "data-leaf-bubble";

export type ActiveCard = {
  /** The ID of the entry whose card is under the mouse or has the keyboard focus. */
  id: string | null;
  /** `true` after Escape or a click on the card: the bubble stays closed for this card. */
  dismissed: boolean;
  /**
   * Where the bubble of each card goes, and how wide it is. The app computes it when the card
   * becomes active. A card keeps its place after it is no longer active: its bubble fades out at
   * the same place. A place for all cards would move a fading bubble to the place of the new card.
   */
  places: ReadonlyMap<string, BubblePlace>;
};

/** The place of a bubble before its card was active. */
export const DEFAULT_PLACE: BubblePlace = { side: "top", width: 320 };

const START: ActiveCard = { id: null, dismissed: false, places: new Map() };

/** No active card. The places stay. */
function none(current: ActiveCard): ActiveCard {
  return current.id === null && !current.dismissed
    ? current
    : { ...current, id: null, dismissed: false };
}

/**
 * `true` for a description bubble and for the box that Radix puts around it. The bubble lets the
 * mouse through, but the box of Radix does not. Thus the mouse can be on the box.
 */
function isBubble(element: Element): boolean {
  return (
    element.closest(`[${BUBBLE_ATTRIBUTE}]`) !== null ||
    element.querySelector(`:scope > [${BUBBLE_ATTRIBUTE}]`) !== null
  );
}

/** The card of an element: the card around it, or the card of the branch around it. */
function cardOf(element: Element | undefined): Element | null {
  const card = element?.closest(`[${CARD_ATTRIBUTE}]`);
  if (card) return card;
  const id = element?.closest(`[${BRANCH_ATTRIBUTE}]`)?.getAttribute(BRANCH_ATTRIBUTE);
  if (id === undefined || id === null) return null;
  const cards = [...document.querySelectorAll(`[${CARD_ATTRIBUTE}]`)];
  return cards.find((each) => each.getAttribute(CARD_ATTRIBUTE) === id) ?? null;
}

/**
 * The card under the mouse. On a branch, it is the card of the branch. If the mouse is on a
 * description bubble, it is the card below the bubble.
 */
export function cardAt(target: EventTarget | null, x: number, y: number): Element | null {
  if (!(target instanceof Element)) return null;
  if (!isBubble(target)) return cardOf(target);
  return cardOf(document.elementsFromPoint(x, y).find((element) => !isBubble(element)));
}

/**
 * Makes the card active, or no card if `card` is `null`. Keeps the current state if the card did
 * not change. Thus a mouse move in a card costs nothing.
 */
function moveTo(card: Element | null) {
  return (current: ActiveCard): ActiveCard => {
    const id = card?.getAttribute(CARD_ATTRIBUTE) ?? null;
    if (id === current.id) return current;
    const outward = card?.getAttribute(OUTWARD_ATTRIBUTE) ?? "";
    if (!card || id === null || !isOneOf(RESOLVED_SIDES, outward)) return none(current);
    const place = bubblePlace(card.getBoundingClientRect(), window.innerWidth, outward);
    return { id, dismissed: false, places: new Map(current.places).set(id, place) };
  };
}

/**
 * The last tap with a finger: the card under the finger (or `null`), and whether this card was
 * already active before the tap.
 */
type Tap = { id: string | null; wasActive: boolean };

/**
 * The active card of the timeline: the card under the mouse (also on its branch), the card that
 * the user tapped last, or the card with the keyboard focus.
 * The hook listens to each mouse move in the document and asks which card is under the mouse. It
 * does not use the enter and leave events of each card: when such an event got lost, the old way
 * kept a wrong card active.
 *
 * A scroll moves the cards under a resting mouse. During a scroll, no card is active. At the end
 * of the scroll, the card under the mouse becomes active.
 *
 * A touch screen has no mouse to rest on a card. There, a tap on a card (or on its branch) makes
 * the card active, and a tap at another place makes no card active. A scroll keeps the card
 * active: the user can scroll to read a long description. A tap on a button with its own action
 * (attribute `data-card-action`) makes no card active. A second tap on the active card opens
 * it: `opens()` tells the card if a click opens it.
 *
 * A card must have the attributes `data-entry-id` and `data-outward`. A description bubble must
 * have the attribute `data-leaf-bubble`.
 */
export function useActiveCard() {
  const [active, setActive] = useState<ActiveCard>(START);
  // The listeners of the document read the active card at the start of a tap.
  const activeRef = useRef(active);
  const tapRef = useRef<Tap | null>(null);
  // `true` after a tap, until the mouse moves or the user presses a key.
  const touchRef = useRef(false);

  useEffect(() => {
    activeRef.current = active;
  });

  useEffect(() => {
    let pointer: { target: EventTarget | null; x: number; y: number } | null = null;
    const onDown = (event: PointerEvent) => {
      touchRef.current = event.pointerType === "touch";
      if (!touchRef.current) {
        tapRef.current = null;
        return;
      }
      // A tap focuses the card before its click. Thus the tap reads the active card now.
      const id = cardAt(event.target, event.clientX, event.clientY)?.getAttribute(CARD_ATTRIBUTE);
      const current = activeRef.current;
      tapRef.current = {
        id: id ?? null,
        wasActive: id === current.id && !current.dismissed,
      };
    };
    const onClick = (event: MouseEvent) => {
      // `detail` is 0 for a click with the keyboard. A scroll with the finger gives no click.
      if (!touchRef.current || event.detail === 0) {
        tapRef.current = null;
        return;
      }
      const onAction =
        event.target instanceof Element && event.target.closest(`[${ACTION_ATTRIBUTE}]`) !== null;
      const card = onAction ? null : cardAt(event.target, event.clientX, event.clientY);
      // A tap on the card also shows a bubble that Escape closed.
      setActive((current) => {
        const next = moveTo(card)(current);
        return next.dismissed ? { ...next, dismissed: false } : next;
      });
    };
    const onMove = (event: PointerEvent) => {
      // A finger that scrolls over the cards does not change the active card.
      if (event.pointerType === "touch") return;
      touchRef.current = false;
      pointer = { target: event.target, x: event.clientX, y: event.clientY };
      setActive(moveTo(cardAt(event.target, event.clientX, event.clientY)));
    };
    const onLeave = (event: Event) => {
      // After each tap, the finger leaves the page.
      if (event instanceof PointerEvent && event.pointerType === "touch") return;
      pointer = null;
      setActive(none);
    };
    const onScroll = () => {
      if (!touchRef.current) setActive(none);
    };
    const onKey = () => {
      touchRef.current = false;
    };
    const onScrollEnd = () => {
      if (!pointer) return;
      const below = document.elementFromPoint(pointer.x, pointer.y);
      setActive(moveTo(cardAt(below, pointer.x, pointer.y)));
    };
    const root = document.documentElement;
    // Capture: the tap must make the card active before the click handler of the card runs.
    document.addEventListener("pointerdown", onDown, { capture: true, passive: true });
    document.addEventListener("click", onClick, { capture: true });
    document.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("keydown", onKey, { capture: true });
    root.addEventListener("pointerleave", onLeave);
    window.addEventListener("scroll", onScroll, { capture: true, passive: true });
    window.addEventListener("scrollend", onScrollEnd, { capture: true });
    return () => {
      document.removeEventListener("pointerdown", onDown, { capture: true });
      document.removeEventListener("click", onClick, { capture: true });
      document.removeEventListener("pointermove", onMove);
      document.removeEventListener("keydown", onKey, { capture: true });
      root.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("scroll", onScroll, { capture: true });
      window.removeEventListener("scrollend", onScrollEnd, { capture: true });
    };
  }, []);

  return {
    active,
    /**
     * For the click handler of a card: `true` if the click opens the card. A click with the mouse
     * or the keyboard opens it. A tap opens it only if the card was already active: the first tap
     * only shows the description.
     */
    opens: (id: string) => {
      const tap = tapRef.current;
      return tap?.id !== id || tap.wasActive;
    },
    /**
     * For focus events: the card around the target becomes active. A tap also focuses a button,
     * but there the tap decides (see above).
     */
    track: (target: EventTarget | null) => {
      if (touchRef.current) return;
      setActive(moveTo(target instanceof Element ? target.closest(`[${CARD_ATTRIBUTE}]`) : null));
    },
    clear: () => {
      setActive(none);
    },
    dismiss: () => {
      setActive((current) => ({ ...current, dismissed: true }));
    },
  };
}
