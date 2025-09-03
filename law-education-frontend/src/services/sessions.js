import api from './api'

export const getInstructors = () =>
  api.get('/session/instructors').then(res => res.data)

export const bookSession = (sessionData) =>
  api.post('/session/book', sessionData).then(res => res.data)

export const getMySessions = () =>
  api.get('/session/my-sessions').then(res => res.data)

export const getUpcomingSessions = () =>
  api.get('/session/my-sessions', { params: { upcoming: true } }).then(res => res.data)

export const cancelSession = (sessionId) =>
  api.post(`/session/${sessionId}/cancel`).then(res => res.data)

export const getInstructorAvailability = (instructorId) =>
  api.get(`/session/instructor/${instructorId}/availability`).then(res => res.data)
