import api from './api'

export const login = credentials =>
  api.post('/user/login', credentials).then(res => res.data)

export const register = data =>
  api.post('/user/register', data).then(res => res.data)

export const getProfile = () =>
  api.get('/user/profile').then(res => res.data)

export const updateProfile = (profileData) =>
  api.put('/user/profile', profileData).then(res => res.data)

export const completeIntake = (intakeData) =>
  api.post('/user/complete-intake', intakeData).then(res => res.data)

export const changePassword = (passwordData) =>
  api.post('/user/change-password', passwordData).then(res => res.data)
