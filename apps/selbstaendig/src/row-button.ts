// A tap anywhere on a row opens the dialog of the row: a finger hits a row more easily than a small
// button. The pencil of the row is the sign for it. The row of a document is an exception:
// its link opens the document, and a finger that misses the link must not open the dialog.

/**
 * The classes of the pencil of a row: its tap area covers the whole row. The row needs the class
 * `relative`. A press does not move the button: each `translate`, also one of 0, makes the button
 * the box of its tap area. Then the area shrinks while the finger is down, and the tap is lost.
 */
export const ROW_BUTTON_CLASS =
  "after:absolute after:inset-0 after:rounded-[inherit] active:not-aria-[haspopup]:translate-none";

/** The classes of another control in such a row, for example a link: it stays above the tap area. */
export const ABOVE_ROW_CLASS = "relative z-10";

/**
 * The class of a note in such a row: the user can select its text with the mouse. A tap with a
 * finger on the note opens the dialog.
 */
export const NOTE_CLASS = "pointer-fine:relative pointer-fine:z-10";

/** The classes of an element with links in such a row: its links stay above the tap area. */
export const LINKS_ABOVE_ROW_CLASS = "[&_a]:relative [&_a]:z-10";
