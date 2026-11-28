/** Type surface for the plain-JS touch camera helpers in `touch.mjs`. */

export interface LookDelta {
  lookX: number;
  lookY: number;
}

/** Zoom delta per pixel of two-finger pinch distance change (~0.35 per 100 px). */
export const PINCH_ZOOM_PER_PX: number;

/** Look-pixel delta per degree of device tilt (`gamma` / `beta`). */
export const ORIENTATION_LOOK_PER_DEG: number;

/** Compute a wheel-equivalent `zoomDelta` from consecutive pinch distances (px). */
export function pinchZoomDelta(prevDist: number, nextDist: number): number;

/** Compute `{ lookX, lookY }` from consecutive `deviceorientation` angles, or `null` if missing. */
export function orientationLookDelta(
  prevGamma: number | null | undefined,
  prevBeta: number | null | undefined,
  gamma: number | null | undefined,
  beta: number | null | undefined,
): LookDelta | null;
