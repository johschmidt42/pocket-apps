// How the app shows and copies the value of a fact. A fact has no type in the data file: the app
// reads the kind from the text.

/** What a value is. The screen shows each kind in its own way. */
export type ValueKind = "iban" | "link" | "email" | "text";

const IBAN = /^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
/** A web address without "https://", for example "github.com/name". Only common endings count. */
const BARE_DOMAIN = /^(?:[a-z0-9-]+\.)+(?:de|com|dev|org|net|io|eu|app|info)(?:[/?#]\S*)?$/i;

function withoutSpaces(text: string): string {
  return text.replaceAll(/\s/g, "");
}

/** True for an IBAN in capital letters without spaces. Checks the check digits (ISO 7064, mod 97). */
function isIban(text: string): boolean {
  if (!IBAN.test(text)) return false;
  // The first four characters go to the end. A letter counts as two digits: A is 10, Z is 35.
  let rest = 0;
  for (const char of text.slice(4) + text.slice(0, 4)) {
    const number = parseInt(char, 36);
    rest = (rest * (number > 9 ? 100 : 10) + number) % 97;
  }
  return rest === 1;
}

/** True for a web address that a link can open: `http://…` or `https://…`, without spaces. */
export function isLink(text: string): boolean {
  if (/\s/.test(text) || !/^https?:\/\//i.test(text)) return false;
  return URL.canParse(text);
}

/**
 * The web address of a text, or `null` if the text is not one. A text without "https://" gets it,
 * if it looks like a web address: "github.com/name" gives "https://github.com/name".
 */
export function toLink(text: string): string | null {
  const trimmed = text.trim();
  if (isLink(trimmed)) return trimmed;
  return BARE_DOMAIN.test(trimmed) ? `https://${trimmed}` : null;
}

/** The German text that tells why a typed link is wrong, or `null`. An empty field is not wrong. */
export function linkError(typed: string): string | null {
  if (typed.trim() === "" || toLink(typed) !== null) return null;
  return "Gib eine Web-Adresse ein, zum Beispiel https://example.com, oder lass das Feld leer.";
}

/** True for a text that looks like an e-mail address. */
export function isEmail(text: string): boolean {
  return EMAIL.test(text);
}

export function valueKind(value: string): ValueKind {
  const text = value.trim();
  if (isIban(withoutSpaces(text).toUpperCase())) return "iban";
  if (toLink(text) !== null) return "link";
  if (isEmail(text)) return "email";
  return "text";
}

/** An IBAN in groups of four characters: "DE02 1203 0000 0000 2020 51". */
export function formatIban(value: string): string {
  return (
    withoutSpaces(value)
      .toUpperCase()
      .match(/.{1,4}/g)
      ?.join(" ") ?? ""
  );
}

/** The value as the screen shows it. */
export function shownValue(value: string): string {
  return valueKind(value) === "iban" ? formatIban(value) : value.trim();
}

/** A web address as the screen shows it: without "https://" and without the slash at the end. */
export function linkText(link: string): string {
  return link.replace(/^https?:\/\//i, "").replace(/\/$/, "");
}

/** The value in one line, for the closed group: a web address is short, an address has commas. */
export function previewText(value: string): string {
  const text = shownValue(value);
  return valueKind(value) === "link" ? linkText(text) : text.replaceAll(/\s*\n\s*/g, ", ");
}

/** The text for the clipboard. An IBAN has no spaces: each bank form accepts it. */
export function copyText(value: string): string {
  return valueKind(value) === "iban" ? withoutSpaces(value).toUpperCase() : value.trim();
}

/** An ISO day as a German date: "2024-01-23" gives "23.01.2024". */
export function formatDay(day: string): string {
  const [year = "", month = "", date = ""] = day.split("-");
  return `${date}.${month}.${year}`;
}

/** Today as an ISO day in the time zone of the device. */
export function todayIso(now: Date = new Date()): string {
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${String(now.getFullYear())}-${month}-${day}`;
}

/**
 * The time of an earlier value as text: "23.01.2024 bis 01.02.2026". `until` is the first day of
 * the next value. A day that is not known is left out: "bis 01.02.2026", "ab 23.01.2024" or "".
 */
export function rangeText(from: string | null, until: string | null): string {
  if (from !== null && until !== null) return `${formatDay(from)} bis ${formatDay(until)}`;
  if (until !== null) return `bis ${formatDay(until)}`;
  if (from !== null) return `ab ${formatDay(from)}`;
  return "";
}

/**
 * The days between which the first day at `position` of `days` must lie, so that the days stay in
 * order. `days` are the first days of the values of a fact or of the states of a group, the newest
 * first. A day of `null` is not known. `null` as a limit: no limit.
 */
export function dayLimits(
  days: readonly (string | null)[],
  position: number,
): { min: string | null; max: string | null } {
  const known = (day: string | null) => day !== null;
  return {
    min: days.slice(position + 1).find(known) ?? null,
    max: days.slice(0, position).reverse().find(known) ?? null,
  };
}

/**
 * The German text that tells why `day` is not between `min` and `max`, or `null` if it is. A day
 * or a limit of `null` is never wrong. `thing` names what the days belong to.
 */
export function dayError(
  day: string | null,
  min: string | null,
  max: string | null,
  thing: "Stand" | "Wert",
): string | null {
  if (day === null) return null;
  if (min !== null && day < min) {
    return `Der ${thing} davor gilt seit ${formatDay(min)}. Wähle diesen Tag oder einen späteren.`;
  }
  if (max !== null && day > max) {
    return `Der nächste ${thing} gilt seit ${formatDay(max)}. Wähle diesen Tag oder einen früheren.`;
  }
  return null;
}
