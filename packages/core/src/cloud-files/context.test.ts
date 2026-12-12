import { describe, expect, it } from "vitest";
import { browserCloudFiles } from "./context.ts";
import { CLOUD_SERVICES } from "./types.ts";

describe("the clouds of the browser", () => {
  it.each(CLOUD_SERVICES)("%s is one object for all dialogs", (service) => {
    expect(browserCloudFiles(service).service).toBe(service);
    expect(browserCloudFiles(service)).toBe(browserCloudFiles(service));
  });
});
