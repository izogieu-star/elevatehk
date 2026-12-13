import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { useState } from "react";
import { Brand, ErrorNotice } from "@/components/quest/shell";
import { pageHead } from "@/lib/head";
export const Route = createFileRoute("/parent-approval")({
  validateSearch: z.object({ token: z.string().optional() }),
  head: () => {
    const head = pageHead("Parent approval");
    return { ...head, meta: [...head.meta, { name: "robots", content: "noindex, nofollow" }] };
  },
  component: Approval,
});
function Approval() {
  const { token } = Route.useSearch();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState<unknown>(null);
  async function choose(approve: boolean) {
    setBusy(true);
    try {
      const response = await fetch("/api/public/parent-consent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, approve }),
      });
      const data = z.object({ message: z.string() }).parse(await response.json());
      if (!response.ok) throw new Error(data.message);
      setMessage(data.message);
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="onboarding">
      <Brand />
      <div className="panel">
        <h1>A safe start to learning.</h1>
        {!token ? (
          <p>Open the approval link sent to you to confirm your decision.</p>
        ) : message ? (
          <p className="success-notice" role="status">
            {message}
          </p>
        ) : (
          <>
            <p style={{ marginTop: 18 }}>
              A learner has asked for your approval to use WordQuest HK. The app saves learning
              preferences, vocabulary results, writing drafts, AI practice feedback and game scores.
              Learning records are private to the learner’s account. There are no ads or public
              leaderboards.
            </p>
            <p style={{ marginTop: 15 }}>
              AI receives submitted writing for educational feedback and can make mistakes.
              Encourage the learner not to include personal details. By approving, you confirm that
              you are their parent or guardian and agree to the pilot learning notice. Email access
              alone does not verify guardianship.
            </p>
            <ErrorNotice error={error} />
            <div className="button-row">
              <button className="primary-button" disabled={busy} onClick={() => choose(true)}>
                Approve learning account
              </button>
              <button className="secondary-button" disabled={busy} onClick={() => choose(false)}>
                Decline approval
              </button>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
