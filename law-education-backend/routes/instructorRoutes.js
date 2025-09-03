import express from 'express'
import {
    registerInstructor,
    loginInstructor,
    getInstructorProfile,
    updateInstructorProfile,
    uploadVerificationDocuments,
    getInstructorDashboard,
    getInstructorStudents,
    setAvailability,
    getInstructorEarnings,
    updateSessionStatus,
    respondToReview,
    getInstructorAnalytics
} from '../controllers/instructorController.js'
import instructorAuth, { requireInstructorVerification, requireActiveStatus } from '../middleware/instructorAuth.js'
import { uploadProfileImage, uploadDocuments, processUploadedFiles, handleUploadError } from '../middleware/upload.js'
import {
    validateInstructorRegistration,
    validateUserLogin,
    validateInstructorUpdate,
    validateMongoId
} from '../middleware/validation.js'

const router = express.Router()

// Public routes
router.post('/register', validateInstructorRegistration, registerInstructor)
router.post('/login', validateUserLogin, loginInstructor)

// Protected routes - require instructor authentication
router.use(instructorAuth)

// Profile routes
router.get('/profile', getInstructorProfile)
router.put('/profile', uploadProfileImage, processUploadedFiles, handleUploadError, validateInstructorUpdate, updateInstructorProfile)
router.post('/upload-documents', uploadDocuments, processUploadedFiles, handleUploadError, uploadVerificationDocuments)

// Dashboard and analytics
router.get('/dashboard', getInstructorDashboard)
router.get('/analytics', getInstructorAnalytics)

// Student management
router.get('/students', requireInstructorVerification, getInstructorStudents)

// Availability management
router.put('/availability', setAvailability)

// Financial routes
router.get('/earnings', getInstructorEarnings)

// Session management
router.put('/session/:sessionId', validateMongoId('sessionId'), requireInstructorVerification, updateSessionStatus)

// Review management
router.post('/respond-review/:reviewId', validateMongoId('reviewId'), respondToReview)

export default router