import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { ApiError, apiRequest } from '../services/apiClient'
import {
  getAllTranslations,
  saveTranslation,
  deleteTranslation,
  computeTranslationStats,
} from '../services/translationService'
import { SUPPORTED_LANGUAGES, languageLabel } from '../types/translation'
import type {
  Translation,
  TranslationRequest,
  LanguageCode,
} from '../types/translation'
import type { PageResponse } from '../types/api'
import './TranslationsPage.css'

interface ArtifactOption {
  artifactId: number
  name: string
}

type ViewFilter = 'TRANSLATED' | 'MISSING'

interface TranslationFormData {
  artifactId: string
  language: LanguageCode
  name: string
  description: string
}

const emptyFormData: TranslationFormData = {
  artifactId: '',
  language: 'en',
  name: '',
  description: '',
}

const PAGE_SIZE = 5

function translationKey(item: Translation): string {
  return `${item.artifactId}:${item.language}`
}

function formatDate(value: string | null): string {
  return value ? value.split('T')[0] : '—'
}

export default function TranslationsPage() {
  const [translations, setTranslations] = useState<Translation[]>([])
  const [selectedTranslation, setSelectedTranslation] = useState<Translation | null>(null)
  const [artifacts, setArtifacts] = useState<ArtifactOption[]>([])

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  // Filters
  const [search, setSearch] = useState('')
  const [languageFilter, setLanguageFilter] = useState('ALL')
  const [viewFilter, setViewFilter] = useState<ViewFilter>('TRANSLATED')

  // Pagination
  const [page, setPage] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [totalElements, setTotalElements] = useState(0)

  // Modal
  const [showModal, setShowModal] = useState(false)
  // Artifact + language identify a translation, so they are fixed when editing
  // an existing one or translating a row from the "missing" view.
  const [targetLocked, setTargetLocked] = useState(false)
  const [editingExisting, setEditingExisting] = useState(false)
  const [formData, setFormData] = useState<TranslationFormData>(emptyFormData)
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)
  const [deletingKey, setDeletingKey] = useState<string | null>(null)

  // Load artifacts for the modal dropdown
  useEffect(() => {
    let cancelled = false

    async function loadOptions() {
      const artifactsRes = await apiRequest<
        ArtifactOption[] | PageResponse<ArtifactOption>
      >('/api/artifacts').catch(() => null)

      if (!cancelled && artifactsRes?.data) {
        const data = artifactsRes.data
        setArtifacts(Array.isArray(data) ? data : data.content || [])
      }
    }

    void loadOptions()
    return () => {
      cancelled = true
    }
  }, [])

  // Load translations
  useEffect(() => {
    let cancelled = false

    async function fetchTranslations() {
      setLoading(true)
      setError('')

      try {
        const result = await getAllTranslations({
          q: search,
          language: languageFilter,
          missing: viewFilter === 'MISSING',
          page,
          size: PAGE_SIZE,
        })

        if (!cancelled) {
          setTranslations(result.items)
          setTotalElements(result.totalElements)
          setTotalPages(Math.max(1, result.totalPages))

          if (result.items.length > 0) {
            // Keep selected if still in list, otherwise select first item
            setSelectedTranslation((prev) => {
              const kept = prev
                ? result.items.find((t) => translationKey(t) === translationKey(prev))
                : undefined
              return kept ?? result.items[0]
            })
          } else {
            setSelectedTranslation(null)
          }
        }
      } catch (err) {
        if (!cancelled) {
          setTranslations([])
          setTotalElements(0)
          setTotalPages(1)
          setSelectedTranslation(null)
          setError(
            err instanceof ApiError
              ? err.message
              : 'Unable to load translations. Please check backend connection.',
          )
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    void fetchTranslations()
    return () => {
      cancelled = true
    }
  }, [search, languageFilter, viewFilter, page, reloadKey])

  const stats = computeTranslationStats(translations, totalElements)

  function openCreateModal() {
    setEditingExisting(false)
    setTargetLocked(false)
    setFormData({
      ...emptyFormData,
      artifactId: artifacts[0] ? String(artifacts[0].artifactId) : '',
    })
    setFormError('')
    setShowModal(true)
  }

  function openEditModal(item: Translation) {
    setEditingExisting(item.id !== null)
    setTargetLocked(true)
    setFormData({
      artifactId: String(item.artifactId),
      language: item.language,
      name: item.name ?? '',
      description: item.description ?? '',
    })
    setFormError('')
    setShowModal(true)
  }

  function closeModal() {
    if (saving) return
    setShowModal(false)
    setFormData(emptyFormData)
    setFormError('')
  }

  useEffect(() => {
    if (!showModal) return
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape' && !saving) {
        setShowModal(false)
        setFormData(emptyFormData)
        setFormError('')
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [showModal, saving])

  function changeViewFilter(next: ViewFilter) {
    setViewFilter(next)
    // "Missing" is always relative to one language.
    if (next === 'MISSING' && languageFilter === 'ALL') {
      setLanguageFilter(SUPPORTED_LANGUAGES[0].code)
    }
    setPage(0)
  }

  async function handleFormSubmit(e: FormEvent) {
    e.preventDefault()
    if (saving) return

    const artifactId = Number(formData.artifactId)
    if (!formData.artifactId || !Number.isInteger(artifactId) || artifactId <= 0) {
      setFormError('Please select an artifact.')
      return
    }
    if (!formData.name.trim()) {
      setFormError('Translation name is required.')
      return
    }

    const payload: TranslationRequest = {
      name: formData.name.trim(),
      description: formData.description.trim(),
    }

    setSaving(true)
    setFormError('')
    setMessage('')
    setError('')

    try {
      const saved = await saveTranslation(artifactId, formData.language, payload)
      setMessage(`Translation "${saved.name}" saved successfully.`)
      setSelectedTranslation(saved)
      setShowModal(false)
      setReloadKey((k) => k + 1)
    } catch (err) {
      if (err instanceof ApiError) {
        setFormError(err.message || 'Failed to save translation.')
      } else {
        setFormError('Unable to save translation. Please check connection.')
      }
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(item: Translation) {
    const confirmed = window.confirm(
      `Are you sure you want to delete translation "${item.name ?? item.artifactName}" (${item.language.toUpperCase()})?`,
    )
    if (!confirmed || deletingKey !== null) return

    setDeletingKey(translationKey(item))
    setError('')
    setMessage('')

    try {
      await deleteTranslation(item.artifactId, item.language)
      setMessage(`Translation "${item.name ?? item.artifactName}" deleted successfully.`)
      setReloadKey((k) => k + 1)
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Unable to delete translation. Please try again.',
      )
    } finally {
      setDeletingKey(null)
    }
  }

  return (
    <section className="translations-page">
      {/* Header */}
      <header className="translations-header">
        <div>
          <p className="translations-eyebrow">TRANSLATION MANAGEMENT</p>
          <h1 className="translations-title">Translation</h1>
          <p className="translations-subtitle">Manage multilingual heritage content</p>
        </div>
        <button
          type="button"
          className="translations-primary-button"
          onClick={openCreateModal}
        >
          <span>+ Add Translation</span>
        </button>
      </header>

      {/* Alerts */}
      {message && (
        <div className="translations-alert translations-alert--success" role="status">
          <span>{message}</span>
          <button
            type="button"
            className="translations-alert-close"
            onClick={() => setMessage('')}
            aria-label="Close message"
          >
            ×
          </button>
        </div>
      )}

      {error && (
        <div className="translations-alert translations-alert--error" role="alert">
          <span>{error}</span>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <button
              type="button"
              className="translations-retry-button"
              onClick={() => setReloadKey((k) => k + 1)}
            >
              Retry
            </button>
            <button
              type="button"
              className="translations-alert-close"
              onClick={() => setError('')}
              aria-label="Close error"
            >
              ×
            </button>
          </div>
        </div>
      )}

      {/* Toolbar */}
      <div className="translations-toolbar">
        <div className="translations-search-box">
          <svg
            className="search-icon"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            type="text"
            className="translations-search-input"
            placeholder="Search content..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(0)
            }}
          />
          {search && (
            <button
              type="button"
              className="translations-clear-search"
              onClick={() => {
                setSearch('')
                setPage(0)
              }}
              aria-label="Clear search"
            >
              ×
            </button>
          )}
        </div>

        <div className="translations-filters">
          <select
            className="translations-select"
            value={languageFilter}
            onChange={(e) => {
              setLanguageFilter(e.target.value)
              setPage(0)
            }}
            aria-label="Filter by language"
          >
            {viewFilter === 'TRANSLATED' && (
              <option value="ALL">All Languages</option>
            )}
            {SUPPORTED_LANGUAGES.map((language) => (
              <option key={language.code} value={language.code}>
                {language.label}
              </option>
            ))}
          </select>

          <select
            className="translations-select"
            value={viewFilter}
            onChange={(e) => changeViewFilter(e.target.value as ViewFilter)}
            aria-label="Filter by translation coverage"
          >
            <option value="TRANSLATED">Translated</option>
            <option value="MISSING">Missing translation</option>
          </select>
        </div>
      </div>

      {/* Translations Table Card */}
      <div className="translations-card">
        <div className="translations-table-wrapper">
          <table className="translations-table">
            <thead>
              <tr>
                <th>Artifact</th>
                <th>Translated Name</th>
                <th>Language</th>
                <th>Status</th>
                <th>Updated At</th>
                <th style={{ width: '110px' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} className="translations-loading-state">
                    Loading translations…
                  </td>
                </tr>
              ) : translations.length === 0 ? (
                <tr>
                  <td colSpan={6} className="translations-empty-state">
                    {viewFilter === 'MISSING'
                      ? 'No artifacts are missing a translation in this language.'
                      : 'No translations found.'}
                  </td>
                </tr>
              ) : (
                translations.map((item) => {
                  const key = translationKey(item)
                  const isSelected =
                    selectedTranslation !== null &&
                    translationKey(selectedTranslation) === key
                  const isMissing = item.id === null
                  return (
                    <tr
                      key={key}
                      className={isSelected ? 'translation-row--selected' : ''}
                      onClick={() => setSelectedTranslation(item)}
                    >
                      <td className="translations-content-cell">{item.artifactName}</td>
                      <td>{item.name ?? '—'}</td>
                      <td>
                        <span className="translation-lang-badge">
                          {languageLabel(item.language)}
                        </span>
                      </td>
                      <td>
                        <span
                          className={`translation-badge ${
                            isMissing
                              ? 'translation-badge--draft'
                              : 'translation-badge--published'
                          }`}
                        >
                          {isMissing ? 'Missing' : 'Translated'}
                        </span>
                      </td>
                      <td>{formatDate(item.updatedAt)}</td>
                      <td onClick={(e) => e.stopPropagation()}>
                        <div className="translations-actions">
                          {/* Edit / add */}
                          <button
                            type="button"
                            className="translations-icon-button"
                            onClick={() => openEditModal(item)}
                            title={isMissing ? 'Add translation' : 'Edit translation'}
                            aria-label={`${isMissing ? 'Translate' : 'Edit'} ${item.artifactName}`}
                          >
                            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M12 20h9" />
                              <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
                            </svg>
                          </button>
                          {/* Delete (only when a translation exists) */}
                          {!isMissing && (
                            <button
                              type="button"
                              className="translations-icon-button translations-icon-button--danger"
                              onClick={() => handleDelete(item)}
                              title="Delete translation"
                              aria-label={`Delete ${item.artifactName}`}
                              disabled={deletingKey === key}
                            >
                              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <polyline points="3 6 5 6 21 6" />
                                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                              </svg>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Footer / Pagination */}
        <div className="translations-footer">
          <span>
            Showing {translations.length > 0 ? page * PAGE_SIZE + 1 : 0}–
            {Math.min((page + 1) * PAGE_SIZE, totalElements)} of {totalElements} translations
          </span>
          <div className="translations-pagination">
            <button
              type="button"
              className="translations-page-button"
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              disabled={page === 0}
              aria-label="Previous page"
            >
              &lt;
            </button>
            {Array.from({ length: totalPages }).map((_, idx) => (
              <button
                key={idx}
                type="button"
                className={`translations-page-button ${page === idx ? 'active' : ''}`}
                onClick={() => setPage(idx)}
              >
                {idx + 1}
              </button>
            ))}
            <button
              type="button"
              className="translations-page-button"
              onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
              disabled={page >= totalPages - 1}
              aria-label="Next page"
            >
              &gt;
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Split View: Selected Content Preview & Quick Stats */}
      <div className="translations-bottom-split">
        {/* Selected Content Card */}
        <div className="translations-detail-card">
          <div className="translations-detail-header">
            <div>
              <span className="translations-detail-title-label">Selected content</span>
              <h3 className="translations-detail-title-name">
                {selectedTranslation ? selectedTranslation.artifactName : 'No content selected'}
              </h3>
            </div>
            {selectedTranslation && (
              <span
                className={`translation-badge ${
                  selectedTranslation.id === null
                    ? 'translation-badge--draft'
                    : 'translation-badge--published'
                }`}
              >
                {selectedTranslation.id === null ? 'Missing' : 'Translated'}
              </span>
            )}
          </div>

          {selectedTranslation ? (
            <>
              <div className="translations-detail-content">
                <div className="translations-metadata-grid">
                  <div className="translations-meta-item">
                    <strong>Content Type</strong>
                    <span>Artifact</span>
                  </div>
                  <div className="translations-meta-item">
                    <strong>Artifact ID</strong>
                    <span>{selectedTranslation.artifactId}</span>
                  </div>
                  <div className="translations-meta-item">
                    <strong>Current Language</strong>
                    <span>{languageLabel(selectedTranslation.language)}</span>
                  </div>
                  <div className="translations-meta-item">
                    <strong>Updated</strong>
                    <span>{formatDate(selectedTranslation.updatedAt)}</span>
                  </div>
                </div>
              </div>

              {/* Original vs translated text */}
              <div className="translations-comparison-grid">
                <div className="translations-lang-box">
                  <h4>
                    <span>Original</span>
                    <span style={{ fontSize: '11px', color: '#64748b' }}>Artifact record</span>
                  </h4>
                  <p>{selectedTranslation.artifactName}</p>
                </div>

                <div className="translations-lang-box">
                  <h4>
                    <span>{languageLabel(selectedTranslation.language)}</span>
                    <span style={{ fontSize: '11px', color: '#64748b' }}>
                      {selectedTranslation.language}
                    </span>
                  </h4>
                  <p>
                    {selectedTranslation.id === null
                      ? `No ${languageLabel(selectedTranslation.language)} translation yet.`
                      : [selectedTranslation.name, selectedTranslation.description]
                          .filter(Boolean)
                          .join(' — ')}
                  </p>
                </div>
              </div>

              <div className="translations-detail-actions">
                <button
                  type="button"
                  className="translations-primary-button"
                  onClick={() => openEditModal(selectedTranslation)}
                >
                  {selectedTranslation.id === null ? 'Add Translation' : 'Edit Translation'}
                </button>
              </div>
            </>
          ) : (
            <p style={{ color: '#64748b', fontSize: '13px' }}>
              Select a row in the table above to review translation details.
            </p>
          )}
        </div>

        {/* Quick Stats Column */}
        <aside className="translations-quick-stats">
          <h4 className="translations-quick-stats-heading">Quick Stats</h4>
          <p className="translations-stat-label" data-testid="stats-scope">
            {stats.scope === 'current-page'
              ? `Current page only (${translations.length} of ${totalElements} results)`
              : 'All loaded results'}
          </p>

          <div className="translations-stat-box">
            <div>
              <div className="translations-stat-number">{stats.totalArtifacts}</div>
              <div className="translations-stat-label">Total Content</div>
            </div>
            <div className="translations-stat-icon">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M3 9h18L12 4 3 9Z" />
                <path d="M5 20h14M7 10v8m5-8v8m5-8v8M4 22h16" />
              </svg>
            </div>
          </div>

          <div className="translations-stat-box">
            <div>
              <div className="translations-stat-number">{stats.translated}</div>
              <div className="translations-stat-label">Translated</div>
            </div>
            <div className="translations-stat-icon" style={{ color: '#16a34a' }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M20 6 9 17l-5-5" />
              </svg>
            </div>
          </div>

          <div className="translations-stat-box">
            <div>
              <div className="translations-stat-number">{stats.missing}</div>
              <div className="translations-stat-label">Missing</div>
            </div>
            <div className="translations-stat-icon" style={{ color: '#64748b' }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10" />
                <line x1="8" y1="12" x2="16" y2="12" />
              </svg>
            </div>
          </div>
        </aside>
      </div>

      {/* Add / Edit Translation Modal */}
      {showModal && (
        <div
          className="translations-modal-backdrop"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closeModal()
          }}
        >
          <div
            className="translations-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="translations-form-title"
          >
            <div className="translations-modal-header">
              <div>
                <h2 id="translations-form-title">
                  {editingExisting ? 'Edit Translation' : 'Add Translation'}
                </h2>
                <p>Translate an artifact's name and description into another language.</p>
              </div>
              <button
                type="button"
                className="translations-modal-close"
                onClick={closeModal}
                disabled={saving}
                aria-label="Close modal"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleFormSubmit}>
              <div className="translations-modal-body">
                <div className="translations-form-row">
                  <label className="translations-field">
                    <span>Select Artifact <b>*</b></span>
                    <select
                      value={formData.artifactId}
                      disabled={targetLocked}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, artifactId: e.target.value }))
                      }
                    >
                      {artifacts.length === 0 && formData.artifactId === '' && (
                        <option value="">No artifacts available</option>
                      )}
                      {artifacts.map((a) => (
                        <option key={a.artifactId} value={a.artifactId}>
                          {a.name} (ID: {a.artifactId})
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="translations-field">
                    <span>Target Language <b>*</b></span>
                    <select
                      value={formData.language}
                      disabled={targetLocked}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          language: e.target.value,
                        }))
                      }
                    >
                      {SUPPORTED_LANGUAGES.map((language) => (
                        <option key={language.code} value={language.code}>
                          {language.label} ({language.code})
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <label className="translations-field">
                  <span>Translated Name <b>*</b></span>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, name: e.target.value }))
                    }
                    placeholder="Enter translated name"
                    maxLength={255}
                    required
                  />
                </label>

                <label className="translations-field">
                  <span>Translated Description</span>
                  <textarea
                    rows={4}
                    value={formData.description}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        description: e.target.value,
                      }))
                    }
                    placeholder="Enter translated narrative, historical context, or description..."
                  />
                </label>

                {formError && (
                  <p className="beacon-alert beacon-alert--error" role="alert" style={{ margin: 0 }}>
                    {formError}
                  </p>
                )}
              </div>

              <div className="translations-modal-footer">
                <button
                  type="button"
                  className="translations-secondary-button"
                  onClick={closeModal}
                  disabled={saving}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="translations-primary-button"
                  disabled={saving}
                >
                  {saving
                    ? 'Saving...'
                    : editingExisting
                    ? 'Save Changes'
                    : 'Create Translation'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  )
}
