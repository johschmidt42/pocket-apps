import { expect, it, vi } from "vitest";
import { NEW_PROGRESS, progressBefore } from "../content/campaign.ts";
import { TICKS_PER_SECOND } from "../sim/field.ts";
import { createState } from "../sim/state.ts";
import { createPlayLog } from "./play-log.ts";

it("writes one line for each thing that counts for the balance, and keeps all lines", () => {
  const write = vi.fn<(line: string) => void>();
  const log = createPlayLog(write);
  const state = createState(1);
  log.started(null, NEW_PROGRESS, state, "normal");
  state.tick = 10 * TICKS_PER_SECOND;
  state.score = 12;
  state.dropped = 20;
  state.round.budget = 40;
  state.round.number = 1;
  state.round.count = 4;
  state.player.spots = 6;
  log.happened(
    [
      { type: "player-hit" },
      { type: "special-fired", kind: "rocket", x: 0, y: 0 },
      { type: "wave-done", number: 1 },
      { type: "drop-caught", kind: "shield", x: 0, y: 0, gained: 1 },
      { type: "special-empty" },
    ],
    state,
  );
  log.stalled(0.4129, state);
  state.over = "won";
  const after = { ...progressBefore("toolbox"), pollen: 14 };
  log.ended(state, { noDamage: 2, allPollen: 0, gained: 14, pouch: 3, thistle: 4 }, after);
  log.bought("strength", { ...after, pollen: 160 }, { ...after, pollen: 10 });
  // The deadly hit is one hit.
  log.happened([{ type: "player-hit" }, { type: "player-died" }], state);
  state.over = "lost";
  log.ended(state, null, after);
  state.over = null;
  log.ended(state, null, after);

  log.happened([{ type: "acorn-broken", x: 0, y: 0 }], state);
  log.happened([{ type: "scarab-saved", x: 0, y: 0 }], state);
  log.wore("split", {
    ...after,
    ways: { pierce: 1, split: 2, sight: 1 },
    forks: {
      core: "split",
      coat: "chili",
      barrel: "single",
      drum: "plain",
      top: "sight",
      trigger: "plain",
    },
    specials: { owned: ["rocket", "silk"], worn: ["silk", "rocket"], places: 2 },
    talismans: { owned: ["horn"], worn: ["horn"], places: 1 },
  });

  const lines = log.text().split("\n");
  expect(write.mock.calls.map(([line]) => line)).toEqual(lines);
  expect(lines[0]).toMatch(/^START free play: fire power 1, starts with 7 spots \| has pollen 0/);
  expect(lines[1]).toBe("  10.0s hit: 6 spots left (wave 1)");
  expect(lines[2]).toBe("  10.0s wave 1 of 4 done: pollen 12 of 20 fallen (level: 40), 6 spots");
  expect(lines[3]).toBe("  10.0s drop caught: shield");
  expect(lines[4]).toBe("  10.0s PICTURE LATE: 413 ms");
  expect(lines[5]).toMatch(
    /^WON after 10\.0s, hits 1, special shots 1, pollen 12 of 20 fallen \(level: 40\), bonus 2 \(no damage\) \+ 0 \(all pollen\), new 14, pouch 3, thistle 4 \| has pollen 14/,
  );
  expect(lines[6]).toMatch(/^BOUGHT strength for 150 \| has pollen 10/);
  expect(lines[7]).toMatch(/^ {2}10\.0s hit/);
  expect(lines[8]).toMatch(/^LOST after 10\.0s, hits 2, .*fallen \(level: 40\) \| has pollen 14/);
  expect(lines[9]).toMatch(/^LEFT after 10\.0s/);
  expect(lines[10]).toBe("  10.0s hit: the acorn cap flew off, 6 spots left");
  expect(lines[0]).toMatch(
    /charges \+0, core plain, .*top none, trigger plain, special silk \+0, talisman none$/,
  );
  expect(lines[11]).toBe("  10.0s the scarab amulet saved Seven, 6 spots now");
  expect(lines[12]).toMatch(
    /^USES split \| .*core split 2, coat chili, barrel single, drum plain, top sight 1, trigger plain, special silk \+0 and rocket \+0, talisman horn$/,
  );
});
