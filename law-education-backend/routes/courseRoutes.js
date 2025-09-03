import express from 'express'
import {
    getAllCourses,
    getCoursesByStage,
    getFeaturedCourses,
    getCourseDetails,
    createCourse,
    updateCourse,
    addModule,
    addLesson,
    publishCourse,
    getInstructorCourses,
    deleteCourse,
    searchCourses,
    getCourseCategories
} from '../controllers/courseController.js'
import authMiddleware from '../middleware/authMiddleware.js'
import instructorAuth, { requireInstructorVerification } from '../middleware/instructorAuth.js'
import { uploadCourseFiles, processUploadedFiles, handleUploadError } from '../middleware/upload.js'
import {
    validateCourseCreation,
    validateCourseUpdate,
    validateMongoId,
    validatePagination,
    validateCourseFilters
} from '../middleware/validation.js'

const router = express.Router()

// Public routes
router.get('/all', validatePagination, validateCourseFilters, getAllCourses)
router.get('/stage/:stage', getCoursesByStage)
router.get('/featured', getFeaturedCourses)
router.get('/search', searchCourses)
router.get('/categories', getCourseCategories)
router.get('/:id', validateMongoId('id'), getCourseDetails)

// Protected routes for students (optional authentication)
router.get('/:id/enroll', authMiddleware, validateMongoId('id'), getCourseDetails)

// Protected routes for instructors
router.use('/instructor', instructorAuth)
router.post('/instructor/create', requireInstructorVerification, uploadCourseFiles, processUploadedFiles, handleUploadError, validateCourseCreation, createCourse)
router.get('/instructor/my-courses', getInstructorCourses)
router.put('/instructor/:id', validateMongoId('id'), requireInstructorVerification, uploadCourseFiles, processUploadedFiles, handleUploadError, validateCourseUpdate, updateCourse)
router.post('/instructor/:id/module', validateMongoId('id'), requireInstructorVerification, addModule)
router.post('/instructor/:id/module/:moduleId/lesson', validateMongoId('id'), requireInstructorVerification, uploadCourseFiles, processUploadedFiles, handleUploadError, addLesson)
router.post('/instructor/:id/publish', validateMongoId('id'), requireInstructorVerification, publishCourse)
router.delete('/instructor/:id', validateMongoId('id'), requireInstructorVerification, deleteCourse)

export default router