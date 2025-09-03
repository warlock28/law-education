import { body, param, query, validationResult } from 'express-validator'

// Middleware to check validation results
export const handleValidationErrors = (req, res, next) => {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
        return res.status(400).json({
            success: false,
            message: 'Validation errors occurred',
            errors: errors.array()
        })
    }
    next()
}

// User validation rules
export const validateUserRegistration = [
    body('name')
        .trim()
        .isLength({ min: 2, max: 50 })
        .withMessage('Name must be between 2 and 50 characters'),
    
    body('email')
        .isEmail()
        .normalizeEmail()
        .withMessage('Please provide a valid email'),
    
    body('password')
        .isLength({ min: 6 })
        .withMessage('Password must be at least 6 characters long')
        .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
        .withMessage('Password must contain at least one uppercase letter, one lowercase letter, and one number'),
    
    body('currentStatus')
        .isIn(['Pre-Law Student', 'Current Law Student', 'Law Graduate', 'Bar Exam Candidate', 'Attorney'])
        .withMessage('Invalid current status'),
    
    body('examType')
        .isIn(['LSAT', 'Bar Exam', 'Both'])
        .withMessage('Invalid exam type'),
    
    body('phone')
        .optional()
        .isMobilePhone()
        .withMessage('Please provide a valid phone number'),
    
    handleValidationErrors
]

export const validateUserLogin = [
    body('email')
        .isEmail()
        .normalizeEmail()
        .withMessage('Please provide a valid email'),
    
    body('password')
        .notEmpty()
        .withMessage('Password is required'),
    
    handleValidationErrors
]

export const validateUserUpdate = [
    body('name')
        .optional()
        .trim()
        .isLength({ min: 2, max: 50 })
        .withMessage('Name must be between 2 and 50 characters'),
    
    body('phone')
        .optional()
        .isMobilePhone()
        .withMessage('Please provide a valid phone number'),
    
    body('currentStatus')
        .optional()
        .isIn(['Pre-Law Student', 'Current Law Student', 'Law Graduate', 'Bar Exam Candidate', 'Attorney'])
        .withMessage('Invalid current status'),
    
    body('examType')
        .optional()
        .isIn(['LSAT', 'Bar Exam', 'Both'])
        .withMessage('Invalid exam type'),
    
    body('undergraduateGPA')
        .optional()
        .isFloat({ min: 0, max: 4 })
        .withMessage('GPA must be between 0 and 4'),
    
    body('previousLSATScore')
        .optional()
        .isInt({ min: 120, max: 180 })
        .withMessage('LSAT score must be between 120 and 180'),
    
    body('targetLSATScore')
        .optional()
        .isInt({ min: 120, max: 180 })
        .withMessage('Target LSAT score must be between 120 and 180'),
    
    handleValidationErrors
]

// Instructor validation rules
export const validateInstructorRegistration = [
    body('name')
        .trim()
        .isLength({ min: 2, max: 50 })
        .withMessage('Name must be between 2 and 50 characters'),
    
    body('email')
        .isEmail()
        .normalizeEmail()
        .withMessage('Please provide a valid email'),
    
    body('password')
        .isLength({ min: 6 })
        .withMessage('Password must be at least 6 characters long')
        .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
        .withMessage('Password must contain at least one uppercase letter, one lowercase letter, and one number'),
    
    body('phone')
        .isMobilePhone()
        .withMessage('Please provide a valid phone number'),
    
    body('title')
        .isIn(['Attorney', 'Law Professor', 'Former Law Professor', 'Legal Consultant', 'Retired Judge', 'Other'])
        .withMessage('Invalid professional title'),
    
    body('lawSchool')
        .trim()
        .isLength({ min: 2 })
        .withMessage('Law school name is required'),
    
    body('graduationYear')
        .isInt({ min: 1950, max: new Date().getFullYear() })
        .withMessage('Invalid graduation year'),
    
    body('yearsOfExperience')
        .isInt({ min: 0 })
        .withMessage('Years of experience must be a positive number'),
    
    body('hourlyRate')
        .isFloat({ min: 25 })
        .withMessage('Hourly rate must be at least $25'),
    
    body('practiceAreas')
        .isArray({ min: 1 })
        .withMessage('At least one practice area is required'),
    
    body('teachingSpecialties')
        .isArray({ min: 1 })
        .withMessage('At least one teaching specialty is required'),
    
    handleValidationErrors
]

export const validateInstructorUpdate = [
    body('name')
        .optional()
        .trim()
        .isLength({ min: 2, max: 50 })
        .withMessage('Name must be between 2 and 50 characters'),
    
    body('phone')
        .optional()
        .isMobilePhone()
        .withMessage('Please provide a valid phone number'),
    
    body('bio')
        .optional()
        .isLength({ max: 1000 })
        .withMessage('Bio cannot exceed 1000 characters'),
    
    body('teachingPhilosophy')
        .optional()
        .isLength({ max: 500 })
        .withMessage('Teaching philosophy cannot exceed 500 characters'),
    
    body('hourlyRate')
        .optional()
        .isFloat({ min: 25 })
        .withMessage('Hourly rate must be at least $25'),
    
    handleValidationErrors
]

// Course validation rules
export const validateCourseCreation = [
    body('title')
        .trim()
        .isLength({ min: 5, max: 100 })
        .withMessage('Course title must be between 5 and 100 characters'),
    
    body('description')
        .trim()
        .isLength({ min: 20, max: 1000 })
        .withMessage('Course description must be between 20 and 1000 characters'),
    
    body('stage')
        .isInt({ min: 1, max: 3 })
        .withMessage('Stage must be 1 (LSAT), 2 (Law School), or 3 (Bar Exam)'),
    
    body('category')
        .notEmpty()
        .withMessage('Course category is required'),
    
    body('level')
        .isIn(['Beginner', 'Intermediate', 'Advanced', 'All Levels'])
        .withMessage('Invalid course level'),
    
    body('pricing.amount')
        .isFloat({ min: 0 })
        .withMessage('Course price must be a positive number'),
    
    body('pricing.type')
        .isIn(['free', 'paid', 'subscription'])
        .withMessage('Invalid pricing type'),
    
    handleValidationErrors
]

export const validateCourseUpdate = [
    body('title')
        .optional()
        .trim()
        .isLength({ min: 5, max: 100 })
        .withMessage('Course title must be between 5 and 100 characters'),
    
    body('description')
        .optional()
        .trim()
        .isLength({ min: 20, max: 1000 })
        .withMessage('Course description must be between 20 and 1000 characters'),
    
    body('shortDescription')
        .optional()
        .isLength({ max: 200 })
        .withMessage('Short description cannot exceed 200 characters'),
    
    body('level')
        .optional()
        .isIn(['Beginner', 'Intermediate', 'Advanced', 'All Levels'])
        .withMessage('Invalid course level'),
    
    handleValidationErrors
]

// Session validation rules
export const validateSessionBooking = [
    body('title')
        .trim()
        .isLength({ min: 5, max: 100 })
        .withMessage('Session title must be between 5 and 100 characters'),
    
    body('subject')
        .notEmpty()
        .withMessage('Session subject is required'),
    
    body('stage')
        .isInt({ min: 1, max: 3 })
        .withMessage('Stage must be 1 (LSAT), 2 (Law School), or 3 (Bar Exam)'),
    
    body('scheduledDate')
        .isISO8601()
        .withMessage('Invalid scheduled date format'),
    
    body('startTime')
        .isISO8601()
        .withMessage('Invalid start time format'),
    
    body('duration')
        .isInt({ min: 30, max: 180 })
        .withMessage('Session duration must be between 30 and 180 minutes'),
    
    body('instructor')
        .isMongoId()
        .withMessage('Invalid instructor ID'),
    
    handleValidationErrors
]

// Review validation rules
export const validateReviewCreation = [
    body('rating.overall')
        .isInt({ min: 1, max: 5 })
        .withMessage('Overall rating must be between 1 and 5'),
    
    body('review')
        .trim()
        .isLength({ min: 10, max: 1000 })
        .withMessage('Review must be between 10 and 1000 characters'),
    
    body('title')
        .optional()
        .trim()
        .isLength({ max: 100 })
        .withMessage('Review title cannot exceed 100 characters'),
    
    body('wouldRecommend')
        .isBoolean()
        .withMessage('Recommendation must be true or false'),
    
    body('reviewType')
        .isIn(['course', 'instructor', 'session'])
        .withMessage('Invalid review type'),
    
    handleValidationErrors
]

// Payment validation rules
export const validatePayment = [
    body('amount')
        .isFloat({ min: 0.01 })
        .withMessage('Amount must be greater than 0'),
    
    body('currency')
        .isIn(['USD', 'EUR', 'GBP', 'INR', 'CAD', 'AUD'])
        .withMessage('Invalid currency'),
    
    body('paymentMethod')
        .isIn(['stripe', 'razorpay', 'paypal', 'bank_transfer'])
        .withMessage('Invalid payment method'),
    
    body('paymentType')
        .isIn(['course_enrollment', 'session_booking', 'subscription', 'package'])
        .withMessage('Invalid payment type'),
    
    handleValidationErrors
]

// Common parameter validations
export const validateMongoId = (paramName = 'id') => [
    param(paramName)
        .isMongoId()
        .withMessage(`Invalid ${paramName} format`),
    
    handleValidationErrors
]

export const validatePagination = [
    query('page')
        .optional()
        .isInt({ min: 1 })
        .withMessage('Page must be a positive integer'),
    
    query('limit')
        .optional()
        .isInt({ min: 1, max: 100 })
        .withMessage('Limit must be between 1 and 100'),
    
    handleValidationErrors
]

// Search and filter validations
export const validateCourseFilters = [
    query('stage')
        .optional()
        .isInt({ min: 1, max: 3 })
        .withMessage('Stage must be 1, 2, or 3'),
    
    query('level')
        .optional()
        .isIn(['Beginner', 'Intermediate', 'Advanced', 'All Levels'])
        .withMessage('Invalid level filter'),
    
    query('category')
        .optional()
        .isLength({ min: 1 })
        .withMessage('Category filter cannot be empty'),
    
    query('minPrice')
        .optional()
        .isFloat({ min: 0 })
        .withMessage('Minimum price must be non-negative'),
    
    query('maxPrice')
        .optional()
        .isFloat({ min: 0 })
        .withMessage('Maximum price must be non-negative'),
    
    handleValidationErrors
]

export const validateInstructorFilters = [
    query('specialties')
        .optional()
        .isArray()
        .withMessage('Specialties must be an array'),
    
    query('minRating')
        .optional()
        .isFloat({ min: 0, max: 5 })
        .withMessage('Minimum rating must be between 0 and 5'),
    
    query('minExperience')
        .optional()
        .isInt({ min: 0 })
        .withMessage('Minimum experience must be non-negative'),
    
    query('maxRate')
        .optional()
        .isFloat({ min: 0 })
        .withMessage('Maximum hourly rate must be non-negative'),
    
    handleValidationErrors
]

// Change password validation
export const validatePasswordChange = [
    body('currentPassword')
        .notEmpty()
        .withMessage('Current password is required'),
    
    body('newPassword')
        .isLength({ min: 6 })
        .withMessage('New password must be at least 6 characters long')
        .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
        .withMessage('New password must contain at least one uppercase letter, one lowercase letter, and one number'),
    
    body('confirmPassword')
        .custom((value, { req }) => {
            if (value !== req.body.newPassword) {
                throw new Error('Password confirmation does not match')
            }
            return true
        }),
    
    handleValidationErrors
]

// Email validation for password reset
export const validatePasswordReset = [
    body('email')
        .isEmail()
        .normalizeEmail()
        .withMessage('Please provide a valid email'),
    
    handleValidationErrors
]

export default {
    handleValidationErrors,
    validateUserRegistration,
    validateUserLogin,
    validateUserUpdate,
    validateInstructorRegistration,
    validateInstructorUpdate,
    validateCourseCreation,
    validateCourseUpdate,
    validateSessionBooking,
    validateReviewCreation,
    validatePayment,
    validateMongoId,
    validatePagination,
    validateCourseFilters,
    validateInstructorFilters,
    validatePasswordChange,
    validatePasswordReset
}