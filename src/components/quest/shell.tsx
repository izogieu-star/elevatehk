import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import {
  Compass,
  House,
  BookOpen,
  Shapes,
  ChartNoAxesCombined,
  Settings2,
  ArrowUpRight,
  ChevronDown,
  Flame,
  Sparkles,
  LogOut,
} from "lucide-react";
import type { ReactNode } from "react";
import { useQuestSession } from "./session";
import { supabase } from "@/integrations/supabase/client";
const links = [
  { to: "/dashboard", label: "Today", icon: House },
  { to: "/learn", label: "Learn", icon: BookOpen },
  { to: "/games", label: "Games", icon: Shapes },
  { to: "/progress", label: "Progress", icon: ChartNoAxesCombined },
] as const;
export function Brand() {
  return (
    <Link to="/" className="brand">
      <span className="brand-mark">
        <Compass size={25} strokeWidth={1.6} />
      </span>
      <span>
        wordquest<span className="brand-hk">HK</span>
      </span>
    </Link>
  );
}
export function Shell({
  children,
  active = "Today",
  signedIn = false,
  xp = 0,
  streak = 0,
}: {
  children: ReactNode;
  active?: string;
  signedIn?: boolean;
  xp?: number;
  streak?: number;
}) {
  const session = useQuestSession();
  signedIn = signedIn || !!session.userId;
  const query = useQueryClient();
  const navigate = useNavigate();
  async function signOut() {
    await query.cancelQueries();
    query.clear();
    await supabase.auth.signOut();
    await navigate({ to: "/auth", replace: true });
  }
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Brand />
        <div className="workspace-label">YOUR LEARNING SPACE</div>
        <nav aria-label="Main navigation">
          {links.map(({ to, label, icon: Icon }) => (
            <Link
              key={label}
              to={to}
              className={`nav-link ${active === label ? "nav-active" : ""}`}
            >
              <Icon size={20} />
              {label}
              {active === label && <span className="nav-dot" />}
            </Link>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-note">
            <Sparkles size={20} />
            <b>
              A little every day.
              <br />A long way forward.
            </b>
            <p>Your next chapter starts with you.</p>
          </div>
          <Link to="/settings" className="nav-link">
            <Settings2 size={19} />
            Settings
          </Link>
          <div className="sidebar-foot">
            Made for Hong Kong learners <span>✦</span>
          </div>
        </div>
      </aside>
      <div className="shell-body">
        <header className="topbar">
          <div className="mobile-brand">
            <Brand />
          </div>
          <span className="breadcrumb">
            My learning space <span>/</span> <b>{active}</b>
          </span>
          <div className="topbar-right">
            <span className="track-pill">
              <span />
              Secondary <ChevronDown size={13} />
            </span>
            <span className="top-stat">
              <Flame size={18} />
              {streak}
            </span>
            <span className="top-stat xp">
              <Sparkles size={17} />
              {xp} XP
            </span>
            {signedIn ? (
              <button aria-label="Sign out" className="avatar" onClick={signOut}>
                <LogOut size={17} />
              </button>
            ) : (
              <Link to="/auth" className="avatar" aria-label="Sign in">
                <ArrowUpRight size={20} />
              </Link>
            )}
          </div>
        </header>
        <main className="main-content">{children}</main>
        <footer className="page-footer">
          <span>A little practice. A world of possibility.</span>
          <Link to="/privacy">Privacy & safety</Link>
          <span>WordQuest HK © 2026</span>
        </footer>
      </div>
      <nav className="bottom-nav" aria-label="Mobile navigation">
        {links.map(({ to, label, icon: Icon }) => (
          <Link key={label} to={to} className={active === label ? "selected" : ""}>
            <Icon size={21} />
            <span>{label}</span>
          </Link>
        ))}
      </nav>
    </div>
  );
}
export function SectionTitle({
  eyebrow,
  title,
  description,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
}) {
  return (
    <div className="section-heading">
      {eyebrow && <p className="eyebrow">{eyebrow}</p>}
      <h1>{title}</h1>
      {description && <p>{description}</p>}
    </div>
  );
}
export function ErrorNotice({ error }: { error: unknown }) {
  return error ? (
    <p className="error-notice" role="alert">
      {error instanceof Error ? error.message : "Something went wrong. Please try again."}
    </p>
  ) : null;
}
