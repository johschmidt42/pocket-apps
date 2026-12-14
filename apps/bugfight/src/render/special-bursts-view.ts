import { Group } from "three";
import { SPECIAL_WEAPONS, type SpecialWeapon } from "../content/weapons.ts";
import { burstTypeOf, isSpecialBurst, type SimEvent } from "../sim/events.ts";
import { SPECIAL_LOOKS, type BurstLook, type BurstPicture } from "./special-looks.ts";
import { LAYER } from "./stage.ts";

/**
 * The bursts of the special weapons: one burst for each event of a burst. The look of each special weapon
 * (`special-looks.ts`) makes and moves its burst, for example the flash and the spines of the rocket. The sparks, the
 * smoke and the bits come from `effects.ts`.
 */
export type SpecialBurstsView = {
  object: Group;
  update: (events: SimEvent[], seconds: number) => void;
  /** Removes all bursts. For a new game. */
  reset: () => void;
  dispose: () => void;
};

/** One burst in the picture, and its age in seconds. */
type Burst = { picture: BurstPicture; holder: Group; seconds: number };

export function createSpecialBurstsView(): SpecialBurstsView {
  const object = new Group();
  object.name = "special-bursts";
  object.position.z = LAYER.particles - 5;

  /** The look of the burst of each special weapon. The view makes it for the first burst of the weapon. */
  const looks = new Map<SpecialWeapon, BurstLook>();
  const lookOf = (kind: SpecialWeapon): BurstLook => {
    let look = looks.get(kind);
    if (look === undefined) {
      look = SPECIAL_LOOKS[kind].burst();
      looks.set(kind, look);
    }
    return look;
  };
  let bursts: Burst[] = [];

  const remove = (burst: Burst) => {
    object.remove(burst.holder);
    burst.picture.dispose();
  };
  const clear = () => {
    for (const burst of bursts) remove(burst);
    bursts = [];
  };

  return {
    object,
    update(events, seconds) {
      for (const event of events) {
        if (!isSpecialBurst(event)) continue;
        for (const kind of SPECIAL_WEAPONS) {
          if (event.type !== burstTypeOf(kind)) continue;
          const picture = lookOf(kind).add(event.x, event.y);
          // The look moves its group: the power of the weapon makes it larger around its middle.
          const holder = new Group();
          holder.position.copy(picture.group.position);
          holder.scale.setScalar(event.size);
          picture.group.position.set(0, 0, 0);
          holder.add(picture.group);
          object.add(holder);
          bursts.push({ picture, holder, seconds: 0 });
        }
      }
      bursts = bursts.filter((burst) => {
        burst.seconds += seconds;
        const alive = burst.picture.move(burst.seconds);
        if (!alive) remove(burst);
        return alive;
      });
    },
    reset: clear,
    dispose() {
      clear();
      for (const look of looks.values()) look.dispose();
      looks.clear();
    },
  };
}
