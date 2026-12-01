/* eslint-disable react-refresh/only-export-components */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'
import { useAuth } from './AuthContext'

import {
  createDiscussionApi,
  getDiscussionsApi,
  getDiscussionCommentsApi,
  getDiscussionRepliesApi,
  updateDiscussionApi,
  deleteDiscussionApi,
  toggleDiscussionLikeApi,
  createDiscussionCommentApi,
  createDiscussionReplyApi,
  updateDiscussionCommentApi,
  deleteDiscussionCommentApi,
} from '../services/discussionService'
import {
  createFeedbackApi,
  getFeedbackApi,
  updateFeedbackApi,
  deleteFeedbackApi,
} from '../services/feedbackService'

import {
  getNotificationsApi,
  getUnreadCountApi,
  markNotificationReadApi,
  markAllNotificationsReadApi,
} from '../services/notificationService'
import {
  submitReport as submitReportApi,
  resolveReport as resolveReportApi,
} from '../services/reportService'
import {
  getCommunityReports,
} from '../services/reportService'

import {
  getMyCommunities,
  getCommunityMembers,
} from '../services/communityService'

// Demo data
const demoDiscussions = [
  {
    id: 'discussion-1',
    decisionId: 'decision-1',
    decisionTitle: 'Final-Year Project Tech Stack',
    title: 'What should we prioritize when choosing our stack?',
    body: 'We have twelve weeks to ship. I am weighing team familiarity against long-term maintainability.',
    category: 'Technology',
    author: 'Priya Nair',
    authorId: 'sample-priya',
    initials: 'PN',
    createdAt: '2026-11-18T10:00:00.000Z',
    likes: 8,
    likedByMe: false,
    comments: [
      {
        id: 'comment-1',
        parentId: null,
        author: 'Rohan Das',
        authorId: 'sample-rohan',
        body: 'Start with the skills your team already has, then check whether the stack can meet the project requirements.',
        createdAt: '2026-11-18T11:00:00.000Z',
      },
      {
        id: 'comment-2',
        parentId: 'comment-1',
        author: 'Meera Iyer',
        authorId: 'sample-meera',
        body: 'Agreed. A small prototype can validate the riskiest part before you commit.',
        createdAt: '2026-11-18T12:00:00.000Z',
      },
    ],
  },
  {
    id: 'discussion-2',
    decisionId: 'decision-2',
    decisionTitle: 'Where Should We Hold the Annual Tech Fest?',
    title: 'How do we compare venue accessibility?',
    body: 'The auditorium is central, while the convention hall has more space. What accessibility needs should we include?',
    category: 'Campus',
    author: 'Karan Shah',
    authorId: 'sample-karan',
    initials: 'KS',
    createdAt: '2026-11-17T09:30:00.000Z',
    likes: 5,
    likedByMe: false,
    comments: [],
  },
]

const demoFeedback = [
  {
    id: 'feedback-1',
    decisionId: 'decision-1',
    decisionTitle: 'Final-Year Project Tech Stack',
    rating: 4,
    message: 'The options and criteria made it easier to compare trade-offs.',
    author: 'You',
    authorId: 'demo-user',
    submittedAt: '2026-11-18T09:00:00.000Z',
  },
]

const demoNotifications = [
  {
    id: 'notification-1',
    text: 'Rohan Das commented on the tech stack discussion.',
    type: 'reply',
    time: '2h ago',
    unread: true,
    href: '/community?decisionId=decision-1#discussion-1',
    createdAt: '2026-11-24T08:00:00.000Z',
  },
  {
    id: 'notification-2',
    text: 'Results are available for the campus venue poll.',
    type: 'results',
    time: 'Yesterday',
    unread: true,
    href: '/polls/poll-campus-event/results',
    createdAt: '2026-11-23T09:00:00.000Z',
  },
  {
    id: 'notification-3',
    text: 'Your feedback on the tech stack decision was saved.',
    type: 'feedback',
    time: '2 days ago',
    unread: false,
    href: '/feedback',
    createdAt: '2026-11-22T09:00:00.000Z',
  },
]

const demoModerationItems = [
  {
    id: 'report-1',
    contentType: 'Discussion',
    title: 'Repeated promotional links',
    content: 'This post contains repeated external promotions unrelated to the decision.',
    reportedBy: 'Community member',
    reason: 'Spam',
    status: 'Pending',
    createdAt: '2026-11-23T09:00:00.000Z',
    history: [],
  },
  {
    id: 'report-2',
    contentType: 'Comment',
    title: 'Unhelpful comment on venue decision',
    content: 'The comment targets another member rather than discussing the options.',
    reportedBy: 'Community member',
    reason: 'Harassment',
    status: 'Pending',
    createdAt: '2026-11-22T12:30:00.000Z',
    history: [],
  },
]

const demoReports = [
  {
    id: 'report-row-1',
    type: 'Decision report',
    title: 'Final-Year Project Tech Stack',
    detail: 'Decision participation summary',
    status: 'Available',
    date: '2026-11-18',
  },
  {
    id: 'report-row-2',
    type: 'Poll results',
    title: 'Which workshop should we host next?',
    detail: 'Poll results and option totals',
    status: 'Available',
    date: '2026-11-20',
  },
  {
    id: 'report-row-3',
    type: 'Community participation',
    title: 'Technology & Product',
    detail: 'Community participation summary',
    status: 'Available',
    date: '2026-11-22',
  },
]

const readArray = (key, initialValue) => {
  try {
    const saved = localStorage.getItem(key)
    if (!saved) return initialValue

    const parsed = JSON.parse(saved)
    return Array.isArray(parsed) ? parsed : initialValue
  } catch {
    return initialValue
  }
}

const makeId = (prefix) =>
  `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`

const getInitials = (name = 'User') =>
  name.split(/\s+/).slice(0, 2).map((part) => part[0] || '').join('').toUpperCase()

const mapComment = (comment) => ({
  id: comment.id,
  parentId: comment.parentCommentId ?? null,
  author: comment.author || 'User',
  authorId: comment.authorId,
  body: comment.body,
  createdAt: comment.createdAt,
  updatedAt: comment.updatedAt,
  isDeleted: comment.isDeleted ?? comment.deleted ?? false,
})

const mapDiscussion = (item) => ({
  id: item.id,
  decisionId: item.decisionId,
  decisionTitle: item.decisionTitle || 'Decision',
  category: item.category || 'General',
  title: item.title,
  body: item.body,
  author: item.author || 'User',
  authorId: item.authorId,
  initials: getInitials(item.author),
  createdAt: item.createdAt,
  updatedAt: item.updatedAt,
  likes: item.likeCount ?? 0,
  likedByMe: item.likedByMe ?? false,
  comments: [],
})
const mapFeedback = (item, decisionTitle = 'Decision') => ({
  id: item.id,
  decisionId: item.decisionId,
  decisionTitle,
  feedbackType: item.feedbackType,
  message: item.content,
  author: item.author?.fullName || 'User',
  authorId: item.author?.id,
  optionId: item.option?.id ?? null,
  optionTitle: item.option?.title ?? '',
  submittedAt: item.createdAt,
  updatedAt: item.updatedAt,
  isDeleted: item.isDeleted ?? false,
})


const mapNotification = (item) => {
  const decisionId = item.referenceId

  const destinations = {
    VOTE_RECEIVED: `/vote/${decisionId}`,
    POLL_DEADLINE_APPROACHING: `/my-decisions`,
DECISION_CLOSED: `/my-decisions`,
    COMMENT_RECEIVED: `/community?discussionId=${decisionId}`,
COMMENT_REPLY: `/community?commentId=${decisionId}`,
    FEEDBACK_RECEIVED: `/feedback?decisionId=${decisionId}`,
    FEEDBACK_STATUS_CHANGED: `/feedback?decisionId=${decisionId}`,
  }

  return {
    id: item.id,
    text: item.message,
    type: ({
      VOTE_RECEIVED: 'vote',
      POLL_DEADLINE_APPROACHING: 'deadline',
      DECISION_CLOSED: 'results',
      COMMENT_RECEIVED: 'reply',
      COMMENT_REPLY: 'reply',
      FEEDBACK_RECEIVED: 'feedback',
      FEEDBACK_STATUS_CHANGED: 'feedback',
    })[item.type] || 'reply',
    time: item.createdAt
      ? new Date(item.createdAt).toLocaleString()
      : '',
    unread: !item.isRead,
    href: destinations[item.type] || '/notifications',
    referenceId: item.referenceId,
    createdAt: item.createdAt,
  }
}
const mapReportStatus = (status) => {
  const statuses = {
    PENDING: 'Pending',
    UNDER_REVIEW: 'Pending',
    REVIEWED: 'Pending',
    RESOLVED: 'Approved',
    DISMISSED: 'Rejected',
    REJECTED: 'Rejected',
  }

  return statuses[status] || 'Pending'
}
const mapReportReason = (reason) => ({
  SPAM: 'Spam',
  HARASSMENT: 'Harassment',
  MISINFORMATION: 'Misinformation',
  OTHER: 'Other',
  INAPPROPRIATE: 'Inappropriate content',
  INAPPROPRIATE_CONTENT: 'Inappropriate content',
  ABUSE: 'Abuse',
})[reason] || reason || 'Other'



const FeatureContext = createContext(null)

export function FeatureProvider({ children }) {
  const { user } = useAuth()
  const userId = user?.id || 'demo-user'
  const isAuthenticated = Boolean(user?.id)

  const [discussions, setDiscussions] = useState(() =>
    readArray('decisionhub-feature-discussions', demoDiscussions))
  const [feedback, setFeedback] = useState(() =>
    readArray('decisionhub-feature-feedback', demoFeedback))
  const [notifications, setNotifications] = useState(() =>
    readArray('decisionhub-feature-notifications', demoNotifications))
  const [moderationItems, setModerationItems] = useState(() =>
    readArray('decisionhub-feature-moderation', demoModerationItems))
  const [reportRows, setReportRows] = useState(() =>
    readArray('decisionhub-feature-reports', demoReports))

  const [discussionsLoading, setDiscussionsLoading] = useState(false)
  const [discussionError, setDiscussionError] = useState('')
  const [feedbackLoading, setFeedbackLoading] = useState(false)
const [feedbackError, setFeedbackError] = useState('')
const [notificationsLoading, setNotificationsLoading] = useState(false)
const [notificationsError, setNotificationsError] = useState('')
const [unreadNotificationCount, setUnreadNotificationCount] = useState(0)
const loadModerationReports = useCallback(async () => {
  useEffect(() => {
  loadModerationReports()
}, [loadModerationReports])
  if (!isAuthenticated) {
    setModerationItems([])
    return
  }

  try {
    const communityResponse = await getMyCommunities()
    const communities = Array.isArray(communityResponse?.data)
      ? communityResponse.data
      : Array.isArray(communityResponse)
        ? communityResponse
        : []

    const reportResults = await Promise.all(
      communities.map(async (community) => {
        try {
          const isCreator =
            String(community.creatorId) === String(user.id)

          let hasModeratorRole = false

          if (!isCreator) {
            const membersResponse = await getCommunityMembers(community.id)
            const members = Array.isArray(membersResponse?.data)
              ? membersResponse.data
              : Array.isArray(membersResponse)
                ? membersResponse
                : []

            const currentMember = members.find(
              (member) => String(member.userId) === String(user.id),
            )

            hasModeratorRole = ['MODERATOR', 'ADMIN'].includes(
              currentMember?.role,
            )
          }

          if (!isCreator && !hasModeratorRole) return []

          const response = await getCommunityReports(community.id)
          const records = Array.isArray(response?.content)
            ? response.content
            : []

          return records.map((report) => {
            const discussion = discussions.find(
              (item) =>
                String(item.id) === String(report.contentId),
            )

            return {
              id: report.id,
              contentType: report.contentType,
              title: discussion?.title || `Discussion #${report.contentId}`,
              content: discussion?.body || report.description || '',
              reportedBy: report.reporterName || 'Community member',
              reason: mapReportReason(report.reason),
              status: mapReportStatus(report.status),
              createdAt: report.createdAt,
              history: [],
            }
          })
        } catch (error) {
          console.error(
            `Unable to load reports for community ${community.id}:`,
            error,
          )
          return []
        }
      }),
    )

    setModerationItems(reportResults.flat())
  } catch (error) {
    console.error('Unable to load moderation reports:', error)
  }
}, [isAuthenticated, user, discussions])

  // Keep the existing local data for feedback, notifications and moderation.
  useEffect(() => {
    localStorage.setItem('decisionhub-feature-discussions', JSON.stringify(discussions))
  }, [discussions])

  useEffect(() => {
    localStorage.setItem('decisionhub-feature-feedback', JSON.stringify(feedback))
  }, [feedback])

  useEffect(() => {
    localStorage.setItem('decisionhub-feature-notifications', JSON.stringify(notifications))
  }, [notifications])

  useEffect(() => {
    localStorage.setItem('decisionhub-feature-moderation', JSON.stringify(moderationItems))
  }, [moderationItems])

  useEffect(() => {
    localStorage.setItem('decisionhub-feature-reports', JSON.stringify(reportRows))
  }, [reportRows])

  const addNotification = useCallback((text, type, href) => {
    setNotifications((current) => [{
      id: makeId('notification'),
      text,
      type,
      time: 'Just now',
      unread: true,
      href,
      createdAt: new Date().toISOString(),
    }, ...current])
  }, [])

  // Load backend discussions and their comments.
  const loadDiscussions = useCallback(async () => {
    if (!isAuthenticated) return

    setDiscussionsLoading(true)
    setDiscussionError('')

    try {
      const response = await getDiscussionsApi({ page: 0, size: 50 })
      const pageData = response.data
      const records = Array.isArray(pageData?.content) ? pageData.content : []

      const loadedDiscussions = await Promise.all(
        records.filter(Boolean).map(async (record) => {
          const discussion = mapDiscussion(record)

          try {
            const commentsResponse = await getDiscussionCommentsApi(
              record.id,
              { page: 0, size: 50 },
            )

            const rootComments = commentsResponse.data?.content || []

            const commentsWithReplies = await Promise.all(
              rootComments.map(async (comment) => {
                const root = mapComment(comment)

                try {
                  const repliesResponse = await getDiscussionRepliesApi(
                    comment.id,
                    { page: 0, size: 50 },
                  )

                  return [
                    root,
                    ...(repliesResponse.data?.content || []).map(mapComment),
                  ]
                } catch {
                  return [root]
                }
              }),
            )

            discussion.comments = commentsWithReplies.flat()
          } catch {
            discussion.comments = []
          }

          return discussion
        }),
      )

      setDiscussions(loadedDiscussions)
    } catch (error) {
      setDiscussionError(
        error.response?.data?.message ||
        'Unable to load discussions from the server.',
      )
    } finally {
      setDiscussionsLoading(false)
    }
  }, [isAuthenticated])

  useEffect(() => {
    if (isAuthenticated) {
      loadDiscussions()
    }
  }, [isAuthenticated, loadDiscussions])
  // Load backend feedback for the user's decisions.
const loadFeedback = useCallback(async (decisionIds = []) => {
  if (!isAuthenticated || !decisionIds.length) {
    setFeedback([])
    return
  }

  setFeedbackLoading(true)
  setFeedbackError('')

  try {
    const results = await Promise.all(
      decisionIds.map(async (decision) => {
        const decisionId = decision.id

        const response = await getFeedbackApi(decisionId, {
          page: 0,
          size: 100,
        })

        const records = response.data?.data?.content || []

        return records.map((item) =>
          mapFeedback(item, decision.title),
        )
      }),
    )

    setFeedback(results.flat().filter((item) => !item.isDeleted))
  } catch (error) {
    setFeedbackError(
      error.response?.data?.message ||
      'Unable to load feedback from the server.',
    )
  } finally {
    setFeedbackLoading(false)
  }
}, [isAuthenticated])

const loadNotifications = useCallback(async () => {
  if (!isAuthenticated) {
    setNotifications([])
    setUnreadNotificationCount(0)
    return
  }

  setNotificationsLoading(true)
  setNotificationsError('')

  try {
    const [notificationsResponse, countResponse] = await Promise.all([
      getNotificationsApi({ page: 0, size: 50 }),
      getUnreadCountApi(),
    ])

    const records = notificationsResponse.data?.data?.content || []
    const count = countResponse.data?.data?.unreadCount ?? 0

    setNotifications(records.map(mapNotification))
    setUnreadNotificationCount(count)
  } catch (error) {
    setNotificationsError(
      error.response?.data?.message ||
      'Unable to load notifications from the server.',
    )
  } finally {
    setNotificationsLoading(false)
  }
}, [isAuthenticated])
useEffect(() => {
  loadNotifications()
}, [loadNotifications])

  // Create discussion.
  const createDiscussion = useCallback(async (draft) => {
    if (!isAuthenticated) {
      const discussion = {
        ...draft,
        id: makeId('discussion'),
        author: user?.name || 'You',
        authorId: userId,
        initials: getInitials(user?.name || 'You'),
        createdAt: new Date().toISOString(),
        likes: 0,
        likedByMe: false,
        comments: [],
      }

      setDiscussions((current) => [discussion, ...current])
      return discussion
    }

    const response = await createDiscussionApi(Number(draft.decisionId), {
      title: draft.title,
      body: draft.body,
    })

    const discussion = mapDiscussion(response.data)
    setDiscussions((current) => [discussion, ...current])
    return discussion
  }, [isAuthenticated, user, userId])

  // Edit discussion.
  const editDiscussion = useCallback(async (discussionId, updates) => {
    const existing = discussions.find(
      (item) => String(item.id) === String(discussionId),
    )

    if (!existing || String(existing.authorId) !== String(userId)) {
      throw new Error('You can only edit your own discussions.')
    }

    if (!isAuthenticated) {
      setDiscussions((current) => current.map((item) =>
        String(item.id) === String(discussionId)
          ? { ...item, ...updates, updatedAt: new Date().toISOString() }
          : item))
      return
    }

    const response = await updateDiscussionApi(discussionId, {
      title: updates.title,
      body: updates.body,
    })

    const updated = mapDiscussion(response.data)

    setDiscussions((current) => current.map((item) =>
      String(item.id) === String(discussionId)
        ? { ...item, ...updated, comments: item.comments }
        : item))
  }, [discussions, userId, isAuthenticated])

  // Delete discussion.
  const deleteDiscussion = useCallback(async (discussionId) => {
    const discussion = discussions.find(
      (item) => String(item.id) === String(discussionId),
    )

    if (!discussion || String(discussion.authorId) !== String(userId)) {
      throw new Error('You can only delete your own discussions.')
    }

    if (isAuthenticated) {
      await deleteDiscussionApi(discussionId)
    }

    setDiscussions((current) => current.filter(
      (item) => String(item.id) !== String(discussionId),
    ))
  }, [discussions, userId, isAuthenticated])

  // Like or unlike discussion.
  const toggleDiscussionLike = useCallback(async (discussionId) => {
    if (!isAuthenticated) {
      setDiscussions((current) => current.map((item) =>
        String(item.id) === String(discussionId)
          ? {
              ...item,
              likedByMe: !item.likedByMe,
              likes: Math.max(0, item.likes + (item.likedByMe ? -1 : 1)),
            }
          : item))
      return
    }

    const response = await toggleDiscussionLikeApi(discussionId)
    const updated = mapDiscussion(response.data)

    setDiscussions((current) => current.map((item) =>
      String(item.id) === String(discussionId)
        ? { ...item, likes: updated.likes, likedByMe: updated.likedByMe }
        : item))
  }, [isAuthenticated])

  // Create a comment or reply.
  const addComment = useCallback(async (discussionId, body, parentId = null) => {
    const discussion = discussions.find(
      (item) => String(item.id) === String(discussionId),
    )

    if (!discussion) throw new Error('Discussion not found.')

    if (!isAuthenticated) {
      const comment = {
        id: makeId('comment'),
        parentId,
        author: user?.name || 'You',
        authorId: userId,
        body,
        createdAt: new Date().toISOString(),
      }

      setDiscussions((current) => current.map((item) =>
        String(item.id) === String(discussionId)
          ? { ...item, comments: [...item.comments, comment] }
          : item))

      addNotification(
        `A new reply was added to “${discussion.title}”.`,
        'reply',
        `/community?decisionId=${discussion.decisionId}#${discussionId}`,
      )

      return comment
    }

    const response = parentId
      ? await createDiscussionReplyApi(parentId, { content: body })
      : await createDiscussionCommentApi(discussionId, { content: body })

    const comment = mapComment(response.data)

    setDiscussions((current) => current.map((item) =>
      String(item.id) === String(discussionId)
        ? { ...item, comments: [...item.comments, comment] }
        : item))

    return comment
  }, [discussions, isAuthenticated, user, userId, addNotification])

  // Edit comment.
  const editComment = useCallback(async (commentId, body) => {
    if (!isAuthenticated) {
      throw new Error('Comment editing is unavailable in demo mode.')
    }

    const response = await updateDiscussionCommentApi(commentId, {
      content: body,
    })

    const updatedComment = mapComment(response.data)

    setDiscussions((current) => current.map((discussion) => ({
      ...discussion,
      comments: discussion.comments.map((comment) =>
        String(comment.id) === String(commentId)
          ? updatedComment
          : comment),
    })))

    return updatedComment
  }, [isAuthenticated])

  // Delete comment.
  const deleteComment = useCallback(async (commentId) => {
    if (!isAuthenticated) {
      throw new Error('Comment deletion is unavailable in demo mode.')
    }

    await deleteDiscussionCommentApi(commentId)

    setDiscussions((current) => current.map((discussion) => ({
      ...discussion,
      comments: discussion.comments.map((comment) =>
        String(comment.id) === String(commentId)
          ? { ...comment, body: '[Deleted comment]', isDeleted: true }
          : comment),
    })))
  }, [isAuthenticated])

  // Existing feedback functionality.
  
// Create feedback using the backend.
const createFeedback = useCallback(async (draft) => {
  if (!isAuthenticated) {
    throw new Error('Please log in to submit feedback.')
  }

  const response = await createFeedbackApi(Number(draft.decisionId), {
    feedbackType: draft.feedbackType,
    content: draft.message.trim(),
    optionId: draft.optionId ? Number(draft.optionId) : null,
  })

  const decisionTitle = draft.decisionTitle || 'Decision'
  const entry = mapFeedback(response.data, decisionTitle)

  setFeedback((current) => [entry, ...current])

  addNotification(
    `Your feedback on “${entry.decisionTitle}” was saved.`,
    'feedback',
    '/feedback',
  )

  return entry
}, [isAuthenticated, addNotification])

// Edit existing feedback using the backend.
const editFeedback = useCallback(async (feedbackId, updates) => {
  const existing = feedback.find(
    (item) => String(item.id) === String(feedbackId),
  )

  if (!existing || String(existing.authorId) !== String(userId)) {
    throw new Error('You can only edit your own feedback.')
  }

  const response = await updateFeedbackApi(feedbackId, {
    feedbackType: updates.feedbackType,
    content: updates.message.trim(),
    optionId: updates.optionId ? Number(updates.optionId) : null,
  })

  const updated = mapFeedback(response.data, existing.decisionTitle)

  setFeedback((current) => current.map((item) =>
    String(item.id) === String(feedbackId) ? updated : item
  ))

  return updated
}, [feedback, userId])
// Delete feedback using the backend.
const deleteFeedback = useCallback(async (feedbackId) => {
  const existing = feedback.find(
    (item) => String(item.id) === String(feedbackId),
  )

  if (!existing || String(existing.authorId) !== String(userId)) {
    throw new Error('You can only delete your own feedback.')
  }

  await deleteFeedbackApi(feedbackId)

  setFeedback((current) =>
    current.filter((item) => String(item.id) !== String(feedbackId)),
  )
}, [feedback, userId])


  // Existing local reporting functionality.
  
 const submitReport = useCallback(async (content, reason, details) => {
  if (!isAuthenticated) {
    throw new Error('Please log in to submit a report.')
  }

  const reasonMapping = {
    Spam: 'SPAM',
    Harassment: 'HARASSMENT',
    Misinformation: 'MISINFORMATION',
    Other: 'OTHER',
  }

  const contentType = content.contentType === 'COMMENT'
    ? 'COMMENT'
    : 'DISCUSSION'

  const response = await submitReportApi({
    contentType,
    contentId: Number(content.id),
    reason: reasonMapping[reason] || 'OTHER',
    description: details || '',
  })

  const createdAt = response.createdAt || new Date().toISOString()
  const id = response.id

  const item = {
    id,
    contentType: contentType === 'COMMENT' ? 'Comment' : 'Discussion',
    title: content.title || 'Reported comment',
    content: details || content.body || '',
    reportedBy: response.reporterName || user?.name || 'You',
    reason,
    status: 'Pending',
    createdAt,
    history: [],
  }

  setModerationItems((current) => [item, ...current])

  setReportRows((current) => [{
    id,
    type: 'Community participation',
    title: content.decisionTitle || 'Reported community content',
    detail: `${contentType} report: ${reason}`,
    status: 'Under review',
    date: createdAt.slice(0, 10),
  }, ...current])

  addNotification(
    `A ${contentType.toLowerCase()} was reported for ${reason.toLowerCase()}.`,
    'report',
    '/moderation',
  )

  return response
}, [addNotification, user, isAuthenticated])

 const resolveModerationItem = useCallback(async (itemId, status) => {
  if (!['Approved', 'Rejected'].includes(status)) {
    throw new Error('Invalid moderation status.')
  }

  const action = status === 'Approved'
    ? 'REMOVE_CONTENT'
    : 'DISMISS'

  await resolveReportApi(itemId, action)

  const historyAction = {
    status,
    moderator: user?.name || 'Moderator',
    at: new Date().toISOString(),
  }

  setModerationItems((current) =>
    current.map((item) =>
      item.id === itemId
        ? {
            ...item,
            status,
            history: [...(item.history || []), historyAction],
          }
        : item,
    ),
  )

  setReportRows((current) =>
    current.map((row) =>
      row.id === itemId ? { ...row, status } : row,
    ),
  )
}, [user])

  

const markNotificationRead = useCallback(async (notificationId) => {
  const existing = notifications.find(
    (item) => String(item.id) === String(notificationId),
  )

  if (!existing || !existing.unread) return

  if (isAuthenticated) {
    await markNotificationReadApi(notificationId)
  }

  setNotifications((current) => current.map((item) =>
    String(item.id) === String(notificationId)
      ? { ...item, unread: false }
      : item
  ))

  setUnreadNotificationCount((count) => Math.max(0, count - 1))
}, [notifications, isAuthenticated])



  
const markAllNotificationsRead = useCallback(async () => {
  if (isAuthenticated) {
    await markAllNotificationsReadApi()
  }

  setNotifications((current) => current.map((item) => ({
    ...item,
    unread: false,
  })))

  setUnreadNotificationCount(0)
}, [isAuthenticated])


  const value = useMemo(() => ({
    discussions,
    feedback,
    notifications,
    notificationsLoading,
notificationsError,
unreadNotificationCount,
loadNotifications,
    moderationItems,
    reportRows,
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
    createFeedback,
     editFeedback,
     deleteFeedback,
     submitReport,
    resolveModerationItem,
    markNotificationRead,
    markAllNotificationsRead,
    feedbackLoading,
feedbackError,
loadFeedback,
  }), [
    discussions,
    feedback,
    notifications,
    notificationsLoading,
notificationsError,
unreadNotificationCount,
loadNotifications,
    moderationItems,
    reportRows,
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
    createFeedback,
editFeedback,
deleteFeedback,
submitReport,
    resolveModerationItem,
    markNotificationRead,
    markAllNotificationsRead,
    feedbackLoading,
feedbackError,
loadFeedback,
  ])
  

  return (
    <FeatureContext.Provider value={value}>
      {children}
    </FeatureContext.Provider>
  )
}


export function useFeatures() {
  const context = useContext(FeatureContext)

  if (!context) {
    throw new Error('useFeatures must be used inside FeatureProvider')
  }

  return context
}
