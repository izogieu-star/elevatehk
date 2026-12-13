ALTER TABLE public.game_scores DROP CONSTRAINT game_scores_game_check;
ALTER TABLE public.game_scores ADD CONSTRAINT game_scores_game_check CHECK (game = ANY (ARRAY['memory','number','runner','glide','crane','packing','chameleon']));

ALTER TABLE public.activity_completions DROP CONSTRAINT activity_completions_kind_check;
ALTER TABLE public.activity_completions ADD CONSTRAINT activity_completions_kind_check CHECK (kind = ANY (ARRAY['vocabulary','review','writing','revision','game','mission']));

CREATE TABLE public.game_progress (
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  game text NOT NULL CHECK (game = ANY (ARRAY['runner','glide','crane','packing','chameleon'])),
  best_score integer NOT NULL DEFAULT 0 CHECK (best_score >= 0 AND best_score <= 1000),
  missions_completed integer NOT NULL DEFAULT 0 CHECK (missions_completed >= 0),
  stage integer NOT NULL DEFAULT 1 CHECK (stage >= 1 AND stage <= 5),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, game)
);
GRANT SELECT ON public.game_progress TO authenticated;
GRANT ALL ON public.game_progress TO service_role;
ALTER TABLE public.game_progress ENABLE ROW LEVEL SECURITY;
CREATE POLICY progress_read ON public.game_progress FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()) AND (select public.learner_eligible()));

CREATE OR REPLACE FUNCTION public.record_game_progress(p_user uuid, p_game text, p_score integer, p_won boolean, p_stage integer)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE r public.game_progress;
BEGIN
  INSERT INTO public.game_progress(user_id, game, best_score, missions_completed, stage)
  VALUES (p_user, p_game, p_score, CASE WHEN p_won THEN 1 ELSE 0 END, p_stage)
  ON CONFLICT (user_id, game) DO UPDATE SET
    best_score = greatest(public.game_progress.best_score, excluded.best_score),
    missions_completed = public.game_progress.missions_completed + excluded.missions_completed,
    stage = greatest(public.game_progress.stage, excluded.stage),
    updated_at = now()
  RETURNING * INTO r;
  RETURN jsonb_build_object('best', r.best_score, 'missions', r.missions_completed, 'stage', r.stage);
END $$;
REVOKE EXECUTE ON FUNCTION public.record_game_progress(uuid, text, integer, boolean, integer) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_game_progress(uuid, text, integer, boolean, integer) TO service_role;

CREATE OR REPLACE FUNCTION public.award_learning(p_user uuid, p_kind text, p_key text, p_minutes integer)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$ DECLARE reward integer;today date := (now() AT TIME ZONE 'Asia/Hong_Kong')::date;earned integer; BEGIN PERFORM 1 FROM public.profiles WHERE id=p_user AND onboarded AND consent_status='approved' FOR UPDATE;IF NOT FOUND THEN RAISE EXCEPTION 'Learning account not approved';END IF; reward:=CASE p_kind WHEN 'vocabulary' THEN 20 WHEN 'review' THEN 10 WHEN 'writing' THEN 30 WHEN 'revision' THEN 15 WHEN 'game' THEN 5 WHEN 'mission' THEN 5 ELSE 0 END; IF reward=0 THEN RAISE EXCEPTION 'Invalid activity';END IF;IF p_kind IN ('game','mission') THEN SELECT coalesce(sum(xp),0) INTO earned FROM public.activity_completions WHERE user_id=p_user AND kind IN ('game','mission') AND day=today;reward:=least(reward,greatest(0,10-earned));END IF;INSERT INTO public.activity_completions(user_id,kind,activity_key,day,xp,minutes) VALUES(p_user,p_kind,p_key,today,reward,greatest(0,least(p_minutes,20))) ON CONFLICT DO NOTHING;IF NOT FOUND THEN RETURN 0;END IF;RETURN reward;END $function$;