import { ElevateMascot } from "./elevate-mascot";
/** The angel congratulating the learner when a stone, a section or a review is finished. */
export function AngelCheer({
  title,
  line,
  grand = false,
}: {
  title: string;
  line: string;
  /** A whole section finished: a bigger moment. */
  grand?: boolean;
}) {
  return (
    <div className={`angel-cheer ${grand ? "grand" : ""}`}>
      <span className="angel-glow" aria-hidden="true" />
      <ElevateMascot className="angel-figure" />
      <div className="angel-words">
        <h2>{title}</h2>
        <p>{line}</p>
      </div>
    </div>
  );
}
