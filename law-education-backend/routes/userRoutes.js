import express from 'express'
import {
    registerUser,
    loginUser,
    getUserProfile,
    updateUserProfile,
    completeIntake,
    getUserDashboard,
    enrollInCourse,
    getMyCourses,
    getMySessions,
    submitReview,
    markLessonCompleted,
    submitQuizAttempt,
    changePassword,
    deleteAccount
} from '../controllers/userController.js'
import authMiddleware, { requireVerification, checkStageAccess, checkSubscription } from '../middleware/authMiddleware.js'
import { uploadProfileImage, processUploadedFiles, handleUploadError } from '../middleware/upload.js'
import {
    validateUserRegistration,
    validateUserLogin,
    validateUserUpdate,
    validateReviewCreation,
    validatePasswordChange,
    validateMongoId
} from '../middleware/validation.js'

const router = express.Router()

// Public routes
router.post('/register', validateUserRegistration, registerUser)
router.post('/login', validateUserLogin, loginUser)

// Protected routes - require authentication
router.use(authMiddleware)

// Profile routes
router.get('/profile', getUserProfile)
router.put('/profile', uploadProfileImage, processUploadedFiles, handleUploadError, validateUserUpdate, updateUserProfile)
router.post('/complete-intake', completeIntake)
router.delete('/delete-account', deleteAccount)

// Dashboard
router.get('/dashboard', getUserDashboard)

// Course related routes
router.post('/enroll', enrollInCourse)
router.get('/my-courses', getMyCourses)

// Session related routes
router.get('/my-sessions', getMySessions)

// Reviews
router.post('/submit-review', validateReviewCreation, submitReview)

// Learning progress
router.post('/mark-lesson-completed', markLessonCompleted)
router.post('/submit-quiz', submitQuizAttempt)

// Account management
router.post('/change-password', validatePasswordChange, changePassword)

export default router