import { apiRequest, ApiError } from './apiClient'
import type { PageResponse } from '../types/api'
import type {
  Translation,
  TranslationFilterParams,
  TranslationRequest,
  TranslationStats,
} from '../types/translation'

const ADMIN_TRANSLATIONS_ENDPOINT = '/api/admin/translations'

function artifactTranslationEndpoint(
  artifactId: number,
  language: string,
): string {
  return `/api/admin/artifacts/${artifactId}/translations/${encodeURIComponent(language)}`
}

export async function getAllTranslations(
  params?: TranslationFilterParams,
): Promise<{
  items: Translation[]
  totalElements: number
  totalPages: number
}> {
  const queryParams = new URLSearchParams()
  if (params?.q?.trim()) queryParams.set('q', params.q.trim())
  if (params?.artifactId !== undefined) {
    queryParams.set('artifactId', String(params.artifactId))
  }
  if (params?.language && params.language !== 'ALL') {
    queryParams.set('language', params.language)
  }
  if (params?.missing) queryParams.set('missing', 'true')
  if (params?.page !== undefined) queryParams.set('page', String(params.page))
  if (params?.size !== undefined) queryParams.set('size', String(params.size))

  const queryString = queryParams.toString()
  const endpoint = queryString
    ? `${ADMIN_TRANSLATIONS_ENDPOINT}?${queryString}`
    : ADMIN_TRANSLATIONS_ENDPOINT

  const response = await apiRequest<PageResponse<Translation>>(endpoint)
  const data = response.data

  if (data && Array.isArray(data.content)) {
    return {
      items: data.content,
      totalElements: data.totalElements,
      totalPages: data.totalPages,
    }
  }

  throw new ApiError('Unexpected translation response format.', 500)
}

/**
 * Creates or replaces the translation of one artifact in one language.
 * The backend treats this as an idempotent upsert.
 */
export async function saveTranslation(
  artifactId: number,
  language: string,
  payload: TranslationRequest,
): Promise<Translation> {
  const response = await apiRequest<Translation>(
    artifactTranslationEndpoint(artifactId, language),
    {
      method: 'PUT',
      body: JSON.stringify(payload),
    },
  )
  if (response.data) return response.data
  throw new ApiError('Failed to save translation.', 500)
}

export async function deleteTranslation(
  artifactId: number,
  language: string,
): Promise<void> {
  await apiRequest<void>(artifactTranslationEndpoint(artifactId, language), {
    method: 'DELETE',
  })
}

/**
 * Stats are computed only from the records passed in (the currently loaded
 * page). `totalElements` is the API-reported result count, used to tell the
 * caller whether these stats cover every result or just the current page.
 * No fallback or minimum values are applied: an empty list yields zeros.
 */
export function computeTranslationStats(
  items: Translation[],
  totalElements: number = items.length,
): TranslationStats {
  const artifactIds = new Set<number>()
  items.forEach((item) => artifactIds.add(item.artifactId))

  return {
    totalArtifacts: artifactIds.size,
    translated: items.filter((item) => item.id !== null).length,
    missing: items.filter((item) => item.id === null).length,
    scope: totalElements > items.length ? 'current-page' : 'all-results',
  }
}
