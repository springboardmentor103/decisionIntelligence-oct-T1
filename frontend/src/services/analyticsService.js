import api from './api'

export const getAnalyticsDashboard = async () => {
  const response = await api.get('/analytics/dashboard')
  return response.data.data
}

export const getAnalyticsOverview = async () => {
  const response = await api.get('/analytics/overview')
  return response.data.data
}

export const getDecisionAnalytics = async () => {
  const response = await api.get('/analytics/decisions')
  return response.data.data
}

export const getVotingAnalytics = async (decisionId) => {
  const response = await api.get('/analytics/voting', {
    params: decisionId ? { decisionId } : {},
  })
  return response.data.data
}

export const getCommunityAnalytics = async (communityId) => {
  const response = await api.get('/analytics/communities', {
    params: communityId ? { communityId } : {},
  })
  return response.data.data
}

export const getEngagementAnalytics = async () => {
  const response = await api.get('/analytics/engagement')
  return response.data.data
}

export const getTrendAnalytics = async (period = 'daily') => {
  const response = await api.get('/analytics/trends', {
    params: { period },
  })
  return response.data.data
}

export const getDecisionDetailAnalytics = async (decisionId) => {
  const response = await api.get(`/analytics/decisions/${decisionId}`)
  return response.data.data
}
