CREATE TABLE public.path_progress(
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  step_id text NOT NULL CHECK (char_length(step_id) BETWEEN 1 AND 60),
  completed_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, step_id)
);
GRANT SELECT ON public.path_progress TO authenticated;
GRANT ALL ON public.path_progress TO service_role;
ALTER TABLE public.path_progress ENABLE ROW LEVEL SECURITY;
CREATE POLICY path_read ON public.path_progress FOR SELECT TO authenticated USING (user_id = (select auth.uid()) AND (select public.learner_eligible()));

ALTER TABLE public.game_scores DROP CONSTRAINT game_scores_game_check;
ALTER TABLE public.game_scores ADD CONSTRAINT game_scores_game_check CHECK (game IN ('memory','number','runner','glide'));