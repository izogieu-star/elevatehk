CREATE TABLE public.study_groups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(name) BETWEEN 3 AND 40),
  code text NOT NULL UNIQUE CHECK (code ~ '^[A-Z2-9]{6}$'),
  owner_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX study_groups_owner_idx ON public.study_groups (owner_id);
CREATE TABLE public.group_members (
  group_id uuid NOT NULL REFERENCES public.study_groups(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  joined_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (group_id, user_id)
);
CREATE INDEX group_members_user_idx ON public.group_members (user_id, group_id);

CREATE OR REPLACE FUNCTION public.my_group_ids() RETURNS SETOF uuid
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$ SELECT group_id FROM public.group_members WHERE user_id = (select auth.uid()) $$;
REVOKE EXECUTE ON FUNCTION public.my_group_ids() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.my_group_ids() TO authenticated, service_role;

GRANT SELECT ON public.study_groups TO authenticated;
GRANT ALL ON public.study_groups TO service_role;
GRANT SELECT ON public.group_members TO authenticated;
GRANT ALL ON public.group_members TO service_role;
ALTER TABLE public.study_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_members ENABLE ROW LEVEL SECURITY;
CREATE POLICY groups_read ON public.study_groups FOR SELECT TO authenticated
  USING (id IN (select public.my_group_ids()) AND (select public.learner_eligible()));
CREATE POLICY members_read ON public.group_members FOR SELECT TO authenticated
  USING (group_id IN (select public.my_group_ids()) AND (select public.learner_eligible()));

DROP FUNCTION public.leaderboard(text);
CREATE FUNCTION public.leaderboard(p_board text, p_group uuid DEFAULT NULL)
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
        WHEN p_board = 'climb' THEN (SELECT count(*) FROM public.path_progress s WHERE s.user_id = p.id AND s.step_id LIKE 'dw:%')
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
REVOKE EXECUTE ON FUNCTION public.leaderboard(text, uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.leaderboard(text, uuid) TO authenticated, service_role;