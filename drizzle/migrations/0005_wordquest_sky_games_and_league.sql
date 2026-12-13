ALTER TABLE public.game_scores DROP CONSTRAINT game_scores_game_check;
ALTER TABLE public.game_scores ADD CONSTRAINT game_scores_game_check CHECK (game = ANY (ARRAY['memory','number','runner','glide','crane','packing','chameleon','rain','tram','lantern','stars','match']));
ALTER TABLE public.game_progress DROP CONSTRAINT game_progress_game_check;
ALTER TABLE public.game_progress ADD CONSTRAINT game_progress_game_check CHECK (game = ANY (ARRAY['runner','glide','crane','packing','chameleon','rain','tram','lantern','stars','match']));

ALTER TABLE public.profiles ADD COLUMN nickname text CHECK (nickname IS NULL OR char_length(nickname) BETWEEN 3 AND 40);
ALTER TABLE public.profiles ADD COLUMN show_on_boards boolean NOT NULL DEFAULT true;

CREATE OR REPLACE FUNCTION public.award_learning(p_user uuid, p_kind text, p_key text, p_minutes integer)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$ DECLARE reward integer;today date := (now() AT TIME ZONE 'Asia/Hong_Kong')::date;earned integer; BEGIN PERFORM 1 FROM public.profiles WHERE id=p_user AND onboarded AND consent_status='approved' FOR UPDATE;IF NOT FOUND THEN RAISE EXCEPTION 'Learning account not approved';END IF; reward:=CASE p_kind WHEN 'vocabulary' THEN 20 WHEN 'review' THEN 10 WHEN 'writing' THEN 50 WHEN 'revision' THEN 15 WHEN 'game' THEN 5 WHEN 'mission' THEN 5 ELSE 0 END; IF reward=0 THEN RAISE EXCEPTION 'Invalid activity';END IF;IF p_kind IN ('game','mission') THEN SELECT coalesce(sum(xp),0) INTO earned FROM public.activity_completions WHERE user_id=p_user AND kind IN ('game','mission') AND day=today;reward:=least(reward,greatest(0,10-earned));END IF;INSERT INTO public.activity_completions(user_id,kind,activity_key,day,xp,minutes) VALUES(p_user,p_kind,p_key,today,reward,greatest(0,least(p_minutes,20))) ON CONFLICT DO NOTHING;IF NOT FOUND THEN RETURN 0;END IF;RETURN reward;END $function$;

CREATE OR REPLACE FUNCTION public.learning_stats()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$ DECLARE u uuid:=(select auth.uid()); today date:=(now() AT TIME ZONE 'Asia/Hong_Kong')::date; cursor_day date; count_streak integer:=0; saver_week date; saved_weeks date[]:='{}'; studied boolean; has_started boolean:=false; protected_day date; result jsonb; BEGIN IF NOT public.learner_eligible() THEN RAISE EXCEPTION 'Learning account not approved';END IF;cursor_day:=today; LOOP SELECT EXISTS(SELECT 1 FROM public.activity_completions WHERE user_id=u AND kind<>'game' AND day=cursor_day) INTO studied; IF studied THEN count_streak:=count_streak+1;has_started:=true; ELSE IF cursor_day=today THEN cursor_day:=cursor_day-1;CONTINUE;END IF; saver_week:=date_trunc('week',cursor_day::timestamp)::date;IF saver_week=ANY(saved_weeks) THEN EXIT;END IF;IF NOT EXISTS(SELECT 1 FROM public.activity_completions WHERE user_id=u AND kind<>'game' AND day=cursor_day-1) THEN EXIT;END IF;saved_weeks:=array_append(saved_weeks,saver_week);IF saver_week=date_trunc('week',today::timestamp)::date THEN protected_day:=cursor_day;END IF;count_streak:=count_streak+1;END IF;cursor_day:=cursor_day-1; END LOOP;
SELECT jsonb_build_object('xp',coalesce(sum(xp),0),'minutes',coalesce(sum(minutes) FILTER(WHERE day=today),0),'weeklyActivities',count(*) FILTER(WHERE day>=date_trunc('week',today::timestamp)::date AND kind<>'game'),'todayActivities',count(*) FILTER(WHERE day=today AND kind<>'game'),'todayKinds',coalesce(jsonb_agg(DISTINCT kind) FILTER(WHERE day=today),'[]'::jsonb),'weekXp',coalesce(sum(xp) FILTER(WHERE day>=date_trunc('week',today::timestamp)::date),0),'streak',CASE WHEN has_started THEN count_streak ELSE 0 END,'protectedDay',protected_day,'weekDays',coalesce((SELECT jsonb_agg(d.day) FROM (SELECT DISTINCT day FROM public.activity_completions WHERE user_id=u AND kind<>'game' AND day>=date_trunc('week',today::timestamp)::date ORDER BY day) d),'[]'::jsonb),'learnedWords',(SELECT count(*) FROM public.word_reviews WHERE user_id=u AND correct)) INTO result FROM public.activity_completions WHERE user_id=u;RETURN result; END $function$;

CREATE OR REPLACE FUNCTION public.leaderboard(p_board text)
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
  WITH scores AS (
    SELECT p.id, p.nickname, p.show_on_boards,
      (CASE
        WHEN p_board = 'xp' THEN (SELECT coalesce(sum(a.xp), 0) FROM public.activity_completions a WHERE a.user_id = p.id AND a.day >= wk)
        WHEN p_board = 'climb' THEN (SELECT count(*) FROM public.path_progress s WHERE s.user_id = p.id AND s.step_id LIKE 'dw:%')
        ELSE (SELECT coalesce(max(g.best_score), 0) FROM public.game_progress g WHERE g.user_id = p.id AND g.game = p_board)
      END)::integer AS value
    FROM public.profiles p
    WHERE p.onboarded AND p.consent_status = 'approved' AND p.nickname IS NOT NULL
  ), ranked AS (
    SELECT s.*, rank() OVER (ORDER BY s.value DESC) AS place
    FROM scores s WHERE s.value > 0 AND (s.show_on_boards OR s.id = u)
  )
  SELECT jsonb_build_object(
    'top', coalesce((SELECT jsonb_agg(jsonb_build_object('name', t.nickname, 'value', t.value, 'place', t.place, 'me', t.id = u) ORDER BY t.place, t.nickname)
                     FROM (SELECT * FROM ranked ORDER BY place, nickname LIMIT 20) t), '[]'::jsonb),
    'me', (SELECT jsonb_build_object('name', r.nickname, 'value', r.value, 'place', r.place) FROM ranked r WHERE r.id = u),
    'players', (SELECT count(*) FROM ranked)
  ) INTO result;
  RETURN result;
END $function$;
REVOKE EXECUTE ON FUNCTION public.leaderboard(text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.leaderboard(text) TO authenticated, service_role;
CREATE INDEX IF NOT EXISTS activity_completions_user_day_idx ON public.activity_completions (user_id, day);