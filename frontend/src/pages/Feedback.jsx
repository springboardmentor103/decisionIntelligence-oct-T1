
import { useEffect, useMemo, useState } from 'react'
import { Pencil, Trash2 } from 'lucide-react'
import PageHeading from '../components/PageHeading'
import { useDecisions } from '../context/DecisionContext'
import { useFeatures } from '../context/FeatureContext'
import { useToast } from '../context/ToastContext'
import ConfirmDialog from '../components/ConfirmDialog'

const feedbackTypes = [
  { value: 'SUGGESTION', label: 'Suggestion' },
  { value: 'ADVICE', label: 'Advice' },
  { value: 'RECOMMENDATION', label: 'Recommendation' },
  { value: 'GENERAL_FEEDBACK', label: 'General feedback' },
]

const dateLabel = (value) => {
  if (!value) return 'Unknown date'

  const date = new Date(value)

  return Number.isNaN(date.getTime())
    ? 'Unknown date'
    : date.toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      })
}

export default function Feedback() {
  const { decisions } = useDecisions()
  const { showToast } = useToast()

const [showDeleteDialog, setShowDeleteDialog] = useState(false)
const [selectedFeedback, setSelectedFeedback] = useState(null)

  const {
    feedback,
    userId,
    createFeedback,
    editFeedback,
     deleteFeedback,
    loadFeedback,
    feedbackLoading,
    feedbackError,
  } = useFeatures()
  
  const choices = useMemo(
    () => decisions.filter((item) => item.id != null),
    [decisions],
  )

  const [draft, setDraft] = useState({
    decisionId: '',
    feedbackType: 'GENERAL_FEEDBACK',
    message: '',
  })

  const [editingId, setEditingId] = useState('')
  const [error, setError] = useState('')
  const [savedNotice, setSavedNotice] = useState('')
  const [submitting, setSubmitting] = useState(false)
  

  useEffect(() => {
    if (choices.length) {
      loadFeedback(choices.map((decision) => ({
        id: decision.id,
        title: decision.title,
      })))
    }
  }, [choices, loadFeedback])
 
console.log('Current user ID:', userId)

  const ownFeedback = useMemo(
    () => feedback.filter(
      (item) => String(item.authorId) === String(userId),
    ),
    [feedback, userId],
  )
  const receivedFeedback = useMemo(
  () => feedback.filter(
    (item) => String(item.authorId) !== String(userId),
  ),
  [feedback, userId],
)
console.log('All feedback records:', feedback)
console.log('Received feedback:', receivedFeedback)

  const selectedDecisionId = choices.some(
  (item) => String(item.id) === String(draft.decisionId),
)
  ? draft.decisionId
  : ''

  const resetForm = () => {
    setDraft({
      decisionId: choices[0]?.id || '',
      feedbackType: 'GENERAL_FEEDBACK',
      message: '',
    })
    setEditingId('')
    setError('')
  }

  const submit = async (event) => {
    event.preventDefault()
    setError('')
    setSavedNotice('')

    const decision = choices.find(
      (item) => String(item.id) === String(selectedDecisionId),
    )

    if (!decision || !draft.message.trim()) {
      setError('Choose a decision and enter your feedback message.')
      return
    }

    setSubmitting(true)

    try {
      const payload = {
        decisionId: decision.id,
        decisionTitle: decision.title,
        feedbackType: draft.feedbackType,
        message: draft.message.trim(),
        optionId: null,
      }

      if (editingId) {
        await editFeedback(editingId, payload)
        showToast('Feedback updated successfully!', 'success')
      } else {
  await createFeedback(payload)
  showToast('Feedback created successfully!', 'success')
}

           resetForm()
    } catch (submitError) {
      showToast(
        submitError.response?.data?.message ||
        submitError.message ||
        'Unable to save feedback.',
        'error',
      )
    } finally {
      setSubmitting(false)
    }
  }
 const handleDelete = (item) => {
  setSelectedFeedback(item)
  setShowDeleteDialog(true)
}
const confirmDelete = async () => {
  if (!selectedFeedback) return

  setError('')
  setSavedNotice('')

  try {
    await deleteFeedback(selectedFeedback.id)
    showToast('Feedback deleted successfully!', 'success')
  } catch (deleteError) {
    showToast(
      deleteError.response?.data?.message ||
      deleteError.message ||
      'Unable to delete feedback.',
      'error',
    )
  } finally {
    setShowDeleteDialog(false)
    setSelectedFeedback(null)
  }
}
  const startEditing = (item) => {
    setEditingId(item.id)

    setDraft({
      decisionId: item.decisionId,
      feedbackType: item.feedbackType,
      message: item.message || '',
    })

    setSavedNotice('')
    setError('')
  }

  return (
    <div className="page-block feature-page">
      <PageHeading
        title="Feedback"
        description="Share suggestions, advice, recommendations and general feedback."
      />

      <p className="feature-demo-note">
        Your feedback is connected to your account and saved on the server.
      </p>

      <section className="feature-summary-grid">
        <article className="panel-card feature-summary">
          <span>Your submissions</span>
          <strong>{ownFeedback.length}</strong>
        </article>

        <article className="panel-card feature-summary">
          <span>Feedback categories</span>
          <strong>{feedbackTypes.length}</strong>
        </article>
      </section>

      <form className="panel-card feature-form" onSubmit={submit}>
        <h2>{editingId ? 'Edit feedback' : 'Share feedback'}</h2>

        <label className="form-control">
          Related decision
          <select
            className="form-input"
            value={selectedDecisionId}
            onChange={(event) =>
              setDraft((current) => ({
                ...current,
                decisionId: event.target.value,
              }))
            }
            required
            disabled={Boolean(editingId)}
          >
            <option value="">Select a decision</option>
            {choices.map((decision) => (
              <option value={decision.id} key={decision.id}>
                {decision.title}
              </option>
            ))}
          </select>
        </label>

        <label className="form-control">
          Feedback category
          <select
            className="form-input"
            value={draft.feedbackType}
            onChange={(event) =>
              setDraft((current) => ({
                ...current,
                feedbackType: event.target.value,
              }))
            }
            required
          >
            {feedbackTypes.map((type) => (
              <option value={type.value} key={type.value}>
                {type.label}
              </option>
            ))}
          </select>
        </label>

        <label className="form-control">
          Your feedback
          <textarea
            className="form-input"
            rows="4"
            maxLength="5000"
            value={draft.message}
            onChange={(event) =>
              setDraft((current) => ({
                ...current,
                message: event.target.value,
              }))
            }
            placeholder="Share your suggestion, advice or feedback..."
            required
          />
        </label>

        {error ? (
          <p className="form-alert" role="alert">{error}</p>
        ) : null}

        {savedNotice ? (
          <p className="form-success" role="status">{savedNotice}</p>
        ) : null}

        <div className="feature-actions">
          <button
            type="submit"
            className="button button--primary"
            disabled={submitting || !choices.length}
          >
            {submitting
              ? 'Saving...'
              : editingId
                ? 'Save changes'
                : 'Submit feedback'}
          </button>

          {editingId ? (
            <button
              type="button"
              className="button button--outline"
              onClick={resetForm}
              disabled={submitting}
            >
              Cancel
            </button>
          ) : null}
        </div>
      </form>

      <section className="feature-section">
        <div className="panel-heading">
          <div>
            <h2>Feedback history</h2>
            <p>Your submitted feedback</p>
          </div>
        </div>
        <section className="feature-section">
  <div className="panel-heading">
    <div>
      <h2>Received feedback</h2>
      <p>Feedback others submitted on your decisions</p>
    </div>
  </div>

  <div className="feature-list">
    {receivedFeedback.map((item) => (
      <article className="panel-card feature-card" key={item.id}>
        <div className="feature-card-meta">
          <div>
            <strong>{item.decisionTitle}</strong>
            <small>
              From {item.author} · {dateLabel(item.submittedAt)}
            </small>
          </div>

          <span className="feature-rating-value">
            {feedbackTypes.find(
              (type) => type.value === item.feedbackType,
            )?.label || item.feedbackType}
          </span>
        </div>

        <p className="feature-copy">{item.message}</p>
      </article>
    ))}

    {!receivedFeedback.length ? (
      <div className="panel-card empty-state">
        <p>No feedback received yet.</p>
      </div>
    ) : null}
  </div>
</section>

        <div className="feature-list">
          {feedbackLoading ? (
            <div className="panel-card empty-state">
              <p>Loading feedback...</p>
            </div>
          ) : feedbackError ? (
            <div className="panel-card empty-state">
              <p>{feedbackError}</p>
            </div>
          ) : (
            <>
              {ownFeedback.map((item) => (
                <article className="panel-card feature-card" key={item.id}>
                  <div className="feature-card-meta">
                    <div>
                      <strong>{item.decisionTitle}</strong>
                      <small>
                        Submitted {dateLabel(item.submittedAt)}
                        {item.updatedAt ? ' · edited' : ''}
                      </small>
                    </div>

                    <span className="feature-rating-value">
                      {feedbackTypes.find(
                        (type) => type.value === item.feedbackType,
                      )?.label || item.feedbackType}
                    </span>
                  </div>

                  {item.optionTitle ? (
                    <small>Related option: {item.optionTitle}</small>
                  ) : null}

                  <p className="feature-copy">{item.message}</p>

                  <div className="feature-actions">
  <button
    type="button"
    className="feature-text-button"
    onClick={() => startEditing(item)}
  >
    <Pencil size={14} /> Edit feedback
  </button>

  <button
    type="button"
    className="feature-text-button"
    onClick={() => handleDelete(item)}
  >
    <Trash2 size={14} /> Delete feedback
  </button>
</div>
                </article>
              ))}

              {!ownFeedback.length ? (
                <div className="panel-card empty-state">
                  <p>No feedback submitted yet.</p>
                </div>
              ) : null}
            </>
          )}
        </div>
      </section>
      <ConfirmDialog
  open={showDeleteDialog}
  title="Delete Feedback"
  message="Are you sure you want to delete this feedback?"
  confirmText="Delete"
  cancelText="Cancel"
  onConfirm={confirmDelete}
  onCancel={() => {
    setShowDeleteDialog(false)
    setSelectedFeedback(null)
  }}
/>
    </div>
  )
}
