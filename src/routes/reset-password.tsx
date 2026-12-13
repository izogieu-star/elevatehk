import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Brand, ErrorNotice } from "@/components/quest/shell";
import { pageHead } from "@/lib/head";
export const Route = createFileRoute("/reset-password")({
  head: () => pageHead("Reset your password"),
  component: Reset,
});
function Reset() {
  const [recovery, setRecovery] = useState(false);
  const [password, setPassword] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  useEffect(() => {
    const hash = new URLSearchParams(window.location.hash.slice(1));
    setRecovery(hash.get("type") === "recovery");
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") setRecovery(true);
    });
    return () => data.subscription.unsubscribe();
  }, []);
  return (
    <main className="onboarding">
      <Brand />
      <div className="panel">
        <h1>A fresh password.</h1>
        {done ? (
          <>
            <p className="success-notice">Your password has been updated.</p>
            <Link to="/auth" className="primary-button">
              Back to sign in
            </Link>
          </>
        ) : !recovery ? (
          <>
            <p>
              Open the password-reset link in your email to use this page. An ordinary signed-in
              session cannot reset your password here.
            </p>
            <Link to="/auth" className="secondary-button">
              Request a reset link
            </Link>
          </>
        ) : (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setBusy(true);
              const { error } = await supabase.auth.updateUser({ password });
              setError(error);
              setBusy(false);
              if (!error) setDone(true);
            }}
          >
            <div className="field">
              <label htmlFor="new-password">New password</label>
              <input
                id="new-password"
                type="password"
                minLength={8}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            <ErrorNotice error={error} />
            <button className="primary-button" disabled={busy}>
              {busy ? "Updating…" : "Set new password"}
            </button>
          </form>
        )}
      </div>
    </main>
  );
}
