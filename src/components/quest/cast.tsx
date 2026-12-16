import aat from "@/assets/elevate-aat.webp.asset.json";
import pritty from "@/assets/elevate-pritty.webp.asset.json";
import kelechi from "@/assets/elevate-kelechi.webp.asset.json";
import { CAST_META, type CastId } from "@/lib/gameStories";
import { InfoTip } from "./info-tip";

const PORTRAITS: Record<CastId, string> = { aat: aat.url, pritty: pritty.url, kelechi: kelechi.url };

/** A named game character with a distinct look and personality, not a generic story label. */
export function CastPortrait({ id, compact = false }: { id: CastId; compact?: boolean }) {
  const person = CAST_META[id];
  return (
    <InfoTip
      label={`About ${person.name}`}
      className={`cast-portrait cast-${id} ${compact ? "compact" : ""}`}
      trigger={<img src={PORTRAITS[id]} alt="" width={480} height={480} />}
    >
      <b>{person.name} · {person.role}</b>
      <span>{person.about}</span>
    </InfoTip>
  );
}
