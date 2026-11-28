/** Type surface for the plain-JS device-tier cap helper in `perf-caps.mjs`. */

export type DeviceTier = "low" | "high";

export interface DeviceEnv {
  hardwareConcurrency?: number;
  devicePixelRatio?: number;
  deviceMemory?: number;
  innerWidth?: number;
  coarsePointer?: boolean;
}

export interface TierCaps {
  crowdCount: 4 | 8;
  sparkPool: 8 | 16;
}

export const LOW_TIER_THRESHOLDS: Readonly<{
  maxCores: number;
  maxMemoryGb: number;
  maxSmallPhoneWidth: number;
}>;

/** Classify a device into `"low"` or `"high"` tier using coarse platform signals. */
export function getDeviceTier(env?: DeviceEnv): DeviceTier;

/** Return the crowd and spark pool caps for a device tier. */
export function capsForTier(tier: DeviceTier): TierCaps;
