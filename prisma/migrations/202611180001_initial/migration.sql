-- CreateTable
CREATE TABLE "app_user" (
    "user_id" UUID NOT NULL,
    "email" VARCHAR(255) NOT NULL,
    "full_name" VARCHAR(255) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "app_user_pkey" PRIMARY KEY ("user_id")
);

-- CreateTable
CREATE TABLE "local_credential" (
    "user_id" UUID NOT NULL,
    "password_hash" TEXT NOT NULL,

    CONSTRAINT "local_credential_pkey" PRIMARY KEY ("user_id")
);

-- CreateTable
CREATE TABLE "local_session" (
    "id" TEXT NOT NULL,
    "user_id" UUID NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "local_session_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "research_project" (
    "project_id" UUID NOT NULL,
    "owner_id" UUID NOT NULL,
    "title" VARCHAR(500) NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "research_project_pkey" PRIMARY KEY ("project_id")
);

-- CreateTable
CREATE TABLE "scientific_source" (
    "source_id" UUID NOT NULL,
    "owner_id" UUID,
    "source_type" TEXT NOT NULL DEFAULT 'article',
    "title" VARCHAR(1000) NOT NULL,
    "doi" VARCHAR(255),
    "publication_year" INTEGER,
    "publication_venue" TEXT,
    "abstract_text" TEXT,
    "source_url" TEXT,
    "external_provider" TEXT,
    "external_id" TEXT,
    "citation_count" INTEGER,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "scientific_source_pkey" PRIMARY KEY ("source_id")
);

-- CreateTable
CREATE TABLE "author" (
    "author_id" UUID NOT NULL,
    "full_name" VARCHAR(255) NOT NULL,
    "orcid" TEXT,

    CONSTRAINT "author_pkey" PRIMARY KEY ("author_id")
);

-- CreateTable
CREATE TABLE "source_author" (
    "source_id" UUID NOT NULL,
    "author_id" UUID NOT NULL,
    "author_order" INTEGER NOT NULL,

    CONSTRAINT "source_author_pkey" PRIMARY KEY ("source_id","author_id")
);

-- CreateTable
CREATE TABLE "project_source" (
    "project_id" UUID NOT NULL,
    "source_id" UUID NOT NULL,
    "added_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "project_source_pkey" PRIMARY KEY ("project_id","source_id")
);

-- CreateTable
CREATE TABLE "uploaded_document" (
    "document_id" UUID NOT NULL,
    "source_id" UUID,
    "project_id" UUID NOT NULL,
    "uploaded_by" UUID NOT NULL,
    "original_filename" TEXT NOT NULL,
    "storage_key" TEXT NOT NULL,
    "mime_type" TEXT NOT NULL,
    "file_size_bytes" INTEGER NOT NULL,
    "uploaded_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "uploaded_document_pkey" PRIMARY KEY ("document_id")
);

-- CreateTable
CREATE TABLE "document_extraction" (
    "id" UUID NOT NULL,
    "document_id" UUID NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'queued',
    "pages" JSONB NOT NULL DEFAULT '[]',
    "text" TEXT NOT NULL DEFAULT '',
    "error" TEXT,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "document_extraction_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "search_query" (
    "query_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "query_text" TEXT NOT NULL,
    "filters" JSONB NOT NULL,
    "warnings" JSONB NOT NULL DEFAULT '[]',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "search_query_pkey" PRIMARY KEY ("query_id")
);

-- CreateTable
CREATE TABLE "search_result" (
    "query_id" UUID NOT NULL,
    "source_id" UUID NOT NULL,
    "position" INTEGER NOT NULL,

    CONSTRAINT "search_result_pkey" PRIMARY KEY ("query_id","source_id")
);

-- CreateTable
CREATE TABLE "analysis_result" (
    "analysis_id" UUID NOT NULL,
    "source_id" UUID NOT NULL,
    "requested_by" UUID NOT NULL,
    "document_id" UUID,
    "status" TEXT NOT NULL DEFAULT 'queued',
    "engine" TEXT NOT NULL,
    "model" TEXT,
    "prompt_version" TEXT NOT NULL DEFAULT 'asni-v1',
    "input_type" TEXT NOT NULL DEFAULT 'abstract',
    "summary" TEXT,
    "goal_text" TEXT,
    "methods_text" TEXT,
    "findings_text" TEXT,
    "conclusion_text" TEXT,
    "duration_ms" INTEGER,
    "error" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "analysis_result_pkey" PRIMARY KEY ("analysis_id")
);

-- CreateTable
CREATE TABLE "evidence_fragment" (
    "evidence_id" UUID NOT NULL,
    "analysis_id" UUID NOT NULL,
    "field" TEXT NOT NULL,
    "excerpt" TEXT NOT NULL,
    "page" INTEGER,
    "start" INTEGER NOT NULL,
    "end" INTEGER NOT NULL,
    "input_type" TEXT NOT NULL,

    CONSTRAINT "evidence_fragment_pkey" PRIMARY KEY ("evidence_id")
);

-- CreateTable
CREATE TABLE "literature_review" (
    "review_id" UUID NOT NULL,
    "project_id" UUID NOT NULL,
    "title" VARCHAR(500) NOT NULL,
    "content" TEXT NOT NULL DEFAULT '',
    "status" TEXT NOT NULL DEFAULT 'draft',
    "error" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "literature_review_pkey" PRIMARY KEY ("review_id")
);

-- CreateTable
CREATE TABLE "review_source" (
    "review_id" UUID NOT NULL,
    "source_id" UUID NOT NULL,

    CONSTRAINT "review_source_pkey" PRIMARY KEY ("review_id","source_id")
);

-- CreateTable
CREATE TABLE "analysis_comparison" (
    "id" UUID NOT NULL,
    "project_id" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "analysis_comparison_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "comparison_source" (
    "comparison_id" UUID NOT NULL,
    "source_id" UUID NOT NULL,

    CONSTRAINT "comparison_source_pkey" PRIMARY KEY ("comparison_id","source_id")
);

-- CreateTable
CREATE TABLE "source_citation" (
    "citing_source_id" UUID NOT NULL,
    "cited_source_id" UUID NOT NULL,

    CONSTRAINT "source_citation_pkey" PRIMARY KEY ("citing_source_id","cited_source_id")
);

-- CreateTable
CREATE TABLE "analysis_job" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "kind" TEXT NOT NULL,
    "target_id" UUID NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'queued',
    "payload" JSONB NOT NULL DEFAULT '{}',
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "max_attempts" INTEGER NOT NULL DEFAULT 3,
    "available_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lease_until" TIMESTAMP(3),
    "lease_token" UUID,
    "error" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "analysis_job_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "service_event" (
    "id" UUID NOT NULL,
    "component" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "service_event_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "app_user_email_key" ON "app_user"("email");

-- CreateIndex
CREATE INDEX "local_session_user_id_idx" ON "local_session"("user_id");

-- CreateIndex
CREATE INDEX "research_project_owner_id_idx" ON "research_project"("owner_id");

-- CreateIndex
CREATE UNIQUE INDEX "scientific_source_doi_key" ON "scientific_source"("doi");

-- CreateIndex
CREATE INDEX "scientific_source_publication_year_idx" ON "scientific_source"("publication_year");

-- CreateIndex
CREATE INDEX "scientific_source_owner_id_idx" ON "scientific_source"("owner_id");

-- CreateIndex
CREATE UNIQUE INDEX "scientific_source_external_provider_external_id_key" ON "scientific_source"("external_provider", "external_id");

-- CreateIndex
CREATE UNIQUE INDEX "author_orcid_key" ON "author"("orcid");

-- CreateIndex
CREATE UNIQUE INDEX "source_author_source_id_author_order_key" ON "source_author"("source_id", "author_order");

-- CreateIndex
CREATE UNIQUE INDEX "uploaded_document_storage_key_key" ON "uploaded_document"("storage_key");

-- CreateIndex
CREATE INDEX "uploaded_document_uploaded_by_idx" ON "uploaded_document"("uploaded_by");

-- CreateIndex
CREATE UNIQUE INDEX "document_extraction_document_id_key" ON "document_extraction"("document_id");

-- CreateIndex
CREATE INDEX "search_query_user_id_created_at_idx" ON "search_query"("user_id", "created_at");

-- CreateIndex
CREATE INDEX "analysis_result_requested_by_source_id_idx" ON "analysis_result"("requested_by", "source_id");

-- CreateIndex
CREATE INDEX "analysis_job_status_available_at_idx" ON "analysis_job"("status", "available_at");

-- CreateIndex
CREATE INDEX "analysis_job_user_id_target_id_idx" ON "analysis_job"("user_id", "target_id");

-- CreateIndex
CREATE INDEX "service_event_created_at_idx" ON "service_event"("created_at");

-- AddForeignKey
ALTER TABLE "local_credential" ADD CONSTRAINT "local_credential_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "app_user"("user_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "local_session" ADD CONSTRAINT "local_session_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "app_user"("user_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "research_project" ADD CONSTRAINT "research_project_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "app_user"("user_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "scientific_source" ADD CONSTRAINT "scientific_source_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "app_user"("user_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "source_author" ADD CONSTRAINT "source_author_source_id_fkey" FOREIGN KEY ("source_id") REFERENCES "scientific_source"("source_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "source_author" ADD CONSTRAINT "source_author_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "author"("author_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "project_source" ADD CONSTRAINT "project_source_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "research_project"("project_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "project_source" ADD CONSTRAINT "project_source_source_id_fkey" FOREIGN KEY ("source_id") REFERENCES "scientific_source"("source_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "uploaded_document" ADD CONSTRAINT "uploaded_document_source_id_fkey" FOREIGN KEY ("source_id") REFERENCES "scientific_source"("source_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "uploaded_document" ADD CONSTRAINT "uploaded_document_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "research_project"("project_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "uploaded_document" ADD CONSTRAINT "uploaded_document_uploaded_by_fkey" FOREIGN KEY ("uploaded_by") REFERENCES "app_user"("user_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "document_extraction" ADD CONSTRAINT "document_extraction_document_id_fkey" FOREIGN KEY ("document_id") REFERENCES "uploaded_document"("document_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "search_query" ADD CONSTRAINT "search_query_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "app_user"("user_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "search_result" ADD CONSTRAINT "search_result_query_id_fkey" FOREIGN KEY ("query_id") REFERENCES "search_query"("query_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "search_result" ADD CONSTRAINT "search_result_source_id_fkey" FOREIGN KEY ("source_id") REFERENCES "scientific_source"("source_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "analysis_result" ADD CONSTRAINT "analysis_result_source_id_fkey" FOREIGN KEY ("source_id") REFERENCES "scientific_source"("source_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "analysis_result" ADD CONSTRAINT "analysis_result_requested_by_fkey" FOREIGN KEY ("requested_by") REFERENCES "app_user"("user_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "analysis_result" ADD CONSTRAINT "analysis_result_document_id_fkey" FOREIGN KEY ("document_id") REFERENCES "uploaded_document"("document_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "evidence_fragment" ADD CONSTRAINT "evidence_fragment_analysis_id_fkey" FOREIGN KEY ("analysis_id") REFERENCES "analysis_result"("analysis_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "literature_review" ADD CONSTRAINT "literature_review_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "research_project"("project_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "review_source" ADD CONSTRAINT "review_source_review_id_fkey" FOREIGN KEY ("review_id") REFERENCES "literature_review"("review_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "review_source" ADD CONSTRAINT "review_source_source_id_fkey" FOREIGN KEY ("source_id") REFERENCES "scientific_source"("source_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "analysis_comparison" ADD CONSTRAINT "analysis_comparison_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "research_project"("project_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "comparison_source" ADD CONSTRAINT "comparison_source_comparison_id_fkey" FOREIGN KEY ("comparison_id") REFERENCES "analysis_comparison"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "comparison_source" ADD CONSTRAINT "comparison_source_source_id_fkey" FOREIGN KEY ("source_id") REFERENCES "scientific_source"("source_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "source_citation" ADD CONSTRAINT "source_citation_citing_source_id_fkey" FOREIGN KEY ("citing_source_id") REFERENCES "scientific_source"("source_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "source_citation" ADD CONSTRAINT "source_citation_cited_source_id_fkey" FOREIGN KEY ("cited_source_id") REFERENCES "scientific_source"("source_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "analysis_job" ADD CONSTRAINT "analysis_job_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "app_user"("user_id") ON DELETE CASCADE ON UPDATE CASCADE;
