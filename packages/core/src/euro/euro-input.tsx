import { Input } from "@pocket-apps/ui/components/input";
import type { ComponentProps } from "react";

export type EuroInputProps = Omit<ComponentProps<typeof Input>, "inputMode"> & {
  /** The classes of the box around the input, for example its width. */
  boxClassName?: string;
  /** True if the amount can be negative: the number pad of an iPhone has no minus. */
  signed?: boolean;
};

/** An input for an amount in euros, with the sign "€" at its right end. */
export function EuroInput({
  boxClassName = "",
  className = "",
  signed = false,
  ...props
}: EuroInputProps) {
  return (
    <div className={`relative ${boxClassName}`}>
      <Input
        inputMode={signed ? "text" : "decimal"}
        className={`pr-8 text-right tabular-nums ${className}`}
        {...props}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-sm text-muted-foreground"
      >
        €
      </span>
    </div>
  );
}
