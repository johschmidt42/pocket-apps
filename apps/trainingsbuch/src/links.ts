// The official page of each built-in workout. See "A link to the page of each workout" in
// docs/decisions.md.
import type { Workout } from "./workouts.ts";

/** A page on the web about one workout. `site` is the name of the website for the link text. */
export type WorkoutLink = { url: string; site: string };

/**
 * The Girls and Hero workouts whose page on crossfit.com does not have the ID of the workout as
 * its name. From the lists crossfit.com/heroes and crossfit.com/girls-23lknwd, December 2026.
 * `null`: crossfit.com has no page for the workout. The list "Heroes" links "Scooter" to the page
 * of "Paul Pena".
 */
const CROSSFIT_PAGES: Readonly<Record<string, string | null>> = {
  chad: "chad1000x",
  "city-100": "city-100-hero",
  dt: "dt-new",
  holleyman: "holleyman-new",
  hoover: "hoover-hero",
  "jacks-triangle": "jacks-triangle-h",
  jj: "j-j",
  "operation-red-wings": "operationredwings",
  "paul-pena": "scooter",
  scooter: null,
  "swift-1-1": "swift11",
  "the-don": "the-don-hero",
  "the-seven": "the-seven-new",
  tj: "t-j",
  tpt9000: "tpt9000-hero",
  tumilson: "tumilson-hero",
  tup: "t-u-p",
  white: "white-hero",
  whitt: "whitt-hero",
  woehlke: "woehlke-hero",
};

/** "open-24-1" → year 2024, workout 1. Parts such as 15.1a or 23.2b are on the page of the number. */
const OPEN_ID = /^open-(\d{2})-(\d)[ab]?$/;

/**
 * The official page of a built-in workout: crossfit.com for The Girls and the Hero workouts,
 * games.crossfit.com for the Open. `null` for an own workout and for a workout without a page.
 */
export function workoutLink(workout: Workout): WorkoutLink | null {
  switch (workout.category) {
    case "girls":
    case "hero": {
      const page = Object.hasOwn(CROSSFIT_PAGES, workout.id)
        ? (CROSSFIT_PAGES[workout.id] ?? null)
        : workout.id;
      return page === null
        ? null
        : { url: `https://www.crossfit.com/benchmark/${page}`, site: "crossfit.com" };
    }
    case "open": {
      const match = OPEN_ID.exec(workout.id);
      if (!match) return null;
      const [, year = "", number = ""] = match;
      return {
        url: `https://games.crossfit.com/workouts/open/20${year}/${number}`,
        site: "games.crossfit.com",
      };
    }
    case "own":
      return null;
  }
}
