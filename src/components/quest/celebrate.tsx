import { useEffect, useMemo, useRef, useState } from "react";
const COLORS = ["var(--gold)", "var(--primary)", "var(--peach-strong)", "var(--lavender-strong)"];
/** A short burst of confetti each time `burst` goes up. Purely decorative. */
export function Celebration({ burst }: { burst: number }) {
  const [live, setLive] = useState(0);
  const mounted = useRef(burst);
  useEffect(() => {
    // Only a burst that happens while this is on screen counts, not one from before it appeared.
    if (burst === mounted.current) return;
    mounted.current = burst;
    setLive(burst);
    const timer = setTimeout(() => setLive(0), 1700);
    return () => clearTimeout(timer);
  }, [burst]);
  const pieces = useMemo(
    () =>
      Array.from({ length: 30 }, (_, i) => ({
        dx: `${Math.round((Math.random() - 0.5) * 340)}px`,
        dy: `${Math.round(-90 - Math.random() * 190)}px`,
        spin: `${Math.round((Math.random() - 0.5) * 900)}deg`,
        delay: `${Math.round(Math.random() * 120)}ms`,
        color: COLORS[i % COLORS.length] ?? "var(--gold)",
      })),
    [live], // eslint-disable-line react-hooks/exhaustive-deps
  );
  if (!live) return null;
  return (
    <div className="confetti" aria-hidden="true" key={live}>
      {pieces.map((p, i) => (
        <span
          key={i}
          style={
            {
              "--dx": p.dx,
              "--dy": p.dy,
              "--spin": p.spin,
              animationDelay: p.delay,
              background: p.color,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}
