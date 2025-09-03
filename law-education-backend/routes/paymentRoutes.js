import express from 'express'
import {
    createPaymentIntent,
    confirmPayment,
    getPaymentHistory,
    getPaymentDetails,
    requestRefund,
    processRefund,
    getPaymentStats,
    handleStripeWebhook
} from '../controllers/paymentController.js'
import authMiddleware from '../middleware/authMiddleware.js'
import adminAuth, { requirePermission } from '../middleware/adminAuth.js'
import {
    validatePayment,
    validateMongoId,
    validatePagination
} from '../middleware/validation.js'

const router = express.Router()

// Webhook routes (no authentication required)
router.post('/webhook/stripe', express.raw({ type: 'application/json' }), handleStripeWebhook)

// Protected routes - require authentication
router.use(authMiddleware)

// Payment processing
router.post('/create-intent', validatePayment, createPaymentIntent)
router.post('/confirm', confirmPayment)

// Payment history and details
router.get('/history', validatePagination, getPaymentHistory)
router.get('/stats', getPaymentStats)
router.get('/:id', validateMongoId('id'), getPaymentDetails)

// Refund requests
router.post('/:id/request-refund', validateMongoId('id'), requestRefund)

// Admin routes for payment management
router.use('/admin', adminAuth)
router.post('/admin/:id/process-refund', requirePermission('manage_payments'), validateMongoId('id'), processRefund)

export default router