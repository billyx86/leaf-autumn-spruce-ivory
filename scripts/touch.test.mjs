import assert from "node:assert/strict";
import { test } from "node:test";
import {
  ORIENTATION_LOOK_PER_DEG,
  orientationLookDelta,
  PINCH_ZOOM_PER_PX,
  pinchZoomDelta,
} from "../src/game/touch.mjs";

test("pinchZoomDelta returns positive delta (~0.35 per 100px) when spreading fingers", () => {
  const d = pinchZoomDelta(100, 200);
  assert.ok(Math.abs(d - 0.35) < 1e-9);
  assert.ok(Math.abs(pinchZoomDelta(150, 200) - 50 * PINCH_ZOOM_PER_PX) < 1e-9);
});

test("pinchZoomDelta returns negative delta when pinching fingers closer", () => {
  const d = pinchZoomDelta(200, 100);
  assert.ok(Math.abs(d + 0.35) < 1e-9);
});

test("pinchZoomDelta returns 0 when distance is unchanged", () => {
  assert.equal(pinchZoomDelta(120, 120), 0);
});

test("pinchZoomDelta returns 0 for non-finite or degenerate distances", () => {
  assert.equal(pinchZoomDelta(0, 100), 0);
  assert.equal(pinchZoomDelta(100, 0), 0);
  assert.equal(pinchZoomDelta(-20, 100), 0);
  assert.equal(pinchZoomDelta(100, -20), 0);
  assert.equal(pinchZoomDelta(Number.NaN, 100), 0);
  assert.equal(pinchZoomDelta(100, Number.NaN), 0);
  assert.equal(pinchZoomDelta(Number.POSITIVE_INFINITY, 100), 0);
  assert.equal(pinchZoomDelta(100, Number.NEGATIVE_INFINITY), 0);
});

test("orientationLookDelta maps right tilt (gamma+) to positive lookX", () => {
  const out = orientationLookDelta(0, 60, 10, 60);
  assert.deepEqual(out, {
    lookX: 10 * ORIENTATION_LOOK_PER_DEG,
    lookY: 0,
  });
  assert.ok(out.lookX > 0);
});

test("orientationLookDelta maps left tilt (gamma-) to negative lookX", () => {
  const out = orientationLookDelta(10, 60, 0, 60);
  assert.deepEqual(out, {
    lookX: -10 * ORIENTATION_LOOK_PER_DEG,
    lookY: 0,
  });
});

test("orientationLookDelta maps upward tilt (beta+) to negative lookY and downward tilt (beta-) to positive lookY", () => {
  const up = orientationLookDelta(0, 60, 0, 70);
  assert.deepEqual(up, {
    lookX: 0,
    lookY: -10 * ORIENTATION_LOOK_PER_DEG,
  });

  const down = orientationLookDelta(0, 70, 0, 60);
  assert.deepEqual(down, {
    lookX: 0,
    lookY: 10 * ORIENTATION_LOOK_PER_DEG,
  });
});

test("orientationLookDelta accepts zero angles without treating them as missing", () => {
  assert.deepEqual(orientationLookDelta(0, 0, 0, 0), { lookX: 0, lookY: 0 });
});

test("orientationLookDelta returns null when gamma or beta is missing or non-finite", () => {
  assert.equal(orientationLookDelta(null, 60, 10, 60), null);
  assert.equal(orientationLookDelta(0, null, 10, 60), null);
  assert.equal(orientationLookDelta(0, 60, null, 60), null);
  assert.equal(orientationLookDelta(0, 60, 10, null), null);
  assert.equal(orientationLookDelta(undefined, 60, 10, 60), null);
  assert.equal(orientationLookDelta(0, 60, Number.NaN, 60), null);
  assert.equal(orientationLookDelta(0, 60, 10, Number.POSITIVE_INFINITY), null);
});
