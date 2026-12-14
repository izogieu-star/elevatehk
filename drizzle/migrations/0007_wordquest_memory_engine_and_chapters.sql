ALTER TABLE public.words
  ADD COLUMN synonyms text[] NOT NULL DEFAULT '{}',
  ADD COLUMN antonyms text[] NOT NULL DEFAULT '{}',
  ADD COLUMN cloze text,
  ADD COLUMN collocations text[] NOT NULL DEFAULT '{}',
  ADD COLUMN usage_tip text,
  ADD COLUMN difficulty integer CHECK (difficulty IS NULL OR difficulty BETWEEN 1 AND 3);

ALTER TABLE public.word_reviews
  ADD COLUMN half_life double precision CHECK (half_life IS NULL OR half_life > 0),
  ADD COLUMN reviewed_at timestamptz,
  ADD COLUMN strong_days integer NOT NULL DEFAULT 0 CHECK (strong_days >= 0),
  ADD COLUMN last_strong_day date,
  ADD COLUMN recall_ms bigint NOT NULL DEFAULT 0 CHECK (recall_ms >= 0),
  ADD COLUMN recall_count integer NOT NULL DEFAULT 0 CHECK (recall_count >= 0),
  ADD COLUMN attempts integer NOT NULL DEFAULT 0 CHECK (attempts >= 0),
  ADD COLUMN misses integer NOT NULL DEFAULT 0 CHECK (misses >= 0);

COMMENT ON COLUMN public.word_reviews.half_life IS 'Days until estimated recall halves: p = 2^(-elapsed/half_life).';
COMMENT ON COLUMN public.word_reviews.strong_days IS 'Different Hong Kong days with a correct unaided recall; recognition never adds to it.';

-- Carry existing review records over: the old 1/3/7/14-day stage becomes the starting half-life.
UPDATE public.word_reviews
SET half_life = CASE WHEN NOT correct THEN 0.5 WHEN stage <= 1 THEN 1 WHEN stage = 2 THEN 3 WHEN stage = 3 THEN 7 ELSE 14 END,
    reviewed_at = CASE WHEN last_reviewed IS NULL THEN now() ELSE ((last_reviewed::timestamp + interval '12 hours') AT TIME ZONE 'Asia/Hong_Kong') END
WHERE half_life IS NULL;

ALTER TABLE public.profiles
  ADD COLUMN chapter text NOT NULL DEFAULT 'digital-world' CHECK (char_length(chapter) BETWEEN 1 AND 60),
  ADD COLUMN reminder_on boolean NOT NULL DEFAULT false,
  ADD COLUMN reminder_time text CHECK (reminder_time IS NULL OR reminder_time ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  ADD COLUMN reminder_seen date;

CREATE OR REPLACE FUNCTION public.leaderboard(p_board text, p_group uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE u uuid := (select auth.uid());
  wk date := date_trunc('week', (now() AT TIME ZONE 'Asia/Hong_Kong'))::date;
  result jsonb;
BEGIN
  IF NOT public.learner_eligible() THEN RAISE EXCEPTION 'Learning account not approved'; END IF;
  IF p_group IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.group_members m WHERE m.group_id = p_group AND m.user_id = u) THEN
    RAISE EXCEPTION 'Not a member of this group';
  END IF;
  WITH scores AS (
    SELECT p.id, p.nickname, p.show_on_boards,
      (CASE
        WHEN p_board = 'xp' THEN (SELECT coalesce(sum(a.xp), 0) FROM public.activity_completions a WHERE a.user_id = p.id AND a.day >= wk)
        WHEN p_board = 'climb' THEN (SELECT count(*) FROM public.path_progress s WHERE s.user_id = p.id)
        ELSE (SELECT coalesce(max(g.best_score), 0) FROM public.game_progress g WHERE g.user_id = p.id AND g.game = p_board)
      END)::integer AS value
    FROM public.profiles p
    WHERE p.onboarded AND p.consent_status = 'approved' AND p.nickname IS NOT NULL
      AND (p_group IS NULL OR p.id IN (SELECT m.user_id FROM public.group_members m WHERE m.group_id = p_group))
  ), ranked AS (
    SELECT s.*, rank() OVER (ORDER BY s.value DESC) AS place
    FROM scores s
    WHERE (s.value > 0 OR p_group IS NOT NULL) AND (p_group IS NOT NULL OR s.show_on_boards OR s.id = u)
  )
  SELECT jsonb_build_object(
    'top', coalesce((SELECT jsonb_agg(jsonb_build_object('name', t.nickname, 'value', t.value, 'place', t.place, 'me', t.id = u) ORDER BY t.place, t.nickname)
                     FROM (SELECT * FROM ranked ORDER BY place, nickname LIMIT 20) t), '[]'::jsonb),
    'me', (SELECT jsonb_build_object('name', r.nickname, 'value', r.value, 'place', r.place) FROM ranked r WHERE r.id = u),
    'players', (SELECT count(*) FROM ranked)
  ) INTO result;
  RETURN result;
END $function$;