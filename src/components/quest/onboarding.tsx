import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Link, useNavigate, useRouter } from "@tanstack/react-router";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { deleteAccount, savePreferences } from "@/lib/quest.functions";
import { AGE_BANDS, INTERESTS, needsParent, type Age } from "@/lib/quest-rules";
import { TRACKS, TRACK_LABEL, type Track } from "@/lib/quest-path";
import { Brand, ErrorNotice } from "./shell";
export function Onboarding() {
  const [track, setTrack] = useState<Track>("secondary");
  const [age, setAge] = useState<Age>("13-15");
  const young = needsParent(age);
  const [interests, setInterests] = useState<(typeof INTERESTS)[number][]>([]);
  const [goal, setGoal] = useState<10 | 15 | 20>(15);
  const [email, setEmail] = useState("");
  const query = useQueryClient();
  const router = useRouter();
  const save = useServerFn(savePreferences);
  const mutation = useMutation({
    mutationFn: save,
    onSuccess: async () => {
      await query.invalidateQueries({ queryKey: ["quest-account"] });
      await router.invalidate();
    },
  });
  return (
    <main className="onboarding">
      <Brand />
      <p className="eyebrow">LET’S MAKE THIS YOURS</p>
      <h1>Your journey. Your pace.</h1>
      <p>
        A few little details help us make learning feel more like you. No real name or school
        needed.
      </p>
      <h3>Which school are you in?</h3>
      <div className="choice-row">
        {TRACKS.map((t) => (
          <button
            key={t}
            className={`choice ${t === track ? "active" : ""}`}
            aria-pressed={t === track}
            onClick={() => {
              setTrack(t);
              setAge(t === "primary" ? "9-11" : "13-15");
            }}
          >
            {TRACK_LABEL[t]}
          </button>
        ))}
      </div>
      <h3>Choose your age band</h3>
      <div className="choice-row">
        {AGE_BANDS[track].map((a) => (
          <button
            key={a}
            className={`choice ${a === age ? "active" : ""}`}
            aria-pressed={a === age}
            onClick={() => setAge(a)}
          >
            {a === "12" ? "12 years" : a.replace("-", "–") + " years"}
          </button>
        ))}
      </div>
      {young && (
        <>
          <div className="success-notice">
            <ShieldCheck size={18} /> You’ll need a parent’s approval before learning starts.
          </div>
          <div className="field">
            <label htmlFor="parent-email">Parent email</label>
            <input
              id="parent-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Your parent’s email address"
            />
          </div>
          <small>
            Parent email delivery needs the app’s verified sender domain. Until that is ready, your
            learning account will stay locked.
          </small>
        </>
      )}
      <h3>
        What are you into? <small>Pick up to 6 · optional</small>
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
      <h3>A little time for yourself, every day</h3>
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
      <button
        className="primary-button"
        disabled={mutation.isPending || (young && !email)}
        onClick={() =>
          mutation.mutate({
            data: { age, track, interests, goal, ...(young ? { parentEmail: email } : {}) },
          })
        }
      >
        {mutation.isPending ? "Saving your preferences…" : "Start my journey"}
        <ArrowRight size={17} />
      </button>
      <p style={{ fontSize: 10 }}>
        By continuing, you agree to the learning and privacy notice. AI feedback is practice
        guidance, not an official exam assessment.
      </p>
    </main>
  );
}
export function PendingApproval() {
  const router = useRouter();
  const navigate = useNavigate();
  const query = useQueryClient();
  const [confirmation, setConfirmation] = useState("");
  const remove = useServerFn(deleteAccount);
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
    <main className="onboarding">
      <Brand />
      <div className="panel">
        <ShieldCheck size={34} />
        <h1 style={{ marginTop: 18 }}>A parent’s okay comes first.</h1>
        <p style={{ marginTop: 15 }}>
          Your learning account is safely locked until parent approval is recorded.
        </p>
        <p style={{ marginTop: 15 }}>
          Parent approval emails aren’t available yet because the app’s sender domain has not been
          set up. Your parent’s email is saved privately; no email has been sent.
        </p>
        <div className="button-row">
          <button
            className="secondary-button"
            onClick={async () => {
              await query.invalidateQueries({ queryKey: ["quest-account"] });
              await router.invalidate();
            }}
          >
            Check approval status
          </button>
          <button
            className="secondary-button"
            onClick={async () => {
              await query.cancelQueries();
              query.clear();
              await supabase.auth.signOut();
              await navigate({ to: "/auth", replace: true });
            }}
          >
            Sign out
          </button>
        </div>
        <p style={{ marginTop: 15, fontSize: 11 }}>
          Contact the app owner for updates. Google sign-in does not bypass parent approval.{" "}
          <Link to="/privacy" className="text-button">
            Privacy & safety
          </Link>
        </p>
        <details style={{ marginTop: 20 }}>
          <summary className="text-button">Delete my pending account</summary>
          <p style={{ fontSize: 11, marginTop: 12 }}>
            This removes the account and saved parent contact. It cannot be undone.
          </p>
          <div className="field">
            <label htmlFor="pending-delete">Type DELETE to confirm</label>
            <input
              id="pending-delete"
              value={confirmation}
              onChange={(e) => setConfirmation(e.target.value)}
            />
          </div>
          <ErrorNotice error={deletion.error} />
          <button
            className="secondary-button text-destructive"
            disabled={confirmation !== "DELETE" || deletion.isPending}
            onClick={() => deletion.mutate({ data: { confirmation: "DELETE" } })}
          >
            Delete my account
          </button>
        </details>
      </div>
    </main>
  );
}
