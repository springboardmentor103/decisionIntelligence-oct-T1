import api from './api'

export const submitReport = async (report) => {
  const response = await api.post('/reports', report)
  return response.data.data
}

export const getMyReports = async () => {
  const response = await api.get('/reports/my')
  return response.data.data
}

export const getCommunityReports = async (communityId) => {
  const response = await api.get(`/communities/${communityId}/reports`)
  return response.data.data
}
export const resolveReport = async (reportId, action, resolutionNotes = '') => {
  const response = await api.post(`/reports/${reportId}/resolve`, {
    action,
    resolutionNotes,
  })
  return response.data.data
}