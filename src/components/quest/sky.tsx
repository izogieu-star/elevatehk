import { useEffect } from "react";
/**
 * Drifting sky behind every page. Each layer moves at its own speed as the page scrolls,
 * read from --sky-scroll on the document, so far clouds lag and near stones rush past.
 */
export function SkyLayers() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      document.documentElement.style.setProperty("--sky-scroll", String(window.scrollY));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);
  return (
    <div className="sky-layers" aria-hidden="true">
      <div className="sky-layer far">
        <span className="sky-cloud" style={{ top: "6%", left: "58%", width: 420 }} />
        <span className="sky-cloud" style={{ top: "34%", left: "12%", width: 520 }} />
        <span className="sky-cloud" style={{ top: "62%", left: "66%", width: 460 }} />
        <span className="sky-cloud" style={{ top: "86%", left: "24%", width: 500 }} />
      </div>
      <div className="sky-layer mid">
        <span className="sky-cloud" style={{ top: "16%", left: "80%", width: 260 }} />
        <span className="sky-cloud" style={{ top: "44%", left: "38%", width: 300 }} />
        <span className="sky-cloud" style={{ top: "70%", left: "6%", width: 280 }} />
        <span className="sky-cloud" style={{ top: "92%", left: "72%", width: 320 }} />
      </div>
      <div className="sky-layer near">
        <span className="sky-stone" style={{ top: "10%", left: "93%", width: 46 }} />
        <span className="sky-stone" style={{ top: "30%", left: "3%", width: 30 }} />
        <span className="sky-stone" style={{ top: "52%", left: "95%", width: 34 }} />
        <span className="sky-stone" style={{ top: "68%", left: "47%", width: 22 }} />
        <span className="sky-stone" style={{ top: "84%", left: "2%", width: 40 }} />
      </div>
    </div>
  );
}
