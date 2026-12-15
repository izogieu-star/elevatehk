import { useEffect, useState } from "react";
import { Turtle, Volume2 } from "lucide-react";
import { speak, spoken } from "@/lib/feedback";
/**
 * Reads a word or a sentence aloud in a British voice when tapped. When sound is muted it
 * stays quiet and says why for a moment, so the single mute switch still rules.
 */
export function SayButton({
  text,
  label,
  slow = false,
  className = "",
}: {
  text: string;
  /** What is read, for screen readers: "Hear the word", "Hear the sentence". */
  label: string;
  slow?: boolean;
  className?: string;
}) {
  const [muted, setMuted] = useState(false);
  useEffect(() => {
    if (!muted) return;
    const t = window.setTimeout(() => setMuted(false), 2200);
    return () => window.clearTimeout(t);
  }, [muted]);
  return (
    <span className={`say-wrap ${className}`}>
      <button
        type="button"
        className="say-button"
        aria-label={label}
        title={label}
        onClick={(e) => {
          e.stopPropagation();
          setMuted(!speak(spoken(text), slow));
        }}
      >
        {slow ? <Turtle size={17} /> : <Volume2 size={17} />}
      </button>
      {muted && (
        <span className="say-muted" role="status">
          Sound is off
        </span>
      )}
    </span>
  );
}
type Sounded = { word: string; ipa?: string | null; say?: string | null };
/**
 * How to say a word: a plain "say it" spelling with the loud part in capitals, the
 * dictionary symbols, and buttons to hear it at normal speed and slowly.
 */
export function Pronounce({ word, quiet = false }: { word: Sounded; quiet?: boolean }) {
  if (!word.say && !word.ipa) return quiet ? null : <SayButton text={word.word} label={`Hear “${word.word}”`} />;
  return (
    <span className="pronounce">
      {word.say && (
        <span className="pronounce-say">
          <small>say</small> <b>{word.say}</b>
        </span>
      )}
      {word.ipa && (
        <span className="pronounce-ipa" lang="en-fonipa" aria-label="Dictionary sound symbols">
          /{word.ipa}/
        </span>
      )}
      {!quiet && (
        <>
          <SayButton text={word.word} label={`Hear “${word.word}”`} />
          <SayButton text={word.word} label={`Hear “${word.word}” slowly`} slow />
        </>
      )}
    </span>
  );
}
/** A sentence with a speaker button beside it. */
export function SaySentence({ text, className = "" }: { text: string; className?: string }) {
  return (
    <p className={`say-sentence ${className}`}>
      <span>{text}</span>
      <SayButton text={text} label="Hear the sentence" />
    </p>
  );
}
