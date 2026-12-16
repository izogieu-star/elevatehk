import { useEffect, useState } from "react";
import { Mic, MicOff, RotateCcw } from "lucide-react";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { accountOptions } from "@/lib/quest-queries";
import { pauseSpeaking } from "@/lib/quest.functions";
import { speakingPaused } from "@/lib/lessonQuestions";
import { ErrorNotice } from "./shell";

type SpeechResult = { alternatives: { transcript: string }[] };
type Recognition = {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: { results: SpeechResult[] }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
};
type RecognitionWindow = Window & {
  SpeechRecognition?: new () => Recognition;
  webkitSpeechRecognition?: new () => Recognition;
};

/** A device-only pause read after hydration; the saved timestamp survives refreshes and other devices. */
export function useSpeakingPause() {
  const { data: account } = useSuspenseQuery(accountOptions());
  const [now, setNow] = useState<number | null>(null);
  const [localUntil, setLocalUntil] = useState<string | null>(null);
  const pause = useServerFn(pauseSpeaking);
  const query = useQueryClient();
  const save = useMutation({
    mutationFn: pause,
    onSuccess: (result) => {
      setLocalUntil(result.until);
      return query.invalidateQueries({ queryKey: ["quest-account"] });
    },
  });
  useEffect(() => {
    const read = () => setNow(Date.now());
    read();
    const timer = window.setInterval(read, 30_000);
    return () => window.clearInterval(timer);
  }, []);
  const until = localUntil ?? account.profile.speaking_paused_until;
  return {
    paused: now !== null && speakingPaused(until, now),
    ready: now !== null,
    pause: () => save.mutate({ data: { minutes: 15 } }),
    pending: save.isPending,
    error: save.error,
  };
}

/** Browser speech recognition: only a transcript leaves this control; Elevate never receives raw audio. */
export function SpeakingPrompt({
  text,
  onTranscript,
  onSkip,
  pending = false,
}: {
  text: string;
  onTranscript: (transcript: string) => void;
  onSkip: () => void;
  pending?: boolean;
}) {
  const [state, setState] = useState<"idle" | "listening" | "error">("idle");
  const [recognition, setRecognition] = useState<Recognition | null>(null);
  const [supported, setSupported] = useState(true);
  useEffect(() => {
    const w = window as RecognitionWindow;
    const Constructor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!Constructor) {
      setSupported(false);
      return;
    }
    setRecognition(new Constructor());
  }, []);
  useEffect(() => () => {
    if (recognition) {
      recognition.onresult = null;
      recognition.onerror = null;
      recognition.onend = null;
    }
  }, [recognition]);

  function listen() {
    if (!recognition || pending) return;
    recognition.lang = "en-GB";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.onresult = (event) => {
      const transcript = event.results[0]?.alternatives[0]?.transcript?.trim();
      if (transcript) onTranscript(transcript);
      else setState("error");
    };
    recognition.onerror = () => setState("error");
    recognition.onend = () => setState((old) => (old === "listening" ? "idle" : old));
    setState("listening");
    try {
      recognition.start();
    } catch {
      setState("error");
    }
  }

  return (
    <div className="speaking-prompt">
      <p className="speaking-target">{text}</p>
      {!supported && (
        <p role="status">Speech recognition is not available in this browser. You can continue another way.</p>
      )}
      {state === "error" && (
        <p role="status">I didn’t catch that. Check the microphone and try once more.</p>
      )}
      <div className="button-row">
        {supported && (
          <button type="button" className="primary-button" onClick={listen} disabled={state === "listening" || pending}>
            {state === "listening" ? <Mic size={18} /> : state === "error" ? <RotateCcw size={18} /> : <Mic size={18} />}
            {state === "listening" ? "Listening…" : state === "error" ? "Try again" : "Start speaking"}
          </button>
        )}
        <button type="button" className="secondary-button" onClick={onSkip} disabled={pending}>
          <MicOff size={17} /> Can’t speak now
        </button>
      </div>
      <small>Uses your browser’s speech recognition. Elevate keeps no audio.</small>
    </div>
  );
}

export function SpeakingError({ error }: { error: unknown }) {
  return <ErrorNotice error={error} />;
}
