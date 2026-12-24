import { FlowAmount } from "./flow-amount.tsx";
import { FlowIcon } from "./flow-icon.tsx";
import type { Flow } from "./statements.ts";

/** Two colored boxes side by side: what came in, and what went out. */
export function FlowTiles({ flow }: { flow: Flow }) {
  return (
    <dl className="grid grid-cols-1 gap-3 min-[24rem]:grid-cols-2">
      {[
        { label: "Eingang", cents: flow.inCents, sign: 1, box: "bg-income/8" },
        { label: "Ausgang", cents: flow.outCents, sign: -1, box: "bg-expense/8" },
      ].map(({ label, cents, sign, box }) => (
        <div key={label} className={`flex min-w-0 flex-col gap-2 rounded-2xl p-3 ${box}`}>
          <dt className="flex items-center gap-2 text-sm font-medium">
            <FlowIcon cents={sign} />
            {label}
          </dt>
          <dd className="text-xl font-semibold tracking-tight">
            <FlowAmount cents={cents} />
          </dd>
        </div>
      ))}
    </dl>
  );
}
