import { formatEuro } from "@pocket-apps/core/euro";
import { useWidth } from "@pocket-apps/core/use-width";
import { Button } from "@pocket-apps/ui/components/button";
import { useRef } from "react";
import { securityColor } from "./colors.ts";
import { formatMonth, MONTHS, ordersText } from "./format.ts";
import { byMonth, sumsOf, yearOf, type Security } from "./orders.ts";
import type { Order } from "./schema.ts";
import { timelineOf } from "./timeline-scale.ts";

export type TimelineProps = {
  /** The orders of the period. At least one. */
  orders: readonly Order[];
  /** All securities of the data, for the colors. */
  securities: readonly Security[];
  /** A click on a year, if the axis has more than one. */
  onYear: (year: number) => void;
  /** A click on a month ("2025-01"), if the axis shows one year. */
  onMonth: (month: string) => void;
};

/** The space above the bars for the highest amount, the bars, and the labels below, in px. */
const TOP = 20;
const PLOT = 130;
const LABELS = 24;
const HEIGHT = TOP + PLOT + LABELS;

/**
 * When the user bought and sold: purchases go up from the line, sales go down. The height is the
 * amount, the color is the security. With several years, a bar is a month. With one year, a bar is
 * a day. The lists of the page show the same as text.
 */
export function Timeline({ orders, securities, onYear, onMonth }: TimelineProps) {
  const box = useRef<HTMLDivElement>(null);
  const width = useWidth(box);
  const { years, bars, up, down } = timelineOf(orders, securities);
  const manyYears = years.length > 1;
  const month = width / (years.length * 12);
  const perCent = PLOT / Math.max(1, up + down);
  const base = TOP + up * perCent;
  const barWidth = manyYears
    ? Math.min(20, Math.max(2, month * 0.7))
    : Math.min(12, Math.max(4, width / 60));
  const groups = manyYears ? yearGroups() : monthGroups();

  return (
    <div className="flex flex-col gap-2">
      <div ref={box} className="w-full">
        {width > 0 && (
          <svg
            role="group"
            aria-label="Zeitstrahl"
            width={width}
            height={HEIGHT}
            className="block overflow-visible"
          >
            {up > 0 && (
              <>
                <text x={0} y={TOP - 7} className="fill-muted-foreground text-xs tabular-nums">
                  {formatEuro(up)}
                </text>
                <line
                  x1={0}
                  x2={width}
                  y1={TOP}
                  y2={TOP}
                  strokeDasharray="2 4"
                  className="stroke-border"
                />
              </>
            )}
            {bars.map((bar) => {
              // A small amount next to a large one still shows.
              const height = Math.max(2, bar.cents * perCent);
              const from = bar.from * perCent;
              return (
                <rect
                  key={bar.key}
                  aria-hidden="true"
                  x={bar.at * month - barWidth / 2}
                  y={bar.kind === "buy" ? base - from - height : base + from}
                  width={barWidth}
                  height={height}
                  rx={Math.min(2, barWidth / 4)}
                  className={`stroke-card ${securityColor(bar.color).fill}`}
                />
              );
            })}
            <line x1={0} x2={width} y1={base} y2={base} className="stroke-muted-foreground/50" />
            {axisLabels().map((label) => (
              <text
                key={label.at}
                x={label.at * month}
                y={HEIGHT - 7}
                textAnchor="middle"
                className="fill-muted-foreground text-xs tabular-nums"
              >
                {label.text}
              </text>
            ))}
            {/* Real buttons above the drawing: they work with the keyboard and with a finger. */}
            {groups.map((group) => (
              <foreignObject
                key={group.at}
                x={group.at * month}
                y={0}
                width={group.months * month}
                height={HEIGHT}
              >
                <Button
                  variant="ghost"
                  className="size-full rounded-lg p-0 hover:bg-foreground/5 dark:hover:bg-foreground/10"
                  aria-label={group.text}
                  title={group.text}
                  onClick={group.open}
                />
              </foreignObject>
            ))}
          </svg>
        )}
      </div>
      {down > 0 && (
        <p className="text-xs text-muted-foreground">
          {up > 0 ? "Käufe gehen nach oben, Verkäufe nach unten." : "Alle Balken sind Verkäufe."}
        </p>
      )}
    </div>
  );

  function axisLabels(): { at: number; text: string }[] {
    if (!manyYears) {
      return MONTHS.map((name, index) => ({
        at: index + 0.5,
        text: name.slice(0, width < 480 ? 1 : 3),
      }));
    }
    const short = month * 12 < 36;
    return years.map((year, index) => ({
      at: index * 12 + 6,
      text: short ? `’${String(year).slice(2)}` : String(year),
    }));
  }

  /** A button for each year with orders. */
  function yearGroups() {
    return years.flatMap((year, index) => {
      const items = orders.filter((order) => yearOf(order) === year);
      if (items.length === 0) return [];
      return [
        {
          at: index * 12,
          months: 12,
          text: groupText(String(year), items),
          open: () => {
            onYear(year);
          },
        },
      ];
    });
  }

  /** A button for each month with orders. */
  function monthGroups() {
    return byMonth(orders).map((group) => ({
      at: Number(group.month.slice(5, 7)) - 1,
      months: 1,
      text: groupText(formatMonth(group.month), group.orders),
      open: () => {
        onMonth(group.month);
      },
    }));
  }
}

/** "Januar 2025: 2 Orders, gekauft 1.500,00 €, verkauft 200,00 €" */
function groupText(name: string, orders: readonly Order[]): string {
  const sums = sumsOf(orders);
  return [
    `${name}: ${ordersText(orders.length)}`,
    ...(sums.buys > 0 ? [`gekauft ${formatEuro(sums.boughtCents)}`] : []),
    ...(sums.sells > 0 ? [`verkauft ${formatEuro(sums.soldCents)}`] : []),
  ].join(", ");
}
