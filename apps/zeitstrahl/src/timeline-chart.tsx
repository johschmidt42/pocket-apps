import { useWidth } from "@pocket-apps/core/use-width";
import { useId, useRef, useState } from "react";
import {
  cardEdge,
  cardLength,
  chipDistance,
  chipWidth,
  dateChips,
  GEOMETRY,
  layoutTimeline,
  TODAY_LABEL,
  type Form,
  type Layout,
  type Mark,
} from "./layout.ts";
import { MarkCard, type ChartActions } from "./mark-card.tsx";
import type { Entry, Orientation, Scale, TrunkColor } from "./schema.ts";
import { ENTRY_COLOR_STYLES } from "./entry-colors.ts";
import { BRANCH_ATTRIBUTE, DEFAULT_PLACE, useActiveCard } from "./use-active-card.ts";

/**
 * The colors of the trunk. They are the chart colors that no side uses. Gray is lighter than the
 * other colors, because gray is the default and must stay calm.
 */
const TRUNKS: Record<TrunkColor, { color: string; opacity: number; label: string }> = {
  gray: { color: "var(--muted-foreground)", opacity: 0.3, label: "Grau" },
  green: { color: "var(--chart-3)", opacity: 0.55, label: "Grün" },
  purple: { color: "var(--chart-7)", opacity: 0.55, label: "Lila" },
  pink: { color: "var(--chart-5)", opacity: 0.55, label: "Rosa" },
  yellow: { color: "var(--chart-4)", opacity: 0.55, label: "Gelb" },
  red: { color: "var(--chart-8)", opacity: 0.55, label: "Rot" },
};

const CHIP_HEIGHT = 18;
/** The branch of a point is 10 px thick at the trunk. Each branch is 3 px thick at the card. */
const POINT_BRANCH = 10;
const BRANCH_END = 3;
/**
 * Horizontal: the base of a branch narrows to its stem within this distance from the edge of the
 * trunk. The cards of row 0 begin farther out (`labelEdge`).
 */
const NECK = 32;

/** Below this width, the timeline has one column: the line on the left, all cards right of it. */
const ONE_COLUMN_BELOW = 600;
/** In one column: the distance of the line from the left edge. The year chips need this space. */
const ONE_COLUMN_AXIS = 36;
/** The largest padding of the box around the picture (`sm:px-4`). */
const BOX_PADDING = 16;
/** Horizontal: the space above the upper cards and below the lower cards. */
const ACROSS_MARGIN = 16;

/**
 * Horizontal: the distance from the trunk to the outer edge of the cards on one side. A side
 * always has room for one row, also without a card.
 */
function sideHeight(marks: readonly Mark[], side: Mark["side"]): number {
  const lane = Math.max(0, ...marks.filter((mark) => mark.side === side).map((mark) => mark.lane));
  return cardEdge({ lane }) + GEOMETRY.labelHeight + ACROSS_MARGIN;
}

/**
 * A point of the picture from its place `along` the trunk and its distance `across` from the
 * middle of the trunk. Vertical: `along` is y. Horizontal: `along` is x.
 */
function point(form: Form, along: number, across: number): { x: number; y: number } {
  return form === "across" ? { x: along, y: across } : { x: across, y: along };
}

export type TimelineChartProps = {
  entries: readonly Entry[];
  scale: Scale;
  orientation: Orientation;
  /** Today as a day number. */
  today: number;
  /** `true` also shows the hidden entries, as faded cards with dashed lines. */
  showHidden: boolean;
  actions: ChartActions;
  trunk: TrunkColor;
  /** A click on the trunk gives it the next color. */
  onTrunkClick: () => void;
};

/**
 * The timeline. Vertical: time goes from top to bottom. Horizontal: time goes from left to right,
 * and the picture scrolls sideways if it is wider than the window. A thick trunk in the middle has
 * a chip for each year (or month). For each entry, a branch grows from the trunk to the card of
 * the entry. The branch of a range touches the trunk from the start to the end of the range. Thus
 * a long range has a wide branch. The branch of a point is narrow and has a ring on the trunk.
 * Each branch is thin at the card. A click on the trunk changes its color. A card shows the title
 * and the time of its entry. A card with a description has an icon, and the mouse on the card (or
 * the keyboard focus in it, or a tap on it) shows the description. While the mouse is on a card,
 * the other entries fade.
 */
export function TimelineChart({
  entries,
  scale,
  orientation,
  today,
  showHidden,
  actions,
  trunk,
  onTrunkClick,
}: TimelineChartProps) {
  const ref = useRef<HTMLDivElement>(null);
  const width = useWidth(ref);
  const form: Form =
    orientation === "horizontal" ? "across" : width > 0 && width < ONE_COLUMN_BELOW ? "one" : "two";
  const across = form === "across";
  const layout = layoutTimeline(
    entries,
    scale,
    today,
    form,
    showHidden,
    across ? width - 2 * BOX_PADDING : 0,
  );
  const card = useActiveCard();
  // The place of the mouse on the trunk, or null. There, a chip tells that a click changes the
  // color. A tooltip of Radix would show at the middle of the long trunk, far from the mouse.
  const [trunkHover, setTrunkHover] = useState<number | null>(null);
  // A card that the user just hid is still the active card. Only a card on the timeline counts.
  const hasActive = layout.marks.some((mark) => mark.entry.id === card.active.id);
  const isActive = (mark: Mark) => card.active.id === mark.entry.id;
  const isDimmed = (mark: Mark) => hasActive && !isActive(mark);
  // The dates of the active entry on the trunk. They replace the tick chips near them.
  const activeMark = layout.marks.find(isActive);
  const dates = activeMark ? dateChips(activeMark, form) : [];
  const ticks = layout.ticks.filter((tick) =>
    dates.every(
      (date) =>
        Math.abs(date.y - tick.y) >=
        chipDistance(date.label, tick.label, form, GEOMETRY.dateClearance),
    ),
  );
  // The origin of the trunk: x values are pixels across the trunk, y values pixels along it (or
  // the other way round in a horizontal picture).
  const above = sideHeight(layout.marks, "left");
  const acrossHeight = above + sideHeight(layout.marks, "right");
  const origin = across
    ? { x: 0, y: above }
    : { x: form === "one" ? ONE_COLUMN_AXIS : "50%", y: 0 };
  const trunkStart = point(form, 0, -GEOMETRY.trunkWidth / 2);
  const trunkSize = point(form, layout.height, GEOMETRY.trunkWidth);

  const picture = (
    <svg
      width={across ? layout.height : "100%"}
      height={across ? acrossHeight : layout.height}
      className="block overflow-visible"
    >
      {layout.today !== null && (
        <line
          aria-hidden="true"
          x1={across ? layout.today : 0}
          x2={across ? layout.today : "100%"}
          y1={across ? 0 : layout.today}
          y2={across ? "100%" : layout.today}
          strokeDasharray="3 5"
          className="stroke-primary/30"
        />
      )}
      {/* A nested SVG puts the origin on the trunk. */}
      <svg x={origin.x} y={origin.y} overflow="visible">
        {/* The branches are below the trunk and its chips. */}
        <g aria-hidden="true">
          {layout.marks.map((mark) => (
            <Branch key={mark.entry.id} mark={mark} form={form} dimmed={isDimmed(mark)} />
          ))}
        </g>
        <Axis layout={layout} ticks={ticks} trunk={trunk} form={form} />
        {activeMark && (
          <g aria-hidden="true" className="pointer-events-none">
            {dates.map((date) => (
              <Chip
                key={date.y}
                form={form}
                at={date.y}
                label={date.label}
                kind="date"
                color={ENTRY_COLOR_STYLES[activeMark.entry.color].svg}
              />
            ))}
          </g>
        )}
        <foreignObject
          x={trunkStart.x}
          y={trunkStart.y}
          width={trunkSize.x}
          height={trunkSize.y}
          className="overflow-visible"
        >
          <button
            type="button"
            aria-label={`Farbe des Stamms ändern, jetzt ${TRUNKS[trunk].label}`}
            className="block h-full w-full cursor-pointer rounded-full outline-none hover:bg-foreground/10 focus-visible:ring-[3px] focus-visible:ring-ring/50"
            onClick={onTrunkClick}
            onPointerMove={(event) => {
              // A finger has no hover. It scrolls over the trunk and must not leave a hint.
              if (event.pointerType === "touch") return;
              // The button starts at the start of the trunk: its offset is the place on it.
              setTrunkHover(across ? event.nativeEvent.offsetX : event.nativeEvent.offsetY);
            }}
            onPointerLeave={() => {
              setTrunkHover(null);
            }}
          />
        </foreignObject>
        {/* The rings of the points are on top of the trunk and its button: the mouse on a ring is on the entry. */}
        <g aria-hidden="true">
          {layout.marks.map((mark) => (
            <PointRing key={mark.entry.id} mark={mark} form={form} dimmed={isDimmed(mark)} />
          ))}
        </g>
        {trunkHover !== null && (
          <g aria-hidden="true" className="pointer-events-none">
            <Chip form={form} at={trunkHover} label="Klicken: Farbe ändern" kind="hint" />
          </g>
        )}
      </svg>
      {/* Horizontal: the cards are above and below the trunk, thus they need its origin too. */}
      <svg x={0} y={origin.y} overflow="visible">
        {layout.marks.map((mark) => (
          <MarkCard
            key={mark.entry.id}
            mark={mark}
            form={form}
            today={today}
            dimmed={isDimmed(mark)}
            showBubble={isActive(mark) && !card.active.dismissed}
            bubble={card.active.places.get(mark.entry.id) ?? DEFAULT_PLACE}
            onCloseBubble={card.dismiss}
            opens={card.opens}
            actions={actions}
          />
        ))}
      </svg>
    </svg>
  );
  return (
    <div
      ref={ref}
      className="rounded-2xl bg-muted/60 px-2 py-2 sm:px-4"
      onFocus={(event) => {
        card.track(event.target);
      }}
      onBlur={card.clear}
    >
      {across ? (
        // The keyboard reaches each card with Tab: the browser then scrolls the card into view.
        // The padding keeps the focus ring of a card at the edge inside the box.
        <div className="-mx-1 overflow-x-auto p-1">{picture}</div>
      ) : (
        picture
      )}
    </div>
  );
}

type ChipProps = {
  form: Form;
  /** The place of the chip along the trunk. */
  at: number;
  label: string;
  kind: "tick" | "today" | "gap" | "date" | "hint";
  /** The border color of a date chip: the color of the branch. */
  color?: string;
};

/**
 * A rounded chip on the trunk, for example "2015", "Heute" or "6 Jahre". A date chip shows a date
 * of the active entry, with a border in the color of its branch. A hint chip follows the mouse on
 * the trunk and tells what a click on the trunk does.
 */
function Chip({ form, at, label, kind, color }: ChipProps) {
  const width = chipWidth(label);
  const center = point(form, at, 0);
  return (
    <g>
      <rect
        x={center.x - width / 2}
        y={center.y - CHIP_HEIGHT / 2}
        width={width}
        height={CHIP_HEIGHT}
        rx={CHIP_HEIGHT / 2}
        strokeDasharray={kind === "gap" ? "3 2" : undefined}
        stroke={color}
        strokeWidth={kind === "date" ? 1.5 : 1}
        className={CHIP_RECTS[kind]}
      />
      <text x={center.x} y={center.y} dy="0.35em" textAnchor="middle" className={CHIP_TEXTS[kind]}>
        {label}
      </text>
    </g>
  );
}

const CHIP_RECTS: Record<ChipProps["kind"], string> = {
  tick: "fill-background stroke-border",
  gap: "fill-background stroke-border",
  today: "fill-primary stroke-primary",
  date: "fill-card",
  hint: "fill-foreground stroke-foreground",
};

const CHIP_TEXTS: Record<ChipProps["kind"], string> = {
  tick: "fill-muted-foreground text-[10px] font-medium",
  gap: "fill-muted-foreground text-[10px] font-medium",
  today: "fill-primary-foreground text-[10px] font-semibold",
  date: "fill-foreground text-[10px] font-semibold",
  hint: "fill-background text-[10px] font-medium",
};

type AxisProps = {
  layout: Layout;
  /** The tick chips to show: the ticks of the layout without those near a date chip. */
  ticks: Layout["ticks"];
  trunk: TrunkColor;
  form: Form;
};

/** The trunk with its chips: years or months, cut gaps and today. */
function Axis({ layout, ticks, trunk, form }: AxisProps) {
  const { color, opacity } = TRUNKS[trunk];
  // The trunk fades in at its start and out at its end.
  const gradientId = `axis-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const fade = Math.min(0.08, 24 / Math.max(layout.height, 1));
  const end = point(form, layout.height, 0);
  const half = GEOMETRY.trunkWidth / 2;
  return (
    <g aria-hidden="true">
      <defs>
        <linearGradient
          id={gradientId}
          gradientUnits="userSpaceOnUse"
          x1={0}
          x2={end.x}
          y1={0}
          y2={end.y}
        >
          <stop offset={0} stopColor={color} stopOpacity={0} />
          <stop offset={fade} stopColor={color} stopOpacity={opacity} />
          <stop offset={1 - fade} stopColor={color} stopOpacity={opacity} />
          <stop offset={1} stopColor={color} stopOpacity={0} />
        </linearGradient>
      </defs>
      {layout.segments.map((segment) => {
        const start = point(form, segment.top - GEOMETRY.pad, -half);
        const size = point(form, segment.bottom - segment.top + 2 * GEOMETRY.pad, 2 * half);
        return (
          <rect
            key={segment.top}
            x={start.x}
            y={start.y}
            width={size.x}
            height={size.y}
            rx={half}
            fill={`url(#${gradientId})`}
          />
        );
      })}
      {layout.breaks.map((gap) => {
        const from = point(form, gap.top, 0);
        const to = point(form, gap.bottom, 0);
        return (
          <g key={gap.top}>
            <line
              x1={from.x}
              x2={to.x}
              y1={from.y}
              y2={to.y}
              strokeDasharray="0 10"
              strokeLinecap="round"
              strokeWidth={half}
              className="stroke-muted-foreground/30"
            />
            <Chip form={form} at={(gap.top + gap.bottom) / 2} label={gap.label} kind="gap" />
          </g>
        );
      })}
      {ticks.map((tick) => (
        <Chip key={tick.y} form={form} at={tick.y} label={tick.label} kind="tick" />
      ))}
      {layout.today !== null && (
        <Chip form={form} at={layout.today} label={TODAY_LABEL} kind="today" />
      )}
    </g>
  );
}

/** Rounds to 0.1 px for a short path text. */
function pathNumber(value: number): string {
  return String(Math.round(value * 10) / 10);
}

/**
 * The branch of an entry: from the edge of the trunk to the card. Two curves make its outline. At
 * the trunk, the branch of a range goes from the start to the end of the range, and the branch of
 * a point is 10 px thick. At the card, each branch is 3 px thick.
 * Vertical: the branch curves to the middle of the card. Horizontal: the branch narrows to a stem
 * near the trunk. The straight stem goes at the start of the entry to the card (see
 * `placeStaircase`).
 */
function Branch({ mark, form, dimmed }: { mark: Mark; form: Form; dimmed: boolean }) {
  const sign = mark.side === "left" ? -1 : 1;
  const isPoint = mark.entry.when.kind === "point";
  const top = isPoint ? mark.y1 - POINT_BRANCH / 2 : mark.y1;
  const bottom = isPoint ? mark.y1 + POINT_BRANCH / 2 : mark.y2;
  const x0 = sign * (GEOMETRY.trunkWidth / 2);
  const x1 = sign * cardEdge(mark);
  const end = BRANCH_END / 2;
  // `along` is the place along the trunk, `across` the distance from it (as in `point`).
  const p = (along: number, across: number) => {
    const { x, y } = point(form, along, across);
    return `${pathNumber(x)} ${pathNumber(y)}`;
  };
  let d: string;
  if (form === "across") {
    const stem = mark.y1;
    const neck = x0 + sign * NECK;
    const middle = (x0 + neck) / 2;
    d = [
      `M ${p(top, x0)}`,
      `L ${p(bottom, x0)}`,
      `C ${p(bottom, middle)} ${p(stem + end, middle)} ${p(stem + end, neck)}`,
      `L ${p(stem + end, x1)}`,
      `L ${p(stem - end, x1)}`,
      `L ${p(stem - end, neck)}`,
      `C ${p(stem - end, middle)} ${p(top, middle)} ${p(top, x0)}`,
      "Z",
    ].join(" ");
  } else {
    const to = mark.labelTop + cardLength(form) / 2;
    const middle = (x0 + x1) / 2;
    d = [
      `M ${p(top, x0)}`,
      `C ${p(top, middle)} ${p(to - end, middle)} ${p(to - end, x1)}`,
      `L ${p(to + end, x1)}`,
      `C ${p(to + end, middle)} ${p(bottom, middle)} ${p(bottom, x0)}`,
      "Z",
    ].join(" ");
  }
  const hidden = !mark.entry.visible;
  const color = ENTRY_COLOR_STYLES[mark.entry.color].svg;
  return (
    <path
      {...{ [BRANCH_ATTRIBUTE]: mark.entry.id }}
      d={d}
      fill={color}
      fillOpacity={hidden ? 0.1 : 0.35}
      stroke={color}
      strokeOpacity={hidden ? 0.5 : 0.8}
      strokeDasharray={hidden ? "3 3" : undefined}
      className={dimmed ? "opacity-25 transition-opacity" : "transition-opacity"}
    />
  );
}

/** The ring of a point, on the edge of the trunk. A range has no ring. */
function PointRing({ mark, form, dimmed }: { mark: Mark; form: Form; dimmed: boolean }) {
  if (mark.entry.when.kind !== "point") return null;
  const hidden = !mark.entry.visible;
  const center = point(form, mark.y1, (mark.side === "left" ? -1 : 1) * (GEOMETRY.trunkWidth / 2));
  return (
    <circle
      {...{ [BRANCH_ATTRIBUTE]: mark.entry.id }}
      cx={center.x}
      cy={center.y}
      r={GEOMETRY.ringRadius}
      stroke={ENTRY_COLOR_STYLES[mark.entry.color].svg}
      strokeWidth={hidden ? 1.5 : 3}
      strokeDasharray={hidden ? "2 2" : undefined}
      className={
        dimmed ? "fill-card opacity-25 transition-opacity" : "fill-card transition-opacity"
      }
    />
  );
}
