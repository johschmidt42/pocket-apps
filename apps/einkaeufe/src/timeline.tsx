import { formatEuro } from "@pocket-apps/core/euro";
import { useWidth } from "@pocket-apps/core/use-width";
import { Button } from "@pocket-apps/ui/components/button";
import { useRef } from "react";
import { countText, formatDay, monthName, MONTHS } from "./format.ts";
import { amountOf, byMonth, type Period } from "./purchases.ts";
import type { Purchase } from "./schema.ts";
import { placeOf, scaleTop, unitsOf } from "./timeline-scale.ts";

export type TimelineProps = {
  period: Period;
  /** The purchases of the period. */
  purchases: readonly Purchase[];
  /** A click on a month in the view of a year. */
  onMonth: (month: number) => void;
  /** A click on a purchase in the view of a month. */
  onOpen: (purchaseId: string) => void;
};

/** The space above the scale for the text of its top, the scale, and the labels below, in px. */
const TOP = 20;
const PLOT = 104;
const HEIGHT = TOP + PLOT + 24;
const BASE = TOP + PLOT;

/** The classes of a button above the drawing: no text, as large as its part of the axis. */
const HIT = "size-full rounded-lg p-0 hover:bg-foreground/5 dark:hover:bg-foreground/10";

/**
 * When the user went shopping: a line with a dot for each purchase at its day. The height is the
 * amount. In the view of a year, a click on a month opens it. In the view of a month, a click on
 * a purchase opens it. The list of the page shows the same purchases as text.
 */
export function Timeline({ period, purchases, onMonth, onOpen }: TimelineProps) {
  const box = useRef<HTMLDivElement>(null);
  const width = useWidth(box);
  const units = unitsOf(period);
  const unit = width / units;
  const top = scaleTop(purchases);
  const x = (purchase: Purchase) => placeOf(purchase, period) * unit;
  const y = (purchase: Purchase) => BASE - (Math.max(0, amountOf(purchase)) / top) * PLOT;

  return (
    <div ref={box} className="w-full">
      {width > 0 && (
        <svg
          role="group"
          aria-label="Zeitstrahl"
          width={width}
          height={HEIGHT}
          className="block overflow-visible"
        >
          {purchases.length > 0 && (
            <>
              <text x={0} y={TOP - 7} className="fill-muted-foreground text-xs tabular-nums">
                {formatEuro(top)}
              </text>
              {[TOP, TOP + PLOT / 2].map((line) => (
                <line
                  key={line}
                  x1={0}
                  x2={width}
                  y1={line}
                  y2={line}
                  strokeDasharray="2 4"
                  className="stroke-border"
                />
              ))}
            </>
          )}
          <line x1={0} x2={width} y1={BASE} y2={BASE} className="stroke-muted-foreground/50" />
          {axisLabels(period, units).map((label) => (
            <text
              key={label.at}
              x={(label.at + 0.5) * unit}
              y={BASE + 17}
              textAnchor="middle"
              className="fill-muted-foreground text-xs"
            >
              {width < 480 ? label.short : label.long}
            </text>
          ))}
          {purchases.map((purchase) => (
            <g key={purchase.id} aria-hidden="true">
              <line
                x1={x(purchase)}
                x2={x(purchase)}
                y1={BASE}
                y2={y(purchase)}
                strokeWidth={2}
                className="stroke-primary/35"
              />
              <circle cx={x(purchase)} cy={y(purchase)} r={4.5} className="fill-primary" />
            </g>
          ))}
          {/* Real buttons above the drawing: they work with the keyboard and with a finger. */}
          {period.month === null
            ? byMonth(purchases).map((group) => {
                const text = `${monthName(group.month)}: ${countText(group.purchases.length)}, ${formatEuro(group.cents)}`;
                return (
                  <foreignObject
                    key={group.month}
                    x={(group.month - 1) * unit}
                    y={0}
                    width={unit}
                    height={HEIGHT}
                  >
                    <Button
                      variant="ghost"
                      className={HIT}
                      aria-label={text}
                      title={text}
                      onClick={() => {
                        onMonth(group.month);
                      }}
                    />
                  </foreignObject>
                );
              })
            : purchases.map((purchase) => {
                const text = `${formatDay(purchase.date)}: ${purchase.store}, ${formatEuro(amountOf(purchase))}`;
                const hit = Math.max(unit, 16);
                return (
                  <foreignObject
                    key={purchase.id}
                    x={x(purchase) - hit / 2}
                    y={0}
                    width={hit}
                    height={HEIGHT}
                  >
                    <Button
                      variant="ghost"
                      className={HIT}
                      aria-label={text}
                      title={text}
                      onClick={() => {
                        onOpen(purchase.id);
                      }}
                    />
                  </foreignObject>
                );
              })}
        </svg>
      )}
    </div>
  );
}

type AxisLabel = { at: number; short: string; long: string };

/** The labels below the axis: each month, or each fifth day. */
function axisLabels(period: Period, units: number): AxisLabel[] {
  if (period.month === null) {
    return MONTHS.map((name, at) => ({ at, short: name.slice(0, 1), long: name.slice(0, 3) }));
  }
  return Array.from({ length: units }, (_, at) => at)
    .filter((at) => at === 0 || (at + 1) % 5 === 0)
    .map((at) => ({ at, short: `${String(at + 1)}.`, long: `${String(at + 1)}.` }));
}
