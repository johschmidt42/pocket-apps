import { expect, test } from "vitest";
import { nextScreen, type FlowEvent, type Screen } from "./flow.ts";

const SCREENS: Screen[] = [
  "title",
  "campaign",
  "setup",
  "specials",
  "talismans",
  "parts",
  "settings",
  "figures",
  "catalog",
  "sounds",
  "music",
  "benchmark",
  "playing",
  "workshop",
  "gear",
  "paused",
  "won",
  "lost",
];
const EVENTS: FlowEvent[] = [
  "campaign",
  "map",
  "setup",
  "specials",
  "talismans",
  "parts",
  "settings",
  "figures",
  "catalog",
  "sounds",
  "music",
  "benchmark",
  "back",
  "start",
  "pause",
  "resume",
  "quit",
  "win",
  "lose",
  "again",
  "shop",
  "gear",
  "bench",
  "halt",
  "fly",
];

/** All changes of the screen. Each other pair of screen and event changes nothing. */
const CHANGES: [Screen, FlowEvent, Screen][] = [
  ["title", "campaign", "campaign"],
  ["campaign", "back", "title"],
  ["campaign", "start", "playing"],
  ["paused", "map", "campaign"],
  ["won", "map", "campaign"],
  ["won", "setup", "setup"],
  ["lost", "setup", "setup"],
  ["paused", "setup", "setup"],
  ["lost", "map", "campaign"],
  ["title", "setup", "setup"],
  ["title", "settings", "settings"],
  ["setup", "back", "title"],
  ["setup", "parts", "parts"],
  ["parts", "back", "setup"],
  ["setup", "specials", "specials"],
  ["specials", "back", "setup"],
  ["setup", "talismans", "talismans"],
  ["talismans", "back", "setup"],
  ["settings", "back", "title"],
  ["settings", "figures", "figures"],
  ["figures", "back", "settings"],
  ["settings", "catalog", "catalog"],
  ["catalog", "back", "settings"],
  ["settings", "sounds", "sounds"],
  ["sounds", "back", "settings"],
  ["settings", "music", "music"],
  ["music", "back", "settings"],
  ["settings", "benchmark", "benchmark"],
  ["benchmark", "back", "settings"],
  ["setup", "start", "playing"],
  ["playing", "pause", "paused"],
  ["paused", "resume", "playing"],
  ["paused", "quit", "title"],
  ["playing", "win", "won"],
  ["playing", "lose", "lost"],
  ["won", "again", "playing"],
  ["lost", "again", "playing"],
  ["won", "quit", "title"],
  ["lost", "quit", "title"],
  ["playing", "shop", "workshop"],
  ["workshop", "map", "campaign"],
  ["campaign", "gear", "gear"],
  ["gear", "back", "campaign"],
  ["workshop", "gear", "gear"],
  ["gear", "bench", "workshop"],
  ["playing", "gear", "gear"],
  ["paused", "gear", "gear"],
  ["gear", "halt", "paused"],
  ["gear", "fly", "playing"],
];

test.each(CHANGES)("on the screen %s, the event %s gives the screen %s", (screen, event, next) => {
  expect(nextScreen(screen, event)).toBe(next);
});

test("an event that does not fit the screen changes nothing", () => {
  const others = SCREENS.flatMap((screen) =>
    EVENTS.filter((event) => !CHANGES.some(([from, on]) => from === screen && on === event)).map(
      (event) => ({ screen, event }),
    ),
  );
  expect(others).toHaveLength(SCREENS.length * EVENTS.length - CHANGES.length);
  for (const { screen, event } of others) {
    expect(nextScreen(screen, event)).toBe(screen);
  }
});
