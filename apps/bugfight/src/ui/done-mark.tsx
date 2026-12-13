import { Check } from "lucide-react";
import type { ReactNode } from "react";

/** The line with a green check mark on the tag of a thing on the workbench: Seven has it, or he uses it. */
export function DoneMark({ children }: { children: ReactNode }) {
  return (
    <span className="flex items-center justify-center gap-[0.3cqw] text-[#9fe07a]">
      <Check className="size-[1.2cqw]" />
      {children}
    </span>
  );
}
