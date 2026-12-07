import { apiRequest, ApiError } from './apiClient'
import type { PageResponse } from '../types/api'
import type {
  CreateFeedbackRequest,
  FeedbackFilterParams,
  FeedbackItem,
  FeedbackStatus,
  UpdateFeedbackRequest,
  UpdateFeedbackStatusRequest,
} from '../types/feedback'

const ADMIN_FEEDBACK_ENDPOINT = '/api/admin/feedback'

interface BackendFeedbackRecord {
  id: number
  artifactId?: number | null
  artifactName?: string | null
  visitorId?: string
  rating?: number
  comment?: string | null
  language?: string
  status: FeedbackStatus
  createdAt?: string
  moderatedAt?: string | null
  moderatedBy?: string | null
  // Legacy / UI-shaped fields when already present
  code?: string
  type?: 'FEEDBACK' | 'CONTENT'
  title?: string
  content?: string
  user?: string
  userEmail?: string
  targetName?: string
  targetType?: 'SITE' | 'ARTIFACT'
  targetId?: number
  date?: string
  updatedAt?: string
}

function mapFeedbackRecord(record: BackendFeedbackRecord): FeedbackItem {
  const code = record.code ?? `F${String(record.id).padStart(3, '0')}`
  const date =
    record.date ??
    (record.createdAt ? record.createdAt.split('T')[0] : '')

  return {
    id: record.id,
    code,
    type: record.type ?? 'FEEDBACK',
    title:
      record.title ??
      (record.artifactName
        ? `Feedback on ${record.artifactName}`
        : `Feedback #${record.id}`),
    comment: record.comment ?? undefined,
    content: record.content,
    user: record.user ?? record.visitorId ?? 'Visitor',
    userEmail: record.userEmail,
    rating: record.rating,
    artifactId: record.artifactId,
    artifactName: record.artifactName,
    visitorId: record.visitorId,
    language: record.language,
    targetName: record.targetName ?? record.artifactName ?? undefined,
    targetType:
      record.targetType ?? (record.artifactId != null ? 'ARTIFACT' : undefined),
    targetId: record.targetId ?? record.artifactId ?? undefined,
    date,
    createdAt: record.createdAt,
    status: record.status,
    updatedAt: record.updatedAt,
    moderatedAt: record.moderatedAt,
    moderatedBy: record.moderatedBy,
  }
}

export async function getAllFeedback(
  params?: FeedbackFilterParams,
): Promise<{
  items: FeedbackItem[]
  totalElements: number
  totalPages: number
  isDemo: boolean
}> {
  const queryParams = new URLSearchParams()
  if (params?.q?.trim()) queryParams.set('q', params.q.trim())
  if (params?.status && params.status !== 'ALL') {
    queryParams.set('status', params.status)
  }
  if (params?.type && params.type !== 'ALL') {
    queryParams.set('type', params.type)
  }
  if (params?.artifactId !== undefined) {
    queryParams.set('artifactId', String(params.artifactId))
  }
  if (params?.rating !== undefined) {
    queryParams.set('rating', String(params.rating))
  }
  if (params?.page !== undefined) queryParams.set('page', String(params.page))
  if (params?.size !== undefined) queryParams.set('size', String(params.size))

  const queryString = queryParams.toString()
  const endpoint = queryString
    ? `${ADMIN_FEEDBACK_ENDPOINT}?${queryString}`
    : ADMIN_FEEDBACK_ENDPOINT

  type ResponseData =
    | BackendFeedbackRecord[]
    | PageResponse<BackendFeedbackRecord>
  const response = await apiRequest<ResponseData>(endpoint)
  const data = response.data

  if (Array.isArray(data)) {
    const items = data.map(mapFeedbackRecord)
    return {
      items,
      totalElements: items.length,
      totalPages: 1,
      isDemo: false,
    }
  }

  if (data && Array.isArray(data.content)) {
    return {
      items: data.content.map(mapFeedbackRecord),
      totalElements: data.totalElements,
      totalPages: data.totalPages,
      isDemo: false,
    }
  }

  throw new ApiError('Unexpected feedback response format.', 500)
}

export async function getFeedbackById(
  feedbackId: number,
): Promise<FeedbackItem> {
  const response = await apiRequest<BackendFeedbackRecord>(
    `${ADMIN_FEEDBACK_ENDPOINT}/${feedbackId}`,
  )
  if (response.data) {
    return mapFeedbackRecord(response.data)
  }
  throw new ApiError('Feedback item not found.', 404)
}

export async function updateFeedbackStatus(
  feedbackId: number,
  status: 'PENDING' | 'APPROVED' | 'HIDDEN',
): Promise<FeedbackItem> {
  const payload: UpdateFeedbackStatusRequest = { status }
  const response = await apiRequest<BackendFeedbackRecord>(
    `${ADMIN_FEEDBACK_ENDPOINT}/${feedbackId}/status`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    },
  )
  if (response.data) {
    return mapFeedbackRecord(response.data)
  }
  throw new ApiError('Failed to update feedback status.', 500)
}

export async function moderateFeedback(
  feedbackId: number,
  action: 'APPROVE' | 'REJECT',
): Promise<FeedbackItem> {
  const nextStatus = action === 'APPROVE' ? 'APPROVED' : 'HIDDEN'
  return updateFeedbackStatus(feedbackId, nextStatus)
}

export async function createFeedbackItem(
  payload: CreateFeedbackRequest,
): Promise<FeedbackItem> {
  const response = await apiRequest<BackendFeedbackRecord>(
    ADMIN_FEEDBACK_ENDPOINT,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
  )
  if (response.data) {
    return mapFeedbackRecord(response.data)
  }
  throw new ApiError('Failed to create content item.', 500)
}

export async function updateFeedbackItem(
  feedbackId: number,
  payload: UpdateFeedbackRequest,
): Promise<FeedbackItem> {
  const response = await apiRequest<BackendFeedbackRecord>(
    `${ADMIN_FEEDBACK_ENDPOINT}/${feedbackId}`,
    {
      method: 'PUT',
      body: JSON.stringify(payload),
    },
  )
  if (response.data) {
    return mapFeedbackRecord(response.data)
  }
  throw new ApiError('Failed to update feedback item.', 500)
}

export async function deleteFeedbackItem(feedbackId: number): Promise<void> {
  await apiRequest<void>(`${ADMIN_FEEDBACK_ENDPOINT}/${feedbackId}`, {
    method: 'DELETE',
  })
}
