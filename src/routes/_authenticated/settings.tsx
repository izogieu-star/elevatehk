import { TrackChoice } from "@/components/quest/track";
import { InfoTip } from "@/components/quest/info-tip";
import { TRACK_LABEL, trackOf } from "@/lib/quest-path";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useSuspenseQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { accountOptions, statsOf } from "@/lib/quest-queries";
import {
  savePreferences,
  deleteAccount,
  updateBoardProfile,
  saveReminder,
} from "@/lib/quest.functions";
import { INTERESTS, REMINDER_DEFAULT_TIME } from "@/lib/quest-rules";
import { supabase } from "@/integrations/supabase/client";
import { Shell, SectionTitle, ErrorNotice } from "@/components/quest/shell";
import { pageHead } from "@/lib/head";
import { feedback, primeAudio, setSoundOn, useSoundOn } from "@/lib/feedback";
export const Route = createFileRoute("/_authenticated/settings")({
  head: () => pageHead("Your preferences"),
  component: Settings,
});
function Settings() {
  const { data: account } = useSuspenseQuery(accountOptions());
  const p = account.profile;
  const [interests, setInterests] = useState<string[]>(p.interests);
  const [goal, setGoal] = useState<10 | 15 | 20>(
    p.daily_goal === 10 ? 10 : p.daily_goal === 20 ? 20 : 15,
  );
  const [confirmation, setConfirmation] = useState("");
  const [notice, setNotice] = useState("");
  const save = useServerFn(savePreferences);
  const remove = useServerFn(deleteAccount);
  const query = useQueryClient();
  const navigate = useNavigate();
  const stats = statsOf(account);
  const soundOn = useSoundOn();
  const mutation = useMutation({
    mutationFn: save,
    onSuccess: () => {
      query.invalidateQueries({ queryKey: ["quest-account"] });
      setNotice("Your preferences are saved.");
    },
  });
  const board = useServerFn(updateBoardProfile);
  const boardChange = useMutation({
    mutationFn: board,
    onSuccess: () =>
      Promise.all([
        query.invalidateQueries({ queryKey: ["quest-account"] }),
        query.invalidateQueries({ queryKey: ["quest-board"] }),
      ]),
  });
  const [remindAt, setRemindAt] = useState(p.reminder_time ?? REMINDER_DEFAULT_TIME);
  const remind = useServerFn(saveReminder);
  const reminder = useMutation({
    mutationFn: remind,
    onSuccess: () => query.invalidateQueries({ queryKey: ["quest-account"] }),
  });
  const deletion = useMutation({
    mutationFn: remove,
    onSuccess: async () => {
      await query.cancelQueries();
      query.clear();
      await supabase.auth.signOut();
      await navigate({ to: "/", replace: true });
    },
  });
  return (
    <Shell active="Settings" signedIn xp={stats.xp} streak={stats.streak}>
      <SectionTitle eyebrow="YOUR JOURNEY. YOUR PACE." title="Make it feel like you." />
      <div className="panel settings-panel">
        <h2>Learning preferences</h2>
        <p style={{ marginTop: 12 }}>
          {TRACK_LABEL[trackOf(p.track)]} learning · Age band: {p.age_band?.replace("-", "–")}
        </p>
        <h3 style={{ marginTop: 26, fontWeight: 700 }}>
          Your track
          <InfoTip label="About tracks">
            <span>Primary and Secondary each keep their own progress. Switch whenever you like.</span>
          </InfoTip>
        </h3>
        <TrackChoice />
        <h3 style={{ marginTop: 26, fontWeight: 700 }}>
          Your interests <small className="text-muted-foreground">· up to 6</small>
        </h3>
        <div className="choice-row">
          {INTERESTS.map((i) => (
            <button
              key={i}
              className={`choice ${interests.includes(i) ? "active" : ""}`}
              aria-pressed={interests.includes(i)}
              disabled={!interests.includes(i) && interests.length >= 6}
              onClick={() =>
                setInterests((old) => (old.includes(i) ? old.filter((x) => x !== i) : [...old, i]))
              }
            >
              {i}
            </button>
          ))}
        </div>
        <h3 style={{ marginTop: 25, fontWeight: 700 }}>Your daily goal</h3>
        <div className="choice-row">
          {([10, 15, 20] as const).map((g) => (
            <button
              key={g}
              aria-pressed={goal === g}
              className={`choice ${goal === g ? "active" : ""}`}
              onClick={() => setGoal(g)}
            >
              {g} minutes
            </button>
          ))}
        </div>
        <ErrorNotice error={mutation.error} />
        {notice && (
          <p className="success-notice" role="status">
            {notice}
          </p>
        )}
        <button
          className="primary-button"
          disabled={mutation.isPending}
          onClick={() =>
            mutation.mutate({
              data: {
                age: p.age_band === "12" ? "12" : p.age_band === "16-18" ? "16-18" : "13-15",
                interests: interests.filter((i): i is (typeof INTERESTS)[number] =>
                  INTERESTS.some((x) => x === i),
                ),
                goal,
              },
            })
          }
        >
          {mutation.isPending ? "Saving…" : "Save preferences"}
        </button>
      </div>
      <div className="panel settings-panel" style={{ marginTop: 25 }}>
        <h2>Your league name</h2>
        <p style={{ marginTop: 13 }}>
          On leaderboards you appear as <b>{p.nickname ?? "a new climber"}</b>. Names are made up
          for you, so nobody sees your real name. Groups you join always show you to their members.
        </p>
        <div className="choice-row">
          <button
            className="choice"
            disabled={boardChange.isPending}
            onClick={() => boardChange.mutate({ data: { reroll: true } })}
          >
            Give me a different name
          </button>
          <button
            className={`choice ${p.show_on_boards ? "active" : ""}`}
            aria-pressed={p.show_on_boards}
            disabled={boardChange.isPending}
            onClick={() => boardChange.mutate({ data: { show: !p.show_on_boards } })}
          >
            {p.show_on_boards ? "Shown on the everyone board" : "Hidden from the everyone board"}
          </button>
        </div>
        <ErrorNotice error={boardChange.error} />
      </div>
      <div className="panel settings-panel" style={{ marginTop: 25 }}>
        <h2>Review reminder</h2>
        <p style={{ marginTop: 13 }}>
          Off unless you turn it on. When words are ready for review, a small note appears on your
          Today page after the time you choose, at most once a day. Nothing is sent to your phone or
          email.
        </p>
        <div className="choice-row">
          <button
            className={`choice ${p.reminder_on ? "" : "active"}`}
            aria-pressed={!p.reminder_on}
            disabled={reminder.isPending}
            onClick={() => reminder.mutate({ data: { on: false, time: remindAt } })}
          >
            Reminder off
          </button>
          <button
            className={`choice ${p.reminder_on ? "active" : ""}`}
            aria-pressed={p.reminder_on}
            disabled={reminder.isPending}
            onClick={() => reminder.mutate({ data: { on: true, time: remindAt } })}
          >
            Reminder on
          </button>
        </div>
        <div className="field" style={{ maxWidth: 220 }}>
          <label htmlFor="reminder-time">Remind me after</label>
          <input
            id="reminder-time"
            type="time"
            value={remindAt}
            onChange={(e) => {
              const time = e.target.value;
              if (!/^\d{2}:\d{2}$/.test(time)) return;
              setRemindAt(time);
              if (p.reminder_on) reminder.mutate({ data: { on: true, time } });
            }}
          />
        </div>
        <ErrorNotice error={reminder.error} />
      </div>
      <div className="panel settings-panel" style={{ marginTop: 25 }}>
        <h2>Sound and vibration</h2>
        <p style={{ marginTop: 13 }}>
          Chimes and a short buzz for right answers, climbed steps and games. Turn them off for
          class, the library or the MTR. The speaker button at the top of every page does the same.
        </p>
        <div className="choice-row">
          <button
            className={`choice ${soundOn ? "active" : ""}`}
            aria-pressed={soundOn}
            onClick={() => {
              primeAudio();
              setSoundOn(true);
              feedback("correct");
            }}
          >
            On
          </button>
          <button
            className={`choice ${soundOn ? "" : "active"}`}
            aria-pressed={!soundOn}
            onClick={() => setSoundOn(false)}
          >
            Off
          </button>
        </div>
      </div>
      <div className="panel settings-panel" style={{ marginTop: 25 }}>
        <h2>Your data belongs to you.</h2>
        <p style={{ marginTop: 13 }}>
          Delete your account and its saved preferences, writing, reviews, scores and progress. This
          cannot be undone.
        </p>
        <div className="field">
          <label htmlFor="delete-confirm">Type DELETE to confirm</label>
          <input
            id="delete-confirm"
            value={confirmation}
            onChange={(e) => setConfirmation(e.target.value)}
            autoComplete="off"
          />
        </div>
        <ErrorNotice error={deletion.error} />
        <button
          className="secondary-button text-destructive"
          disabled={confirmation !== "DELETE" || deletion.isPending}
          onClick={() => deletion.mutate({ data: { confirmation: "DELETE" } })}
        >
          {deletion.isPending ? "Deleting…" : "Delete my account"}
        </button>
      </div>
    </Shell>
  );
}
