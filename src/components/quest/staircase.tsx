import { Component, lazy, Suspense, useCallback, useRef, useState, type ReactNode } from "react";
import { DEFAULT_CHAPTER, PATH_LENGTH } from "@/lib/quest-path";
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
 * `stand` moves the figure down to an earlier stone the learner has chosen to revisit.
 */
export function Staircase({
  userId,
  chapter,
  position,
  stand = position,
  onSelect,
  compact = false,
}: {
  userId: string;
  /** Each chapter remembers its own last-seen stone on this device. */
  chapter: string;
  position: number;
  stand?: number;
  onSelect?: (step: number) => void;
  compact?: boolean;
}) {
  const key = `wq-climb:${userId}${chapter === DEFAULT_CHAPTER ? "" : `:${chapter}`}`;
  const [from] = useState(() => lastSeen(key, position));
  const seen = useRef(from);
  const [ready, setReady] = useState(false);
  const [burst, setBurst] = useState(0);
  const arrive = useCallback(
    (at: number) => {
      // Only a new highest stone is remembered and celebrated; revisits are not.
      if (at <= seen.current) return;
      seen.current = at;
      setBurst((b) => b + 1);
      try {
        window.localStorage.setItem(key, String(at));
      } catch {
        // Without storage the climb simply replays next visit.
      }
    },
    [key],
  );
  const markReady = useCallback(() => setReady(true), []);
  return (
    <div
      className={`climb-stage ${compact ? "compact" : ""}`}
      role="img"
      aria-label={`A floating stone staircase rising into the sky. You have climbed ${position} of ${PATH_LENGTH} stones${stand < position ? ` and are standing on stone ${stand}` : ""}.`}
      data-scene-ready={ready ? "1" : undefined}
      data-stone={stand}
    >
      <div className="climb-sky" aria-hidden="true">
        <span className="sky-cloud" style={{ top: "12%", left: "4%", width: 220 }} />
        <span className="sky-cloud" style={{ top: "58%", left: "62%", width: 260 }} />
      </div>
      <SceneBoundary>
        <Suspense fallback={<p className="climb-loading">Raising the stones…</p>}>
          <Scene
            position={position}
            stand={stand}
            from={from}
            onArrive={arrive}
            onReady={markReady}
            {...(onSelect ? { onSelect } : {})}
          />
        </Suspense>
      </SceneBoundary>
      <Celebration burst={burst} />
    </div>
  );
}
