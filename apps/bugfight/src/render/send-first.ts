import type { BufferAttribute } from "three";

/**
 * The first `items` of an attribute changed: only these go to the graphics chip, not the whole room. For a shape that
 * an effect writes again for each picture. With no items, nothing goes there: a range of the length 0 would send the
 * whole room, because WebGL reads 0 as "to the end".
 */
export function sendFirst(attribute: BufferAttribute, items: number): void {
  if (items <= 0) return;
  attribute.clearUpdateRanges();
  attribute.addUpdateRange(0, Math.min(items, attribute.count) * attribute.itemSize);
  attribute.needsUpdate = true;
}
