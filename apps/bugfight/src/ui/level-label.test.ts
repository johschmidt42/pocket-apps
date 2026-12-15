import { describe, expect, it } from "vitest";
import { TEXTS } from "./texts.ts";

describe("the label of a level on the map", () => {
  it("names the bonuses that Seven got there, in both languages", () => {
    const got = (language: "en" | "de") => {
      const { bonusNames } = TEXTS[language];
      return [bonusNames.noDamage, bonusNames.allPollen];
    };
    expect(TEXTS.en.levelLabel(2, "The Entrance", true, true, got("en"))).toBe(
      "Level 2: The Entrance (cleared, no damage, all pollen, complete)",
    );
    // German nouns keep their capital letter.
    expect(TEXTS.de.levelLabel(2, "Der Eingang", true, false, got("de"))).toBe(
      "Level 2: Der Eingang (geschafft, ohne Schaden, alle Pollen)",
    );
    expect(TEXTS.de.levelLabel(3, "Die Gänge", false, false, [])).toBe("Level 3: Die Gänge");
  });
});
