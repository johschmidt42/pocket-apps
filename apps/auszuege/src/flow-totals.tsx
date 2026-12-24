import { FlowAmount } from "./flow-amount.tsx";
import type { Flow } from "./statements.ts";

/** The sum that came in and the sum that went out, in one line. */
export function FlowTotals({ flow }: { flow: Flow }) {
  return (
    <span className="flex gap-3 font-medium">
      <FlowAmount cents={flow.inCents} />
      <FlowAmount cents={flow.outCents} />
    </span>
  );
}
