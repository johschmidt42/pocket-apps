import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "@pocket-apps/ui/charts";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@pocket-apps/ui/components/chart";
import { formatEuro } from "@pocket-apps/core/euro";
import { formatAxis, formatDay, formatMonth } from "./format.ts";

export type BalanceChartProps = {
  points: readonly { day: string; cents: number }[];
  color: string;
  label: string;
};

const dayOf = (time: number) => new Date(time).toISOString().slice(0, 10);

/** The day of a point, from the row that Recharts gives to the tooltip. */
function timeOf(row: unknown): string {
  return typeof row === "object" && row && "time" in row && typeof row.time === "number"
    ? formatDay(dayOf(row.time))
    : "";
}

/** The value of a depot over all years. The list of statements shows the values as text. */
export function BalanceChart({ points, color, label }: BalanceChartProps) {
  const rows = points.map(({ day, cents }) => ({ time: Date.parse(day), cents }));
  return (
    <ChartContainer config={{ cents: { label, color } }} className="aspect-auto h-52 w-full">
      <AreaChart data={rows} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
        <CartesianGrid vertical={false} />
        <XAxis
          dataKey="time"
          type="number"
          scale="time"
          domain={["dataMin", "dataMax"]}
          tickLine={false}
          axisLine={false}
          minTickGap={40}
          tickFormatter={(value: number) => formatMonth(dayOf(value)).replace(/^(\S{3})\S*/, "$1")}
        />
        <YAxis tickLine={false} axisLine={false} width={72} tickFormatter={formatAxis} />
        <ChartTooltip
          content={
            <ChartTooltipContent
              hideLabel
              formatter={(value, _name, item) => (
                <div className="flex w-full justify-between gap-4">
                  <span className="text-muted-foreground">{timeOf(item.payload)}</span>
                  <span className="font-medium tabular-nums">{formatEuro(Number(value))}</span>
                </div>
              )}
            />
          }
        />
        <Area
          dataKey="cents"
          type="linear"
          stroke={color}
          strokeWidth={2}
          fill={color}
          fillOpacity={0.12}
          dot={{ r: 2.5, fill: color, fillOpacity: 1 }}
          isAnimationActive={false}
        />
      </AreaChart>
    </ChartContainer>
  );
}
