import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useHydrated } from "@tanstack/react-router";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { Brand, ErrorNotice } from "@/components/quest/shell";
import { useQuestSession } from "@/components/quest/session";
import { pageHead } from "@/lib/head";
import image from "@/assets/quest.png.asset.json";
export const Route = createFileRoute("/auth")({
  head: () => pageHead("Your journey starts here"),
  component: Auth,
});
function GoogleMark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
}
function Auth() {
  const session = useQuestSession();
  const [mode, setMode] = useState<"signup" | "signin" | "forgot">("signup");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [message, setMessage] = useState("");
  const navigate = useNavigate();
  const hydrated = useHydrated();
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setMessage("");
    try {
      if (mode === "forgot") {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (error) throw error;
        setMessage("If this email has an account, a password-reset link is on its way.");
      } else if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: window.location.origin },
        });
        if (error) throw error;
        if (data.session) await navigate({ to: "/dashboard" });
        else
          setMessage(
            "Check your email to confirm your account. Once confirmed, sign in to choose your learning preferences.",
          );
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        await navigate({ to: "/dashboard" });
      }
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  }
  async function google() {
    setBusy(true);
    setError(null);
    try {
      const result = await lovable.auth.signInWithOAuth("google", {
        redirect_uri: window.location.origin,
      });
      if (result.error) throw result.error;
      if (!result.redirected) await navigate({ to: "/dashboard" });
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  }
  if (session.userId)
    return (
      <main className="onboarding">
        <Brand />
        <h1>Good to have you back.</h1>
        <p>You’re already signed in.</p>
        <Link to="/dashboard" className="primary-button" style={{ marginTop: 25 }}>
          Continue learning
        </Link>
      </main>
    );
  return (
    <div className="auth-screen">
      <section className="auth-story">
        <Brand />
        <h1>
          A little practice.
          <br />A world of possibility.
        </h1>
        <p>
          Find your words, shape your ideas, and discover what you can do. One small quest at a
          time.
        </p>
        <img
          src={image.url}
          alt="A book along a golden learning path"
          width={1536}
          height={1024}
          fetchPriority="high"
        />
      </section>
      <main className="auth-form-area">
        <div className="auth-form">
          <p className="eyebrow">WELCOME TO WORDQUEST HK</p>
          <h1>
            {mode === "signup"
              ? "Your next chapter starts here."
              : mode === "signin"
                ? "Good to have you back."
                : "Let’s get you back in."}
          </h1>
          <p>
            {mode === "forgot"
              ? "We’ll send a link to reset your password."
              : "English learning, at your pace. Made for Hong Kong secondary students."}
          </p>
          {mode !== "forgot" && (
            <>
              <button className="google-button" onClick={google} disabled={busy || !hydrated}>
                <GoogleMark />
                Continue with Google
              </button>
              <div className="auth-divider">or continue with email</div>
            </>
          )}
          <form onSubmit={submit}>
            <div className="field">
              <label htmlFor="email">Email address</label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            {mode !== "forgot" && (
              <div className="field">
                <label htmlFor="password">Password</label>
                <input
                  id="password"
                  type="password"
                  autoComplete={mode === "signup" ? "new-password" : "current-password"}
                  placeholder="At least 8 characters"
                  minLength={8}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
            )}
            {mode === "signin" && (
              <button
                type="button"
                className="text-button"
                onClick={() => {
                  setMode("forgot");
                  setMessage("");
                  setError(null);
                }}
              >
                Forgot password?
              </button>
            )}
            <ErrorNotice error={error} />
            {message && (
              <p role="status" className="success-notice">
                {message}
              </p>
            )}
            <button className="primary-button" disabled={busy || !hydrated}>
              {busy
                ? "One moment…"
                : mode === "signup"
                  ? "Create my account"
                  : mode === "signin"
                    ? "Sign in"
                    : "Send reset link"}
            </button>
          </form>
          <div className="auth-bottom">
            {mode === "signup" ? "Already have an account?" : "New to WordQuest?"}
            <button
              className="text-button"
              onClick={() => {
                setMode(mode === "signup" ? "signin" : "signup");
                setMessage("");
                setError(null);
              }}
            >
              {mode === "signup" ? "Sign in" : "Create an account"}
            </button>
          </div>
          <p className="auth-legal">
            Under 13? A parent’s approval is required before learning.
            <br />
            <Link to="/privacy">Privacy & safety</Link> · <Link to="/">Back to WordQuest</Link>
          </p>
        </div>
      </main>
    </div>
  );
}
