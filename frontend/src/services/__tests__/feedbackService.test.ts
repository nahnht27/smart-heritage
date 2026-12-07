import { describe, it, expect, vi, beforeEach } from 'vitest'
import {
  getAllFeedback,
  getFeedbackById,
  moderateFeedback,
  updateFeedbackStatus,
  createFeedbackItem,
  updateFeedbackItem,
  deleteFeedbackItem,
} from '../feedbackService'
import * as apiClient from '../apiClient'
import type { FeedbackItem, CreateFeedbackRequest } from '../../types/feedback'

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

describe('feedbackService', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  const mockItem: FeedbackItem = {
    id: 1,
    code: 'F001',
    type: 'FEEDBACK',
    title: 'Great historical information',
    comment: 'Wonderful museum tour.',
    user: 'Nguyen Minh Anh',
    rating: 5,
    date: '2025-05-10',
    status: 'PENDING',
  }

  it('fetches paged feedback from /api/admin/feedback and omits ALL filters', async () => {
    vi.mocked(apiClient.apiRequest).mockResolvedValueOnce({
      success: true,
      message: 'Feedback retrieved successfully',
      data: {
        content: [
          {
            id: 1,
            artifactId: 10,
            artifactName: 'Royal Throne',
            visitorId: '11111111-1111-4111-8111-111111111111',
            rating: 5,
            comment: 'Wonderful museum tour.',
            language: 'en',
            status: 'PENDING',
            createdAt: '2026-12-01T10:00:00Z',
          },
        ],
        page: 0,
        size: 10,
        totalElements: 1,
        totalPages: 1,
      },
    })

    const result = await getAllFeedback({
      status: 'PENDING',
      type: 'ALL',
      artifactId: 10,
      rating: 5,
      page: 0,
      size: 10,
    })

    expect(apiClient.apiRequest).toHaveBeenCalledWith(
      '/api/admin/feedback?status=PENDING&artifactId=10&rating=5&page=0&size=10',
    )
    expect(result.items).toHaveLength(1)
    expect(result.items[0]).toMatchObject({
      id: 1,
      code: 'F001',
      artifactId: 10,
      artifactName: 'Royal Throne',
      rating: 5,
      comment: 'Wonderful museum tour.',
      status: 'PENDING',
      date: '2026-12-01',
    })
    expect(result.totalElements).toBe(1)
    expect(result.totalPages).toBe(1)
    expect(result.isDemo).toBe(false)
  })

  it('propagates ApiError instead of falling back to mock data', async () => {
    const error = new apiClient.ApiError('Feedback not found', 404)
    vi.mocked(apiClient.apiRequest).mockRejectedValueOnce(error)

    await expect(getAllFeedback({ status: 'PENDING' })).rejects.toThrow(
      'Feedback not found',
    )
  })

  it('fetches a single feedback item by id', async () => {
    vi.mocked(apiClient.apiRequest).mockResolvedValueOnce({
      success: true,
      message: 'Feedback retrieved successfully',
      data: mockItem,
    })

    const result = await getFeedbackById(1)

    expect(apiClient.apiRequest).toHaveBeenCalledWith('/api/admin/feedback/1')
    expect(result).toMatchObject({
      id: 1,
      code: 'F001',
      title: 'Great historical information',
      status: 'PENDING',
    })
  })

  it('updates feedback status via PATCH /api/admin/feedback/{id}/status', async () => {
    vi.mocked(apiClient.apiRequest).mockResolvedValueOnce({
      success: true,
      message: 'Feedback status updated successfully',
      data: { ...mockItem, status: 'APPROVED' },
    })

    const result = await moderateFeedback(1, 'APPROVE')

    expect(apiClient.apiRequest).toHaveBeenCalledWith(
      '/api/admin/feedback/1/status',
      expect.objectContaining({
        method: 'PATCH',
        body: JSON.stringify({ status: 'APPROVED' }),
      }),
    )
    expect(result.status).toBe('APPROVED')
  })

  it('maps REJECT moderation action to HIDDEN status', async () => {
    vi.mocked(apiClient.apiRequest).mockResolvedValueOnce({
      success: true,
      message: 'Feedback status updated successfully',
      data: { ...mockItem, status: 'HIDDEN' },
    })

    const result = await moderateFeedback(1, 'REJECT')

    expect(apiClient.apiRequest).toHaveBeenCalledWith(
      '/api/admin/feedback/1/status',
      expect.objectContaining({
        method: 'PATCH',
        body: JSON.stringify({ status: 'HIDDEN' }),
      }),
    )
    expect(result.status).toBe('HIDDEN')
  })

  it('supports direct updateFeedbackStatus call', async () => {
    vi.mocked(apiClient.apiRequest).mockResolvedValueOnce({
      success: true,
      message: 'Feedback status updated successfully',
      data: { ...mockItem, status: 'HIDDEN' },
    })

    const result = await updateFeedbackStatus(1, 'HIDDEN')
    expect(result.status).toBe('HIDDEN')
  })

  it('creates content item via POST /api/admin/feedback', async () => {
    const payload: CreateFeedbackRequest = {
      type: 'CONTENT',
      title: 'Site Guidelines',
      content: 'Please observe silence in temple halls.',
      user: 'Admin',
      status: 'PUBLISHED',
    }

    vi.mocked(apiClient.apiRequest).mockResolvedValueOnce({
      success: true,
      message: 'Created successfully',
      data: { ...payload, id: 99, code: 'C099', date: '2025-05-10' },
    })

    const result = await createFeedbackItem(payload)

    expect(apiClient.apiRequest).toHaveBeenCalledWith(
      '/api/admin/feedback',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    )
    expect(result.title).toBe('Site Guidelines')
  })

  it('updates feedback item via PUT /api/admin/feedback/{id}', async () => {
    vi.mocked(apiClient.apiRequest).mockResolvedValueOnce({
      success: true,
      message: 'Updated successfully',
      data: { ...mockItem, title: 'Updated Title' },
    })

    const result = await updateFeedbackItem(1, { title: 'Updated Title' })

    expect(apiClient.apiRequest).toHaveBeenCalledWith(
      '/api/admin/feedback/1',
      expect.objectContaining({
        method: 'PUT',
        body: JSON.stringify({ title: 'Updated Title' }),
      }),
    )
    expect(result.title).toBe('Updated Title')
  })

  it('deletes feedback via DELETE /api/admin/feedback/{id}', async () => {
    vi.mocked(apiClient.apiRequest).mockResolvedValueOnce({
      success: true,
      message: 'Deleted successfully',
      data: undefined,
    })

    await deleteFeedbackItem(1)

    expect(apiClient.apiRequest).toHaveBeenCalledWith(
      '/api/admin/feedback/1',
      expect.objectContaining({
        method: 'DELETE',
      }),
    )
  })
})
