-- Apply after Prisma migrations, in your own Supabase project.
-- The application checks ownership in Express. Deny direct PostgREST access.
DO $$ DECLARE r record; BEGIN
  FOR r IN SELECT tablename FROM pg_tables WHERE schemaname='public' AND tablename = ANY(ARRAY[
    'app_user','local_credential','local_session','research_project','scientific_source','author','source_author',
    'project_source','uploaded_document','document_extraction','search_query','search_result','analysis_result',
    'evidence_fragment','literature_review','review_source','analysis_comparison','comparison_source',
    'source_citation','analysis_job','service_event','_prisma_migrations'
  ]) LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', r.tablename);
    EXECUTE format('REVOKE ALL ON public.%I FROM anon, authenticated', r.tablename);
  END LOOP;
END $$;
INSERT INTO storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
VALUES('asni-documents','asni-documents',false,26214400,ARRAY['application/pdf','text/plain','application/vnd.openxmlformats-officedocument.wordprocessingml.document'])
ON CONFLICT(id) DO UPDATE SET public=false;
-- No client policies are granted. Backend service key uploads; signed URLs expire after 60s.
