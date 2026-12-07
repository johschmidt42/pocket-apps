import { Input } from "@pocket-apps/ui/components/input";
import { Label } from "@pocket-apps/ui/components/label";
import { digitsOnly } from "./recipe-draft.ts";

export type SmallNumberProps = {
  id: string;
  label: string;
  /** The unit after the input, for example "Min.". Empty: no unit. */
  unit: string;
  maxLength: number;
  value: string;
  onChange: (value: string) => void;
};

/** A short input for a small whole number. It takes only digits. */
export function SmallNumber({ id, label, unit, maxLength, value, onChange }: SmallNumberProps) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>{label}</Label>
      <div className="flex items-center gap-2">
        <Input
          id={id}
          inputMode="numeric"
          maxLength={maxLength}
          className="w-20 text-center tabular-nums"
          value={value}
          placeholder="–"
          onChange={(event) => {
            onChange(digitsOnly(event.target.value));
          }}
        />
        {unit !== "" && <span className="text-sm text-muted-foreground">{unit}</span>}
      </div>
    </div>
  );
}
