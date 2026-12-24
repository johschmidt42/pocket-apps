import { ArrowDownLeft, ArrowUpRight } from "lucide-react";

/** A round sign for money that came in (arrow to the account) or went out. */
export function FlowIcon({ cents }: { cents: number }) {
  const income = cents > 0;
  const Icon = income ? ArrowDownLeft : ArrowUpRight;
  return (
    <span
      aria-hidden="true"
      className={`flex size-9 shrink-0 items-center justify-center rounded-full ${income ? "bg-income/12 text-income" : "bg-expense/12 text-expense"}`}
    >
      <Icon className="size-4" />
    </span>
  );
}
