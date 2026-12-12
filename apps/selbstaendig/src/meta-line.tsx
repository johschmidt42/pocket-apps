import { NOTE_CLASS } from "./row-button.ts";

type MetaLineProps = {
  /** When the value applies, for example "seit 27.10.2026", or an empty text. */
  time: string;
  /** The note of the value, or an empty text. */
  note: string;
};

/** The small line below a value: when the value applies and its note, with a dot between them. */
export function MetaLine({ time, note }: MetaLineProps) {
  if (time === "" && note === "") return null;
  return (
    <p className="text-[0.8125rem] leading-relaxed text-muted-foreground">
      {time !== "" && <span>{time}</span>}
      {time !== "" && note !== "" && <span aria-hidden="true"> · </span>}
      {note !== "" && <span className={NOTE_CLASS}>{note}</span>}
    </p>
  );
}
