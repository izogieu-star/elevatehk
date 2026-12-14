import { Link } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { Bell, X } from "lucide-react";
import type { Account } from "@/lib/quest-queries";
import { dismissReminder } from "@/lib/quest.functions";
import { reminderDue } from "@/lib/quest-rules";
const two = (n: number) => String(n).padStart(2, "0");
/** The learner's own clock, read after the page loads so the server never guesses it. */
function useLocalClock() {
  const [clock, setClock] = useState<{ ms: number; now: string; today: string } | null>(null);
  useEffect(() => {
    const d = new Date();
    setClock({
      ms: d.getTime(),
      now: `${two(d.getHours())}:${two(d.getMinutes())}`,
      today: `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`,
    });
  }, []);
  return clock;
}
/**
 * The opt-in review reminder: a small note on Today, after the learner's chosen time, when
 * words are due. Closing it (or following it) keeps it quiet until the next day.
 */
export function ReviewReminder({ account, due }: { account: Account; due: number }) {
  const clock = useLocalClock();
  const close = useServerFn(dismissReminder);
  const query = useQueryClient();
  const dismiss = useMutation({
    mutationFn: close,
    onSuccess: () => query.invalidateQueries({ queryKey: ["quest-account"] }),
  });
  const p = account.profile;
  if (
    !clock ||
    dismiss.isPending ||
    dismiss.isSuccess ||
    !reminderDue({
      on: p.reminder_on,
      time: p.reminder_time,
      now: clock.now,
      today: clock.today,
      seen: p.reminder_seen,
      due,
    })
  )
    return null;
  const seen = () => dismiss.mutate({ data: { day: clock.today } });
  return (
    <aside className="reminder-pill" aria-label="Review reminder">
      <Bell size={15} aria-hidden="true" />
      <span>
        {due} {due === 1 ? "word is" : "words are"} ready for a short review, whenever suits you.
      </span>
      <Link to="/learn" search={{ review: true }} onClick={seen}>
        Review
      </Link>
      <button aria-label="Close this reminder for today" onClick={seen}>
        <X size={14} />
      </button>
    </aside>
  );
}
