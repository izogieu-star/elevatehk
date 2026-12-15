import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Check, ChevronDown } from "lucide-react";
import { accountOptions } from "@/lib/quest-queries";
import { setTrack } from "@/lib/quest.functions";
import { learningEligible } from "@/lib/quest-rules";
import { TRACKS, TRACK_LABEL, trackOf, type Track } from "@/lib/quest-path";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useQuestSession } from "./session";
const AGES: Record<Track, string> = { primary: "Ages 6–12", secondary: "Ages 12–18" };
function useAccount() {
  const session = useQuestSession();
  return useQuery({ ...accountOptions(), enabled: !!session.userId }).data;
}
/** The signed-in learner's track; Secondary for visitors. */
export function useTrack(): Track {
  return trackOf(useAccount()?.profile.track);
}
/** Paints the whole page, pop-ups included, in the track's look. */
export function useTrackTheme() {
  const track = useTrack();
  useEffect(() => {
    document.documentElement.dataset["track"] = track;
    return () => {
      delete document.documentElement.dataset["track"];
    };
  }, [track]);
  return track;
}
/** The pill in the top bar: shows the track and lets an approved learner move to the other one. */
export function TrackSwitch() {
  const account = useAccount();
  const track = trackOf(account?.profile.track);
  const change = useServerFn(setTrack);
  const query = useQueryClient();
  const swap = useMutation({
    mutationFn: change,
    onSuccess: () => query.invalidateQueries({ queryKey: ["quest-account"] }),
  });
  if (!account || !learningEligible(account.profile))
    return (
      <span className="track-pill">
        <span />
        {TRACK_LABEL[track]}
      </span>
    );
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="track-pill" aria-label={`Track: ${TRACK_LABEL[track]}. Change track`}>
        <span />
        {swap.isPending ? "Switching…" : TRACK_LABEL[track]} <ChevronDown size={13} />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="track-menu">
        {TRACKS.map((t) => (
          <DropdownMenuItem
            key={t}
            disabled={swap.isPending}
            onSelect={() => {
              if (t !== track) swap.mutate({ data: { track: t } });
            }}
          >
            <span>
              <b>{TRACK_LABEL[t]}</b>
              <small>{AGES[t]}</small>
            </span>
            {t === track && <Check size={15} aria-label="Current track" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
/** The same choice as two plain buttons, for Settings, where it is reachable on a phone. */
export function TrackChoice() {
  const account = useAccount();
  const track = trackOf(account?.profile.track);
  const change = useServerFn(setTrack);
  const query = useQueryClient();
  const swap = useMutation({
    mutationFn: change,
    onSuccess: () => query.invalidateQueries({ queryKey: ["quest-account"] }),
  });
  return (
    <div className="choice-row" role="group" aria-label="Track">
      {TRACKS.map((t) => (
        <button
          key={t}
          className={`choice ${t === track ? "active" : ""}`}
          aria-pressed={t === track}
          disabled={swap.isPending}
          onClick={() => {
            if (t !== track) swap.mutate({ data: { track: t } });
          }}
        >
          {TRACK_LABEL[t]} · {AGES[t]}
        </button>
      ))}
    </div>
  );
}
