import { Banknote, CreditCard, Landmark, LineChart, Lock, PiggyBank } from "lucide-react";
import { accountColor } from "./colors.ts";
import type { AccountKind } from "./schema.ts";

const ICONS = {
  giro: Landmark,
  savings: PiggyBank,
  fixed: Lock,
  card: CreditCard,
  other: Banknote,
  depot: LineChart,
} as const satisfies Record<AccountKind, unknown>;

/** The icon of the kind of an account, in the color of the account. */
export function AccountBadge({ kind, index }: { kind: AccountKind; index: number }) {
  const Icon = ICONS[kind];
  return (
    <span
      className={`flex size-11 shrink-0 items-center justify-center rounded-2xl ${accountColor(index).badge}`}
    >
      <Icon aria-hidden="true" className="size-5" />
    </span>
  );
}
