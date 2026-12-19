import type { ExtraFiles } from "@pocket-apps/core/data-file";
import { useEffect, useState } from "react";
import type { Game } from "../game/game.ts";
import type { SelfTestInfo } from "../game/self-test.ts";

/** How far the file of the last benchmark is. Null before the end of the first one, and without a data folder. */
export type BenchmarkSave = "saving" | "saved" | "failed" | null;

/** One decimal is enough, and the file stays easy to read. */
const round = (value: number) => Math.round(value * 10) / 10;

/** The text of the file: the device, the picture and the lines of the table. */
function reportOf({ lines, limit }: SelfTestInfo, at: string): string {
  const report = {
    version: __POCKET_APP__.version,
    at,
    device: {
      browser: navigator.userAgent,
      touchPoints: navigator.maxTouchPoints,
      window: [window.innerWidth, window.innerHeight],
      pixelRatio: window.devicePixelRatio,
      fullscreen: document.fullscreenElement !== null,
      // The canvas of the game, at full resolution.
      field: document.querySelector("canvas")?.clientWidth ?? null,
    },
    // "60", or "screen" for a picture in each frame of the screen.
    frameLimit: limit,
    lines: lines.map(({ level, results }) => ({
      level,
      results: results.map(({ pixels, late, ...result }) => ({
        pixels,
        picturesPerSecond: round(result.picturesPerSecond),
        late,
        longest: round(result.longest),
        work: round(result.work),
        mostWork: round(result.mostWork),
      })),
    })),
  };
  return `${JSON.stringify(report, null, 2)}\n`;
}

/**
 * Writes the table of each finished benchmark into its own extra file in the data folder, for example
 * `bugfight/benchmark-2026-12-19t10-31-05.json` (the user's wish, 2026-12-19: no more photos of the table). The data file
 * does not know these files: nothing in the game reads them.
 */
export function useBenchmarkFile(
  game: Pick<Game, "subscribe" | "info"> | null,
  files: ExtraFiles | null,
): BenchmarkSave {
  const [save, setSave] = useState<BenchmarkSave>(null);
  useEffect(() => {
    if (game === null || files === null) return;
    const isDone = () => game.info().selfTest?.step === null;
    let written = isDone();
    return game.subscribe(() => {
      if (isDone() === written) return;
      written = !written;
      const { selfTest } = game.info();
      if (!written || selfTest === null) return;
      const at = new Date().toISOString();
      // A name has only lowercase letters, digits and hyphens.
      const name = `benchmark-${at.slice(0, 19).toLowerCase().replaceAll(":", "-")}.json`;
      setSave("saving");
      files.write(name, new Blob([reportOf(selfTest, at)], { type: "application/json" })).then(
        () => {
          setSave("saved");
        },
        () => {
          setSave("failed");
        },
      );
    });
  }, [game, files]);
  return save;
}
