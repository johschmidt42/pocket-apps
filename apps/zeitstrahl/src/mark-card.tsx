import { Button } from "@pocket-apps/ui/components/button";
import { Eye, EyeOff, MessageSquareText } from "lucide-react";
import type { BubblePlace } from "./bubble-place.ts";
import { durationText, formatWhen } from "./dates.ts";
import type { Outward } from "./bubble-place.ts";
import { cardEdge, GEOMETRY, type Form, type Mark } from "./layout.ts";
import { ENTRY_COLOR_STYLES } from "./entry-colors.ts";
import { HintTooltip } from "./hint-tooltip.tsx";
import { LeafTooltip } from "./leaf-tooltip.tsx";
import type { Entry } from "./schema.ts";
import { hasDescription } from "./timelines.ts";
import { ACTION_ATTRIBUTE, CARD_ATTRIBUTE, OUTWARD_ATTRIBUTE } from "./use-active-card.ts";

/**
 * `edit`: a click on a card opens the entry (on a touch screen: a second tap), and the eye button on a card hides or shows the
 * entry. `example`: the cards only show the entries, with their descriptions.
 */
export type ChartActions =
  | {
      kind: "edit";
      onEdit: (entry: Entry) => void;
      /** Hides a visible entry or shows a hidden entry. */
      onToggle: (entry: Entry) => void;
    }
  | { kind: "example" };

/**
 * The leaf shape of a card. Two corners are round, two are small. `mirror` is the other shape:
 * the card left of a vertical trunk, or below a horizontal trunk. The color comes from the entry
 * (see `ENTRY_COLOR_STYLES`).
 */
const LEAVES = {
  leaf: "rounded-[1.25rem_0.375rem]",
  mirror: "rounded-[0.375rem_1.25rem]",
};

type CardBox = {
  x: number | string;
  y: number;
  width: number | string;
  /** The classes of the box around the card. */
  box: string;
  leaf: string;
  /** The side of the card away from the trunk: there, its description bubble goes. */
  outward: Outward;
};

/**
 * The card box: its place, its width, the padding to the trunk (`labelEdge`) and its leaf shape.
 * Vertical: the box reaches to the middle of the trunk. Thus the `foreignObject` of the box lets
 * pointer events through, and only the card in it takes them. Else the box would cover the trunk,
 * and a click on the trunk would not work. Horizontal (`across`): the box is as large as the card,
 * in its row above or below the trunk (see `cardEdge`). There, the picture puts the trunk at y = 0.
 */
function cardBox(mark: Mark, form: Form): CardBox {
  const y = mark.labelTop;
  switch (form) {
    case "one":
      // 36 px (the trunk) + 64 px (labelEdge) = 100 px = pl-25.
      return {
        x: 0,
        y,
        width: "100%",
        box: "flex h-full items-center justify-start pl-25",
        leaf: LEAVES.leaf,
        outward: "right",
      };
    case "two":
      return mark.side === "left"
        ? {
            x: 0,
            y,
            width: "50%",
            box: "flex h-full items-center justify-end pr-16",
            leaf: LEAVES.mirror,
            outward: "left",
          }
        : {
            x: "50%",
            y,
            width: "50%",
            box: "flex h-full items-center justify-start pl-16",
            leaf: LEAVES.leaf,
            outward: "right",
          };
    case "across":
      return mark.side === "left"
        ? {
            x: mark.labelTop,
            y: -cardEdge(mark) - GEOMETRY.labelHeight,
            width: GEOMETRY.cardWidth,
            box: "flex h-full items-center",
            leaf: LEAVES.leaf,
            outward: "top",
          }
        : {
            x: mark.labelTop,
            y: cardEdge(mark),
            width: GEOMETRY.cardWidth,
            box: "flex h-full items-center",
            leaf: LEAVES.mirror,
            outward: "bottom",
          };
  }
}

export type MarkCardProps = {
  mark: Mark;
  form: Form;
  today: number;
  dimmed: boolean;
  /** `true` shows the description bubble. */
  showBubble: boolean;
  bubble: BubblePlace;
  /** Closes the bubble of this card, for example on Escape or before the dialog opens. */
  onCloseBubble: () => void;
  /** `true` if a click on the card opens the entry now (see `useActiveCard().opens`). */
  opens: (id: string) => boolean;
  actions: ChartActions;
};

/**
 * The card ("leaf") of an entry: a button with the title and one line with the time and the
 * length. A small icon after the title tells that the entry has a description. The pseudo element
 * `after` stretches the button over the full card. Thus a click anywhere on the card opens the
 * entry. The eye button in the corner hides the entry. With a mouse, it shows only while the mouse
 * is on the card or the keyboard focus is in it: the user needs it rarely. On a touch screen, it
 * always shows. An example card has no buttons. A hidden entry has a faded card with a dashed
 * border, and its eye button always shows: there, showing the entry again is the main action. The
 * timeline finds the card under the mouse by its attribute `data-entry-id` (see `useActiveCard`).
 */
export function MarkCard({
  mark,
  form,
  today,
  dimmed,
  showBubble,
  bubble,
  onCloseBubble,
  opens,
  actions,
}: MarkCardProps) {
  const { entry } = mark;
  const hidden = !entry.visible;
  const duration = durationText(entry.when, today);
  const box = cardBox(mark, form);
  // The card gives the white base and the shadow. The button on it gives the border and the tint.
  const look = hidden
    ? "bg-card/40 text-muted-foreground"
    : // No movement on hover: a card that moves away from a resting mouse loses the hover.
      "bg-card shadow-xs group-hover/card:shadow-md";
  const fade = dimmed ? "opacity-50" : hidden ? "opacity-80" : "";
  const mainClass = `flex h-full w-full min-w-0 flex-col justify-center gap-0.5 border px-4 text-left transition-colors ${box.leaf} ${hidden ? "border-dashed border-border" : ENTRY_COLOR_STYLES[entry.color].card}`;
  const content = (
    <>
      <span className="flex max-w-full min-w-0 items-center gap-1.5 pr-5">
        <span className="truncate text-sm font-semibold">{entry.title}</span>
        {hasDescription(entry) && (
          <>
            <MessageSquareText
              aria-hidden="true"
              className="size-3 shrink-0 text-muted-foreground/70"
            />
            <span className="sr-only">(mit Beschreibung)</span>
          </>
        )}
        {hidden && <span className="sr-only">(ausgeblendet)</span>}
      </span>
      <span className="truncate text-xs text-muted-foreground tabular-nums">
        {formatWhen(entry.when)}
        {duration && ` · ${duration}`}
      </span>
    </>
  );
  const main =
    actions.kind === "edit" ? (
      <button
        type="button"
        className={`cursor-pointer outline-none after:absolute after:inset-0 after:rounded-[inherit] focus-visible:after:ring-[3px] focus-visible:after:ring-ring/50 ${mainClass}`}
        onClick={() => {
          // On a touch screen, the first tap only shows the description and the dates.
          if (!opens(entry.id)) return;
          onCloseBubble();
          actions.onEdit(entry);
        }}
      >
        {content}
      </button>
    ) : (
      <div className={mainClass}>{content}</div>
    );
  return (
    <foreignObject
      x={box.x}
      y={box.y}
      width={box.width}
      height={GEOMETRY.labelHeight}
      className="pointer-events-none overflow-visible"
    >
      <div className={box.box}>
        <div
          {...{ [CARD_ATTRIBUTE]: entry.id, [OUTWARD_ATTRIBUTE]: box.outward }}
          className={`group/card pointer-events-auto relative flex h-full w-full max-w-72 min-w-0 items-center transition-all ${box.leaf} ${look} ${fade}`}
        >
          {hasDescription(entry) ? (
            <LeafTooltip
              open={showBubble}
              place={bubble}
              onEscape={onCloseBubble}
              text={entry.description}
              color={entry.color}
            >
              {main}
            </LeafTooltip>
          ) : (
            main
          )}
          {actions.kind === "edit" && (
            // Away from the bubble: else the hint would cover the description.
            <HintTooltip
              hint={hidden ? "Einblenden" : "Ausblenden"}
              side={box.outward === "bottom" ? "top" : "bottom"}
            >
              <Button
                {...{ [ACTION_ATTRIBUTE]: "" }}
                variant="ghost"
                size="icon-xs"
                className={
                  hidden
                    ? "absolute top-1.5 right-2 cursor-pointer text-muted-foreground pointer-coarse:size-8"
                    : "absolute top-1.5 right-2 cursor-pointer text-muted-foreground transition-opacity group-focus-within/card:opacity-100 group-hover/card:opacity-100 pointer-coarse:size-8 pointer-fine:opacity-0"
                }
                aria-label={hidden ? `„${entry.title}“ einblenden` : `„${entry.title}“ ausblenden`}
                onClick={() => {
                  actions.onToggle(entry);
                }}
              >
                {hidden ? <Eye /> : <EyeOff />}
              </Button>
            </HintTooltip>
          )}
        </div>
      </div>
    </foreignObject>
  );
}
