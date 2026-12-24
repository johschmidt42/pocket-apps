import type { SimEvent } from "../sim/events.ts";
import { bottleEffects, isBottleEvent } from "./bottle-effects.ts";
import { isRollEvent, rollEffects } from "./roller-effects.ts";
import { baleEffects, isBaleEvent } from "./bale-effects.ts";
import { caveHazardEffects, isCaveHazardEvent } from "./cave-hazard-effects.ts";
import { deathwatchEffects, isDeathwatchEvent } from "./deathwatch-effects.ts";
import { caddisEffects, isCaddisEvent } from "./caddis-effects.ts";
import { isWalkingLeafEvent, walkingLeafEffects } from "./walkingleaf-effects.ts";
import { harvestmanEffects, isHarvestmanEvent } from "./harvestman-effects.ts";
import { isPearlEvent, pearlEffects } from "./pearl-effects.ts";
import { coalEffects, isCoalEvent } from "./coal-effects.ts";
import { isPicnicEvent, picnicEffects } from "./picnic-effects.ts";
import { isPondEvent, pondEffects } from "./pond-weather-effects.ts";
import { cellarHazardEffects, isCellarHazardEvent } from "./cellar-hazard-effects.ts";
import { isLonglegsEvent, longlegsEffects } from "./longlegs-effects.ts";
import { isLightfolkEvent, lightfolkEffects } from "./lightfolk-effects.ts";
import { harvesterEffects, isHarvesterEvent } from "./harvester-effects.ts";
import { isPestEvent, pestEffects } from "./pests-effects.ts";
import { frostEffects, isFrostEvent } from "./frost-effects.ts";
import { isKiteEvent, kiteEffects } from "./kite-effects.ts";
import { chestnutEffects, isChestnutEvent } from "./chestnut-effects.ts";
import { hunterEffects, isHunterEvent } from "./hunters-effects.ts";
import { isSpinnerEvent, spinnerEffects } from "./spinners-effects.ts";
import { isSwimmerEvent, swimmerEffects } from "./swimmer-effects.ts";
import { crawlerEffects, isCrawlerEvent } from "./crawler-effects.ts";
import { isSwarmEvent, swarmEffects } from "./swarm-effects.ts";
import { hopperEffects, isHopperEvent } from "./hoppers-effects.ts";
import { caveJumperEffects, isCaveJumperEvent } from "./cave-jumpers-effects.ts";
import { isIvyGuestEvent, ivyGuestEffects } from "./ivy-guests-effects.ts";
import { autumnFlierEffects, isAutumnFlierEvent } from "./autumn-fliers-effects.ts";
import { dancerEffects, isDancerEvent } from "./dancer-effects.ts";
import { centipedeEffects, isCentipedeEvent } from "./centipede-effects.ts";
import { isShopEvent, shopEffects } from "./shop-effects.ts";
import { guestEffects, isGuestEvent } from "./guest-effects.ts";
import { ambushEffects, isAmbushEvent } from "./ambush-effects.ts";
import { flyEffects, isFlyEvent } from "./fly-effects.ts";
import { dragonflyEffects, isDragonflyEvent } from "./dragonfly-effects.ts";
import { countEffects, isCountEvent } from "./count-effects.ts";
import { atlasMothEffects, isAtlasMothEvent } from "./atlasmoth-effects.ts";
import { bikerEffects, isBikerEvent } from "./blackbiker-effects.ts";
import { isWatchmanEvent, watchmanEffects } from "./watchman-effects.ts";
import { fogCrowEffects, isFogCrowEvent } from "./fogcrow-effects.ts";
import { divaEffects, isDivaEvent } from "./diva-effects.ts";
import { drillEffects, isDrillEvent } from "./drillmaster-effects.ts";
import { flylordEffects, isFlylordEvent } from "./flylord-effects.ts";
import { greenKnightEffects, isGreenKnightEvent } from "./greenknight-effects.ts";
import { greatWeaverEffects, isGreatWeaverEvent } from "./greatweaver-effects.ts";
import { ironEffects, isIronEvent } from "./iron-effects.ts";
import { isRoachKingEvent, roachKingEffects } from "./roachking-effects.ts";
import { isStagEvent, stagEffects } from "./stag-effects.ts";
import { isThornKingEvent, thornKingEffects } from "./thornking-effects.ts";
import { isWaspQueenEvent, waspQueenEffects } from "./waspqueen-effects.ts";
import { giantMosquitoEffects, isGiantMosquitoEvent } from "./giantmosquito-effects.ts";
import type { Particles } from "./particles.ts";

/**
 * The effects of the events that belong together, for example all events of one boss: each group has its own file
 * (`*-effects.ts`). The other events are in `effects.ts`. A new group needs only a line in `GROUPS`.
 */

/** One group: which events it has, and what an event shows. */
type Group<E extends SimEvent> = {
  isMine: (event: SimEvent) => event is E;
  /** Shows the event. Returns the shake of the screen (0 to 1), or null if the event is not of this group. */
  show: (event: SimEvent, particles: Particles) => number | null;
};

function group<E extends SimEvent>(
  isMine: (event: SimEvent) => event is E,
  effects: (event: E, particles: Particles) => number,
): Group<E> {
  return { isMine, show: (event, particles) => (isMine(event) ? effects(event, particles) : null) };
}

const GROUPS = [
  group(isGreenKnightEvent, greenKnightEffects),
  group(isGreatWeaverEvent, greatWeaverEffects),
  group(isThornKingEvent, thornKingEffects),
  group(isIronEvent, ironEffects),
  group(isStagEvent, stagEffects),
  group(isAmbushEvent, ambushEffects),
  group(isFlyEvent, flyEffects),
  group(isBottleEvent, bottleEffects),
  group(isDragonflyEvent, dragonflyEffects),
  group(isAtlasMothEvent, atlasMothEffects),
  group(isBikerEvent, bikerEffects),
  group(isWatchmanEvent, watchmanEffects),
  group(isFogCrowEvent, fogCrowEffects),
  group(isDivaEvent, divaEffects),
  group(isCountEvent, countEffects),
  group(isDrillEvent, drillEffects),
  group(isFlylordEvent, flylordEffects),
  group(isRoachKingEvent, roachKingEffects),
  group(isGiantMosquitoEvent, giantMosquitoEffects),
  group(isWaspQueenEvent, waspQueenEffects),
  group(isRollEvent, rollEffects),
  group(isBaleEvent, baleEffects),
  group(isCaveHazardEvent, caveHazardEffects),
  group(isGuestEvent, guestEffects),
  group(isPicnicEvent, picnicEffects),
  group(isCrawlerEvent, crawlerEffects),
  group(isHopperEvent, hopperEffects),
  group(isCaveJumperEvent, caveJumperEffects),
  group(isIvyGuestEvent, ivyGuestEffects),
  group(isAutumnFlierEvent, autumnFlierEffects),
  group(isSwarmEvent, swarmEffects),
  group(isDancerEvent, dancerEffects),
  group(isPearlEvent, pearlEffects),
  group(isCoalEvent, coalEffects),
  group(isPondEvent, pondEffects),
  group(isCellarHazardEvent, cellarHazardEffects),
  group(isShopEvent, shopEffects),
  group(isLonglegsEvent, longlegsEffects),
  group(isSwimmerEvent, swimmerEffects),
  group(isLightfolkEvent, lightfolkEffects),
  group(isHarvesterEvent, harvesterEffects),
  group(isPestEvent, pestEffects),
  group(isFrostEvent, frostEffects),
  group(isKiteEvent, kiteEffects),
  group(isChestnutEvent, chestnutEffects),
  group(isHunterEvent, hunterEffects),
  group(isSpinnerEvent, spinnerEffects),
  group(isCentipedeEvent, centipedeEffects),
  group(isHarvestmanEvent, harvestmanEffects),
  group(isDeathwatchEvent, deathwatchEffects),
  group(isCaddisEvent, caddisEffects),
  group(isWalkingLeafEvent, walkingLeafEffects),
];

/** The events of all groups. */
type GroupEvent = (typeof GROUPS)[number] extends Group<infer E> ? E : never;

/** True if a group shows this event. */
export function isGroupEvent(event: SimEvent): event is GroupEvent {
  return GROUPS.some(({ isMine }) => isMine(event));
}

/** Shows an event of a group. Returns the shake of the screen (0 to 1). */
export function groupEffects(event: GroupEvent, particles: Particles): number {
  for (const { show } of GROUPS) {
    const shake = show(event, particles);
    if (shake !== null) return shake;
  }
  return 0;
}
