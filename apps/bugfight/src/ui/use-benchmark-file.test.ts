import type { ExtraFiles } from "@pocket-apps/core/data-file";
import { act, renderHook, waitFor } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import type { GameInfo } from "../game/game.ts";
import { createSelfTest, FIGHTS, type SelfTest } from "../game/self-test.ts";
import { useBenchmarkFile } from "./use-benchmark-file.ts";

/** The part of the game that the hook reads, with the self-test of this test. */
function fakeGame() {
  const listeners = new Set<() => void>();
  let test: SelfTest | null = null;
  return {
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    info: () => ({ selfTest: test?.info() ?? null }) as GameInfo,
    set(next: SelfTest | null) {
      test = next;
      for (const listener of listeners) listener();
    },
  };
}

function finished(): SelfTest {
  const test = createSelfTest();
  while (test.info().step !== null) test.end();
  return test;
}

it("writes each finished benchmark once into its own file", async () => {
  const game = fakeGame();
  const write = vi.fn<ExtraFiles["write"]>(() => Promise.resolve());
  const files = { read: vi.fn(), write, remove: vi.fn() } satisfies ExtraFiles;
  const { result } = renderHook(() => useBenchmarkFile(game, files));
  act(() => {
    game.set(createSelfTest());
  });
  expect(write).not.toHaveBeenCalled();
  expect(result.current).toBeNull();

  const done = finished();
  act(() => {
    game.set(done);
    // The game tells its listeners more often than something changes.
    game.set(done);
  });
  await waitFor(() => {
    expect(result.current).toBe("saved");
  });
  expect(write).toHaveBeenCalledOnce();
  const [name, content] = write.mock.calls[0]!;
  expect(name).toMatch(/^benchmark-\d{4}-\d\d-\d\dt\d\d-\d\d-\d\d\.json$/);
  const report = JSON.parse(await content.text()) as {
    lines: unknown[];
    device: object;
    frameLimit: string;
  };
  expect(report.lines).toHaveLength(FIGHTS.length + 1);
  expect(report.lines[0]).toEqual({
    level: FIGHTS[0]?.level,
    results: [1, 0.9].map((pixels) => ({
      pixels,
      picturesPerSecond: 0,
      late: 0,
      longest: 0,
      work: 0,
      mostWork: 0,
    })),
  });
  expect(report.frameLimit).toBe("60");
  expect(report.device).toMatchObject({ pixelRatio: window.devicePixelRatio });

  // The next one, when the folder does not take the file.
  write.mockRejectedValueOnce(new Error("No connection."));
  act(() => {
    game.set(null);
    game.set(finished());
  });
  await waitFor(() => {
    expect(result.current).toBe("failed");
  });
  expect(write).toHaveBeenCalledTimes(2);
});

it("writes nothing without a data folder", () => {
  const game = fakeGame();
  const { result } = renderHook(() => useBenchmarkFile(game, null));
  act(() => {
    game.set(finished());
  });
  expect(result.current).toBeNull();
  expect(renderHook(() => useBenchmarkFile(null, null)).result.current).toBeNull();
});
