import angel from "@/assets/elevate-angel.png.asset.json";
import kid from "@/assets/elevate-angel-kid.webp.asset.json";
import { useTrack } from "./track";

/** The full mascot stays illustration-only; the compact emblem is used at logo sizes. */
export function ElevateMascot({ className = "" }: { className?: string }) {
  // Primary learners meet a younger, rounder drawing of the same angel.
  const young = useTrack() === "primary";
  return (
    <img
      src={young ? kid.url : angel.url}
      alt="Elevate’s angel mascot holding an open book and an upright sword"
      width={young ? 640 : 1024}
      height={young ? 640 : 1024}
      fetchPriority="high"
      className={`elevate-mascot ${className}`}
    />
  );
}

export function ElevateLogo() {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      <ellipse
        cx="32"
        cy="11"
        rx="9"
        ry="3"
        className="elevate-logo-gold"
        fill="none"
        strokeWidth="3"
      />
      <path
        d="M29 35C18 33 9 24 6 17c0 16 6 29 23 31M35 35c11-2 20-11 23-18 0 16-6 29-23 31"
        fill="currentColor"
      />
      <circle cx="32" cy="23" r="6" fill="currentColor" />
      <path d="m32 31-9 21h18z" fill="currentColor" />
      <path
        d="M15 40c6-2 11-1 16 3v13c-5-4-10-5-16-3zm16 3c4-3 8-4 12-3v13c-4-1-8 0-12 3z"
        className="elevate-logo-book"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="m49 19-3 6v19h6V25z"
        className="elevate-logo-gold"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M43 44h12m-6 0v9"
        className="elevate-logo-gold"
        fill="none"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  );
}
