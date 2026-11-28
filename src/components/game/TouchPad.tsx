"use client";

import { useEffect, useRef, useState } from "react";
import { input } from "@/game/input";
import { orientationLookDelta, pinchZoomDelta } from "@/game/touch.mjs";

type Point = { x: number; y: number };

function stickFromEvent(el: HTMLElement, e: React.PointerEvent) {
  const r = el.getBoundingClientRect();
  const cx = r.left + r.width / 2;
  const cy = r.top + r.height / 2;
  let x = (e.clientX - cx) / (r.width * 0.5);
  let y = (e.clientY - cy) / (r.height * 0.5);
  const m = Math.hypot(x, y);
  if (m > 1) {
    x /= m;
    y /= m;
  }
  input.joyX = x;
  input.joyY = y;
}

function twoPointerDistance(pointers: Map<number, Point>): number | null {
  if (pointers.size !== 2) return null;
  const iter = pointers.values();
  const a = iter.next().value;
  const b = iter.next().value;
  if (!a || !b) return null;
  return Math.hypot(b.x - a.x, b.y - a.y);
}

export function TouchPad() {
  const pointers = useRef<Map<number, Point>>(new Map());
  const pinchDist = useRef<number | null>(null);
  const orientLast = useRef<{ gamma: number; beta: number } | null>(null);
  const [orientOn, setOrientOn] = useState(false);
  const [orientHint, setOrientHint] = useState<string | null>(null);

  useEffect(() => {
    if (!orientOn || typeof window === "undefined") return;
    orientLast.current = null;

    const onOrient = (e: DeviceOrientationEvent) => {
      if (e.gamma == null || e.beta == null) {
        if (orientLast.current === null) {
          setOrientOn(false);
          setOrientHint("Look not available");
        }
        return;
      }
      if (orientLast.current !== null) {
        const delta = orientationLookDelta(
          orientLast.current.gamma,
          orientLast.current.beta,
          e.gamma,
          e.beta,
        );
        if (delta) {
          input.lookX += delta.lookX;
          input.lookY += delta.lookY;
        }
      }
      orientLast.current = { gamma: e.gamma, beta: e.beta };
    };

    window.addEventListener("deviceorientation", onOrient);
    return () => {
      window.removeEventListener("deviceorientation", onOrient);
      orientLast.current = null;
    };
  }, [orientOn]);

  useEffect(() => {
    if (!orientHint || typeof window === "undefined") return;
    const id = window.setTimeout(() => setOrientHint(null), 3000);
    return () => window.clearTimeout(id);
  }, [orientHint]);

  const handleToggleOrient = async () => {
    if (orientOn) {
      setOrientOn(false);
      setOrientHint(null);
      return;
    }
    setOrientHint(null);

    if (
      typeof window === "undefined" ||
      typeof window.DeviceOrientationEvent === "undefined"
    ) {
      setOrientHint("Look not available");
      return;
    }

    const OrientCtor = window.DeviceOrientationEvent as typeof DeviceOrientationEvent & {
      requestPermission?: () => Promise<"granted" | "denied">;
    };
    if (typeof OrientCtor.requestPermission === "function") {
      try {
        const res = await OrientCtor.requestPermission();
        if (res !== "granted") {
          setOrientHint("Look not available");
          return;
        }
      } catch {
        setOrientHint("Look not available");
        return;
      }
    }

    setOrientOn(true);
  };

  const releasePointer = (pointerId: number) => {
    pointers.current.delete(pointerId);
    pinchDist.current = twoPointerDistance(pointers.current);
  };

  return (
    <div className="pointer-events-none absolute inset-0 md:hidden">
      <div
        className="pointer-events-auto absolute inset-0 touch-none"
        onPointerDown={(e) => {
          if ((e.target as HTMLElement).closest("[data-touch-ui]")) return;
          (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
          pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
          pinchDist.current = twoPointerDistance(pointers.current);
        }}
        onPointerMove={(e) => {
          const prev = pointers.current.get(e.pointerId);
          if (!prev) return;
          pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

          if (pointers.current.size === 1) {
            input.lookX += e.clientX - prev.x;
            input.lookY += e.clientY - prev.y;
          } else if (pointers.current.size === 2) {
            const nextDist = twoPointerDistance(pointers.current);
            if (pinchDist.current !== null && nextDist !== null) {
              input.zoomDelta += pinchZoomDelta(pinchDist.current, nextDist);
            }
            pinchDist.current = nextDist;
          }
        }}
        onPointerUp={(e) => {
          releasePointer(e.pointerId);
        }}
        onPointerCancel={(e) => {
          releasePointer(e.pointerId);
        }}
      />
      <div
        data-touch-ui
        className="pointer-events-auto absolute bottom-6 left-4 size-28 rounded-full border border-border bg-surface/70"
        onPointerDown={(e) => {
          e.stopPropagation();
          e.currentTarget.setPointerCapture(e.pointerId);
          stickFromEvent(e.currentTarget, e);
        }}
        onPointerMove={(e) => {
          if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
          stickFromEvent(e.currentTarget, e);
        }}
        onPointerUp={(e) => {
          e.stopPropagation();
          input.joyX = 0;
          input.joyY = 0;
        }}
        onPointerCancel={() => {
          input.joyX = 0;
          input.joyY = 0;
        }}
      >
        <div className="absolute inset-[42%] rounded-full bg-fg/70" />
      </div>
      <div
        data-touch-ui
        className="pointer-events-auto absolute right-4 bottom-6 flex flex-col items-end gap-2"
      >
        {orientHint ? (
          <span
            role="status"
            className="rounded border border-border bg-surface/90 px-2 py-1 font-mono text-[10px] text-fg/80"
          >
            {orientHint}
          </span>
        ) : null}
        <button
          type="button"
          aria-pressed={orientOn}
          className={
            orientOn
              ? "h-12 w-12 rounded-lg border border-fg bg-fg font-display text-[10px] tracking-wide text-bg"
              : "h-12 w-12 rounded-lg border border-border bg-surface/80 font-display text-[10px] tracking-wide text-fg"
          }
          onPointerDown={(e) => {
            e.stopPropagation();
          }}
          onClick={(e) => {
            e.stopPropagation();
            void handleToggleOrient();
          }}
        >
          LOOK
        </button>
        <button
          type="button"
          className="h-12 w-12 rounded-lg border border-border bg-surface/80 font-display text-lg text-fg"
          onPointerDown={(e) => {
            e.stopPropagation();
            input.zoomDelta += 0.4;
          }}
        >
          +
        </button>
        <button
          type="button"
          className="h-12 w-12 rounded-lg border border-border bg-surface/80 font-display text-lg text-fg"
          onPointerDown={(e) => {
            e.stopPropagation();
            input.zoomDelta -= 0.4;
          }}
        >
          −
        </button>
        <button
          type="button"
          className="h-12 w-12 rounded-lg bg-rec font-display text-[10px] tracking-wide text-fg"
          onPointerDown={(e) => {
            e.stopPropagation();
            input.panicQueued = true;
          }}
        >
          OI
        </button>
      </div>
    </div>
  );
}
