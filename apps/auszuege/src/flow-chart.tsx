import { Bar, BarChart, CartesianGrid, ReferenceLine, XAxis, YAxis } from "@pocket-apps/ui/charts";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from "@pocket-apps/ui/components/chart";
import { FlowAmount } from "./flow-amount.tsx";
import { formatAxis, formatMonth } from "./format.ts";
import type { Flow } from "./statements.ts";

const CONFIG = {
  inCents: { label: "Eingang", color: "var(--income)" },
  outCents: { label: "Ausgang", color: "var(--expense)" },
};

/** "2024-03-31" → "März 2024", and a year stays as it is. */
const nameOf = (key: string) => (key.length === 4 ? key : formatMonth(key));

/** Bars up for the money that came in, bars down for the money that went out. */
export function FlowChart({ points }: { points: readonly (Flow & { key: string })[] }) {
  return (
    <ChartContainer config={CONFIG} className="aspect-auto h-60 w-full">
      <BarChart data={[...points]} stackOffset="sign" margin={{ top: 8, right: 8 }}>
        <CartesianGrid vertical={false} />
        <XAxis
          dataKey="key"
          tickLine={false}
          axisLine={false}
          minTickGap={24}
          tickFormatter={(key: string) => nameOf(key).replace(/^(\D{3})\D*/, "$1 ")}
        />
        <YAxis tickLine={false} axisLine={false} width={72} tickFormatter={formatAxis} />
        <ChartTooltip
          content={
            <ChartTooltipContent
              labelFormatter={(key) => (typeof key === "string" ? nameOf(key) : "")}
              formatter={(value, name) => (
                <div className="flex w-full justify-between gap-4">
                  <span className="text-muted-foreground">
                    {name === "inCents" ? CONFIG.inCents.label : CONFIG.outCents.label}
                  </span>
                  <FlowAmount cents={Number(value)} className="font-medium" />
                </div>
              )}
            />
          }
        />
        <ChartLegend content={<ChartLegendContent />} />
        <ReferenceLine y={0} stroke="var(--border)" />
        <Bar
          dataKey="inCents"
          stackId="flow"
          fill="var(--income)"
          maxBarSize={28}
          radius={[4, 4, 0, 0]}
          isAnimationActive={false}
        />
        <Bar
          dataKey="outCents"
          stackId="flow"
          fill="var(--expense)"
          maxBarSize={28}
          radius={[4, 4, 0, 0]}
          isAnimationActive={false}
        />
      </BarChart>
    </ChartContainer>
  );
}
