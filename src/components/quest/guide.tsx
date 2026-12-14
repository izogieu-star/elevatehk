import lyra from "@/assets/elevate-guide-lyra.png.asset.json";
import orion from "@/assets/elevate-guide-orion.png.asset.json";
import { GUIDES, type GuideId } from "@/lib/guides";
import { ElevateMascot } from "./elevate-mascot";
import { InfoTip } from "./info-tip";
const PORTRAIT: Record<GuideId, string> = { lyra: lyra.url, orion: orion.url };
/**
 * The guide who keeps the learner company during a round: a portrait and one short line.
 * Tapping the portrait says who they are. The line is company, not instruction, so it is
 * not announced; the answer feedback below carries what matters.
 */
export function Guide({ id, line, mood }: { id: GuideId; line: string; mood?: string }) {
  const g = GUIDES[id];
  return (
    <div className="guide" data-guide={id} data-mood={mood ?? "start"}>
      <InfoTip
        label={`About ${g.name}`}
        className="guide-face"
        trigger={
          // Both portraits are kept loaded, so the face never lags behind the name on a switch.
          <>
            {(Object.keys(PORTRAIT) as GuideId[]).map((g) => (
              <img key={g} src={PORTRAIT[g]} alt="" width={320} height={320} data-on={g === id} />
            ))}
          </>
        }
      >
        <b>
          {g.name} · {g.role}
        </b>
        <span>{g.about}</span>
      </InfoTip>
      <p key={line}>
        <b>{g.name}</b>
        <span>{line}</span>
      </p>
    </div>
  );
}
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
