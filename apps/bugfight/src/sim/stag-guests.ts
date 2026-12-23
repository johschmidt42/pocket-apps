import { ANT_QUEEN } from "../content/enemies.ts";
import { STAG_BEETLE, type StagGuests } from "../content/stagbeetle.ts";
import type { Wave } from "../content/waves.ts";
import { addAnts } from "./ants.ts";
import { addBeetles, firstBeetleAttack } from "./beetles.ts";
import { addBombardiers, firstBombardierAttack } from "./bombardiers.ts";
import { addChafers, firstChaferAttack } from "./chafers.ts";
import { joinFight, ticksOf } from "./enemy-helpers.ts";
import type { Enemy, GameState, StagBeetle } from "./state.ts";
import { addWoodAnts } from "./woodants.ts";

/**
 * The guests at the sap of the stag beetle: other insects of chapter 2 that fight for it too, stronger ones in each phase
 * (`guests` in `STAG_BEETLE`), and rows of small calm ants. The ants do not spit, and one stone kills each of them: they are there
 * for the drops (the user, 2026-12-23). All of them come only while he walks, never in the middle of an attack.
 */

const { guests: GUESTS, ants: ANTS } = STAG_BEETLE;

/** The kinds of the guests, without the small ants. */
const GUEST_KINDS: ReadonlySet<Enemy["kind"]> = new Set([
  "chafer",
  "woodant",
  "bombardier",
  "beetle",
]);

const isGuest = ({ kind }: Enemy) => GUEST_KINDS.has(kind);
const isAnt = ({ kind }: Enemy) => kind === "ant";

/** The guests of a phase fly in, each kind in its own row. */
function callGuests(state: GameState, guests: StagGuests): void {
  const { top, beetleTop, chaferWidth } = GUESTS;
  const groups: Partial<Wave> = {};
  const join = (add: (members: Enemy[]) => void) => {
    const members: Enemy[] = [];
    add(members);
    joinFight(state, members);
  };
  if (guests.chafers !== undefined) {
    const chafers = { count: guests.chafers, top, width: chaferWidth };
    groups.chafers = chafers;
    state.attacks.chafer = firstChaferAttack();
    join((members) => {
      addChafers(chafers, members);
    });
  }
  if (guests.woodants !== undefined) {
    const woodants = { ...ANT_QUEEN.squad, top, columns: guests.woodants };
    groups.woodants = woodants;
    join((members) => {
      addWoodAnts(woodants, members);
    });
  }
  if (guests.bombardiers !== undefined) {
    const bombardiers = { count: guests.bombardiers, top };
    groups.bombardiers = bombardiers;
    state.attacks.bombardier = firstBombardierAttack();
    join((members) => {
      addBombardiers(bombardiers, members);
    });
  }
  if (guests.beetles !== undefined) {
    const beetles = { count: guests.beetles, top: beetleTop };
    groups.beetles = beetles;
    state.attacks.beetle = firstBeetleAttack();
    join((members) => {
      addBeetles(beetles, members);
    });
  }
  state.wave = { ...state.wave, ...groups };
}

/** A row of small calm ants flies in, under the guests. */
function callAnts(state: GameState): void {
  const ants = { ...ANT_QUEEN.squad, top: ANTS.top, columns: ANTS.count, calm: true };
  const members: Enemy[] = [];
  addAnts(ants, members);
  state.wave = { ...state.wave, ants };
  joinFight(state, members);
}

/** The times to the next guests and to the next ants: each one runs in each move of his, but not while some of them live. */
export function tickGuests(state: GameState, boss: StagBeetle): void {
  if (!state.enemies.some(isGuest)) boss.guestTicks -= 1;
  if (!state.enemies.some(isAnt)) boss.antTicks -= 1;
}

/** While he walks: the guests and the ants whose time is over come. */
export function letGuestsIn(state: GameState, boss: StagBeetle): void {
  if (boss.guestTicks <= 0) {
    boss.guestTicks = ticksOf(GUESTS.againSeconds);
    callGuests(state, GUESTS.phases[boss.phase]);
  }
  if (boss.antTicks <= 0) {
    boss.antTicks = ticksOf(ANTS.againSeconds);
    callAnts(state);
  }
}
