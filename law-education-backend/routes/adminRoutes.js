import express from 'express'
import {
    adminLogin,
    verifyAdminToken,
    getDashboardStats,
    getRecentActivity,
    getUsers,
    getUserDetails,
    updateUser,
    suspendUser,
    deleteUser,
    getInstructors,
    verifyInstructor,
    rejectInstructor,
    getCourses,
    updateCourse,
    getSessions,
    getPayments,
    processRefund
} from '../controllers/adminController.js'
import adminAuth, { requirePermission, requireSuperAdmin } from '../middleware/adminAuth.js'
import { validateMongoId, validatePagination } from '../middleware/validation.js'

const router = express.Router()

// Public routes
router.post('/login', adminLogin)

// Protected routes - require admin authentication
router.use(adminAuth)

// Token verification
router.post('/verify', verifyAdminToken)

// Dashboard routes
router.get('/dashboard/stats', requirePermission('dashboard'), getDashboardStats)
router.get('/dashboard/activity', requirePermission('dashboard'), getRecentActivity)

// User management routes
router.get('/users', requirePermission('manage_users'), validatePagination, getUsers)
router.get('/users/:userId', requirePermission('manage_users'), validateMongoId('userId'), getUserDetails)
router.put('/users/:userId', requirePermission('manage_users'), validateMongoId('userId'), updateUser)
router.post('/users/:userId/suspend', requirePermission('manage_users'), validateMongoId('userId'), suspendUser)
router.delete('/users/:userId', requireSuperAdmin, validateMongoId('userId'), deleteUser)

// Instructor management routes
router.get('/instructors', requirePermission('manage_instructors'), validatePagination, getInstructors)
router.post('/instructors/:instructorId/verify', requirePermission('manage_instructors'), validateMongoId('instructorId'), verifyInstructor)
router.post('/instructors/:instructorId/reject', requirePermission('manage_instructors'), validateMongoId('instructorId'), rejectInstructor)

// Course management routes
router.get('/courses', requirePermission('manage_courses'), validatePagination, getCourses)
router.put('/courses/:courseId', requirePermission('manage_courses'), validateMongoId('courseId'), updateCourse)

// Session management routes
router.get('/sessions', requirePermission('manage_sessions'), validatePagination, getSessions)

// Payment management routes
router.get('/payments', requirePermission('manage_payments'), validatePagination, getPayments)
router.post('/payments/:paymentId/refund', requirePermission('manage_payments'), validateMongoId('paymentId'), processRefund)

export default router