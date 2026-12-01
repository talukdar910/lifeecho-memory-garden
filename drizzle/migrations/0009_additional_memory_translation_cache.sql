CREATE TABLE public.content_translations (
 memory_source text NOT NULL CHECK (memory_source IN ('archive', 'fictional')),
 memory_id text NOT NULL,
 language text NOT NULL,
 title text NOT NULL,
 body text,
 source_revision text NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(memory_source,memory_id,language)
);
GRANT ALL ON public.content_translations TO service_role;
ALTER TABLE public.content_translations ENABLE ROW LEVEL SECURITY;
COMMENT ON TABLE public.content_translations IS 'Server-only translation cache; handlers must authorize access to source content before reading or writing.';