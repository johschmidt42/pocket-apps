import { z } from "zod";

/**
 * A kind of thing that Seven owns and carries: his special weapons and his talismans. `owned`: all that he bought.
 * `worn`: what he carries now, at most `places` of them. The player changes it on the map and in a workshop ("Gear").
 */
export type Slots<T> = { owned: T[]; worn: T[]; places: number };

/** The schema of the slots of one kind of thing, for the data file. */
export function slotsSchema<T extends string>(thing: z.ZodType<T>) {
  return z.object({
    owned: z.array(thing),
    worn: z.array(thing),
    places: z.number().int().min(1),
  });
}

/**
 * Seven carries this thing now. A thing that he does not own, or that he carries already, changes nothing. With no free
 * place, it takes the place of the thing that he carries for the longest time.
 */
export function wear<T>(slots: Slots<T>, thing: T): Slots<T> {
  if (!slots.owned.includes(thing) || slots.worn.includes(thing)) return slots;
  return { ...slots, worn: [...slots.worn, thing].slice(-slots.places) };
}

/** Seven takes this thing off: its place is empty. */
export function takeOff<T>(slots: Slots<T>, thing: T): Slots<T> {
  return { ...slots, worn: slots.worn.filter((other) => other !== thing) };
}

/** Seven gets this thing, and carries it at once. */
export function gain<T>(slots: Slots<T>, thing: T): Slots<T> {
  return slots.owned.includes(thing)
    ? wear(slots, thing)
    : wear({ ...slots, owned: [...slots.owned, thing] }, thing);
}

/** One more place: Seven carries the first thing that he owns and does not carry. */
export function withPlace<T>(slots: Slots<T>): Slots<T> {
  const more = { ...slots, places: slots.places + 1 };
  const next = slots.owned.find((thing) => !slots.worn.includes(thing));
  return next === undefined ? more : wear(more, next);
}
