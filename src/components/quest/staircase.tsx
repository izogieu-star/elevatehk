import { Component, lazy, Suspense, useCallback, useRef, useState, type ReactNode } from "react";
import { PATH_STEPS } from "@/lib/quest-path";
import { Celebration } from "./celebrate";
const Scene = lazy(() => import("@/game/scene/staircase-scene"));
class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  override render() {
    return this.state.failed ? (
      <p className="climb-loading">
        The staircase can’t be drawn on this device. Your steps are listed below.
      </p>
    ) : (
      this.props.children
    );
  }
}
function lastSeen(key: string, position: number) {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) return position;
    const saved = Number(raw);
    return Number.isInteger(saved) && saved >= 0 && saved <= position ? saved : position;
  } catch {
    return position;
  }
}
/**
 * The floating stone staircase. The figure starts on the stone it was last seen on (kept on
 * this device) and hops up to `position`, so a step finished elsewhere is climbed on arrival.
 */
export function Staircase({
  userId,
  position,
  compact = false,
}: {
  userId: string;
  position: number;
  compact?: boolean;
}) {
  const key = `wq-climb:${userId}`;
  const [from] = useState(() => lastSeen(key, position));
  const seen = useRef(from);
  const [ready, setReady] = useState(false);
  const [burst, setBurst] = useState(0);
  const arrive = useCallback(
    (at: number) => {
      try {
        window.localStorage.setItem(key, String(at));
      } catch {
        // Without storage the climb simply replays next visit.
      }
      if (at > seen.current) setBurst((b) => b + 1);
      seen.current = at;
    },
    [key],
  );
  const markReady = useCallback(() => setReady(true), []);
  return (
    <div
      className={`climb-stage ${compact ? "compact" : ""}`}
      role="img"
      aria-label={`A floating stone staircase rising into the sky. You are on step ${position} of ${PATH_STEPS.length}.`}
      data-scene-ready={ready ? "1" : undefined}
    >
      <div className="climb-sky" aria-hidden="true">
        <span className="sky-cloud" style={{ top: "12%", left: "4%", width: 220 }} />
        <span className="sky-cloud" style={{ top: "58%", left: "62%", width: 260 }} />
      </div>
      <SceneBoundary>
        <Suspense fallback={<p className="climb-loading">Raising the stones…</p>}>
          <Scene position={position} from={from} onArrive={arrive} onReady={markReady} />
        </Suspense>
      </SceneBoundary>
      <Celebration burst={burst} />
    </div>
  );
}
