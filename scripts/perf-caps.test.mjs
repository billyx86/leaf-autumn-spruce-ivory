import assert from "node:assert/strict";
import { test } from "node:test";
import {
  capsForTier,
  getDeviceTier,
  LOW_TIER_THRESHOLDS,
} from "../src/game/perf-caps.mjs";

test("defaults to high tier when no signals are available (SSR / Node)", () => {
  assert.equal(getDeviceTier(), "high");
  assert.equal(getDeviceTier({}), "high");
});

test("high-spec desktop/tablet env resolves to high tier", () => {
  assert.equal(
    getDeviceTier({
      hardwareConcurrency: 8,
      deviceMemory: 8,
      devicePixelRatio: 2,
      innerWidth: 1280,
      coarsePointer: false,
    }),
    "high",
  );
  assert.equal(
    getDeviceTier({
      hardwareConcurrency: 6,
      deviceMemory: 6,
      innerWidth: 768,
      coarsePointer: true,
    }),
    "high",
  );
});

test("hardwareConcurrency <= 4 resolves to low tier", () => {
  assert.equal(getDeviceTier({ hardwareConcurrency: 2, innerWidth: 1440 }), "low");
  assert.equal(
    getDeviceTier({
      hardwareConcurrency: LOW_TIER_THRESHOLDS.maxCores,
      deviceMemory: 16,
      innerWidth: 1920,
    }),
    "low",
  );
  assert.equal(
    getDeviceTier({
      hardwareConcurrency: LOW_TIER_THRESHOLDS.maxCores + 1,
      deviceMemory: 8,
      innerWidth: 1280,
    }),
    "high",
  );
});

test("deviceMemory <= 4 resolves to low tier, undefined does not", () => {
  assert.equal(
    getDeviceTier({ hardwareConcurrency: 8, deviceMemory: 2, innerWidth: 1280 }),
    "low",
  );
  assert.equal(
    getDeviceTier({
      hardwareConcurrency: 8,
      deviceMemory: LOW_TIER_THRESHOLDS.maxMemoryGb,
      innerWidth: 1280,
    }),
    "low",
  );
  assert.equal(
    getDeviceTier({
      hardwareConcurrency: 8,
      deviceMemory: LOW_TIER_THRESHOLDS.maxMemoryGb + 2,
      innerWidth: 1280,
    }),
    "high",
  );
  assert.equal(
    getDeviceTier({
      hardwareConcurrency: 8,
      deviceMemory: undefined,
      innerWidth: 1280,
    }),
    "high",
  );
});

test("small phone innerWidth <= 480 resolves to low tier", () => {
  assert.equal(
    getDeviceTier({ hardwareConcurrency: 8, deviceMemory: 8, innerWidth: 375 }),
    "low",
  );
  assert.equal(
    getDeviceTier({
      hardwareConcurrency: 8,
      deviceMemory: 8,
      innerWidth: LOW_TIER_THRESHOLDS.maxSmallPhoneWidth,
    }),
    "low",
  );
  assert.equal(
    getDeviceTier({
      hardwareConcurrency: 8,
      deviceMemory: 8,
      innerWidth: LOW_TIER_THRESHOLDS.maxSmallPhoneWidth + 1,
    }),
    "high",
  );
});

test("non-finite values are ignored rather than tripping low tier", () => {
  assert.equal(
    getDeviceTier({
      hardwareConcurrency: Number.NaN,
      deviceMemory: Number.NaN,
      innerWidth: Number.POSITIVE_INFINITY,
    }),
    "high",
  );
});

test("capsForTier returns halved pools for low tier and full pools for high tier", () => {
  assert.deepEqual(capsForTier("low"), { crowdCount: 4, sparkPool: 8 });
  assert.deepEqual(capsForTier("high"), { crowdCount: 8, sparkPool: 16 });
});

test("capsForTier returns fresh objects on each call", () => {
  const a = capsForTier("low");
  const b = capsForTier("low");
  assert.notEqual(a, b);
  a.crowdCount = 8;
  assert.equal(capsForTier("low").crowdCount, 4);
});
