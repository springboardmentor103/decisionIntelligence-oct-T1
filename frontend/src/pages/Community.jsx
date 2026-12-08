
import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  MessageCircle,
  Pencil,
  ThumbsUp,
  Trash2,
  TriangleAlert,
  RefreshCw,
} from 'lucide-react'

import PageHeading from '../components/PageHeading'
import { useDecisions } from '../context/DecisionContext'
import { useFeatures } from '../context/FeatureContext'
import { useToast } from '../context/ToastContext'
import ConfirmDialog from '../components/ConfirmDialog'

const demoDecisionChoices = [
  { id: 'decision-1', title: 'Final-Year Project Tech Stack', category: 'Technology' },
  { id: 'decision-2', title: 'Where Should We Hold the Annual Tech Fest?', category: 'Campus' },
  { id: 'decision-5', title: 'Group Trip Destination for December', category: 'Travel' },
]

const formatDate = (value) => {
  if (!value) return ''

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''

  return date.toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  })
}

export default function Community() {
  const { decisions } = useDecisions()
  const { showToast } = useToast()

const [showDeleteDialog, setShowDeleteDialog] = useState(false)
const [deleteTarget, setDeleteTarget] = useState(null)

  const {
  discussions,
  userId,
  discussionsLoading,
  discussionError,
  loadDiscussions,
  createDiscussion,
  editDiscussion,
  deleteDiscussion,
  toggleDiscussionLike,
  addComment,
  editComment,
  deleteComment,
  submitReport,
} = useFeatures()

  const [searchParams] = useSearchParams()
 useEffect(() => {
  const discussionId = searchParams.get('discussionId')
  setDiscussionFilter(discussionId || 'all')
}, [searchParams])
 const choices = decisions.filter(
  (decision) => decision.status !== 'Draft' && decision.status !== 'DRAFT'
)
  

  const [discussionFilter, setDiscussionFilter] = useState(
  searchParams.get('discussionId') || 'all',
)
  const [query, setQuery] = useState('')
  const [composerOpen, setComposerOpen] = useState(false)
  const [draft, setDraft] = useState({
  decisionId: '',
  title: '',
  body: '',
})

  const [commentDrafts, setCommentDrafts] = useState({})
  const [replyDrafts, setReplyDrafts] = useState({})
  const [replyingTo, setReplyingTo] = useState('')
  const [editingCommentId, setEditingCommentId] = useState('')
const [editCommentDraft, setEditCommentDraft] = useState('')
  const [editingId, setEditingId] = useState('')
  const [editDraft, setEditDraft] = useState({ title: '', body: '' })
  const [reportingId, setReportingId] = useState('')
  const [reportDraft, setReportDraft] = useState({
    reason: 'Spam',
    details: '',
  })

  const [error, setError] = useState('')
  const [busyAction, setBusyAction] = useState('')

 const selectedDecisionId = draft.decisionId
    console.log('Notification decisionId:', searchParams.get('decisionId'))
console.log(
  'Loaded discussion decisionIds:',
  discussions.map((discussion) => ({
    title: discussion.title,
    decisionId: discussion.decisionId,
  })),
)

  const filtered = useMemo(() => discussions.filter((discussion) => {
    const matchesDiscussion =
  discussionFilter === 'all' ||
  String(discussion.id) === String(discussionFilter)


    const matchesQuery = `
      ${discussion.title}
      ${discussion.body}
      ${discussion.author}
      ${discussion.decisionTitle}
    `.toLowerCase().includes(query.trim().toLowerCase())

    return matchesDiscussion && matchesQuery
  }), [discussionFilter, discussions, query])

  const handleCreate = async (event) => {
    event.preventDefault()

    const decision = choices.find(
      (item) => String(item.id) === String(selectedDecisionId),
    )

    if (!decision || !draft.title.trim() || !draft.body.trim()) {
      setError('Please select a decision and enter a title and post.')
      return
    }

    // Backend discussions require a real numeric decision ID.
    if (!decisions.length || !Number.isFinite(Number(decision.id))) {
      setError('Please create or select a real decision before publishing a discussion.')
      return
    }

    setBusyAction('create')
    setError('')

    try {
      await createDiscussion({
        decisionId: decision.id,
        decisionTitle: decision.title,
        category: decision.category || 'General',
        title: draft.title.trim(),
        body: draft.body.trim(),
      })

      setDraft((current) => ({
        ...current,
        title: '',
        body: '',
      }))

      setComposerOpen(false)
      showToast('Discussion created successfully!', 'success')
    } catch (createError) {
      setError(
        createError.response?.data?.message ||
        createError.message ||
        'Unable to publish discussion.',
      )
    } finally {
      setBusyAction('')
    }
  }

  const handleComment = async (event, discussionId) => {
    event.preventDefault()

    const body = commentDrafts[discussionId]?.trim()
    if (!body) return

    setBusyAction(`comment-${discussionId}`)
    setError('')

    try {
      await addComment(discussionId, body)
      showToast('Comment added successfully!', 'success')

      setCommentDrafts((current) => ({
        ...current,
        [discussionId]: '',
      }))
    } catch (commentError) {
      setError(
        commentError.response?.data?.message ||
        commentError.message ||
        'Unable to add comment.',
      )
    } finally {
      setBusyAction('')
    }
  }

  const handleReply = async (event, discussionId, commentId) => {
    event.preventDefault()

    const body = replyDrafts[commentId]?.trim()
    if (!body) return

    setBusyAction(`reply-${commentId}`)
    setError('')

    try {
      await addComment(discussionId, body, commentId)
      showToast('Reply sent successfully!', 'success')

      setReplyDrafts((current) => ({
        ...current,
        [commentId]: '',
      }))

      setReplyingTo('')
    } catch (replyError) {
      setError(
        replyError.response?.data?.message ||
        replyError.message ||
        'Unable to send reply.',
      )
    } finally {
      setBusyAction('')
    }
  }
  const handleSaveComment = async (event, commentId) => {
  event.preventDefault()

  if (!editCommentDraft.trim()) {
    setError('Comment cannot be empty.')
    return
  }

  setBusyAction(`edit-comment-${commentId}`)
  setError('')

  try {
    await editComment(commentId, editCommentDraft.trim())
    showToast('Comment updated successfully!', 'success')
    setEditingCommentId('')
    setEditCommentDraft('')
  } catch (editError) {
    setError(
      editError.response?.data?.message ||
      editError.message ||
      'Unable to edit comment.',
    )
  } finally {
    setBusyAction('')
  }
}

const handleDeleteComment = (commentId) => {
  setDeleteTarget({ type: 'comment', id: commentId })
  setShowDeleteDialog(true)
}


  const startEditing = (discussion) => {
    setEditingId(discussion.id)
    setEditDraft({
      title: discussion.title,
      body: discussion.body,
    })
    setError('')
  }

  const saveEdit = async (event, discussionId) => {
    event.preventDefault()

    if (!editDraft.title.trim() || !editDraft.body.trim()) {
      setError('A discussion title and post are required.')
      return
    }

    setBusyAction(`edit-${discussionId}`)
    setError('')

    try {
      await editDiscussion(discussionId, {
        title: editDraft.title.trim(),
        body: editDraft.body.trim(),
      })

      setEditingId('')
      showToast('Discussion updated successfully!', 'success')
    } catch (editError) {
      setError(
        editError.response?.data?.message ||
        editError.message ||
        'Unable to update discussion.',
      )
    } finally {
      setBusyAction('')
    }
  }

  const handleDelete = (discussionId) => {
  setDeleteTarget({ type: 'discussion', id: discussionId })
  setShowDeleteDialog(true)
}
const confirmDelete = async () => {
  if (!deleteTarget) return

  const { type, id } = deleteTarget
  const actionKey =
    type === 'comment' ? `delete-comment-${id}` : `delete-${id}`

  setBusyAction(actionKey)
  setError('')

  try {
    if (type === 'comment') {
      await deleteComment(id)
      showToast('Comment deleted successfully!', 'success')
    } else {
      await deleteDiscussion(id)
      showToast('Discussion deleted successfully!', 'success')
    }
  } catch (deleteError) {
    const message =
      deleteError.response?.data?.message ||
      deleteError.message ||
      `Unable to delete ${type}.`

    showToast(message, 'error')
  } finally {
    setBusyAction('')
    setShowDeleteDialog(false)
    setDeleteTarget(null)
  }
}
  const handleLike = async (discussionId) => {
    setBusyAction(`like-${discussionId}`)
    setError('')

    try {
      await toggleDiscussionLike(discussionId)
    } catch (likeError) {
      setError(
        likeError.response?.data?.message ||
        likeError.message ||
        'Unable to update like.',
      )
    } finally {
      setBusyAction('')
    }
  }

  const handleReport = async (event, discussion) => {
  event.preventDefault()

  setBusyAction(`report-${discussion.id}`)
  setError('')

  try {
    await submitReport(
      discussion,
      reportDraft.reason,
      reportDraft.details.trim(),
    )
    showToast('Report submitted successfully!', 'success')

    setReportingId('')
    setReportDraft({
      reason: 'Spam',
      details: '',
    })
  } catch (reportError) {
    setError(
      reportError.response?.data?.message ||
      reportError.message ||
      'Unable to submit report.',
    )
  } finally {
    setBusyAction('')
  }
}

 

  // 👇 PASTE THE NEW FUNCTION HERE
  const handleReportComment = async (event, comment) => {
    event.preventDefault()

    setBusyAction(`report-comment-${comment.id}`)
    setError('')

    try {
      await submitReport(
        {
          id: comment.id,
          contentType: 'COMMENT',
        },
        reportDraft.reason,
        reportDraft.details.trim(),
      )
      showToast('Report submitted successfully!', 'success')

      setReportingId('')
      setReportDraft({
        reason: 'Spam',
        details: '',
      })
    } catch (reportError) {
      setError(
        reportError.response?.data?.message ||
        reportError.message ||
        'Unable to report comment.',
      )
    } finally {
      setBusyAction('')
    }
  }



  return (
    <div className="page-block feature-page discussion-page">
      <PageHeading
        title="Discussions"
        description="Discuss decisions, share comments, and follow up on replies."
        actions={
          <button
            type="button"
            className="button button--primary"
            onClick={() => setComposerOpen((open) => !open)}
          >
            Create discussion
          </button>
        }
      />

      <p className="feature-demo-note">
        Discussions are connected to your account and saved on the server.
      </p>

      {error || discussionError ? (
        <p className="form-alert" role="alert">
          {error || discussionError}
        </p>
      ) : null}

      <div className="feature-toolbar">
        <input
          className="form-input"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search discussions"
          aria-label="Search discussions"
        />

        <select
  className="form-input"
  value={discussionFilter}
  onChange={(event) => setDiscussionFilter(event.target.value)}
  aria-label="Filter by discussion"
>
          <option value="all">All decisions</option>
          {choices.map((decision) => (
            <option value={decision.id} key={decision.id}>
              {decision.title}
            </option>
          ))}
        </select>

        <button
  type="button"
  className="button button--outline button--small discussion-refresh-button"
  onClick={loadDiscussions}
  disabled={discussionsLoading}
>
  <RefreshCw
    size={14}
    className={discussionsLoading ? 'is-spinning' : ''}
  />
  {' '}
  {discussionsLoading ? 'Refreshing...' : 'Refresh Discussions'}
</button>
      </div>

      {composerOpen ? (
        <form className="panel-card feature-form" onSubmit={handleCreate}>
          <h2>Start a decision discussion</h2>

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
            >
              <option value="" disabled>
  Select decision
</option>
              {choices.map((decision) => (
                <option value={decision.id} key={decision.id}>
                  {decision.title}
                </option>
              ))}
            </select>
          </label>

          <label className="form-control">
            Title
            <input
              className="form-input"
              value={draft.title}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  title: event.target.value,
                }))
              }
              maxLength="200"
              required
            />
          </label>

          <label className="form-control">
            Post
            <textarea
              className="form-input"
              rows="4"
              value={draft.body}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  body: event.target.value,
                }))
              }
              maxLength="5000"
              required
            />
          </label>

          <button
            type="submit"
            className="button button--primary"
            disabled={busyAction === 'create'}
          >
            {busyAction === 'create' ? 'Publishing...' : 'Publish discussion'}
          </button>
        </form>
      ) : null}

      {discussionsLoading && discussions.length === 0 ? (
        <div className="panel-card empty-state">
          <p>Loading discussions...</p>
        </div>
      ) : null}

      <div className="feature-list">
        {filtered.map((discussion) => {
          const comments = discussion.comments || []

          const topLevelComments = comments.filter(
            (comment) => !comment.parentId,
          )

          const decisionExists = decisions.some(
            (item) => String(item.id) === String(discussion.decisionId),
          )

          return (
            <article
              id={discussion.id}
              className="panel-card feature-card discussion-card"
              key={discussion.id}
            >
              <div className="feature-card-meta">
                <div className="feature-avatar">
                  {discussion.initials || 'U'}
                </div>

                <div>
                  <strong>{discussion.author}</strong>
                  <small>
                    {formatDate(discussion.createdAt)}
                    {discussion.updatedAt ? ' · edited' : ''}
                  </small>
                </div>

                <span className="feature-status">
                  {discussion.category}
                </span>
              </div>

              {editingId === discussion.id ? (
                <form
                  className="feature-form feature-edit-form"
                  onSubmit={(event) => saveEdit(event, discussion.id)}
                >
                  <label className="form-control">
                    Title
                    <input
                      className="form-input"
                      value={editDraft.title}
                      onChange={(event) =>
                        setEditDraft((current) => ({
                          ...current,
                          title: event.target.value,
                        }))
                      }
                      required
                      maxLength="200"
                    />
                  </label>

                  <label className="form-control">
                    Post
                    <textarea
                      className="form-input"
                      rows="3"
                      value={editDraft.body}
                      onChange={(event) =>
                        setEditDraft((current) => ({
                          ...current,
                          body: event.target.value,
                        }))
                      }
                      required
                      maxLength="5000"
                    />
                  </label>

                  <div className="feature-actions">
                    <button
                      className="button button--primary button--small"
                      type="submit"
                      disabled={busyAction === `edit-${discussion.id}`}
                    >
                      {busyAction === `edit-${discussion.id}`
                        ? 'Saving...'
                        : 'Save changes'}
                    </button>

                    <button
                      className="button button--outline button--small"
                      type="button"
                      onClick={() => setEditingId('')}
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              ) : (
                <>
                  <h2>{discussion.title}</h2>
                  <p className="feature-copy">{discussion.body}</p>
                </>
              )}

              {decisionExists ? (
                <Link
                  className="feature-related-link"
                  to={`/decision/${discussion.decisionId}`}
                >
                  Decision: {discussion.decisionTitle}
                </Link>
              ) : (
                <span className="feature-related-link">
                  Decision: {discussion.decisionTitle}
                </span>
              )}

              <div className="feature-actions">
                <button
                  className={`feature-text-button ${discussion.likedByMe ? 'is-selected' : ''}`}
                  type="button"
                  onClick={() => handleLike(discussion.id)}
                  aria-pressed={discussion.likedByMe}
                  disabled={busyAction === `like-${discussion.id}`}
                >
                  <ThumbsUp size={15} /> {discussion.likes} Like
                </button>

                <span className="feature-count">
                  <MessageCircle size={15} />{' '}
{comments.filter((comment) => !comment.isDeleted).length} comments
                </span>

                {String(discussion.authorId) === String(userId) ? (
                  <>
                    <button
                      className="feature-text-button"
                      type="button"
                      onClick={() => startEditing(discussion)}
                      aria-label="Edit discussion"
                    >
                      <Pencil size={14} /> Edit
                    </button>

                    <button
                      className="feature-text-button feature-danger"
                      type="button"
                      onClick={() => handleDelete(discussion.id)}
                      aria-label="Delete discussion"
                      disabled={busyAction === `delete-${discussion.id}`}
                    >
                      <Trash2 size={14} />
                      {busyAction === `delete-${discussion.id}`
                        ? 'Deleting...'
                        : 'Delete'}
                    </button>
                  </>
                ) : (
                  <button
                    className="feature-text-button feature-danger"
                    type="button"
                    onClick={() =>
                      setReportingId((current) =>
                        current === discussion.id ? '' : discussion.id,
                      )
                    }
                  >
                    <TriangleAlert size={14} /> Report
                  </button>
                )}
              </div>

              {reportingId === discussion.id ? (
                <form
                  className="feature-inline-form"
                  onSubmit={(event) => handleReport(event, discussion)}
                >
                  <label className="form-control">
                    Reason
                    <select
                      className="form-input"
                      value={reportDraft.reason}
                      onChange={(event) =>
                        setReportDraft((current) => ({
                          ...current,
                          reason: event.target.value,
                        }))
                      }
                    >
                      {['Spam', 'Harassment', 'Misinformation', 'Other'].map(
                        (reason) => (
                          <option key={reason}>{reason}</option>
                        ),
                      )}
                    </select>
                  </label>

                  <label className="form-control">
                    Details
                    <input
                      className="form-input"
                      value={reportDraft.details}
                      onChange={(event) =>
                        setReportDraft((current) => ({
                          ...current,
                          details: event.target.value,
                        }))
                      }
                      placeholder="Optional context"
                    />
                  </label>

                  <button
  className="button button--outline button--small"
  type="submit"
  disabled={busyAction === `report-${discussion.id}`}
>
  {busyAction === `report-${discussion.id}`
    ? 'Submitting...'
    : 'Submit report'}
</button>
                </form>
              ) : null}

              
<div className="feature-comments">
  {topLevelComments.map((comment) => {
    const replies = comments.filter(
      (item) => String(item.parentId) === String(comment.id),
    )

    return (
      <div className="feature-comment-thread" key={comment.id}>
        <div className="feature-comment">
          <strong>{comment.author}</strong>

          {editingCommentId === comment.id ? (
            <form
              className="feature-inline-form"
              onSubmit={(event) => handleSaveComment(event, comment.id)}
            >
              <input
                className="form-input"
                value={editCommentDraft}
                onChange={(event) => setEditCommentDraft(event.target.value)}
                required
              />

              <button
                className="button button--outline button--small"
                type="submit"
                disabled={busyAction === `edit-comment-${comment.id}`}
              >
                Save
              </button>

              <button
                className="button button--outline button--small"
                type="button"
                onClick={() => setEditingCommentId('')}
              >
                Cancel
              </button>
            </form>
          ) : (
            <p>
  {comment.isDeleted
    ? comment.body || '[This comment has been removed by moderator]'
    : comment.body}
</p>
          )}

          <small>{formatDate(comment.createdAt)}</small>
          {!comment.isDeleted &&
  String(comment.authorId) !== String(userId) && (
    <button
      className="feature-text-button feature-danger"
      type="button"
      onClick={() =>
        setReportingId((current) =>
          current === `comment-${comment.id}`
            ? ''
            : `comment-${comment.id}`,
        )
      }
    >
      <TriangleAlert size={14} /> Report
    </button>
  )}
  {reportingId === `comment-${comment.id}` ? (
  <form
    className="feature-inline-form"
    onSubmit={(event) => handleReportComment(event, comment)}
  >
    <label className="form-control">
      Reason
      <select
        className="form-input"
        value={reportDraft.reason}
        onChange={(event) =>
          setReportDraft((current) => ({
            ...current,
            reason: event.target.value,
          }))
        }
      >
        {['Spam', 'Harassment', 'Misinformation', 'Other'].map(
          (reason) => (
            <option key={reason}>{reason}</option>
          ),
        )}
      </select>
    </label>

    <label className="form-control">
      Details
      <input
        className="form-input"
        value={reportDraft.details}
        onChange={(event) =>
          setReportDraft((current) => ({
            ...current,
            details: event.target.value,
          }))
        }
        placeholder="Optional context"
      />
    </label>

    <button
      className="button button--outline button--small"
      type="submit"
      disabled={busyAction === `report-comment-${comment.id}`}
    >
      {busyAction === `report-comment-${comment.id}`
        ? 'Submitting...'
        : 'Submit report'}
    </button>
  </form>
) : null}

          {!comment.isDeleted &&
            String(comment.authorId) === String(userId) &&
            editingCommentId !== comment.id && (
              <div className="feature-actions">
                <button
                  className="feature-text-button"
                  type="button"
                  onClick={() => {
                    setEditingCommentId(comment.id)
                    setEditCommentDraft(comment.body)
                  }}
                >
                  <Pencil size={14} /> Edit
                </button>

                <button
                  className="feature-text-button feature-danger"
                  type="button"
                  onClick={() => handleDeleteComment(comment.id)}
                  disabled={busyAction === `delete-comment-${comment.id}`}
                >
                  <Trash2 size={14} /> Delete
                </button>
              </div>
            )}
        </div>

        {replies.map((reply) => (
          <div
            className="feature-comment feature-comment-reply"
            key={reply.id}
          >
            <strong>{reply.author}</strong>

            {editingCommentId === reply.id ? (
              <form
                className="feature-inline-form"
                onSubmit={(event) => handleSaveComment(event, reply.id)}
              >
                <input
                  className="form-input"
                  value={editCommentDraft}
                  onChange={(event) => setEditCommentDraft(event.target.value)}
                  required
                />

                <button
                  className="button button--outline button--small"
                  type="submit"
                  disabled={busyAction === `edit-comment-${reply.id}`}
                >
                  Save
                </button>

                <button
                  className="button button--outline button--small"
                  type="button"
                  onClick={() => setEditingCommentId('')}
                >
                  Cancel
                </button>
              </form>
            ) : (
              <p>
  {reply.isDeleted
    ? reply.body || '[This comment has been removed by moderator]'
    : reply.body}
</p>
            )}

            <small>{formatDate(reply.createdAt)}</small>
            {!reply.isDeleted &&
  String(reply.authorId) !== String(userId) && (
    <button
      className="feature-text-button feature-danger"
      type="button"
      onClick={() =>
        setReportingId((current) =>
          current === `comment-${reply.id}`
            ? ''
            : `comment-${reply.id}`,
        )
      }
    >
      <TriangleAlert size={14} /> Report
    </button>
  )}
  {reportingId === `comment-${reply.id}` ? (
  <form
    className="feature-inline-form"
    onSubmit={(event) => handleReportComment(event, reply)}
  >
    <label className="form-control">
      Reason
      <select
        className="form-input"
        value={reportDraft.reason}
        onChange={(event) =>
          setReportDraft((current) => ({
            ...current,
            reason: event.target.value,
          }))
        }
      >
        {['Spam', 'Harassment', 'Misinformation', 'Other'].map(
          (reason) => (
            <option key={reason}>{reason}</option>
          ),
        )}
      </select>
    </label>

    <label className="form-control">
      Details
      <input
        className="form-input"
        value={reportDraft.details}
        onChange={(event) =>
          setReportDraft((current) => ({
            ...current,
            details: event.target.value,
          }))
        }
        placeholder="Optional context"
      />
    </label>

    <button
      className="button button--outline button--small"
      type="submit"
      disabled={busyAction === `report-comment-${reply.id}`}
    >
      {busyAction === `report-comment-${reply.id}`
        ? 'Submitting...'
        : 'Submit report'}
    </button>
  </form>
) : null}

            {!reply.isDeleted &&
              String(reply.authorId) === String(userId) &&
              editingCommentId !== reply.id && (
                <div className="feature-actions">
                  <button
                    className="feature-text-button"
                    type="button"
                    onClick={() => {
                      setEditingCommentId(reply.id)
                      setEditCommentDraft(reply.body)
                    }}
                  >
                    <Pencil size={14} /> Edit
                  </button>

                  <button
                    className="feature-text-button feature-danger"
                    type="button"
                    onClick={() => handleDeleteComment(reply.id)}
                    disabled={busyAction === `delete-comment-${reply.id}`}
                  >
                    <Trash2 size={14} /> Delete
                  </button>
                </div>
              )}
          </div>
        ))}

        {!comment.isDeleted && (
  
    <button
  className="feature-text-button"
  type="button"
  onClick={() => setReplyingTo(comment.id)}
>
  Reply
</button>
)}

        {replyingTo === comment.id ? (
          <form
            className="feature-inline-form"
            onSubmit={(event) =>
              handleReply(event, discussion.id, comment.id)
            }
          >
            <input
              className="form-input"
              value={replyDrafts[comment.id] || ''}
              onChange={(event) =>
                setReplyDrafts((current) => ({
                  ...current,
                  [comment.id]: event.target.value,
                }))
              }
              placeholder={`Reply to ${comment.author}`}
              required
            />

            <button
              className="button button--outline button--small"
              type="submit"
              disabled={busyAction === `reply-${comment.id}`}
            >
              {busyAction === `reply-${comment.id}`
                ? 'Sending...'
                : 'Send reply'}
            </button>
          </form>
        ) : null}
      </div>
    )
  })}

  <form
    className="feature-inline-form"
    onSubmit={(event) => handleComment(event, discussion.id)}
  >
    <input
      className="form-input"
      value={commentDrafts[discussion.id] || ''}
      onChange={(event) =>
        setCommentDrafts((current) => ({
          ...current,
          [discussion.id]: event.target.value,
        }))
      }
      placeholder="Add a comment"
      required
    />

    <button
      className="button button--primary button--small"
      type="submit"
      disabled={busyAction === `comment-${discussion.id}`}
    >
      {busyAction === `comment-${discussion.id}`
        ? 'Sending...'
        : 'Comment'}
    </button>
  </form>
</div>


                      
                      

                         
                   

                
            </article>
          )
        })}

        {!discussionsLoading && filtered.length === 0 ? (
          <div className="panel-card empty-state">
            <p>No discussions found for this filter.</p>
          </div>
        ) : null}
      </div>
    <ConfirmDialog
  open={showDeleteDialog}
  title={
    deleteTarget?.type === 'comment'
      ? 'Delete Comment'
      : 'Delete Discussion'
  }
  message={
    deleteTarget?.type === 'comment'
      ? 'Are you sure you want to delete this comment?'
      : 'Delete this discussion and its comments?'
  }
  confirmText="Delete"
  cancelText="Cancel"
  onConfirm={confirmDelete}
  onCancel={() => {
    setShowDeleteDialog(false)
    setDeleteTarget(null)
  }}
/>    </div>
  )
}