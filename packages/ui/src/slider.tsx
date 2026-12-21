import { Slider as SliderPrimitive } from "radix-ui";
import type { ComponentProps } from "react";
import { cn } from "./lib/utils.ts";

export type SliderProps = Omit<
  ComponentProps<typeof SliderPrimitive.Root>,
  "value" | "defaultValue" | "onValueChange"
> & {
  /** The name of the value for a screen reader, for example "Music". */
  label: string;
  value: number;
  onValueChange: (value: number) => void;
  /** The value as a text for a screen reader, for example "70 %". Without it, the reader says the number. */
  valueText?: string;
};

/**
 * A slider for one number, with the look of the shadcn slider (`radix-ui`). The shadcn slider gives its thumb no name:
 * a screen reader says only "slider". This one gives the thumb the `label`. The arrow keys, Page Up, Page Down, Home and
 * End move it. Style it from outside with `className`: the parts have `data-slot="slider-track"`, `"slider-range"` and
 * `"slider-thumb"`.
 */
export function Slider({
  label,
  value,
  onValueChange,
  valueText,
  className,
  ...props
}: SliderProps) {
  return (
    <SliderPrimitive.Root
      data-slot="slider"
      value={[value]}
      onValueChange={(values) => {
        const [next] = values;
        if (next !== undefined) onValueChange(next);
      }}
      className={cn(
        "relative flex w-full touch-none items-center select-none data-disabled:opacity-50",
        className,
      )}
      {...props}
    >
      <SliderPrimitive.Track
        data-slot="slider-track"
        className="relative h-3 w-full grow overflow-hidden rounded-4xl bg-muted"
      >
        <SliderPrimitive.Range
          data-slot="slider-range"
          className="absolute h-full bg-primary select-none"
        />
      </SliderPrimitive.Track>
      <SliderPrimitive.Thumb
        data-slot="slider-thumb"
        aria-label={label}
        aria-valuetext={valueText}
        className="block size-4 shrink-0 cursor-grab rounded-4xl border border-primary bg-background shadow-sm ring-ring/50 transition-colors select-none hover:ring-4 focus-visible:ring-4 focus-visible:outline-hidden active:cursor-grabbing pointer-coarse:size-8"
      />
    </SliderPrimitive.Root>
  );
}
