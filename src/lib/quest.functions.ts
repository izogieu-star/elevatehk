import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database } from "@/integrations/supabase/types";
import {
  INTERESTS,
  learningEligible,
  matchesAnswer,
  hkDay,
  countWords,
  meaningfulRevision,
  isMission,
  makeNickname,
  makeGroupName,
  makeGroupCode,
  cleanGroupCode,
  GROUP_LIMITS,
  MISSION_MINUTES,
  AGES,
  needsParent,
} from "./quest-rules";
import { GAME_IDS, scoreCap } from "@/game/registry";
import {
  canPlay,
  climbPosition,
  findStep,
  foundWords,
  stepWords,
  unitOf,
  unitComplete,
  unitsOf,
  CHAPTERS,
  STEP_IDS,
  chapterFor,
  chapterOf,
  trackOf,
  type Chapter,
  type StepId,
} from "./quest-path";
import { memoryOf, review, rowOf, type Answer } from "./memoryEngine";
import { countsForMemory, evidenceOf, rightAnswer } from "./sessionBuilder";
import { pairMatches } from "./wordPairs";
import { EXTRA_MODES, orderMatches, speakingPauseUntil, speechMatches } from "./lessonQuestions";
import {
  PHONICS,
  STORY_PASS,
  setIndex,
  soundKey,
  soundOpen,
  soundPassed,
  soundScore,
  storyKey,
  storyScore,
} from "./phonics";
import type { SupabaseClient } from "@supabase/supabase-js";
type Db = SupabaseClient<Database>;
/** The word bank is read whole; this is the most one response may carry, and the bank stays well under it. */
const WORD_LIMIT = 1000;
/** The stones the learner has finished, read with the privileged client after the caller is verified. */
async function stonesDone(db: Db, userId: string) {
  const { data, error } = await db.from("path_progress").select("step_id").eq("user_id", userId);
  if (error) throw new Error("Your steps could not load.");
  return data.map((s) => s.step_id);
}
async function climbed(db: Db, userId: string, chapter: Chapter) {
  return climbPosition(await stonesDone(db, userId), chapter);
}
/** Every word, in the order it is uncovered. The whole bank is small; the limit keeps it bounded. */
async function allWords(db: Db) {
  const { data, error } = await db.from("words").select("*").order("position").order("id").limit(WORD_LIMIT);
  if (error) throw new Error("Lesson unavailable.");
  return data;
}
/**
 * Updates the memory of each practised word. All the answers a word got in one round count
 * once; the engine decides how much sooner or later the word comes back.
 */
async function remember(db: Db, userId: string, practised: Map<string, Answer[]>) {
  if (!practised.size) return;
  const { data: rows, error } = await db
    .from("word_reviews")
    .select("*")
    .eq("user_id", userId)
    .in("word_id", [...practised.keys()]);
  if (error) throw new Error("Review could not save.");
  const now = Date.now();
  const { error: e } = await db.from("word_reviews").upsert(
    [...practised].map(([word_id, answers]) => ({
      user_id: userId,
      word_id,
      ...rowOf(
        review(memoryOf(rows.find((r) => r.word_id === word_id)), answers, now, hkDay()),
        hkDay,
      ),
    })),
  );
  if (e) throw new Error("Review could not save.");
}
/** Records a finished step and its reward: full XP the first time, review XP for a replay. */
async function finishStep(db: Db, userId: string, step: StepId) {
  const { data: rows, error } = await db
    .from("path_progress")
    .upsert(
      { user_id: userId, step_id: step },
      { onConflict: "user_id,step_id", ignoreDuplicates: true },
    )
    .select("step_id");
  if (error) throw new Error("Your step could not save.");
  const first = rows.length > 0;
  const { data: xp, error: e } = await db.rpc("award_learning", {
    p_user: userId,
    p_kind: first ? "vocabulary" : "review",
    p_key: step,
    p_minutes: 3,
  });
  if (e) throw new Error("Reward could not save.");
  // A stone that completes a unit crowns it once: the unique key keeps retries from repeating it.
  let crowned: string | null = null;
  const place = findStep(step);
  const done = await stonesDone(db, userId);
  if (place) {
    const unit = unitOf(place.chapter, place.index);
    if (unitComplete(unit, done, place.chapter)) {
      const { data: bonus, error: be } = await db.rpc("award_learning", {
        p_user: userId,
        p_kind: "vocabulary",
        p_key: unit.id,
        p_minutes: 1,
      });
      if (!be && (bonus ?? 0) > 0) {
        crowned = unit.title;
        return { first, xp: (xp ?? 0) + (bonus ?? 0), crowned };
      }
    }
  }
  return { first, xp: xp ?? 0, crowned };
}
/**
 * Records a finished sound set or story: first-time XP once ever, review XP on a later day's
 * replay. The first finish is what opens the next set, so it is written exactly once per key.
 */
async function finishExtra(db: Db, userId: string, key: string) {
  const { data: before, error } = await db
    .from("activity_completions")
    .select("id")
    .eq("user_id", userId)
    .eq("kind", "vocabulary")
    .eq("activity_key", key)
    .limit(1);
  if (error) throw new Error("Your progress could not save.");
  const first = before.length === 0;
  const { data: xp, error: e } = await db.rpc("award_learning", {
    p_user: userId,
    p_kind: first ? "vocabulary" : "review",
    p_key: key,
    p_minutes: 3,
  });
  if (e) throw new Error("Reward could not save.");
  return { first, xp: xp ?? 0 };
}
/** Reads public learning content without a signed-in learner. */
function publicDb() {
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
  return createClient<Database>(process.env["SUPABASE_URL"]!, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const h = new Headers(init?.headers);
        if (h.get("Authorization") === `Bearer ${key}`) h.delete("Authorization");
        h.set("apikey", key);
        return fetch(input, { ...init, headers: h });
      },
    },
  });
}
const storyQuestions = z.array(
  z.object({ q: z.string(), options: z.array(z.string()).length(3), answer: z.number().int() }),
);
/** The Primary stories, easiest first. The list is short; the limit keeps it bounded. */
export const getStories = createServerFn({ method: "GET" }).handler(async () => {
  const { data, error } = await publicDb()
    .from("stories")
    .select("*")
    .order("level")
    .order("position")
    .limit(40);
  if (error) throw new Error("The stories could not load. Please try again.");
  return data.map((s) => ({
    id: s.id,
    level: s.level,
    title: s.title,
    titleZh: s.title_zh,
    picture: s.picture,
    body: s.body,
    glossary: z.record(z.string(), z.string()).catch({}).parse(s.glossary),
    questions: storyQuestions.catch([]).parse(s.questions),
  }));
});
export const getContent = createServerFn({ method: "GET" }).handler(async () => {
  const db = publicDb();
  const [words, task] = await Promise.all([
    db.from("words").select("*").order("position").order("id").limit(WORD_LIMIT),
    db.from("writing_tasks").select("*").eq("id", "tech-email").single(),
  ]);
  if (words.error || task.error) throw new Error("The lessons could not load. Please try again.");
  return { words: words.data, task: task.data };
});
export const getAccount = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: profile, error } = await context.supabase
      .from("profiles")
      .select("*")
      .eq("id", context.userId)
      .single();
    if (error) throw new Error("Your profile could not load.");
    if (learningEligible(profile) && !profile.nickname) {
      // Leaderboards show a made-up name only; it is given once, on the first visit.
      const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
      const nickname = makeNickname();
      const { error: e } = await db.from("profiles").update({ nickname }).eq("id", context.userId);
      if (!e) profile.nickname = nickname;
    }
    if (!learningEligible(profile))
      return {
        profile,
        stats: null,
        reviews: [],
        attempts: [],
        scores: [],
        steps: [],
        progress: [],
        finished: [] as string[],
      };
    const [stats, reviews, attempts, scores, steps, progress, extras] = await Promise.all([
      context.supabase.rpc("learning_stats"),
      context.supabase.from("word_reviews").select("*").eq("user_id", context.userId),
      context.supabase
        .from("writing_attempts")
        .select("*")
        .eq("user_id", context.userId)
        .order("created_at", { ascending: false })
        .limit(20),
      context.supabase
        .from("game_scores")
        .select("*")
        .eq("user_id", context.userId)
        .order("created_at", { ascending: false })
        .limit(20),
      context.supabase.from("path_progress").select("step_id").eq("user_id", context.userId),
      context.supabase
        .from("game_progress")
        .select("game,best_score,missions_completed,stage")
        .eq("user_id", context.userId),
      // Sound sets and stories finished: one first-time row each, so the list stays short.
      context.supabase
        .from("activity_completions")
        .select("activity_key")
        .eq("user_id", context.userId)
        .eq("kind", "vocabulary")
        .or("activity_key.like.phonics:%,activity_key.like.story:%")
        .limit(300),
    ]);
    if (
      stats.error ||
      reviews.error ||
      attempts.error ||
      scores.error ||
      steps.error ||
      progress.error ||
      extras.error
    )
      throw new Error("Your progress could not load.");
    return {
      profile,
      stats: stats.data,
      reviews: reviews.data ?? [],
      attempts: attempts.data ?? [],
      scores: scores.data ?? [],
      steps: (steps.data ?? []).map((s) => s.step_id),
      progress: progress.data ?? [],
      finished: (extras.data ?? []).map((x) => x.activity_key),
    };
  });
export const savePreferences = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      age: z.enum(AGES),
      track: z.enum(["primary", "secondary"]).optional(),
      interests: z.array(z.enum(INTERESTS)).max(6),
      goal: z.union([z.literal(10), z.literal(15), z.literal(20)]),
      parentEmail: z.string().email().optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
    const { data: old } = await context.supabase
      .from("profiles")
      .select("*")
      .eq("id", context.userId)
      .single();
    if (!old) throw new Error("Account not found.");
    const age = old.age_band ?? data.age;
    const young = needsParent(age);
    // The track is chosen once, at sign-up; afterwards it changes only through setTrack.
    const track = old.onboarded ? trackOf(old.track) : (data.track ?? trackOf(old.track));
    if (young && !old.onboarded && !data.parentEmail)
      throw new Error("Please enter your parent’s email.");
    const { error } = await db
      .from("profiles")
      .update({
        age_band: age,
        interests: data.interests,
        daily_goal: data.goal,
        onboarded: true,
        ...(old.onboarded ? {} : { track, chapter: chapterFor(track, []).id }),
        consent_status: old.onboarded ? old.consent_status : young ? "pending" : "approved",
      })
      .eq("id", context.userId);
    if (error) throw new Error("Your preferences could not be saved.");
    if (young && !old.onboarded && data.parentEmail) {
      const { error: e } = await db
        .from("parent_consents")
        .upsert({ user_id: context.userId, parent_email: data.parentEmail });
      if (e) throw new Error("Parent details could not be saved.");
    }
    return { pending: young && old.consent_status !== "approved" };
  });
/** Pauses microphone questions without pausing learning. The server owns the 15-minute expiry. */
export const pauseSpeaking = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ minutes: z.literal(15) }))
  .handler(async ({ context }) => {
    const { data: profile } = await context.supabase
      .from("profiles")
      .select("id,consent_status,onboarded,age_band")
      .eq("id", context.userId)
      .single();
    if (!learningEligible(profile)) throw new Error("Complete onboarding and parent approval first.");
    const until = speakingPauseUntil(Date.now());
    const { error } = await context.supabase
      .from("profiles")
      .update({ speaking_paused_until: until })
      .eq("id", context.userId);
    if (error) throw new Error("Speaking could not be paused. Please try again.");
    return { until };
  });
/**
 * Saves a finished review session. Each answer is checked again here, and only words the
 * learner has already uncovered are accepted.
 */
export const completeSession = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      answers: z
        .array(
          z.object({
            wordId: z.string().max(80),
            mode: z.enum(["recognition", "recall", "use", "revisit", "synonym", "antonym", ...EXTRA_MODES]),
            answer: z.string().max(500),
            hinted: z.boolean().default(false),
            ms: z.number().int().min(0).max(3600000).optional(),
          }),
        )
        .min(1)
        .max(40),
    }),
  )
  .handler(async ({ data, context }) => {
    const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
    const { data: p } = await context.supabase
      .from("profiles")
      .select("*")
      .eq("id", context.userId)
      .single();
    if (!learningEligible(p)) throw new Error("Complete onboarding and parent approval first.");
    const found = foundWords(await allWords(db), await stonesDone(db, context.userId), trackOf(p?.track));
    const practised = new Map<string, Answer[]>();
    let correct = 0;
    for (const a of data.answers) {
      const w = found.find((x) => x.id === a.wordId);
      if (!w) throw new Error("That word has not been uncovered yet.");
      const ok = rightAnswer(w, a.mode, a.answer);
      if (ok) correct++;
      // Closest-word and opposite questions are extra depth: they never move a word's schedule.
      if (!countsForMemory(a.mode)) continue;
      practised.set(w.id, [
        ...(practised.get(w.id) ?? []),
        { evidence: evidenceOf(a.mode, a.hinted), correct: ok, ms: a.ms },
      ]);
    }
    await remember(db, context.userId, practised);
    const { data: xp, error } = await db.rpc("award_learning", {
      p_user: context.userId,
      p_kind: "review",
      p_key: "session",
      p_minutes: 3,
    });
    if (error) throw new Error("Reward could not save.");
    return { correct, total: data.answers.length, xp: xp ?? 0 };
  });
/** Finishes a staircase step made of questions (new words, fill the gap, spelling). */
export const completeStep = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      step: z.enum(STEP_IDS),
      answers: z
        .array(
          z.object({
            wordId: z.string(),
            answer: z.string().max(500),
            pair: z.enum(["synonym", "antonym"]).optional(),
            kind: z.enum(EXTRA_MODES).optional(),
          }),
        )
        .min(1)
        .max(36),
    }),
  )
  .handler(async ({ data, context }) => {
    const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
    const { data: p } = await context.supabase
      .from("profiles")
      .select("*")
      .eq("id", context.userId)
      .single();
    if (!learningEligible(p)) throw new Error("Complete onboarding and parent approval first.");
    const place = findStep(data.step);
    if (!place || place.step.kind === "match")
      throw new Error("This stone is played as a match sprint.");
    const { chapter, index, step } = place;
    // Stones are climbed in order: the next one, or any already passed.
    if (!canPlay(index, await climbed(db, context.userId, chapter)))
      throw new Error("Climb the stones below this one first.");
    const words = stepWords(index, await allWords(db), chapter);
    const ids = new Set(data.answers.filter((a) => !a.pair).map((a) => a.wordId));
    if (words.some((w) => !ids.has(w.id)))
      throw new Error("Answer every word to finish this stone.");
    let correct = 0;
    // Picking from choices is recognition; the spelling stone shows a hint, so it is weak too.
    const evidence = step.kind === "spelling" ? "hinted" : "recognition";
    const practised = new Map<string, Answer[]>();
    for (const a of data.answers) {
      const w = words.find((w) => w.id === a.wordId);
      if (!w) throw new Error("That word is not on this stone.");
      const ok = a.pair
        ? pairMatches(w, a.pair, a.answer)
        : a.kind === "order"
          ? orderMatches(a.answer, w.example)
          : a.kind === "speak"
            ? speechMatches(a.answer, w.word)
            : matchesAnswer(a.answer, step.kind === "meet" && !a.kind ? w.meaning : w.word);
      if (ok) correct++;
      // Pair, sentence-order and speaking questions add practice without moving a word's schedule.
      if (a.pair || a.kind === "speak" || a.kind === "order" || a.kind === "listen") continue;
      practised.set(w.id, [...(practised.get(w.id) ?? []), { evidence, correct: ok }]);
    }
    await remember(db, context.userId, practised);
    const done = await finishStep(db, context.userId, step.id);
    return { correct, total: data.answers.length, ...done };
  });
/** Keys of the sound sets and stories this learner has finished at least once. */
async function extrasDone(db: Db, userId: string) {
  const { data, error } = await db
    .from("activity_completions")
    .select("activity_key")
    .eq("user_id", userId)
    .eq("kind", "vocabulary")
    .or("activity_key.like.phonics:%,activity_key.like.story:%")
    .limit(300);
  if (error) throw new Error("Your progress could not load.");
  return data.map((x) => x.activity_key);
}
/** Saves a sound quiz. Answers are checked again here; a set counts once enough are right. */
export const finishSounds = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      set: z.string().max(40),
      answers: z.array(z.string().max(20)).length(PHONICS.ROUND),
    }),
  )
  .handler(async ({ data, context }) => {
    const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
    const { data: p } = await context.supabase
      .from("profiles")
      .select("*")
      .eq("id", context.userId)
      .single();
    if (!learningEligible(p)) throw new Error("Complete onboarding and parent approval first.");
    const done = (await extrasDone(db, context.userId))
      .filter((k) => k.startsWith("phonics:"))
      .map((k) => k.slice(8));
    if (!soundOpen(setIndex(data.set), done)) throw new Error("That sound set is not open yet.");
    const correct = soundScore(data.set, data.answers);
    if (!soundPassed(correct)) return { correct, passed: false, first: false, xp: 0 };
    return { correct, passed: true, ...(await finishExtra(db, context.userId, soundKey(data.set))) };
  });
/** Saves a finished story. The answers are checked against the story's own questions. */
export const finishStory = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({ story: z.string().max(40), answers: z.array(z.number().int().min(0).max(2)).max(6) }),
  )
  .handler(async ({ data, context }) => {
    const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
    const { data: p } = await context.supabase
      .from("profiles")
      .select("*")
      .eq("id", context.userId)
      .single();
    if (!learningEligible(p)) throw new Error("Complete onboarding and parent approval first.");
    const { data: story } = await db.from("stories").select("id,questions").eq("id", data.story).single();
    if (!story) throw new Error("Story not found.");
    const correct = storyScore(storyQuestions.parse(story.questions), data.answers);
    if (correct < STORY_PASS) return { correct, passed: false, first: false, xp: 0 };
    return { correct, passed: true, ...(await finishExtra(db, context.userId, storyKey(story.id))) };
  });
/** Move between Primary and Secondary. Progress on both is kept; the staircase opens where it was left. */
export const setTrack = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ track: z.enum(["primary", "secondary"]) }))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
    const { data: p } = await context.supabase
      .from("profiles")
      .select("*")
      .eq("id", context.userId)
      .single();
    if (!learningEligible(p)) throw new Error("Your learning account is not approved.");
    const chapter = chapterFor(data.track, await stonesDone(db, context.userId)).id;
    const { error } = await db
      .from("profiles")
      .update({ track: data.track, chapter })
      .eq("id", context.userId);
    if (error) throw new Error("The track could not be changed.");
    return { track: data.track, chapter };
  });
/** Switch to another chapter's staircase. Progress on every chapter is kept. */
export const setChapter = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ chapter: z.enum(CHAPTERS.map((c) => c.id) as [string, ...string[]]) }))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
    const { data: p } = await context.supabase
      .from("profiles")
      .select("*")
      .eq("id", context.userId)
      .single();
    if (!learningEligible(p)) throw new Error("Your learning account is not approved.");
    // A chapter belongs to one track, so picking it keeps the two in step.
    const { error } = await db
      .from("profiles")
      .update({ chapter: data.chapter, track: chapterOf(data.chapter).track })
      .eq("id", context.userId);
    if (error) throw new Error("Your chapter could not be changed.");
    return { chapter: data.chapter };
  });
/** The review reminder: off unless the learner turns it on, at a time they choose. */
export const saveReminder = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({ on: z.boolean(), time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/) }),
  )
  .handler(async ({ data, context }) => {
    const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
    const { data: p } = await context.supabase
      .from("profiles")
      .select("*")
      .eq("id", context.userId)
      .single();
    if (!learningEligible(p)) throw new Error("Your learning account is not approved.");
    const { error } = await db
      .from("profiles")
      .update({ reminder_on: data.on, reminder_time: data.time })
      .eq("id", context.userId);
    if (error) throw new Error("Your reminder could not be saved.");
    return { on: data.on, time: data.time };
  });
/** Records that today's reminder was shown and closed, so it stays quiet until tomorrow. */
export const dismissReminder = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) }))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
    const { data: p } = await context.supabase
      .from("profiles")
      .select("*")
      .eq("id", context.userId)
      .single();
    if (!learningEligible(p)) throw new Error("Your learning account is not approved.");
    const { error } = await db
      .from("profiles")
      .update({ reminder_seen: data.day })
      .eq("id", context.userId);
    if (error) throw new Error("The reminder could not be closed.");
    return { seen: data.day };
  });
const BOARDS = ["xp", "climb", ...GAME_IDS] as const;
export const getLeaderboard = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ board: z.enum(BOARDS), group: z.string().uuid().optional() }))
  .handler(async ({ data, context }) => {
    // The summary itself checks the learner is approved (and in the group) and returns nicknames only.
    const { data: board, error } = await context.supabase.rpc("leaderboard", {
      p_board: data.board,
      ...(data.group ? { p_group: data.group } : {}),
    });
    if (error) throw new Error("The leaderboard could not load.");
    const row = z.object({ name: z.string(), value: z.number(), place: z.number() }).passthrough();
    const parsed = z
      .object({
        top: z.array(row.extend({ me: z.boolean() })),
        me: row.nullable().optional(),
        players: z.number(),
      })
      .safeParse(board);
    if (!parsed.success) throw new Error("The leaderboard could not load.");
    return {
      top: parsed.data.top.map((r) => ({ name: r.name, value: r.value, place: r.place, me: r.me })),
      me: parsed.data.me
        ? { name: parsed.data.me.name, value: parsed.data.me.value, place: parsed.data.me.place }
        : null,
      players: parsed.data.players,
    };
  });
/** Change the made-up leaderboard name for another made-up one, or hide from the boards. */
export const updateBoardProfile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ reroll: z.boolean().default(false), show: z.boolean().optional() }))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
    const { data: p } = await context.supabase
      .from("profiles")
      .select("*")
      .eq("id", context.userId)
      .single();
    if (!learningEligible(p)) throw new Error("Your learning account is not approved.");
    const change: { nickname?: string; show_on_boards?: boolean } = {};
    if (data.reroll) change.nickname = makeNickname();
    if (data.show !== undefined) change.show_on_boards = data.show;
    if (!Object.keys(change).length) return { nickname: p?.nickname ?? null };
    const { data: saved, error } = await db
      .from("profiles")
      .update(change)
      .eq("id", context.userId)
      .select("nickname")
      .single();
    if (error) throw new Error("Your leaderboard settings could not be saved.");
    return { nickname: saved.nickname };
  });
/** The private groups this learner belongs to, each with its join code and size. */
export const getGroups = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const [groups, members] = await Promise.all([
      context.supabase.from("study_groups").select("id,name,code,owner_id").order("created_at"),
      context.supabase.from("group_members").select("group_id"),
    ]);
    if (groups.error || members.error) throw new Error("Your groups could not load.");
    return groups.data.map((g) => ({
      id: g.id,
      name: g.name,
      code: g.code,
      mine: g.owner_id === context.userId,
      members: members.data.filter((m) => m.group_id === g.id).length,
    }));
  });
export const createGroup = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
    const { data: p } = await context.supabase
      .from("profiles")
      .select("*")
      .eq("id", context.userId)
      .single();
    if (!learningEligible(p)) throw new Error("Your learning account is not approved.");
    const { count } = await db
      .from("group_members")
      .select("group_id", { count: "exact", head: true })
      .eq("user_id", context.userId);
    if ((count ?? 0) >= GROUP_LIMITS.PER_LEARNER)
      throw new Error(`You can be in up to ${GROUP_LIMITS.PER_LEARNER} groups. Leave one first.`);
    // Names and codes are made up here, so a group never carries text a learner typed.
    for (let attempt = 0; attempt < 5; attempt++) {
      const { data: group, error } = await db
        .from("study_groups")
        .insert({ name: makeGroupName(), code: makeGroupCode(), owner_id: context.userId })
        .select("id,name,code")
        .single();
      if (error) continue;
      const { error: e } = await db
        .from("group_members")
        .insert({ group_id: group.id, user_id: context.userId });
      if (e) throw new Error("Your group could not be created.");
      return group;
    }
    throw new Error("Your group could not be created. Please try again.");
  });
export const joinGroup = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ code: z.string().max(20) }))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
    const { data: p } = await context.supabase
      .from("profiles")
      .select("*")
      .eq("id", context.userId)
      .single();
    if (!learningEligible(p)) throw new Error("Your learning account is not approved.");
    const code = cleanGroupCode(data.code);
    if (code.length !== 6) throw new Error("A group code has 6 letters and numbers.");
    const { data: group } = await db
      .from("study_groups")
      .select("id,name")
      .eq("code", code)
      .maybeSingle();
    if (!group) throw new Error("No group has that code. Check it and try again.");
    const [mine, size] = await Promise.all([
      db.from("group_members").select("group_id", { count: "exact" }).eq("user_id", context.userId),
      db
        .from("group_members")
        .select("user_id", { count: "exact", head: true })
        .eq("group_id", group.id),
    ]);
    if (mine.data?.some((m) => m.group_id === group.id)) return { id: group.id, name: group.name };
    if ((mine.count ?? 0) >= GROUP_LIMITS.PER_LEARNER)
      throw new Error(`You can be in up to ${GROUP_LIMITS.PER_LEARNER} groups. Leave one first.`);
    if ((size.count ?? 0) >= GROUP_LIMITS.MEMBERS) throw new Error("That group is full.");
    const { error } = await db
      .from("group_members")
      .insert({ group_id: group.id, user_id: context.userId });
    if (error) throw new Error("You could not join that group. Please try again.");
    return { id: group.id, name: group.name };
  });
export const leaveGroup = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ group: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
    const { error } = await db
      .from("group_members")
      .delete()
      .eq("group_id", data.group)
      .eq("user_id", context.userId);
    if (error) throw new Error("You could not leave that group.");
    // A group with nobody left in it is removed.
    const { count } = await db
      .from("group_members")
      .select("user_id", { count: "exact", head: true })
      .eq("group_id", data.group);
    if (count === 0) await db.from("study_groups").delete().eq("id", data.group);
    return { left: true };
  });
export const saveGame = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      game: z.enum(GAME_IDS),
      score: z.number().int().min(0).max(20000),
      id: z.string().uuid(),
      won: z.boolean().default(false),
      stage: z.number().int().min(1).max(5).default(1),
      /** Set when Word Match is played as a staircase stone. */
      step: z.enum(STEP_IDS).optional(),
      /** The words a word game practised, and whether each was always got right. */
      words: z
        .array(z.object({ id: z.string().max(80), ok: z.boolean() }))
        .max(60)
        .optional(),
    })
      .refine((d) => d.score <= scoreCap(d.game), "That score is too high for this game."),
  )
  .handler(async ({ data, context }) => {
    const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
    const { data: p } = await context.supabase
      .from("profiles")
      .select("*")
      .eq("id", context.userId)
      .single();
    if (!learningEligible(p)) throw new Error("Your learning account is not approved.");
    const { data: saved, error } = await db
      .from("game_scores")
      .upsert(
        { id: data.id, user_id: context.userId, game: data.game, score: data.score },
        { onConflict: "id", ignoreDuplicates: true },
      )
      .select("id");
    if (error) throw new Error("Score could not save.");
    // A retry of the same round finds its score already saved and must not count twice.
    let best = data.score;
    let missions = 0;
    if (saved.length) {
      const { data: progress, error: e } = await db.rpc("record_game_progress", {
        p_user: context.userId,
        p_game: data.game,
        p_score: data.score,
        p_won: data.won,
        p_stage: data.stage,
      });
      if (e) throw new Error("Progress could not save.");
      const row = progress as { best?: number; missions?: number } | null;
      best = row?.best ?? best;
      missions = row?.missions ?? 0;
      if (data.words?.length && !isMission(data.game)) {
        // A word game counts once, as recognition, for each uncovered word it practised.
        const found = foundWords(await allWords(db), await stonesDone(db, context.userId));
        const practised = new Map<string, Answer[]>();
        for (const w of data.words)
          if (found.some((x) => x.id === w.id))
            practised.set(w.id, [{ evidence: "recognition", correct: w.ok }]);
        await remember(db, context.userId, practised);
      }
    } else {
      const { data: row } = await context.supabase
        .from("game_progress")
        .select("best_score,missions_completed")
        .eq("user_id", context.userId)
        .eq("game", data.game)
        .maybeSingle();
      best = row?.best_score ?? best;
      missions = row?.missions_completed ?? 0;
    }
    if (data.step) {
      // A match sprint played on the staircase climbs its stone instead of earning game XP.
      const place = findStep(data.step);
      const goal = place?.step.goal;
      if (data.game !== "match" || !place || !goal)
        throw new Error("This stone is not a match sprint.");
      if (!canPlay(place.index, await climbed(db, context.userId, place.chapter)))
        throw new Error("Climb the stones below this one first.");
      if (!data.won || data.score < goal * 10) return { xp: 0, best, missions, climbed: false };
      const done = await finishStep(db, context.userId, data.step);
      return { xp: done.xp, best, missions, climbed: true, crowned: done.crowned };
    }
    // A mission game counts toward the daily goal and streak once something was got right.
    const mission = isMission(data.game);
    if (mission && data.score <= 0) return { xp: 0, best, missions, climbed: false };
    const { data: xp, error: e } = await db.rpc("award_learning", {
      p_user: context.userId,
      p_kind: mission ? "mission" : "game",
      p_key: data.game,
      p_minutes: mission ? MISSION_MINUTES : 0,
    });
    if (e) throw new Error("Reward could not save.");
    return { xp: xp ?? 0, best, missions, climbed: false };
  });
export const saveWriting = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      id: z.string().uuid(),
      body: z.string().max(5000),
      previousId: z.string().uuid().optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
    const { data: p } = await context.supabase
      .from("profiles")
      .select("*")
      .eq("id", context.userId)
      .single();
    if (!learningEligible(p)) throw new Error("Your learning account is not approved.");
    const { data: old } = await db
      .from("writing_attempts")
      .select("user_id,status")
      .eq("id", data.id)
      .maybeSingle();
    if (old && (old.user_id !== context.userId || old.status !== "draft"))
      throw new Error("Start a new revision to change a submitted attempt.");
    if (data.previousId) {
      const { data: prev } = await db
        .from("writing_attempts")
        .select("user_id,status")
        .eq("id", data.previousId)
        .single();
      if (prev?.user_id !== context.userId || prev.status !== "complete")
        throw new Error("Invalid revision.");
    }
    const row = {
      id: data.id,
      user_id: context.userId,
      task_id: "tech-email",
      body: data.body,
      previous_id: data.previousId ?? null,
    };
    if (old) {
      const { data: saved, error } = await db
        .from("writing_attempts")
        .update({ body: data.body, previous_id: data.previousId ?? null })
        .eq("id", data.id)
        .eq("user_id", context.userId)
        .eq("status", "draft")
        .select("id");
      if (error || !saved?.length) throw new Error("This draft is already being processed.");
    } else {
      const { error } = await db.from("writing_attempts").insert(row);
      if (error) throw new Error("Draft could not save.");
    }
    return { saved: true };
  });
export const submitWriting = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
    const { data: p } = await context.supabase
      .from("profiles")
      .select("*")
      .eq("id", context.userId)
      .single();
    if (!learningEligible(p)) throw new Error("Your learning account is not approved.");
    const { data: a } = await db
      .from("writing_attempts")
      .select("*")
      .eq("id", data.id)
      .eq("user_id", context.userId)
      .single();
    if (!a) throw new Error("Save your draft first.");
    if (a.status === "complete") return { feedback: a.feedback, xp: 0 };
    if (a.status !== "draft")
      throw new Error(
        "This request is already being processed. If it failed, start a new attempt rather than repeating it.",
      );
    const length = countWords(a.body);
    if (length < 100 || length > 200) throw new Error("Please write between 100 and 200 words.");
    if (/[\w.+-]+@[\w.-]+\.[a-z]{2,}/i.test(a.body) || /\b\d[\d\s+-]{7,}\d\b/.test(a.body))
      throw new Error("Please remove contact details before submitting.");
    const { data: claimed } = await db
      .from("writing_attempts")
      .update({ status: "processing" })
      .eq("id", a.id)
      .eq("status", "draft")
      .select("id");
    if (!claimed?.length) throw new Error("This attempt is already being processed.");
    const { data: task } = await db
      .from("writing_tasks")
      .select("prompt")
      .eq("id", a.task_id)
      .single();
    try {
      const { coachWriting } = await import("./quest-ai.server");
      const feedback = await coachWriting(
        a.body,
        task?.prompt ?? "Write an email about screen time.",
      );
      const { error } = await db
        .from("writing_attempts")
        .update({ feedback, status: "complete" })
        .eq("id", a.id);
      if (error) throw new Error("Feedback could not save.");
      let kind = "writing";
      if (a.previous_id) {
        const { data: prev } = await db
          .from("writing_attempts")
          .select("body")
          .eq("id", a.previous_id)
          .eq("user_id", context.userId)
          .single();
        if (!prev || !meaningfulRevision(prev.body, a.body)) return { feedback, xp: 0 };
        kind = "revision";
      }
      if (feedback.refused) return { feedback, xp: 0 };
      const { data: xp, error: e } = await db.rpc("award_learning", {
        p_user: context.userId,
        p_kind: kind,
        p_key: a.task_id,
        p_minutes: kind === "revision" ? 3 : 7,
      });
      if (e) throw new Error("Reward could not save.");
      return { feedback, xp: xp ?? 0 };
    } catch {
      await db.from("writing_attempts").update({ status: "failed" }).eq("id", a.id);
      throw new Error(
        "The coach could not finish this attempt. Your writing is saved. Start a new attempt if you want to try again.",
      );
    }
  });
export const personalizedExample = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ wordId: z.string() }))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
    const { data: p } = await context.supabase
      .from("profiles")
      .select("*")
      .eq("id", context.userId)
      .single();
    if (!learningEligible(p)) throw new Error("Your learning account is not approved.");
    const { data: w } = await db.from("words").select("*").eq("id", data.wordId).single();
    if (!w) throw new Error("Word not found.");
    const interestKey = (p?.interests ?? []).slice().sort().join(",");
    if (!interestKey) return { example: w.example, personalized: false };
    const { data: cached } = await db
      .from("personalized_examples")
      .select("example")
      .eq("user_id", context.userId)
      .eq("word_id", w.id)
      .eq("interest_key", interestKey)
      .maybeSingle();
    if (cached) return { example: cached.example, personalized: true };
    try {
      const { makeExample } = await import("./quest-ai.server");
      const example = await makeExample(
        w.word,
        w.meaning,
        interestKey,
        chapterOf(w.word_set_id).track === "primary",
      );
      const { error } = await db
        .from("personalized_examples")
        .upsert({ user_id: context.userId, word_id: w.id, interest_key: interestKey, example });
      if (error) throw error;
      return { example, personalized: true };
    } catch {
      return { example: w.example, personalized: false };
    }
  });
export const deleteAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ confirmation: z.literal("DELETE") }))
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.auth.admin.deleteUser(context.userId);
    if (error) throw new Error("Your account could not be deleted.");
    return { deleted: true };
  });
