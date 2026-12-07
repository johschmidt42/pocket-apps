// The layout of a timeline: pure calculations, no React.
// The trunk is the time axis. Entries are on both sides of it, or (in one column) right of it.
// The names come from the vertical timeline: time goes from top to bottom, and all y values
// (`y1`, `top`, `height` …) are pixels along the time axis. In the horizontal form `across`, time
// goes from left to right: there, these values are x values, and `height` is the width.

import {
  dayNumber,
  formatDuration,
  formatPartial,
  formatWhen,
  fromDayNumber,
  interval,
  type Interval,
  type Precision,
} from "./dates.ts";
import type { Entry, Scale, Side } from "./schema.ts";
import { sortEntries } from "./timelines.ts";

/** The side of an entry after "auto" is resolved. */
export type ResolvedSide = Exclude<Side, "auto">;

export const RESOLVED_SIDES: readonly ResolvedSide[] = ["left", "right"];

export const GEOMETRY = {
  /** Space above the first moment and below the last moment. */
  pad: 32,
  /** The height of a label card (title and date) and the space between two cards. */
  labelHeight: 60,
  labelGap: 10,
  /** The width of a card in the form `across`. There, the cards stand side by side. */
  cardWidth: 224,
  /**
   * In the form `across`, the stem of a branch meets its card this far from the left edge of the
   * card.
   */
  stemInset: 16,
  /**
   * The length of the axis: 90 px per entry, at least 400 px, at most 1600 px. But the axis is
   * always long enough for the cards of the side with the most cards. Else the cards move far
   * away from their marks.
   */
  perEntry: 90,
  minAxis: 400,
  maxAxis: 1600,
  /** The height of a cut gap (scale "compact"). */
  breakHeight: 48,
  /** A gap is cut if it is longer than this part of the whole time. */
  breakShare: 0.1,
  /** The compact scale shows the kept time at most 5 times larger than the real scale. */
  maxZoom: 5,
  /**
   * The smallest base of a range on the trunk (its branch is this thick at the trunk). Thus a short
   * range does not look like a point.
   */
  minBar: 10,
  /** The width of the trunk: the thick line in the middle. The branches grow from its edge. */
  trunkWidth: 18,
  /**
   * The inner edge of the label cards. The label boxes in `timeline-chart.tsx` have this padding
   * as a Tailwind class (`pl-16`, `pr-16`, and `pl-25` = 36 + 64 px in one column). Change both.
   */
  labelEdge: 64,
  /** The smallest distance between two ticks. */
  minTickSpacing: 56,
  /** The radius of the ring of a point on the trunk. */
  ringRadius: 6,
  /**
   * A point has a ring on the trunk. A tick chip nearer than 15 px to a ring is left out, because
   * the ring would cover it (half the chip height 9 px + the ring radius 6 px). In the form
   * `across`, the half chip width counts instead of the half height.
   */
  tickClearance: 15,
  /**
   * The date chips of the active entry are 18 px high, like the tick chips. A tick chip nearer than
   * 20 px to a date chip is left out. Two date chips need at least 22 px between their centers.
   * In the form `across`, two chips need their half widths and 4 px between their centers.
   */
  dateClearance: 20,
  dateGap: 22,
  chipSpace: 4,
} as const;

/**
 * The form of the picture.
 * - `two`: vertical, the trunk in the middle, entries left and right of it.
 * - `one`: vertical, the trunk on the left, all entries right of it.
 * - `across`: horizontal, the trunk in the middle, entries above (`left`) and below (`right`) it.
 */
export type Form = "one" | "two" | "across";

/** The text of the chip of today on the trunk. */
export const TODAY_LABEL = "Heute";

/** The width of a chip on the trunk with this text, for example "2015" or "Heute". */
export function chipWidth(label: string): number {
  return label.length * 6 + 14;
}

/**
 * The smallest distance along the trunk between the centers of two chips. Vertical chips have the
 * same height: there, the distance is `vertical`. Horizontal chips have the width of their texts.
 */
export function chipDistance(a: string, b: string, form: Form, vertical: number): number {
  return form === "across" ? (chipWidth(a) + chipWidth(b)) / 2 + GEOMETRY.chipSpace : vertical;
}

/**
 * The distance from the middle of the trunk to the inner edge of a card. Vertical cards and the
 * cards in row 0 are `labelEdge` away. Each outer row is a card height and a gap farther away.
 */
export function cardEdge(mark: Pick<Mark, "lane">): number {
  return GEOMETRY.labelEdge + mark.lane * (GEOMETRY.labelHeight + GEOMETRY.labelGap);
}

/** The size of a card along the trunk. */
export function cardLength(form: Form): number {
  return form === "across" ? GEOMETRY.cardWidth : GEOMETRY.labelHeight;
}

export type Mark = {
  entry: Entry;
  /**
   * Where the picture shows the entry. In one column, this is always `right`. In the form
   * `across`, `left` is above the trunk and `right` is below it.
   */
  side: ResolvedSide;
  /** The start and the end. A point has `y1 === y2`. */
  y1: number;
  y2: number;
  /** The top of the label (in the form `across`: its left edge). */
  labelTop: number;
  /**
   * The row of the card in the form `across`: 0 is next to the trunk, each next row is farther
   * out. Vertical cards are always in row 0.
   */
  lane: number;
};

export type Tick = { y: number; label: string };

/** A cut gap from `top` to `bottom`, with its real length as text ("6 Jahre"). */
export type AxisBreak = { top: number; bottom: number; label: string };

export type Layout = {
  height: number;
  /** The parts of the center line. The scale "real" has one part. */
  segments: { top: number; bottom: number }[];
  breaks: AxisBreak[];
  ticks: Tick[];
  /** The y of today, or `null` if today is not in the time of the entries. */
  today: number | null;
  marks: Mark[];
};

/** The sides of entries in time order. `auto` takes the other side of the entry before it. */
export function resolveSides(entries: readonly Entry[]): ResolvedSide[] {
  let previous: ResolvedSide = "right";
  return entries.map((entry) => {
    const side = entry.side === "auto" ? (previous === "left" ? "right" : "left") : entry.side;
    previous = side;
    return side;
  });
}

/** A time span `from`–`to` (day numbers) that starts at the pixel `top`. */
type Piece = { from: number; to: number; top: number };

/** Maps day numbers to pixels. Between two pieces is a cut gap of `breakHeight` pixels. */
export type TimeScale = { pieces: Piece[]; pixelsPerDay: number };

/** Puts overlapping spans and spans with a short gap into one cluster. */
function clusters(spans: readonly Interval[], maxGap: number): Interval[] {
  const result: Interval[] = [];
  for (const span of [...spans].sort((a, b) => a.from - b.from)) {
    const last = result.at(-1);
    if (last && span.from - last.to <= maxGap) {
      last.to = Math.max(last.to, span.to);
    } else {
      result.push({ ...span });
    }
  }
  return result;
}

/**
 * The scale for the spans. `real`: one piece, the same pixels per day everywhere. `compact`: gaps
 * longer than `breakShare` of the whole time become a cut gap with a fixed height.
 */
export function buildScale(
  spans: readonly Interval[],
  scale: Scale,
  axisLength: number,
): TimeScale {
  const from = Math.min(...spans.map((span) => span.from));
  const to = Math.max(...spans.map((span) => span.to));
  const total = to - from;
  const parts = scale === "compact" ? clusters(spans, total * GEOMETRY.breakShare) : [{ from, to }];
  const kept = parts.reduce((sum, part) => sum + part.to - part.from, 0);
  const free = axisLength - (parts.length - 1) * GEOMETRY.breakHeight;
  // Without a limit, a short kept time (for example 1 day) would fill the whole axis.
  const maxPixelsPerDay = total > 0 ? (axisLength / total) * GEOMETRY.maxZoom : 0;
  const pixelsPerDay = kept > 0 ? Math.min(free / kept, maxPixelsPerDay) : 0;
  let top = GEOMETRY.pad;
  const pieces = parts.map((part) => {
    const piece = { ...part, top };
    top += (part.to - part.from) * pixelsPerDay + GEOMETRY.breakHeight;
    return piece;
  });
  return { pieces, pixelsPerDay };
}

function pieceBottom(piece: Piece, pixelsPerDay: number): number {
  return piece.top + (piece.to - piece.from) * pixelsPerDay;
}

/** The pixel of a day number. A day in a cut gap gets the middle of the gap. */
export function yOf(scale: TimeScale, day: number): number {
  let previous: Piece | null = null;
  for (const piece of scale.pieces) {
    if (day < piece.from) {
      return previous ? (pieceBottom(previous, scale.pixelsPerDay) + piece.top) / 2 : piece.top;
    }
    if (day <= piece.to) return piece.top + (day - piece.from) * scale.pixelsPerDay;
    previous = piece;
  }
  return previous ? pieceBottom(previous, scale.pixelsPerDay) : GEOMETRY.pad;
}

type TickStep = { unit: Precision; size: number; days: number };

const TICK_STEPS: readonly TickStep[] = [
  { unit: "day", size: 1, days: 1 },
  { unit: "day", size: 7, days: 7 },
  ...[1, 3, 6].map((size) => ({ unit: "month" as const, size, days: size * 30.44 })),
  ...[1, 2, 5, 10, 20, 50, 100, 200, 500, 1000].map((size) => ({
    unit: "year" as const,
    size,
    days: size * 365.25,
  })),
];

const MONTHS = [
  "Jan.",
  "Feb.",
  "März",
  "Apr.",
  "Mai",
  "Juni",
  "Juli",
  "Aug.",
  "Sept.",
  "Okt.",
  "Nov.",
  "Dez.",
];

/** The smallest step that keeps ticks at least `minTickSpacing` apart. */
export function tickStep(pixelsPerDay: number): TickStep | null {
  return TICK_STEPS.find((step) => step.days * pixelsPerDay >= GEOMETRY.minTickSpacing) ?? null;
}

/** The tick days from `from` to `to`: each 1st of a month or year, each day or each Monday. */
export function tickDays(step: TickStep, from: number, to: number): number[] {
  const days: number[] = [];
  const start = fromDayNumber(from);
  if (step.unit === "year") {
    let year = Math.ceil(start.year / step.size) * step.size;
    while (dayNumber(year, 1, 1) < from) year += step.size;
    for (; dayNumber(year, 1, 1) <= to; year += step.size) days.push(dayNumber(year, 1, 1));
  } else if (step.unit === "month") {
    let index = Math.ceil((start.year * 12 + start.month - 1) / step.size) * step.size;
    const dayOf = (i: number) => dayNumber(Math.floor(i / 12), (i % 12) + 1, 1);
    while (dayOf(index) < from) index += step.size;
    for (; dayOf(index) <= to; index += step.size) days.push(dayOf(index));
  } else {
    let day = from;
    // Day 0 (1970-01-01) is a Thursday. Thus day + 3 is a multiple of 7 on each Monday.
    while (step.size === 7 && (((day + 3) % 7) + 7) % 7 !== 0) day += 1;
    for (; day <= to; day += step.size) days.push(day);
  }
  return days;
}

/** The text of a tick: "2015", "Apr." (January shows the year) or "14.11.". */
export function tickLabel(step: TickStep, day: number): string {
  const { year, month, day: dayOfMonth } = fromDayNumber(day);
  switch (step.unit) {
    case "year":
      return String(year);
    case "month":
      return month === 1 ? String(year) : (MONTHS[month - 1] ?? "");
    case "day":
      return `${String(dayOfMonth)}.${String(month)}.`;
  }
}

/**
 * The tops of labels on one side. Each label wants to be centered on its `anchor`. Labels that
 * would overlap move apart as a group around the middle of their anchors. No label goes above 0.
 */
export function placeLabels(anchors: readonly number[]): number[] {
  const step = GEOMETRY.labelHeight + GEOMETRY.labelGap;
  // A group of labels: `count` labels from `top`, one `step` apart. `sum` is the sum of
  // (wanted top − index × step). Its mean is the best top of the group.
  const groups: { count: number; sum: number; top: number }[] = [];
  for (const anchor of anchors) {
    const wanted = anchor - GEOMETRY.labelHeight / 2;
    let group = { count: 1, sum: wanted, top: Math.max(0, wanted) };
    let previous = groups.at(-1);
    while (previous && previous.top + previous.count * step > group.top) {
      groups.pop();
      const sum = previous.sum + group.sum - group.count * previous.count * step;
      const count = previous.count + group.count;
      group = { count, sum, top: Math.max(0, sum / count) };
      previous = groups.at(-1);
    }
    groups.push(group);
  }
  return groups.flatMap((group) =>
    Array.from({ length: group.count }, (_, index) => group.top + index * step),
  );
}

/** The place of a card along the trunk (its top, or its left edge) and its row. */
type CardPlace = { start: number; lane: number };

/**
 * The left edges and the rows of the cards on one side of a horizontal trunk, as a staircase. The
 * anchors are in time order. Each card starts at its anchor (minus `stemInset`) and reaches to the
 * right. A straight stem goes from the trunk to the card at its anchor. A card that covers the
 * anchor of a later card goes one row farther out than that card. Thus no stem goes through a card,
 * and no two cards in a row overlap. A card never moves along the trunk.
 */
export function placeStaircase(anchors: readonly number[]): CardPlace[] {
  const starts = anchors.map((anchor) => Math.max(0, anchor - GEOMETRY.stemInset));
  const lanes: number[] = anchors.map(() => 0);
  // From the last card to the first: a card needs the rows of the later cards that it covers.
  for (let index = anchors.length - 1; index >= 0; index -= 1) {
    const end = (starts[index] ?? 0) + GEOMETRY.cardWidth + GEOMETRY.labelGap;
    const covered = lanes.filter(
      (_, later) => later > index && (anchors[later] ?? 0) - GEOMETRY.stemInset < end,
    );
    lanes[index] = covered.length === 0 ? 0 : Math.max(...covered) + 1;
  }
  return starts.map((start, index) => ({ start, lane: lanes[index] ?? 0 }));
}

/**
 * The layout of the visible entries of a timeline. With `showHidden`, it also places the hidden
 * entries. `today` is a day number. The picture is at least `minLength` long: in the form
 * `across`, the timeline fills the width of the window.
 */
export function layoutTimeline(
  entries: readonly Entry[],
  scale: Scale,
  today: number,
  form: Form,
  showHidden = false,
  minLength = 0,
): Layout {
  const sorted = sortEntries(entries, today);
  // The sides come from all entries. Thus hiding an entry does not move the other entries.
  const allSides = resolveSides(sorted);
  const shown = sorted.flatMap((entry, index) =>
    entry.visible || showHidden ? [{ entry, twoColumnSide: allSides[index] ?? "left" }] : [],
  );
  const visible = shown.map(({ entry }) => entry);
  if (visible.length === 0) {
    return { height: 0, segments: [], breaks: [], ticks: [], today: null, marks: [] };
  }
  const spans = visible.map((entry) => interval(entry.when, today));
  const sideOf = (twoColumnSide: ResolvedSide): ResolvedSide =>
    form === "one" ? "right" : twoColumnSide;
  const cardSize = cardLength(form);
  const leftCount = shown.filter(({ twoColumnSide }) => sideOf(twoColumnSide) === "left").length;
  // Vertical cards stand in one row per side. Horizontal cards go farther out instead.
  const cardStack =
    form === "across"
      ? 0
      : Math.max(leftCount, shown.length - leftCount) * (cardSize + GEOMETRY.labelGap);
  const axisLength = Math.max(
    cardStack,
    // Horizontal: the card of the last entry starts at its mark and reaches past the axis.
    minLength - GEOMETRY.pad - (GEOMETRY.cardWidth - GEOMETRY.stemInset + GEOMETRY.labelGap),
    Math.min(GEOMETRY.maxAxis, Math.max(GEOMETRY.minAxis, visible.length * GEOMETRY.perEntry)),
  );
  const timeScale = buildScale(spans, scale, axisLength);
  const { pieces, pixelsPerDay } = timeScale;

  const segments = pieces.map((piece) => ({
    top: piece.top,
    bottom: pieceBottom(piece, pixelsPerDay),
  }));
  const breaks = pieces.slice(1).flatMap((piece, index) => {
    const before = pieces[index];
    if (!before) return [];
    return [
      {
        top: pieceBottom(before, pixelsPerDay),
        bottom: piece.top,
        label: formatDuration(piece.from - before.to),
      },
    ];
  });

  const step = tickStep(pixelsPerDay);
  const ticks = step
    ? pieces.flatMap((piece) =>
        tickDays(step, piece.from, piece.to).map((day) => ({
          y: yOf(timeScale, day),
          label: tickLabel(step, day),
        })),
      )
    : [];

  const placed = visible.map((entry, index) => {
    const span = spans[index] ?? { from: 0, to: 0 };
    const y1 = yOf(timeScale, span.from);
    const isPoint = entry.when.kind === "point";
    const y2 = isPoint ? y1 : Math.max(yOf(timeScale, span.to), y1 + GEOMETRY.minBar);
    const side = sideOf(shown[index]?.twoColumnSide ?? "left");
    return { entry, side, y1, y2 };
  });

  const marks: Mark[] = [];
  for (const side of RESOLVED_SIDES) {
    const onSide = placed.filter((mark) => mark.side === side);
    const anchors = onSide.map((mark) => mark.y1);
    const places =
      form === "across"
        ? placeStaircase(anchors)
        : placeLabels(anchors).map((start) => ({ start, lane: 0 }));
    onSide.forEach((mark, index) => {
      const place = places[index] ?? { start: 0, lane: 0 };
      marks.push({
        entry: mark.entry,
        side,
        y1: mark.y1,
        y2: mark.y2,
        labelTop: place.start,
        lane: place.lane,
      });
    });
  }

  const first = Math.min(...spans.map((span) => span.from));
  const last = Math.max(...spans.map((span) => span.to));
  const axisBottom = segments.at(-1)?.bottom ?? GEOMETRY.pad;
  const labelBottom = Math.max(...marks.map((mark) => mark.labelTop + cardSize));
  const todayAt = today >= first && today <= last ? yOf(timeScale, today) : null;
  // The chips that a tick chip must not touch: the chip of today and the chips of the cut gaps.
  const fixedChips = [
    ...(todayAt === null ? [] : [{ y: todayAt, label: TODAY_LABEL }]),
    ...breaks.map((gap) => ({ y: (gap.top + gap.bottom) / 2, label: gap.label })),
  ];
  return {
    height: Math.ceil(Math.max(axisBottom + GEOMETRY.pad, labelBottom + GEOMETRY.labelGap)),
    segments,
    breaks,
    ticks: ticks.filter((tick) => {
      const clearance =
        form === "across"
          ? chipWidth(tick.label) / 2 + GEOMETRY.ringRadius
          : GEOMETRY.tickClearance;
      return (
        marks.every(
          (placed) =>
            placed.entry.when.kind !== "point" || Math.abs(placed.y1 - tick.y) >= clearance,
        ) &&
        fixedChips.every(
          (chip) =>
            Math.abs(chip.y - tick.y) >=
            chipDistance(chip.label, tick.label, form, GEOMETRY.dateClearance),
        )
      );
    }),
    today: todayAt,
    marks,
  };
}

/** A date chip of the active entry on the trunk. */
export type DateChip = { y: number; label: string };

/**
 * The date chips of an entry, at the places where its branch touches the trunk: the start and the
 * end of a range, or the day of a point. An ongoing range has only its start: "Heute" is its end.
 * If the start and the end of a range are too near, one chip shows the whole range.
 */
export function dateChips(mark: Mark, form: Form): DateChip[] {
  const { when } = mark.entry;
  switch (when.kind) {
    case "point":
      return [{ y: mark.y1, label: formatPartial(when.date) }];
    case "ongoing":
      return [{ y: mark.y1, label: formatPartial(when.start) }];
    case "range": {
      const start = formatPartial(when.start);
      const end = formatPartial(when.end);
      if (mark.y2 - mark.y1 < chipDistance(start, end, form, GEOMETRY.dateGap)) {
        return [{ y: (mark.y1 + mark.y2) / 2, label: formatWhen(when) }];
      }
      return [
        { y: mark.y1, label: start },
        { y: mark.y2, label: end },
      ];
    }
  }
}
