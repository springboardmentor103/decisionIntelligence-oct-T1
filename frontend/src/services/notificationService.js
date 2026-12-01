
import api from './api'

export const getNotificationsApi = (params = {}) =>
  api.get('/notifications', { params })

export const getUnreadNotificationsApi = (params = {}) =>
  api.get('/notifications/unread', { params })

export const getUnreadCountApi = () =>
  api.get('/notifications/unread/count')

export const markNotificationReadApi = (notificationId) =>
  api.put(`/notifications/${notificationId}/read`)

export const markAllNotificationsReadApi = () =>
  api.put('/notifications/read-all')

export const deleteNotificationApi = (notificationId) =>
  api.delete(`/notifications/${notificationId}`)
