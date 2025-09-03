import api from './api'

export const getAllCourses = (params) =>
  api.get('/course/all', { params }).then(res => res.data)

export const getCourseDetails = (id) =>
  api.get(`/course/${id}`).then(res => res.data)

export const getMyCourses = () =>
  api.get('/user/my-courses').then(res => res.data)

export const enrollInCourse = (enrollData) =>
  api.post('/course/enroll', enrollData).then(res => res.data)

export const markLessonCompleted = ({ courseId, moduleIndex, lessonIndex }) =>
  api.post('/user/mark-lesson-completed', { courseId, moduleIndex, lessonIndex })
    .then(res => res.data)

// Dashboard-specific endpoints
export const getDashboardSummary = () =>
  api.get('/dashboard/summary').then(res => res.data)

export const getUserProgressSummary = () =>
  api.get('/dashboard/progress-summary').then(res => res.data)

export const getRecentActivity = () =>
  api.get('/dashboard/recent-activity').then(res => res.data)
