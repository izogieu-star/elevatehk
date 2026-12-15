ALTER TABLE public.profiles ADD COLUMN track text NOT NULL DEFAULT 'secondary';
ALTER TABLE public.profiles ADD CONSTRAINT profiles_track_check CHECK (track IN ('primary','secondary'));
ALTER TABLE public.profiles DROP CONSTRAINT profiles_age_band_check;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_age_band_check CHECK (age_band = ANY (ARRAY['6-8','9-11','12','13-15','16-18']));
ALTER TABLE public.words ADD COLUMN ipa text, ADD COLUMN say text, ADD COLUMN picture text;
ALTER TABLE public.words ADD CONSTRAINT words_sound_check CHECK ((ipa IS NULL OR char_length(ipa) <= 60) AND (say IS NULL OR char_length(say) <= 60) AND (picture IS NULL OR char_length(picture) <= 16));