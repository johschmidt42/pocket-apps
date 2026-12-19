import { useState } from "react";
import { ActionButton } from "./action-button.tsx";
import { useTexts } from "./texts.ts";

/** A window that can close is gone after this time, in milliseconds. */
const CLOSE_MS = 700;

/**
 * Closes the window. Calls `onStay(true)` if the window is still there a moment later, and `onStay(false)` when the player
 * leaves the game after that.
 */
function closeWindow(onStay: (stays: boolean) => void): void {
  const timer = setTimeout(() => {
    onStay(true);
  }, CLOSE_MS);
  // The system can also send the game to the background. When the player comes back, no hint must show.
  document.addEventListener(
    "visibilitychange",
    () => {
      clearTimeout(timer);
      onStay(false);
    },
    { once: true },
  );
  // With a change that is not saved yet, the browser asks first. If the player then stays, that is no problem of the
  // device.
  const onQuestion = () => {
    clearTimeout(timer);
  };
  window.addEventListener("beforeunload", onQuestion);
  window.close();
  setTimeout(() => {
    window.removeEventListener("beforeunload", onQuestion);
  }, CLOSE_MS);
}

/**
 * Closes the installed game (the user's wish, 2026-12-19). Not each system lets an app close its own window: then a hint
 * shows how to close it.
 */
export function ExitButton() {
  const texts = useTexts();
  const [stays, setStays] = useState(false);
  return (
    <>
      <ActionButton
        onClick={() => {
          closeWindow(setStays);
        }}
      >
        {texts.exit}
      </ActionButton>
      <p
        role="status"
        className="rounded-[0.5cqw] bg-[rgb(7_11_8/0.8)] px-[1cqw] py-[0.4cqw] text-[1.2cqw] empty:hidden"
      >
        {stays && texts.exitHint}
      </p>
    </>
  );
}
