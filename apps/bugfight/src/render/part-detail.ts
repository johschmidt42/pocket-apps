import { type BufferGeometry, CapsuleGeometry, SphereGeometry } from "three";

/**
 * The number of segments around a full circle that the batches use. A few steps only: each step is one more geometry
 * in each batch.
 */
const STEPS = [8, 12, 16, 22, 28, 40];

/**
 * The segments around a full circle that a round shape needs at `diameter` device pixels on the screen: then its edge
 * is at most half a pixel from a true circle. With n segments, the edge is r·(1 − cos(π/n)) ≈ r·π²/(2n²) from the
 * circle, thus n ≥ π·√r = π·√(diameter / 2).
 *
 * Until 87.2 the limit was a quarter of a pixel. Half a pixel has 20 % fewer triangles in a wave, and 0.04 % of the
 * pixels of a frame change, at the edges of small balls (2026-12-18). The tablet then has less work with the triangles.
 */
export function segmentsFor(diameter: number): number {
  const needed = Math.PI * Math.sqrt(Math.max(diameter, 0) / 2);
  return STEPS.find((step) => step >= needed) ?? Number.POSITIVE_INFINITY;
}

/** The shapes with fewer segments, for each shape and each step. */
const made = new WeakMap<BufferGeometry, Map<number, BufferGeometry>>();

/**
 * `geometry` with fewer segments when it is small on the screen, or `geometry` itself. Only the balls (also a half ball
 * and a shell) and the capsules of the figures: they have nearly all the triangles of a wave of ants (2026-12-18: about
 * 1.4 of 1.65 million). A ball has 28 × 18 segments, about 900 triangles, also when it is an eye of 6 pixels.
 *
 * `pixels` is the number of device pixels of one unit of the shape on the screen: its largest scale in the scene times
 * the pixels of one unit of the scene.
 */
export function detailOf(geometry: BufferGeometry, pixels: number): BufferGeometry {
  let full: number;
  if (geometry instanceof SphereGeometry) {
    const { widthSegments, phiLength } = geometry.parameters;
    full = (widthSegments * 2 * Math.PI) / phiLength;
  } else if (geometry instanceof CapsuleGeometry) {
    full = geometry.parameters.radialSegments;
  } else return geometry;
  const segments = segmentsFor(2 * geometry.parameters.radius * pixels);
  const share = segments / full;
  if (share >= 1) return geometry;
  let steps = made.get(geometry);
  if (steps === undefined) {
    steps = new Map();
    made.set(geometry, steps);
  }
  let detail = steps.get(segments);
  if (detail === undefined) {
    detail = fewer(geometry, share);
    steps.set(segments, detail);
  }
  return detail;
}

/** A copy of a ball or a capsule with a share of its segments. */
function fewer(geometry: SphereGeometry | CapsuleGeometry, share: number): BufferGeometry {
  const of = (count: number, least: number) => Math.max(least, Math.ceil(count * share));
  if (geometry instanceof SphereGeometry) {
    const { radius, widthSegments, heightSegments, phiStart, phiLength, thetaStart, thetaLength } =
      geometry.parameters;
    return new SphereGeometry(
      radius,
      of(widthSegments, 3),
      of(heightSegments, 2),
      phiStart,
      phiLength,
      thetaStart,
      thetaLength,
    );
  }
  const { radius, height, capSegments, radialSegments, heightSegments } = geometry.parameters;
  return new CapsuleGeometry(
    radius,
    height,
    of(capSegments, 1),
    of(radialSegments, 3),
    heightSegments,
  );
}
