import { describe, it, expect, vi, beforeEach } from 'vitest'
import {
  getAllTranslations,
  saveTranslation,
  deleteTranslation,
  computeTranslationStats,
} from '../translationService'
import * as apiClient from '../apiClient'
import type { Translation } from '../../types/translation'

vi.mock('../apiClient', () => ({
  apiRequest: vi.fn(),
  ApiError: class ApiError extends Error {
    status: number
    constructor(message: string, status: number) {
      super(message)
      this.name = 'ApiError'
      this.status = status
    }
  },
}))

describe('translationService', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  const translated: Translation = {
    id: 1,
    artifactId: 10,
    artifactName: 'Imperial Throne',
    language: 'vi',
    name: 'Ngai vang',
    description: 'Mo ta',
    updatedAt: '2026-12-08T10:00:00Z',
  }

  const missing: Translation = {
    id: null,
    artifactId: 11,
    artifactName: 'Bronze Urn',
    language: 'vi',
    name: null,
    description: null,
    updatedAt: null,
  }

  const page = (items: Translation[], totalElements = items.length) => ({
    success: true,
    message: 'Translations retrieved successfully',
    data: {
      content: items,
      page: 0,
      size: 10,
      totalElements,
      totalPages: Math.max(1, Math.ceil(totalElements / 10)),
    },
  })

  it('fetches a page of translations from /api/admin/translations', async () => {
    vi.mocked(apiClient.apiRequest).mockResolvedValueOnce(page([translated]))

    const result = await getAllTranslations({
      q: ' Throne ',
      artifactId: 10,
      language: 'vi',
      page: 1,
      size: 5,
    })

    expect(apiClient.apiRequest).toHaveBeenCalledWith(
      '/api/admin/translations?q=Throne&artifactId=10&language=vi&page=1&size=5',
    )
    expect(result).toEqual({ items: [translated], totalElements: 1, totalPages: 1 })
  })

  it('omits ALL, empty and false filters from the query string', async () => {
    vi.mocked(apiClient.apiRequest).mockResolvedValueOnce(page([]))

    await getAllTranslations({ q: '  ', language: 'ALL', missing: false })

    expect(apiClient.apiRequest).toHaveBeenCalledWith('/api/admin/translations')
  })

  it('requests the missing-translation view with missing=true', async () => {
    vi.mocked(apiClient.apiRequest).mockResolvedValueOnce(page([missing]))

    const result = await getAllTranslations({ language: 'vi', missing: true })

    expect(apiClient.apiRequest).toHaveBeenCalledWith(
      '/api/admin/translations?language=vi&missing=true',
    )
    expect(result.items[0].id).toBeNull()
  })

  it('does not fall back to mock data: 404, 501 and network errors propagate', async () => {
    for (const status of [404, 501, 0, 500]) {
      vi.mocked(apiClient.apiRequest).mockRejectedValueOnce(
        new apiClient.ApiError(`failed ${status}`, status),
      )
      await expect(getAllTranslations()).rejects.toMatchObject({
        message: `failed ${status}`,
        status,
      })
    }
  })

  it('rejects an unexpected response shape', async () => {
    vi.mocked(apiClient.apiRequest).mockResolvedValueOnce({
      success: true,
      message: 'OK',
      data: [translated] as never,
    })

    await expect(getAllTranslations()).rejects.toThrow(
      'Unexpected translation response format.',
    )
  })

  it('upserts via PUT /api/admin/artifacts/{id}/translations/{lang}', async () => {
    const payload = { name: 'Ngai vang', description: 'Mo ta' }
    vi.mocked(apiClient.apiRequest).mockResolvedValueOnce({
      success: true,
      message: 'Translation saved successfully',
      data: translated,
    })

    const result = await saveTranslation(10, 'vi', payload)

    expect(apiClient.apiRequest).toHaveBeenCalledWith(
      '/api/admin/artifacts/10/translations/vi',
      expect.objectContaining({ method: 'PUT', body: JSON.stringify(payload) }),
    )
    expect(result).toEqual(translated)
  })

  it('url-encodes the language path segment', async () => {
    vi.mocked(apiClient.apiRequest).mockResolvedValueOnce({
      success: true,
      message: 'ok',
      data: translated,
    })

    await saveTranslation(10, 'a/b', { name: 'x' })

    expect(vi.mocked(apiClient.apiRequest).mock.calls[0][0]).toBe(
      '/api/admin/artifacts/10/translations/a%2Fb',
    )
  })

  it('surfaces server validation errors when saving', async () => {
    vi.mocked(apiClient.apiRequest).mockRejectedValueOnce(
      new apiClient.ApiError('Request validation failed', 400),
    )

    await expect(saveTranslation(10, 'vi', { name: '' })).rejects.toMatchObject({
      status: 400,
    })
  })

  it('throws when a successful save returns no data', async () => {
    vi.mocked(apiClient.apiRequest).mockResolvedValueOnce({
      success: true,
      message: 'ok',
    })

    await expect(saveTranslation(10, 'vi', { name: 'x' })).rejects.toThrow(
      'Failed to save translation.',
    )
  })

  it('deletes via DELETE /api/admin/artifacts/{id}/translations/{lang}', async () => {
    vi.mocked(apiClient.apiRequest).mockResolvedValueOnce({
      success: true,
      message: 'Translation deleted successfully',
    })

    await deleteTranslation(10, 'vi')

    expect(apiClient.apiRequest).toHaveBeenCalledWith(
      '/api/admin/artifacts/10/translations/vi',
      expect.objectContaining({ method: 'DELETE' }),
    )
  })

  it('propagates a 404 when deleting a translation that does not exist', async () => {
    vi.mocked(apiClient.apiRequest).mockRejectedValueOnce(
      new apiClient.ApiError('Translation not found', 404),
    )

    await expect(deleteTranslation(10, 'fr')).rejects.toMatchObject({ status: 404 })
  })

  it('returns zero stats for an empty dataset (no artificial defaults)', () => {
    expect(computeTranslationStats([])).toEqual({
      totalArtifacts: 0,
      translated: 0,
      missing: 0,
      scope: 'all-results',
    })
  })

  it('counts translated rows, missing rows and distinct artifacts', () => {
    const stats = computeTranslationStats([
      translated,
      { ...translated, id: 2, language: 'en' },
      missing,
    ])
    expect(stats).toEqual({
      totalArtifacts: 2,
      translated: 2,
      missing: 1,
      scope: 'all-results',
    })
  })

  it('reports current-page scope when more results exist than were loaded', () => {
    const stats = computeTranslationStats([missing], 25)
    expect(stats.scope).toBe('current-page')
    expect(stats.missing).toBe(1)
    expect(stats.translated).toBe(0)
  })
})
