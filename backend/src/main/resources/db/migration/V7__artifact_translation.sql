-- S7-M4-02: Per-language artifact translations (FR-A03 multilingual part, FR-A06).
--
-- artifact_id uses ON DELETE CASCADE: a translation is dependent content that
-- has no meaning without the artifact it describes, so it is removed together
-- with the artifact. This is deliberately different from feedback (V6), which
-- uses SET NULL because visitor ratings and moderation records are historical
-- data that must outlive the artifact.
--
-- The artifact row itself keeps the original-language name/description, so no
-- translation row is required for the default language and the public API can
-- always fall back to the original text.
--
-- language is a lower-case, BCP 47 style tag (e.g. vi, en, zh-cn). The CHECK
-- keeps 'EN' and 'en' from becoming two different rows under UNIQUE.

CREATE TABLE public.artifact_translation (
    id integer NOT NULL,
    artifact_id integer NOT NULL,
    language character varying(16) NOT NULL,
    name character varying(255) NOT NULL,
    description text,
    updated_at timestamp(6) with time zone NOT NULL DEFAULT now(),
    CONSTRAINT artifact_translation_pkey PRIMARY KEY (id),
    CONSTRAINT fk_artifact_translation_artifact FOREIGN KEY (artifact_id)
        REFERENCES public.artifact (artifact_id)
        ON DELETE CASCADE,
    CONSTRAINT uk_artifact_translation_artifact_language UNIQUE (artifact_id, language),
    CONSTRAINT ck_artifact_translation_language
        CHECK (language ~ '^[a-z]{2,3}(-[a-z0-9]{2,8})*$'),
    CONSTRAINT ck_artifact_translation_name_not_blank
        CHECK (btrim(name) <> '')
);

CREATE SEQUENCE public.artifact_translation_id_seq
    AS integer START WITH 1 INCREMENT BY 1 NO MINVALUE NO MAXVALUE CACHE 1;

ALTER SEQUENCE public.artifact_translation_id_seq OWNED BY public.artifact_translation.id;
ALTER TABLE ONLY public.artifact_translation
    ALTER COLUMN id SET DEFAULT nextval('public.artifact_translation_id_seq'::regclass);

-- UNIQUE (artifact_id, language) already provides an index that serves
-- artifact_id lookups and the public (artifact_id, language) lookup. This one
-- serves the admin language filter and the "missing translation" query.
CREATE INDEX idx_artifact_translation_language ON public.artifact_translation (language);
CREATE INDEX idx_artifact_translation_updated_at ON public.artifact_translation (updated_at DESC);
