import { useState } from "react";
import { z } from "zod";

// Check marks of a list in one browser, for example the ingredients that the user has already.
// The browser keeps them in localStorage, as it keeps the theme and the language. They are not
// data: they do not sync to other devices, and without storage they last only until a reload.

/** The start of each storage key. The rest is the name of the list. */
export const CHECK_MARKS_KEY_PREFIX = "pocket-apps-checks:";

const savedSchema = z.array(z.string());

export type CheckMarks = {
  /** The IDs of the checked items, in the order of the checks. */
  checked: readonly string[];
  /** Checks an item, or removes its check. */
  setChecked: (id: string, checked: boolean) => void;
  /** Removes all checks of the list. */
  clear: () => void;
};

/**
 * The check marks of one list, kept in this browser. `list` names the list, with the app at the
 * start, for example `"rezepte/<recipe id>"`. When `list` changes, the hook shows the checks of
 * the new list.
 *
 * Use it only for marks that help while the page is open, never for data: the user loses them
 * when they clear the browser. IDs of items that no longer exist can stay in the storage. Count
 * only the IDs of items that the list still has.
 */
export function useCheckMarks(list: string): CheckMarks {
  const [state, setState] = useState(() => ({ list, checked: readChecks(list) }));
  // Another list in the same component (for example the next recipe): read its checks.
  const current = state.list === list ? state : { list, checked: readChecks(list) };
  if (current !== state) setState(current);

  function change(checked: readonly string[]) {
    setState({ list, checked });
    writeChecks(list, checked);
  }

  return {
    checked: current.checked,
    setChecked: (id, checked) => {
      const others = current.checked.filter((existing) => existing !== id);
      change(checked ? [...others, id] : others);
    },
    clear: () => {
      change([]);
    },
  };
}

function readChecks(list: string): readonly string[] {
  try {
    const text = window.localStorage.getItem(CHECK_MARKS_KEY_PREFIX + list);
    if (text === null) return [];
    const saved = savedSchema.safeParse(JSON.parse(text));
    return saved.success ? saved.data : [];
  } catch {
    // No storage, or no JSON: the list starts without checks.
    return [];
  }
}

function writeChecks(list: string, checked: readonly string[]): void {
  try {
    const key = CHECK_MARKS_KEY_PREFIX + list;
    if (checked.length === 0) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, JSON.stringify(checked));
  } catch {
    // The checks are a convenience. Without storage, they last only until a reload.
  }
}
