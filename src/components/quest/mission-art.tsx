// Small original scenes for mission tiles: flat geometric shapes with one clear focal point,
// coloured only through the design tokens so they follow the theme.
const fill = (token: string) => ({ fill: `var(--${token})` });
const stroke = (token: string) => ({ stroke: `var(--${token})` });
function Frame({ children }: { children: React.ReactNode }) {
  return (
    <span className="mission-art" aria-hidden="true">
      <svg viewBox="0 0 96 96" focusable="false">
        {children}
      </svg>
    </span>
  );
}
/** Rain Garden: one large raindrop above a rooftop flower, towers far behind. */
export function RainArt() {
  return (
    <Frame>
      <rect width="96" height="96" style={fill("sky-deep")} />
      <rect y="40" width="96" height="56" style={fill("sky")} />
      <g style={fill("art-far")}>
        <rect x="4" y="46" width="12" height="40" />
        <rect x="20" y="36" width="10" height="50" />
        <rect x="62" y="42" width="13" height="44" />
        <rect x="80" y="32" width="11" height="54" />
      </g>
      <g style={fill("art-near")}>
        <rect x="-2" y="58" width="16" height="30" />
        <rect x="30" y="52" width="12" height="36" />
        <rect x="72" y="60" width="18" height="28" />
      </g>
      <rect y="78" width="96" height="18" style={fill("stone")} />
      <rect y="78" width="96" height="4" style={fill("dawn")} />
      {/* the raindrop */}
      <path
        d="M48 8 C58 24 64 31 64 40 A16 16 0 0 1 32 40 C32 31 38 24 48 8 Z"
        style={fill("rain")}
      />
      <path
        d="M41 39 a8 8 0 0 0 6 8"
        fill="none"
        strokeWidth="3"
        strokeLinecap="round"
        style={stroke("card")}
      />
      {/* the flower it grows */}
      <rect x="46.5" y="62" width="3" height="18" rx="1.5" style={fill("leaf")} />
      <ellipse cx="55" cy="72" rx="6" ry="3" transform="rotate(-25 55 72)" style={fill("leaf")} />
      <g style={fill("peach-strong")}>
        <circle cx="48" cy="55" r="5" />
        <circle cx="41" cy="60" r="5" />
        <circle cx="55" cy="60" r="5" />
        <circle cx="44" cy="67" r="5" />
        <circle cx="52" cy="67" r="5" />
      </g>
      <circle cx="48" cy="62" r="4" style={fill("gold")} />
      <path d="M22 96 L26 82 H40 L44 96 Z" style={fill("terracotta")} />
      <rect x="24" y="79" width="18" height="5" rx="2" style={fill("terracotta")} />
    </Frame>
  );
}
/** Tram Junction: a double-deck tram on its rails, held at a striped signal arm. */
export function TramArt() {
  return (
    <Frame>
      <rect width="96" height="96" style={fill("dawn")} />
      <rect y="52" width="96" height="44" style={fill("peach")} />
      <g style={fill("art-warm")}>
        <rect x="2" y="30" width="14" height="50" />
        <rect x="18" y="42" width="10" height="38" />
        <rect x="76" y="26" width="16" height="54" />
      </g>
      {/* a shop sign hanging over the street, shapes only */}
      <rect x="78" y="34" width="12" height="26" rx="3" style={fill("lavender-strong")} />
      <g style={fill("card")}>
        <rect x="82" y="38" width="4" height="4" rx="1" />
        <rect x="82" y="45" width="4" height="4" rx="1" />
        <rect x="82" y="52" width="4" height="4" rx="1" />
      </g>
      <rect y="78" width="96" height="18" style={fill("stone")} />
      <g strokeWidth="2.5" style={stroke("rail")}>
        <line x1="0" y1="84" x2="96" y2="84" />
        <line x1="0" y1="91" x2="96" y2="91" />
      </g>
      {/* overhead wire and pole */}
      <line x1="0" y1="14" x2="96" y2="14" strokeWidth="1.5" style={stroke("rail")} />
      <line x1="44" y1="14" x2="50" y2="26" strokeWidth="2" style={stroke("rail")} />
      {/* the tram */}
      <rect x="28" y="24" width="38" height="56" rx="7" style={fill("primary")} />
      <rect x="28" y="49" width="38" height="6" style={fill("gold")} />
      <g style={fill("card")}>
        <rect x="33" y="30" width="12" height="13" rx="2.5" />
        <rect x="49" y="30" width="12" height="13" rx="2.5" />
        <rect x="33" y="59" width="12" height="13" rx="2.5" />
        <rect x="49" y="59" width="12" height="13" rx="2.5" />
      </g>
      <g style={fill("foreground")}>
        <circle cx="38" cy="81" r="4.5" />
        <circle cx="56" cy="81" r="4.5" />
      </g>
      {/* the signal arm, striped so it does not rely on colour */}
      <rect x="9" y="50" width="4" height="30" rx="2" style={fill("rail")} />
      <g transform="rotate(-18 11 52)">
        <rect x="9" y="48" width="24" height="6" rx="3" style={fill("card")} />
        <rect x="14" y="48" width="5" height="6" style={fill("terracotta")} />
        <rect x="24" y="48" width="5" height="6" style={fill("terracotta")} />
      </g>
    </Frame>
  );
}
/** Scroll Mender: an open scroll with one word marked out in gold. */
export function ScrollArt() {
  return (
    <Frame>
      <rect width="96" height="96" style={fill("art-warm")} />
      <rect y="62" width="96" height="34" style={fill("peach")} />
      <rect x="20" y="16" width="56" height="64" rx="4" style={fill("card")} />
      <rect x="14" y="12" width="68" height="10" rx="5" style={fill("stone")} />
      <rect x="14" y="74" width="68" height="10" rx="5" style={fill("stone")} />
      <g style={fill("art-near")}>
        <rect x="28" y="30" width="40" height="4" rx="2" />
        <rect x="28" y="40" width="12" height="4" rx="2" />
        <rect x="60" y="40" width="8" height="4" rx="2" />
        <rect x="28" y="50" width="40" height="4" rx="2" />
        <rect x="28" y="60" width="26" height="4" rx="2" />
      </g>
      {/* the word to mend */}
      <rect x="42" y="37" width="16" height="10" rx="3" style={fill("gold")} />
      <rect x="44" y="40" width="12" height="4" rx="2" style={fill("gold-ink")} />
    </Frame>
  );
}
/** Star Weave: a ring of letter stones joined by one bright line. */
export function WeaveArt() {
  const stones: [number, number][] = [
    [48, 20],
    [72, 38],
    [63, 68],
    [33, 68],
    [24, 38],
  ];
  return (
    <Frame>
      <rect width="96" height="96" style={fill("lavender")} />
      <rect y="52" width="96" height="44" style={fill("sky")} />
      <path
        d="M24 38 L48 20 L63 68 L33 68"
        fill="none"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
        style={stroke("gold-ink")}
      />
      {stones.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="10" style={fill(i === 1 ? "card" : "primary")} />
      ))}
      {stones.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="3.5" style={fill(i === 1 ? "art-near" : "gold")} />
      ))}
    </Frame>
  );
}
