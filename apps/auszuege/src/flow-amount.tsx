import { formatSigned } from "./format.ts";

/** An amount with its sign: green if the money came in, red if it went out. */
export function FlowAmount({ cents, className = "" }: { cents: number; className?: string }) {
  const color = cents > 0 ? "text-income" : cents < 0 ? "text-expense" : "text-muted-foreground";
  return (
    <span className={`shrink-0 tabular-nums ${color} ${className}`}>{formatSigned(cents)}</span>
  );
}
