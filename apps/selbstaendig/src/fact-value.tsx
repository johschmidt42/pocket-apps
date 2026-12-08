import { LINK_CLASS } from "./link-class.ts";
import { linkText, shownValue, toLink, valueKind } from "./values.ts";

/** The value of a fact: an IBAN in groups of four, a web address or an e-mail address as a link. */
export function FactValue({ value }: { value: string }) {
  const text = shownValue(value);
  const kind = valueKind(value);
  switch (kind) {
    case "iban":
      return <span className="font-mono tabular-nums">{text}</span>;
    case "link":
      return (
        <a href={toLink(text) ?? undefined} target="_blank" rel="noreferrer" className={LINK_CLASS}>
          {linkText(text)}
        </a>
      );
    case "email":
      return (
        <a href={`mailto:${text}`} className={LINK_CLASS}>
          {text}
        </a>
      );
    case "text":
      return <span className="whitespace-pre-line">{text}</span>;
  }
}
