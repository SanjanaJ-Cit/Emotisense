
CREATE TABLE public.analyses (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  client_name TEXT NOT NULL DEFAULT 'Anonymous Client',
  text_input TEXT,
  audio_transcript TEXT,
  has_image BOOLEAN NOT NULL DEFAULT false,
  primary_emotion TEXT NOT NULL,
  emotion_scores JSONB NOT NULL DEFAULT '{}'::jsonb,
  fusion_confidence NUMERIC NOT NULL DEFAULT 0,
  intent TEXT,
  risk_level TEXT NOT NULL DEFAULT 'low',
  recommendations JSONB NOT NULL DEFAULT '[]'::jsonb,
  modality_breakdown JSONB NOT NULL DEFAULT '{}'::jsonb,
  summary TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.analyses ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can read analyses (demo)"
  ON public.analyses FOR SELECT
  USING (true);

CREATE POLICY "Public can insert analyses (demo)"
  ON public.analyses FOR INSERT
  WITH CHECK (true);

CREATE INDEX analyses_created_at_idx ON public.analyses (created_at DESC);
CREATE INDEX analyses_client_name_idx ON public.analyses (client_name);
