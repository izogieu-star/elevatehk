ALTER TABLE public.game_scores DROP CONSTRAINT game_scores_score_check;
ALTER TABLE public.game_scores ADD CONSTRAINT game_scores_score_check CHECK (score >= 0 AND (score <= 1000 OR (game IN ('tide','grab','scale','roots','twins') AND score <= 20000)));
ALTER TABLE public.game_progress DROP CONSTRAINT game_progress_best_score_check;
ALTER TABLE public.game_progress ADD CONSTRAINT game_progress_best_score_check CHECK (best_score >= 0 AND (best_score <= 1000 OR (game IN ('tide','grab','scale','roots','twins') AND best_score <= 20000)));