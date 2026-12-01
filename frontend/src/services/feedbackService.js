
import api from './api'

// Feedback
export const createFeedbackApi = (decisionId, data) =>
  api.post(`/decisions/${decisionId}/feedback`, data)

export const getFeedbackApi = (decisionId, params = {}) =>
  api.get(`/decisions/${decisionId}/feedback`, { params })

export const getFeedbackByIdApi = (feedbackId) =>
  api.get(`/feedback/${feedbackId}`)

export const updateFeedbackApi = (feedbackId, data) =>
  api.put(`/feedback/${feedbackId}`, data)

export const deleteFeedbackApi = (feedbackId) =>
  api.delete(`/feedback/${feedbackId}`)

export const getFeedbackSummaryApi = (decisionId) =>
  api.get(`/decisions/${decisionId}/feedback/summary`)
