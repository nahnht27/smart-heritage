/** Language tag as stored by the backend (lower-case, e.g. 'vi', 'en', 'zh-cn'). */
export type LanguageCode = string

export interface LanguageOption {
  code: LanguageCode
  label: string
}

/** Languages the Admin Web offers. The API itself accepts any language tag. */
export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  { code: 'en', label: 'English' },
  { code: 'vi', label: 'Vietnamese' },
]

export function languageLabel(code: LanguageCode): string {
  return (
    SUPPORTED_LANGUAGES.find((language) => language.code === code)?.label ??
    code.toUpperCase()
  )
}

/**
 * One row of GET /api/admin/translations (artifact translations).
 *
 * In the "missing" view a row stands for an artifact that has no translation in
 * `language` yet: `id`, `name`, `description` and `updatedAt` are null.
 */
export interface Translation {
  id: number | null
  artifactId: number
  artifactName: string
  language: LanguageCode
  name: string | null
  description: string | null
  updatedAt: string | null
}

/** Body of PUT /api/admin/artifacts/{artifactId}/translations/{language}. */
export interface TranslationRequest {
  name: string
  description?: string
}

export interface TranslationFilterParams {
  q?: string
  artifactId?: number
  /** Language tag, or 'ALL' / undefined for every language. */
  language?: string
  /** List artifacts that still lack a translation in `language`. */
  missing?: boolean
  page?: number
  size?: number
}

export interface TranslationStats {
  /** Distinct artifacts among the loaded rows. */
  totalArtifacts: number
  /** Loaded rows that have a saved translation. */
  translated: number
  /** Loaded rows that are artifacts without a translation. */
  missing: number
  /** 'current-page' when more results exist than were loaded. */
  scope: 'current-page' | 'all-results'
}
