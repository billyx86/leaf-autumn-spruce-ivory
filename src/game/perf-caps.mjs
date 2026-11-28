/**
 * Coarse device-tier heuristic and scene draw caps (#7).
 *
 * The fight scene renders a crowd of multi-mesh figures plus a pool of hit
 * sparks. On lower-tier hardware or small phones we halve both pools so frame
 * time stays closer to 60 fps without changing gameplay, physics, or layout.
 *
 * Deliberately coarse and honest: we do NOT import THREE or probe WebGL here
 * because the GPU renderer string is only available after a WebGL context has
 * been created. Instead we inspect basic platform signals (`hardwareConcurrency`,
 * `deviceMemory`, `innerWidth`) at call time — never at module scope — so this
 * module stays plain JS, SSR-safe, and unit-testable in Node without DOM mocks.
 */

/** @typedef {"low" | "high"} DeviceTier */

/**
 * @typedef {Object} DeviceEnv
 * @property {number} [hardwareConcurrency]
 * @property {number} [devicePixelRatio]
 * @property {number} [deviceMemory]
 * @property {number} [innerWidth]
 * @property {boolean} [coarsePointer]
 */

/**
 * @typedef {Object} TierCaps
 * @property {4 | 8} crowdCount
 * @property {8 | 16} sparkPool
 */

/** Thresholds for the coarse `"low"` tier heuristic. */
export const LOW_TIER_THRESHOLDS = Object.freeze({
  maxCores: 4,
  maxMemoryGb: 4,
  maxSmallPhoneWidth: 480,
});

/**
 * Classify the current device as `"low"` or `"high"` tier.
 *
 * Returns `"low"` when ANY of the following holds:
 * - `hardwareConcurrency <= 4`
 * - `deviceMemory !== undefined && deviceMemory <= 4`
 * - `innerWidth <= 480` (small phone)
 *
 * Returns `"high"` otherwise (including SSR / unknown environments).
 * Defaults are read from `window`/`navigator` at call time only when a field
 * is not provided in `env`.
 *
 * @param {DeviceEnv} [env={}]
 * @returns {DeviceTier}
 */
export function getDeviceTier(env = {}) {
  const overrides = env && typeof env === "object" ? env : {};
  const hasWindow = typeof window !== "undefined";
  const nav = hasWindow ? window.navigator : undefined;

  const hardwareConcurrency =
    "hardwareConcurrency" in overrides
      ? overrides.hardwareConcurrency
      : nav?.hardwareConcurrency;

  const deviceMemory =
    "deviceMemory" in overrides
      ? overrides.deviceMemory
      : nav && "deviceMemory" in nav
        ? /** @type {{ deviceMemory?: number }} */ (nav).deviceMemory
        : undefined;

  const innerWidth =
    "innerWidth" in overrides
      ? overrides.innerWidth
      : hasWindow
        ? window.innerWidth
        : undefined;

  if (
    typeof hardwareConcurrency === "number" &&
    Number.isFinite(hardwareConcurrency) &&
    hardwareConcurrency <= LOW_TIER_THRESHOLDS.maxCores
  ) {
    return "low";
  }

  if (
    deviceMemory !== undefined &&
    typeof deviceMemory === "number" &&
    Number.isFinite(deviceMemory) &&
    deviceMemory <= LOW_TIER_THRESHOLDS.maxMemoryGb
  ) {
    return "low";
  }

  if (
    typeof innerWidth === "number" &&
    Number.isFinite(innerWidth) &&
    innerWidth <= LOW_TIER_THRESHOLDS.maxSmallPhoneWidth
  ) {
    return "low";
  }

  return "high";
}

/**
 * Return the crowd and spark pool caps for a given device tier.
 *
 * @param {DeviceTier} tier
 * @returns {TierCaps}
 */
export function capsForTier(tier) {
  if (tier === "low") {
    return { crowdCount: 4, sparkPool: 8 };
  }
  return { crowdCount: 8, sparkPool: 16 };
}
