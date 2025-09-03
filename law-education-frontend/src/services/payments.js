import api from './api'

export const createPaymentIntent = (payload) =>
  api.post('/payment/create-intent', payload).then(res => res.data)

export const confirmPayment = (payload) =>
  api.post('/payment/confirm', payload).then(res => res.data)

export const getPaymentHistory = () =>
  api.get('/payment/history').then(res => res.data)

export const getPaymentDetails = (id) =>
  api.get(`/payment/${id}`).then(res => res.data)

export const requestRefund = (id) =>
  api.post(`/payment/${id}/request-refund`).then(res => res.data)
