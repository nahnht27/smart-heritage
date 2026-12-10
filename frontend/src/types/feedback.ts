export type FeedbackType = 'FEEDBACK' | 'CONTENT'
export type FeedbackStatus =
  | 'PENDING'
  | 'APPROVED'
  | 'HIDDEN'
  | 'REJECTED'
  | 'PUBLISHED'
  | 'DRAFT'

export interface FeedbackItem {
  id: number
  code: string
  type: FeedbackType
  title: string
  comment?: string
  content?: string
  user: string
  userEmail?: string
  rating?: number
  artifactId?: number | null
  artifactName?: string | null
  visitorId?: string
  language?: string
  targetName?: string
  targetType?: 'SITE' | 'ARTIFACT'
  targetId?: number
  date: string
  createdAt?: string
  status: FeedbackStatus
  updatedAt?: string
  moderatedAt?: string | null
  moderatedBy?: string | null
}

export interface ModerateFeedbackRequest {
  action: 'APPROVE' | 'REJECT'
}

export interface UpdateFeedbackStatusRequest {
  status: 'PENDING' | 'APPROVED' | 'HIDDEN'
}

export interface CreateFeedbackRequest {
  type: FeedbackType
  title: string
  comment?: string
  content?: string
  user?: string
  userEmail?: string
  rating?: number
  targetName?: string
  targetType?: 'SITE' | 'ARTIFACT'
  targetId?: number
  status?: FeedbackStatus
}

export interface UpdateFeedbackRequest {
  title?: string
  comment?: string
  content?: string
  status?: FeedbackStatus
  rating?: number
}

export interface FeedbackFilterParams {
  q?: string
  status?: string
  type?: string
  artifactId?: number
  rating?: number
  page?: number
  size?: number
}
