import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import TranslationsPage from '../TranslationsPage'
import * as translationService from '../../services/translationService'
import * as apiClient from '../../services/apiClient'
import type { Translation } from '../../types/translation'

vi.mock('../../services/translationService', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../services/translationService')>()
  return {
    ...actual,
    getAllTranslations: vi.fn(),
    saveTranslation: vi.fn(),
    deleteTranslation: vi.fn(),
  }
})

vi.mock('../../services/apiClient', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../services/apiClient')>()
  return {
    ...actual,
    apiRequest: vi.fn(),
  }
})

const mockTranslations: Translation[] = [
  {
    id: 1,
    artifactId: 10,
    artifactName: 'Imperial Throne',
    language: 'en',
    name: 'The Imperial Throne',
    description: 'Seat of the emperor.',
    updatedAt: '2026-12-08T10:00:00Z',
  },
  {
    id: 2,
    artifactId: 11,
    artifactName: 'Hall of Supreme Harmony',
    language: 'vi',
    name: 'Điện Thái Hòa',
    description: 'Cung điện trung tâm.',
    updatedAt: '2026-12-07T08:00:00Z',
  },
]

const missingRow: Translation = {
  id: null,
  artifactId: 12,
  artifactName: 'Bronze Urn',
  language: 'en',
  name: null,
  description: null,
  updatedAt: null,
}

describe('TranslationsPage — Admin Translation Management', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(apiClient.apiRequest).mockResolvedValue({
      success: true,
      message: 'OK',
      data: [
        { artifactId: 10, name: 'Imperial Throne' },
        { artifactId: 12, name: 'Bronze Urn' },
      ],
    })
    vi.mocked(translationService.getAllTranslations).mockResolvedValue({
      items: mockTranslations,
      totalElements: 2,
      totalPages: 1,
    })
  })

  it('renders translation list with artifact, translated name, language and status', async () => {
    render(<TranslationsPage />)

    expect(screen.getByRole('heading', { name: 'Translation', level: 1 })).toBeInTheDocument()
    expect(screen.getByText('Manage multilingual heritage content')).toBeInTheDocument()

    await waitFor(() => {
      expect(screen.getAllByText('Imperial Throne').length).toBeGreaterThan(0)
    })

    expect(screen.getAllByText('Hall of Supreme Harmony').length).toBeGreaterThan(0)
    expect(screen.getByText('The Imperial Throne')).toBeInTheDocument()
    expect(screen.getAllByText('English').length).toBeGreaterThan(0)
    expect(screen.getAllByText('Vietnamese').length).toBeGreaterThan(0)
    expect(screen.getAllByText('Translated').length).toBeGreaterThan(0)
  })

  it('has no demo-mode notice any more', async () => {
    render(<TranslationsPage />)
    await waitFor(() => expect(screen.queryByText(/Loading/i)).not.toBeInTheDocument())
    expect(screen.queryByTestId('demo-mode-notice')).not.toBeInTheDocument()
  })

  it('requests the first page with the page size', async () => {
    render(<TranslationsPage />)

    await waitFor(() => {
      expect(translationService.getAllTranslations).toHaveBeenCalledWith(
        expect.objectContaining({ page: 0, size: 5, missing: false, language: 'ALL' }),
      )
    })
  })

  it('filters translations by search keyword', async () => {
    render(<TranslationsPage />)

    const searchInput = screen.getByPlaceholderText('Search content...')
    await userEvent.type(searchInput, 'Harmony')

    await waitFor(() => {
      expect(translationService.getAllTranslations).toHaveBeenCalledWith(
        expect.objectContaining({ q: 'Harmony' }),
      )
    })
  })

  it('switches to the missing view and forces a concrete language', async () => {
    render(<TranslationsPage />)
    await waitFor(() => expect(translationService.getAllTranslations).toHaveBeenCalled())

    await userEvent.selectOptions(
      screen.getByLabelText('Filter by translation coverage'),
      'MISSING',
    )

    await waitFor(() => {
      expect(translationService.getAllTranslations).toHaveBeenLastCalledWith(
        expect.objectContaining({ missing: true, language: 'en', page: 0 }),
      )
    })
    // "All Languages" is not offered when listing missing translations
    expect(
      within(screen.getByLabelText('Filter by language')).queryByText('All Languages'),
    ).not.toBeInTheDocument()
  })

  it('shows missing rows with a Translate action and no delete button', async () => {
    vi.mocked(translationService.getAllTranslations).mockResolvedValue({
      items: [missingRow],
      totalElements: 1,
      totalPages: 1,
    })
    render(<TranslationsPage />)

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Translate Bronze Urn' })).toBeInTheDocument()
    })
    expect(screen.getAllByText('Missing').length).toBeGreaterThan(0)
    expect(screen.queryByTitle('Delete translation')).not.toBeInTheDocument()
  })

  it('displays selected content comparison details and quick stats', async () => {
    render(<TranslationsPage />)

    await waitFor(() => {
      expect(screen.getByText('Selected content')).toBeInTheDocument()
    })

    const stats = within(screen.getByText('Quick Stats').closest('aside') as HTMLElement)
    expect(stats.getByText('Total Content')).toBeInTheDocument()
    expect(stats.getByText('Translated')).toBeInTheDocument()
    expect(stats.getByText('Missing')).toBeInTheDocument()
    // 2 rows loaded, both translated, 2 distinct artifacts, none missing
    expect(stats.getByText('Translated').previousElementSibling).toHaveTextContent('2')
    expect(stats.getByText('Missing').previousElementSibling).toHaveTextContent('0')
  })

  it('creates a translation through the upsert endpoint', async () => {
    vi.mocked(translationService.saveTranslation).mockResolvedValueOnce({
      id: 3,
      artifactId: 10,
      artifactName: 'Imperial Throne',
      language: 'en',
      name: 'Throne',
      description: null,
      updatedAt: '2026-12-09T10:00:00Z',
    })

    render(<TranslationsPage />)
    await waitFor(() => expect(screen.getAllByText('Imperial Throne').length).toBeGreaterThan(0))

    await userEvent.click(screen.getByRole('button', { name: /\+ Add Translation/i }))
    expect(screen.getByRole('heading', { name: 'Add Translation', level: 2 })).toBeInTheDocument()

    await waitFor(() => {
      expect(screen.getByLabelText(/Select Artifact/)).toHaveValue('10')
    })
    await userEvent.type(screen.getByPlaceholderText('Enter translated name'), 'Throne')
    await userEvent.click(screen.getByRole('button', { name: 'Create Translation' }))

    await waitFor(() => {
      expect(translationService.saveTranslation).toHaveBeenCalledWith(10, 'en', {
        name: 'Throne',
        description: '',
      })
    })
    expect(await screen.findByText('Translation "Throne" saved successfully.')).toBeInTheDocument()
  })

  it('edits an existing translation with artifact and language locked', async () => {
    vi.mocked(translationService.saveTranslation).mockResolvedValueOnce({
      ...mockTranslations[1],
      name: 'Thái Hòa Điện',
    })

    render(<TranslationsPage />)
    await waitFor(() => expect(screen.getAllByText('Hall of Supreme Harmony').length).toBeGreaterThan(0))

    await userEvent.click(screen.getByRole('button', { name: 'Edit Hall of Supreme Harmony' }))

    expect(screen.getByRole('heading', { name: 'Edit Translation', level: 2 })).toBeInTheDocument()
    expect(screen.getByLabelText(/Select Artifact/)).toBeDisabled()
    expect(screen.getByLabelText(/Target Language/)).toBeDisabled()

    const nameInput = screen.getByPlaceholderText('Enter translated name')
    expect(nameInput).toHaveValue('Điện Thái Hòa')
    await userEvent.clear(nameInput)
    await userEvent.type(nameInput, 'Thái Hòa Điện')
    await userEvent.click(screen.getByRole('button', { name: 'Save Changes' }))

    await waitFor(() => {
      expect(translationService.saveTranslation).toHaveBeenCalledWith(11, 'vi', {
        name: 'Thái Hòa Điện',
        description: 'Cung điện trung tâm.',
      })
    })
  })

  it('translates a missing row with its artifact and language prefilled', async () => {
    vi.mocked(translationService.getAllTranslations).mockResolvedValue({
      items: [missingRow],
      totalElements: 1,
      totalPages: 1,
    })
    vi.mocked(translationService.saveTranslation).mockResolvedValueOnce({
      ...missingRow,
      id: 9,
      name: 'Urn',
      updatedAt: '2026-12-09T10:00:00Z',
    })

    render(<TranslationsPage />)
    await userEvent.click(await screen.findByRole('button', { name: 'Translate Bronze Urn' }))

    expect(screen.getByRole('heading', { name: 'Add Translation', level: 2 })).toBeInTheDocument()
    expect(screen.getByLabelText(/Select Artifact/)).toHaveValue('12')
    expect(screen.getByLabelText(/Select Artifact/)).toBeDisabled()

    await userEvent.type(screen.getByPlaceholderText('Enter translated name'), 'Urn')
    await userEvent.click(screen.getByRole('button', { name: 'Create Translation' }))

    await waitFor(() => {
      expect(translationService.saveTranslation).toHaveBeenCalledWith(12, 'en', {
        name: 'Urn',
        description: '',
      })
    })
  })

  it('shows the server error inside the modal when saving fails', async () => {
    vi.mocked(translationService.saveTranslation).mockRejectedValueOnce(
      new apiClient.ApiError('Artifact not found with ID: 10', 404),
    )

    render(<TranslationsPage />)
    await waitFor(() => expect(screen.getAllByText('Imperial Throne').length).toBeGreaterThan(0))

    await userEvent.click(screen.getByRole('button', { name: /\+ Add Translation/i }))
    await userEvent.type(screen.getByPlaceholderText('Enter translated name'), 'Throne')
    await userEvent.click(screen.getByRole('button', { name: 'Create Translation' }))

    expect(await screen.findByText('Artifact not found with ID: 10')).toBeInTheDocument()
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  it('does not call the API when no artifact is available to translate', async () => {
    vi.mocked(apiClient.apiRequest).mockResolvedValue({
      success: true,
      message: 'OK',
      data: [],
    })

    render(<TranslationsPage />)
    await waitFor(() => expect(translationService.getAllTranslations).toHaveBeenCalled())

    await userEvent.click(screen.getByRole('button', { name: /\+ Add Translation/i }))
    await userEvent.type(screen.getByPlaceholderText('Enter translated name'), 'Throne')
    await userEvent.click(screen.getByRole('button', { name: 'Create Translation' }))

    expect(await screen.findByText('Please select an artifact.')).toBeInTheDocument()
    expect(translationService.saveTranslation).not.toHaveBeenCalled()
  })

  it('deletes a translation by artifact and language when confirmed', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    vi.mocked(translationService.deleteTranslation).mockResolvedValueOnce()

    render(<TranslationsPage />)

    await waitFor(() => {
      expect(screen.getAllByTitle('Delete translation').length).toBeGreaterThan(0)
    })

    await userEvent.click(screen.getAllByTitle('Delete translation')[0])

    expect(window.confirm).toHaveBeenCalled()
    expect(translationService.deleteTranslation).toHaveBeenCalledWith(10, 'en')
  })

  it('does not delete when the confirmation is cancelled', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(false)

    render(<TranslationsPage />)
    await waitFor(() => expect(screen.getAllByTitle('Delete translation').length).toBeGreaterThan(0))

    await userEvent.click(screen.getAllByTitle('Delete translation')[0])

    expect(translationService.deleteTranslation).not.toHaveBeenCalled()
  })

  it('shows the load error with a retry button and no mock data', async () => {
    vi.mocked(translationService.getAllTranslations)
      .mockRejectedValueOnce(new apiClient.ApiError('Translation endpoint unavailable', 404))
      .mockResolvedValueOnce({ items: mockTranslations, totalElements: 2, totalPages: 1 })

    render(<TranslationsPage />)

    expect(await screen.findByRole('alert')).toHaveTextContent('Translation endpoint unavailable')
    expect(screen.getByText('No translations found.')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Retry' }))

    await waitFor(() => {
      expect(screen.getAllByText('Imperial Throne').length).toBeGreaterThan(0)
    })
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('closes the modal when pressing Escape', async () => {
    render(<TranslationsPage />)

    await userEvent.click(screen.getByRole('button', { name: /\+ Add Translation/i }))
    expect(screen.getByRole('dialog')).toBeInTheDocument()

    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})
