/**
 * Pure touch-camera input helpers (#6).
 *
 * Kept as plain JS (node-safe, no DOM at module scope) so the pinch-zoom and
 * device-orientation math is unit-tested in `scripts/touch.test.mjs`.
 *
 * Sign conventions (matching `src/game/input.ts` and `src/game/sim.ts`):
 * - `zoomDelta`: positive zooms IN (same as scroll-up / `+` button),
 *   negative zooms OUT (same as scroll-down / `−` button).
 * - `lookX`: positive turns the camera RIGHT (same as dragging right,
 *   since `sim.ts` applies `yaw -= lookX * 0.00215`).
 * - `lookY`: positive pitches the camera DOWN (same as dragging down,
 *   since `sim.ts` applies `pitch -= lookY * 0.002`).
 */

/**
 * Pinch-zoom scale: 0.35 zoom units per 100 px of two-finger distance change,
 * matching one mouse-wheel tick (`±0.35` in `src/game/input.ts`).
 */
export const PINCH_ZOOM_PER_PX = 0.35 / 100;

/**
 * Look-pixel equivalent per degree of device tilt (`gamma` / `beta`).
 * At `sim.ts`'s ~0.002 rad/px look scale, 6 px/deg yields a comfortable
 * ~0.7× angular gain without jittering on handheld micro-tremor.
 */
export const ORIENTATION_LOOK_PER_DEG = 6;

/**
 * Compute a `zoomDelta` from two consecutive two-finger pinch distances (px).
 *
 * Spreading fingers apart (`nextDist > prevDist`) returns a positive delta
 * (zoom in); pinching closer (`nextDist < prevDist`) returns a negative delta
 * (zoom out). Returns `0` for non-finite or degenerate (`<= 0`) distances.
 *
 * @param {number} prevDist previous distance between the two pointers (px)
 * @param {number} nextDist current distance between the two pointers (px)
 * @returns {number}
 */
export function pinchZoomDelta(prevDist, nextDist) {
  if (
    typeof prevDist !== "number" ||
    typeof nextDist !== "number" ||
    !Number.isFinite(prevDist) ||
    !Number.isFinite(nextDist) ||
    prevDist <= 0 ||
    nextDist <= 0
  ) {
    return 0;
  }
  const delta = (nextDist - prevDist) * PINCH_ZOOM_PER_PX;
  return delta === 0 ? 0 : delta;
}

/**
 * Compute `{ lookX, lookY }` from a consecutive `deviceorientation` sample pair
 * (`gamma` = left/right tilt in degrees, `beta` = front/back tilt in degrees).
 *
 * Sign convention:
 * - Tilting right (`gamma > prevGamma`) increases `lookX` (turns camera right,
 *   matching dragging right on the scene).
 * - Tilting top of device up (`beta > prevBeta`) decreases `lookY` (pitches
 *   camera up); tilting down (`beta < prevBeta`) increases `lookY` (pitches down).
 *
 * Returns `null` if any angle is missing (`null`/`undefined`) or non-finite.
 *
 * @param {number | null | undefined} prevGamma
 * @param {number | null | undefined} prevBeta
 * @param {number | null | undefined} gamma
 * @param {number | null | undefined} beta
 * @returns {{ lookX: number, lookY: number } | null}
 */
export function orientationLookDelta(prevGamma, prevBeta, gamma, beta) {
  if (
    typeof prevGamma !== "number" ||
    typeof prevBeta !== "number" ||
    typeof gamma !== "number" ||
    typeof beta !== "number" ||
    !Number.isFinite(prevGamma) ||
    !Number.isFinite(prevBeta) ||
    !Number.isFinite(gamma) ||
    !Number.isFinite(beta)
  ) {
    return null;
  }
  const lookX = (gamma - prevGamma) * ORIENTATION_LOOK_PER_DEG;
  const lookY = -(beta - prevBeta) * ORIENTATION_LOOK_PER_DEG;
  return {
    lookX: lookX === 0 ? 0 : lookX,
    lookY: lookY === 0 ? 0 : lookY,
  };
}
