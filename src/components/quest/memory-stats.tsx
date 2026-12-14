import { useState } from "react";
import { Activity } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import type { Account, Word } from "@/lib/quest-queries";
import { MEMORY, memoryOf, memoryStats } from "@/lib/memoryEngine";
/**
 * A quiet drawer with the learner's memory numbers. It lists only words already uncovered,
 * and says so plainly when there is not enough practice to show a number.
 */
export function MemoryStats({ words, reviews }: { words: Word[]; reviews: Account["reviews"] }) {
  const [now, setNow] = useState<number | null>(null);
  const stats =
    now === null
      ? null
      : memoryStats(
          words.map((w) => memoryOf(reviews.find((r) => r.word_id === w.id))),
          now,
        );
  return (
    <Sheet onOpenChange={(open) => setNow(open ? Date.now() : null)}>
      <SheetTrigger asChild>
        <button className="text-button stats-trigger">
          <Activity size={14} /> Memory stats
        </button>
      </SheetTrigger>
      <SheetContent className="memory-drawer">
        <SheetHeader>
          <SheetTitle>Memory stats</SheetTitle>
          <SheetDescription>
            A rough estimate of how fresh each word is right now. Timing is only for your
            information and never changes your progress.
          </SheetDescription>
        </SheetHeader>
        {stats && (
          <>
            <dl className="memory-figures">
              <div>
                <dt>Words mastered</dt>
                <dd data-testid="stat-mastered">
                  {stats.mastered === null
                    ? "Not enough practice yet"
                    : `${stats.mastered} of ${words.length}`}
                </dd>
                <small>
                  Typed from memory, without a hint, on {MEMORY.MASTERY_DAYS} different days.
                </small>
              </div>
              <div>
                <dt>Average time, from memory</dt>
                <dd data-testid="stat-time">
                  {stats.averageSeconds === null
                    ? "Not enough practice yet"
                    : `${stats.averageSeconds} seconds`}
                </dd>
                <small>Only right answers typed without a hint are timed.</small>
              </div>
            </dl>
            <h3>Estimated recall</h3>
            {words.length ? (
              <ul className="memory-list">
                {words.map((w, i) => {
                  const p = stats.recall[i] ?? null;
                  return (
                    <li key={w.id}>
                      <b>{w.word}</b>
                      {p === null ? (
                        <span className="memory-none">Not reviewed</span>
                      ) : (
                        <>
                          <span
                            className="memory-bar"
                            role="img"
                            aria-label={`Estimated recall ${p} percent`}
                          >
                            <i style={{ width: `${p}%` }} />
                          </span>
                          <span className="memory-value">{p}%</span>
                        </>
                      )}
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="memory-none">Uncover your first words to see them here.</p>
            )}
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
