CREATE TABLE public.dataset_examples (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  dataset_name text NOT NULL DEFAULT 'default',
  modality text NOT NULL CHECK (modality IN ('text','audio','image','multimodal')),
  text_content text,
  image_url text,
  label_emotion text NOT NULL,
  label_intent text,
  label_recommendation text,
  tokens text,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.dataset_examples ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public read dataset (demo)" ON public.dataset_examples FOR SELECT USING (true);
CREATE POLICY "Public insert dataset (demo)" ON public.dataset_examples FOR INSERT WITH CHECK (true);
CREATE POLICY "Public delete dataset (demo)" ON public.dataset_examples FOR DELETE USING (true);
CREATE INDEX idx_dataset_examples_emotion ON public.dataset_examples(label_emotion);
CREATE INDEX idx_dataset_examples_modality ON public.dataset_examples(modality);
INSERT INTO storage.buckets (id, name, public) VALUES ('datasets', 'datasets', true) ON CONFLICT (id) DO NOTHING;
CREATE POLICY "Public read datasets bucket" ON storage.objects FOR SELECT USING (bucket_id = 'datasets');
CREATE POLICY "Public upload datasets bucket" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'datasets');
CREATE POLICY "Public delete datasets bucket" ON storage.objects FOR DELETE USING (bucket_id = 'datasets');