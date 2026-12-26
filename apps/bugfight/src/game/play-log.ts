import type { Difficulty } from "../content/difficulties.ts";
import type { CampaignLevel } from "../content/campaign.ts";
import type { LevelResult } from "./game.ts";
import type { CampaignProgress } from "../schema.ts";
import type { SimEvent } from "../sim/events.ts";
import { UPGRADE_NAMES } from "../content/upgrades.ts";
import { TICKS_PER_SECOND } from "../sim/field.ts";
import type { GameState } from "../sim/state.ts";

/**
 * The log of the play (the address option `?log`; the user's wish, 2026-12-12): one line for each thing that counts for
 * the balance, for example the pollen and the spots at the end of a level. Each line goes to the console of the browser.
 * The menus have a button that copies all lines. The log lives only in the tab: a reload starts a new one.
 */
export type PlayLog = {
  /** A game starts. `level`: its level of the campaign, or null in the free play. */
  started: (
    level: CampaignLevel | null,
    progress: CampaignProgress,
    state: GameState,
    difficulty: Difficulty,
  ) => void;
  /** The events of one picture of a running game. */
  happened: (events: readonly SimEvent[], state: GameState) => void;
  /** A picture came late: the game stood still for this time. */
  stalled: (seconds: number, state: GameState) => void;
  /**
   * A game is over, or the player left it. `result`: the pollen of this one won level of the campaign (not the sums of a
   * journey). `progress`: after the level.
   */
  ended: (
    state: GameState,
    result: Pick<LevelResult, "noDamage" | "allPollen" | "gained" | "pouch" | "thistle"> | null,
    progress: CampaignProgress,
  ) => void;
  /** The player bought something in a workshop. */
  bought: (item: string, before: CampaignProgress, after: CampaignProgress) => void;
  /** The player changed his gear on the map. */
  wore: (item: string, after: CampaignProgress) => void;
  /** All lines so far. */
  text: () => string;
};

/** The time of the game in seconds, for example "41.3s". */
const timeOf = (state: GameState): string => `${(state.tick / TICKS_PER_SECOND).toFixed(1)}s`;

/** What Seven has: the same words at the start of each game and after each purchase. */
function kitOf(progress: CampaignProgress): string {
  const { pollen, spots, upgrades, powers, forks, ways, specials, talismans } = progress;
  const wayOf = (way: string) => {
    const step = Object.entries(ways).find(([name]) => name === way)?.[1];
    return step === undefined ? way : `${way} ${String(step)}`;
  };
  return [
    `pollen ${String(pollen)}`,
    `spots ${String(spots)}`,
    ...UPGRADE_NAMES.map((name) => `${name} +${String(upgrades[name])}`),
    `core ${wayOf(forks.core)}`,
    `coat ${wayOf(forks.coat)}`,
    `barrel ${wayOf(forks.barrel)}`,
    `drum ${wayOf(forks.drum)}`,
    `top ${wayOf(forks.top)}`,
    `trigger ${wayOf(forks.trigger)}`,
    `special ${specials.worn.length === 0 ? "none" : specials.worn.map((one) => `${one} +${String(powers[one] ?? 0)}`).join(" and ")}`,
    `talisman ${talismans.worn.length === 0 ? "none" : talismans.worn.join(" and ")}`,
  ].join(", ");
}

export function createPlayLog(write: (line: string) => void): PlayLog {
  const lines: string[] = [];
  /** The hits of Seven and his special shots in this game. */
  let hits = 0;
  let specials = 0;
  const add = (line: string) => {
    lines.push(line);
    write(line);
  };
  const pollenOf = ({ score, dropped, round }: GameState) =>
    `pollen ${String(score)} of ${String(dropped)} fallen${round.budget === null ? "" : ` (level: ${String(round.budget)})`}`;

  return {
    started(level, progress, state, difficulty) {
      hits = 0;
      specials = 0;
      const name = level === null ? "free play" : `${level.id} (${difficulty})`;
      add(
        `START ${name}: fire power ${String(state.player.level)}, starts with ${String(state.player.spots)} spots | has ${kitOf(progress)}`,
      );
    },
    happened(events, state) {
      const spots = String(state.player.spots);
      for (const event of events) {
        // A deadly hit is a "player-hit" too: "player-died" comes after it and gets no line.
        if (event.type === "player-hit") {
          hits += 1;
          add(`  ${timeOf(state)} hit: ${spots} spots left (wave ${String(state.round.number)})`);
        } else if (event.type === "acorn-broken") {
          add(`  ${timeOf(state)} hit: the acorn cap flew off, ${spots} spots left`);
        } else if (event.type === "scarab-saved") {
          add(`  ${timeOf(state)} the scarab amulet saved Seven, ${spots} spots now`);
        } else if (event.type === "wave-done") {
          add(
            `  ${timeOf(state)} wave ${String(event.number)} of ${String(state.round.count)} done: ${pollenOf(state)}, ${spots} spots`,
          );
        } else if (event.type === "drop-caught") {
          add(`  ${timeOf(state)} drop caught: ${event.kind}`);
        } else if (event.type === "talisman-worked") {
          add(`  ${timeOf(state)} talisman worked: ${event.talisman}`);
        } else if (event.type === "special-fired") {
          specials += 1;
        }
      }
    },
    stalled(seconds, state) {
      add(`  ${timeOf(state)} PICTURE LATE: ${String(Math.round(seconds * 1000))} ms`);
    },
    ended(state, result, progress) {
      const counts = `${timeOf(state)}, hits ${String(hits)}, special shots ${String(specials)}, ${pollenOf(state)}`;
      const gain =
        result === null
          ? ""
          : `, bonus ${String(result.noDamage)} (no damage) + ${String(result.allPollen)} (all pollen), new ${String(result.gained)}, pouch ${String(result.pouch)}, thistle ${String(result.thistle)}`;
      add(
        `${state.over === null ? "LEFT" : state.over.toUpperCase()} after ${counts}${gain} | has ${kitOf(progress)}`,
      );
    },
    bought(item, before, after) {
      add(`BOUGHT ${item} for ${String(before.pollen - after.pollen)} | has ${kitOf(after)}`);
    },
    wore(item, after) {
      add(`USES ${item} | has ${kitOf(after)}`);
    },
    text: () => lines.join("\n"),
  };
}
