// ISIN and WKN: the numbers of a security.

/** The number without spaces, in capital letters: "lu18 2922 0216" → "LU1829220216". */
export function cleanId(text: string): string {
  return text.replace(/\s/g, "").toUpperCase();
}

/** True for six letters or digits. A WKN has no check digit. */
export function isWkn(text: string): boolean {
  return /^[A-Z0-9]{6}$/.test(text);
}

/**
 * True for an ISIN with the right check digit (ISO 6166). Thus a wrong digit from the AI or from
 * the keyboard shows. Letters count as two digits (A = 10), then the Luhn sum must end with 0.
 */
export function isIsin(text: string): boolean {
  if (!/^[A-Z]{2}[A-Z0-9]{9}[0-9]$/.test(text)) return false;
  const digits = Array.from(text, (char) => String(Number.parseInt(char, 36))).join("");
  const sum = Array.from(digits)
    .toReversed()
    .map(Number)
    .map((digit, index) => (index % 2 === 0 ? digit : digit * 2))
    .reduce((total, value) => total + (value > 9 ? value - 9 : value), 0);
  return sum % 10 === 0;
}
