import { describe, expect, it } from "vitest";
import { presetGroups } from "./presets.ts";
import { GROUP_ICON_CLASSES, GROUP_ICONS, groupIconName, listIconName } from "./group-icon.ts";

describe("groupIconName", () => {
  it("gives each preset group its own icon", () => {
    const names = presetGroups().map((group) => groupIconName(group.title));

    expect(names).toEqual(["tax", "tax-office", "account", "card", "adviser", "address", "web"]);
    expect(names.every((name) => name in GROUP_ICONS)).toBe(true);
    expect(new Set(names.map((name) => GROUP_ICON_CLASSES[name])).size).toBe(names.length);
  });

  it("ignores upper and lower case", () => {
    expect(groupIconName("BANKEN")).toBe("account");
  });

  it("gives a folder for an unknown title", () => {
    expect(groupIconName("Versicherungen")).toBe("other");
  });
});

describe("listIconName", () => {
  it("gives a group the icon of its title, and a partner the icon of its list", () => {
    expect(listIconName("groups", "Steuer")).toBe("tax");
    expect(listIconName("clients", "Steuer GmbH")).toBe("client");
    expect(listIconName("platforms", "Bank Portal")).toBe("platform");
  });
});
