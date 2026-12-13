import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { z } from "zod";
import { ArrowRight, Sparkles, Save, ShieldCheck } from "lucide-react";
import { accountOptions, contentOptions, statsOf } from "@/lib/quest-queries";
import { saveWriting, submitWriting } from "@/lib/quest.functions";
import { countWords } from "@/lib/quest-rules";
import { Shell, SectionTitle, ErrorNotice } from "@/components/quest/shell";
import { pageHead } from "@/lib/head";
import { feedback as play } from "@/lib/feedback";
import { Celebration } from "@/components/quest/celebrate";
const feedbackSchema = z.object({
  strength: z.string(),
  improvements: z.array(z.object({ area: z.string(), advice: z.string(), example: z.string() })),
  nextStep: z.string(),
  refused: z.boolean(),
});
export const Route = createFileRoute("/_authenticated/writing")({
  loader: ({ context }) => context.queryClient.ensureQueryData(contentOptions()),
  head: () => pageHead("Writing studio"),
  errorComponent: ({ error }) => (
    <p className="error-notice">
      {error instanceof Error ? error.message : "Writing could not load."}
    </p>
  ),
  notFoundComponent: () => <p>Writing task not found.</p>,
  component: Writing,
});
function Writing() {
  const { data: content } = useSuspenseQuery(contentOptions());
  const { data: account } = useSuspenseQuery(accountOptions());
  const latest = account.attempts[0];
  const [id, setId] = useState<string | null>(latest?.id ?? null);
  const [body, setBody] = useState(latest?.body ?? "");
  const [previous, setPrevious] = useState<string | null>(latest?.previous_id ?? null);
  const [submitted, setSubmitted] = useState(latest?.status === "complete");
  const parsed = feedbackSchema.safeParse(latest?.feedback);
  const [feedback, setFeedback] = useState<z.infer<typeof feedbackSchema> | null>(
    parsed.success ? parsed.data : null,
  );
  const [notice, setNotice] = useState("");
  const [burst, setBurst] = useState(0);
  const [working, setWorking] = useState(false);
  const [attemptFailed, setAttemptFailed] = useState(false);
  const query = useQueryClient();
  const save = useServerFn(saveWriting);
  const submit = useServerFn(submitWriting);
  const saver = useMutation({
    mutationFn: save,
    onSuccess: () => query.invalidateQueries({ queryKey: ["quest-account"] }),
  });
  const coach = useMutation({
    mutationFn: submit,
    onSuccess: (r) => {
      const result = feedbackSchema.safeParse(r.feedback);
      if (result.success) setFeedback(result.data);
      setSubmitted(true);
      setNotice(`Feedback saved · +${r.xp} XP`);
      if (result.success && !result.data.refused) {
        play("complete");
        setBurst((b) => b + 1);
      }
      query.invalidateQueries({ queryKey: ["quest-account"] });
    },
  });
  const stats = statsOf(account);
  const n = countWords(body);
  const locked = submitted || working;
  const failed =
    attemptFailed ||
    (latest?.id === id && (latest?.status === "failed" || latest?.status === "processing"));
  async function saveDraft() {
    const key = id ?? crypto.randomUUID();
    setId(key);
    await saver.mutateAsync({
      data: { id: key, body, ...(previous ? { previousId: previous } : {}) },
    });
    setNotice("Draft saved to your account.");
    return key;
  }
  function newAttempt(revision: boolean) {
    setAttemptFailed(false);
    saver.reset();
    coach.reset();
    setId(crypto.randomUUID());
    setPrevious(revision && submitted ? id : null);
    setSubmitted(false);
    setFeedback(null);
    setNotice(
      revision
        ? "Your first attempt is saved. Make your changes and ask for feedback again."
        : "A fresh attempt is ready. Your previous writing stays saved.",
    );
  }
  return (
    <Shell active="Learn" signedIn xp={stats.xp} streak={stats.streak}>
      <SectionTitle
        eyebrow="YOUR IDEAS. YOUR VOICE."
        title="The writing studio."
        description="A little guidance to help your words go further. Never a shortcut."
      />
      <div className="writing-layout">
        <div className="panel">
          <div className="writing-prompt">
            <span className="tiny-tag">HKDSE-STYLE PRACTICE · EMAIL</span>
            <h3 style={{ marginTop: 10 }}>{content.task.title}</h3>
            <p>{content.task.prompt}</p>
          </div>
          <div className="field">
            <label htmlFor="writing-body">Your email</label>
            <textarea
              id="writing-body"
              placeholder="Start with a friendly greeting. What would you suggest?"
              value={body}
              onChange={(e) => {
                setBody(e.target.value);
                setNotice("");
              }}
              disabled={locked}
            />
          </div>
          <div className="word-counter">{n} / 100–200 words</div>
          <ErrorNotice error={saver.error ?? coach.error} />
          {notice && (
            <p className="success-notice" role="status">
              {notice}
            </p>
          )}
          {failed && !submitted && (
            <p className="error-notice">
              This attempt didn’t finish. Your draft is saved; start a fresh attempt to request new
              feedback.
            </p>
          )}
          <div className="button-row">
            {submitted ? (
              <button className="primary-button" onClick={() => newAttempt(true)}>
                Try a revision <ArrowRight size={16} />
              </button>
            ) : failed ? (
              <button className="primary-button" onClick={() => newAttempt(false)}>
                Start a fresh attempt
              </button>
            ) : (
              <>
                <button
                  className="secondary-button"
                  disabled={working || saver.isPending}
                  onClick={() => saveDraft().catch(() => {})}
                >
                  <Save size={15} />
                  {saver.isPending ? "Saving…" : "Save draft"}
                </button>
                <button
                  className="primary-button"
                  disabled={working || n < 100 || n > 200}
                  onClick={async () => {
                    setWorking(true);
                    try {
                      const key = await saveDraft();
                      setNotice("Your coach is reading your ideas…");
                      await coach.mutateAsync({ data: { id: key } });
                    } catch {
                      setAttemptFailed(true);
                      query.invalidateQueries({ queryKey: ["quest-account"] });
                    } finally {
                      setWorking(false);
                    }
                  }}
                >
                  <Sparkles size={16} />
                  {working ? "Your coach is reading…" : "Get encouraging feedback"}
                </button>
              </>
            )}
          </div>
          {feedback && (
            <div className="feedback-card">
              <Celebration burst={burst} />
              <h3>{feedback.refused ? "Let’s return to the task." : "Here’s your next step."}</h3>
              <p className="success-notice">
                <b>A strength to keep</b>
                <br />
                {feedback.strength}
              </p>
              {feedback.improvements.map((item, i) => (
                <div className="feedback-item" key={i}>
                  <b>
                    {i + 1}. {item.area}
                  </b>
                  <p>{item.advice}</p>
                  <em>{item.example}</em>
                </div>
              ))}
              <p>
                <b>Try this next:</b> {feedback.nextStep}
              </p>
            </div>
          )}
          {previous && account.attempts.find((a) => a.id === previous) && (
            <details style={{ marginTop: 22 }}>
              <summary className="text-button">Compare with your first attempt</summary>
              <p style={{ whiteSpace: "pre-wrap", marginTop: 15, fontSize: 12 }}>
                {account.attempts.find((a) => a.id === previous)?.body}
              </p>
            </details>
          )}
        </div>
        <aside className="panel writing-guide">
          <Sparkles size={25} className="text-primary" />
          <h3 style={{ marginTop: 14 }}>Find your clearer voice.</h3>
          <ol>
            <li>
              <b>Start with your ideas.</b>
              <br />
              What do you want your friend to understand?
            </li>
            <li>
              <b>Give two clear suggestions.</b>
              <br />
              Explain how each one could help.
            </li>
            <li>
              <b>Keep it friendly.</b>
              <br />A warm greeting and an encouraging ending go a long way.
            </li>
          </ol>
          <div className="success-notice">
            <ShieldCheck size={17} /> Keep personal details out of your writing.
          </div>
          <p style={{ fontSize: 10, marginTop: 18 }}>
            AI can make mistakes. Feedback is for practice, not an official HKDSE score. Your coach
            suggests improvements; it never writes your answer.
          </p>
        </aside>
      </div>
    </Shell>
  );
}
