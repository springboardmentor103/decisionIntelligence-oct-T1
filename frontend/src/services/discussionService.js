
import api from './api';

// Discussions
export const createDiscussionApi = (decisionId, data) =>
  api.post(`/decisions/${decisionId}/discussions`, data);

export const getDiscussionsApi = (params = {}) =>
  api.get('/discussions', { params });

export const getDiscussionsByDecisionApi = (decisionId, params = {}) =>
  api.get(`/decisions/${decisionId}/discussions`, { params });

export const getMyDiscussionsApi = (params = {}) =>
  api.get('/discussions/my', { params });

export const updateDiscussionApi = (discussionId, data) =>
  api.put(`/discussions/${discussionId}`, data);

export const deleteDiscussionApi = (discussionId) =>
  api.delete(`/discussions/${discussionId}`);

// Likes
export const toggleDiscussionLikeApi = (discussionId) =>
  api.post(`/discussions/${discussionId}/like`);

// Comments
export const createDiscussionCommentApi = (discussionId, data) =>
  api.post(`/discussions/${discussionId}/comments`, data);

export const getDiscussionCommentsApi = (discussionId, params = {}) =>
  api.get(`/discussions/${discussionId}/comments`, { params });

export const updateDiscussionCommentApi = (commentId, data) =>
  api.put(`/discussion-comments/${commentId}`, data);

export const deleteDiscussionCommentApi = (commentId) =>
  api.delete(`/discussion-comments/${commentId}`);

// Replies
export const createDiscussionReplyApi = (commentId, data) =>
  api.post(`/discussion-comments/${commentId}/replies`, data);

export const getDiscussionRepliesApi = (commentId, params = {}) =>
  api.get(`/discussion-comments/${commentId}/replies`, { params });
