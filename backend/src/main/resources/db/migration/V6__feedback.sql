-- S7-M4-01: Visitor feedback and admin moderation schema (FR-V10 backend, FR-A07).
--
-- artifact_id uses ON DELETE SET NULL so that historical visitor ratings and
-- moderation audit records are preserved if an artifact is later removed,
-- rather than silently deleting feedback metrics.

CREATE TABLE IF NOT EXISTS public.feedback (
    id integer NOT NULL,
    artifact_id integer,
    visitor_id uuid NOT NULL,
    rating integer NOT NULL,
    comment character varying(1000),
    language character varying(16) NOT NULL DEFAULT 'en',
    status character varying(20) NOT NULL DEFAULT 'PENDING',
    created_at timestamp(6) with time zone NOT NULL DEFAULT now(),
    moderated_at timestamp(6) with time zone,
    moderated_by character varying(100),
    CONSTRAINT feedback_pkey PRIMARY KEY (id),
    CONSTRAINT fk_feedback_artifact FOREIGN KEY (artifact_id)
        REFERENCES public.artifact (artifact_id)
        ON DELETE SET NULL,
    CONSTRAINT ck_feedback_rating CHECK (rating BETWEEN 1 AND 5),
    CONSTRAINT ck_feedback_status CHECK (status::text IN ('PENDING', 'APPROVED', 'HIDDEN'))
);

CREATE SEQUENCE IF NOT EXISTS public.feedback_id_seq
    AS integer START WITH 1 INCREMENT BY 1 NO MINVALUE NO MAXVALUE CACHE 1;

ALTER SEQUENCE public.feedback_id_seq OWNED BY public.feedback.id;
ALTER TABLE ONLY public.feedback
    ALTER COLUMN id SET DEFAULT nextval('public.feedback_id_seq'::regclass);

CREATE INDEX IF NOT EXISTS idx_feedback_status ON public.feedback (status);
CREATE INDEX IF NOT EXISTS idx_feedback_artifact_id ON public.feedback (artifact_id);
CREATE INDEX IF NOT EXISTS idx_feedback_rating ON public.feedback (rating);
CREATE INDEX IF NOT EXISTS idx_feedback_created_at ON public.feedback (created_at DESC);
