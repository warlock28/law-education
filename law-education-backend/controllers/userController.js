import User from '../models/userModel.js'
import Course from '../models/courseModel.js'
import Enrollment from '../models/enrollmentModel.js'
import Progress from '../models/progressModel.js'
import Session from '../models/sessionModel.js'
import Payment from '../models/paymentModel.js'
import Review from '../models/reviewModel.js'
import { generateToken } from '../utils/generateToken.js'
import { sendEmail } from '../utils/sendEmail.js'
import { uploadToCloudinary, deleteFromCloudinary } from '../config/cloudinary.js'
import bcrypt from 'bcryptjs'
import crypto from 'crypto'



// @desc    Register new user
// @route   POST /api/user/register
// @access  Public
export const registerUser = async (req, res) => {
    try {
        const {
            name,
            email,
            password,
            phone,
            currentStatus,
            examType,
            examJurisdiction,
            examDate,
            undergraduateSchool,
            undergraduateMajor,
            undergraduateGPA,
            lawSchool,
            lawSchoolYear,
            graduationDate,
            weakAreas,
            careerGoals,
            targetLawSchools,
            preferredTutoringSchedule,
            preferredSessionLength,
            studyGoals,
            preferences
        } = req.body

        // Check if user already exists
        const existingUser = await User.findOne({ email })
        if (existingUser) {
            return res.status(400).json({
                success: false,
                message: 'User already exists with this email'
            })
        }

        // Create new user
        const user = new User({
            name,
            email,
            password,
            phone,
            currentStatus,
            examType,
            examJurisdiction,
            examDate,
            undergraduateSchool,
            undergraduateMajor,
            undergraduateGPA,
            lawSchool,
            lawSchoolYear,
            graduationDate,
            weakAreas: weakAreas || [],
            careerGoals: careerGoals || [],
            targetLawSchools: targetLawSchools || [],
            preferredTutoringSchedule,
            preferredSessionLength,
            studyGoals,
            preferences
        })

        await user.save()

        // Generate verification token
        const verificationToken = crypto.randomBytes(20).toString('hex')
        user.verificationToken = verificationToken
        await user.save({ validateBeforeSave: false })

        // Send welcome email
        try {
            await sendEmail({
                email: user.email,
                subject: 'Welcome to Law Education Platform',
                message: `Welcome ${user.name}! Please verify your email using this link: ${process.env.BASE_URL}/verify-email/${verificationToken}`
            })
        } catch (error) {
            console.error('Email sending failed:', error)
        }

        const token = generateToken(user._id, 'user')

        res.status(201).json({
            success: true,
            message: 'User registered successfully',
            token,
            user: user.getPublicProfile()
        })

    } catch (error) {
        console.error('Registration error:', error)
        res.status(500).json({
            success: false,
            message: 'Registration failed',
            error: error.message
        })
    }
}

// @desc    Login user
// @route   POST /api/user/login
// @access  Public
export const loginUser = async (req, res) => {
    try {
        const { email, password } = req.body

        // Find user and include password for comparison
        const user = await User.findOne({ email }).select('+password')
        
        if (!user) {
            return res.status(401).json({
                success: false,
                message: 'Invalid email or password'
            })
        }

        // Check password
        const isPasswordValid = await user.comparePassword(password)
        if (!isPasswordValid) {
            return res.status(401).json({
                success: false,
                message: 'Invalid email or password'
            })
        }

        // Check if account is active
        if (!user.isActive) {
            return res.status(401).json({
                success: false,
                message: 'Account is deactivated. Please contact support.'
            })
        }

        // Update last login
        user.lastLogin = new Date()
        await user.save({ validateBeforeSave: false })

        const token = generateToken(user._id, 'user')

        res.json({
            success: true,
            message: 'Login successful',
            token,
            user: user.getPublicProfile()
        })

    } catch (error) {
        console.error('Login error:', error)
        res.status(500).json({
            success: false,
            message: 'Login failed',
            error: error.message
        })
    }
}

// @desc    Get user profile
// @route   POST /api/user/profile
// @access  Private
export const getUserProfile = async (req, res) => {
    try {
        const user = await User.findById(req.user._id)
        
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            })
        }

        res.json({
            success: true,
            userData: user.getPublicProfile()
        })

    } catch (error) {
        console.error('Get profile error:', error)
        res.status(500).json({
            success: false,
            message: 'Failed to fetch profile'
        })
    }
}

// @desc    Update user profile
// @route   POST /api/user/update-profile
// @access  Private
export const updateUserProfile = async (req, res) => {
    try {
        const user = await User.findById(req.user._id)
        
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            })
        }

        // Handle profile image upload
        if (req.file) {
            try {
                // Delete old image if exists
                if (user.profileImage && user.profileImage.public_id) {
                    await deleteFromCloudinary(user.profileImage.public_id)
                }

                // Upload new image
                const result = await uploadToCloudinary(req.file.path, {
                    folder: 'law-education/profiles',
                    transformation: [
                        { width: 300, height: 300, crop: 'fill' }
                    ]
                })

                user.profileImage = {
                    public_id: result.public_id,
                    url: result.secure_url
                }
            } catch (uploadError) {
                console.error('Image upload error:', uploadError)
            }
        }

        // Update user fields
        const allowedUpdates = [
            'name', 'phone', 'address', 'currentStatus', 'examType', 
            'examJurisdiction', 'examDate', 'undergraduateSchool', 
            'undergraduateMajor', 'undergraduateGPA', 'lawSchool', 
            'lawSchoolYear', 'graduationDate', 'weakAreas', 'careerGoals',
            'targetLawSchools', 'preferredTutoringSchedule', 'preferredSessionLength',
            'studyGoals', 'preferences'
        ]

        allowedUpdates.forEach(field => {
            if (req.body[field] !== undefined) {
                user[field] = req.body[field]
            }
        })

        await user.save()

        res.json({
            success: true,
            message: 'Profile updated successfully',
            userData: user.getPublicProfile()
        })

    } catch (error) {
        console.error('Update profile error:', error)
        res.status(500).json({
            success: false,
            message: 'Failed to update profile'
        })
    }
}

// @desc    Complete diagnostic intake
// @route   POST /api/user/complete-intake
// @access  Private
export const completeIntake = async (req, res) => {
    try {
        const user = await User.findById(req.user._id)
        
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            })
        }

        // Update intake data
        const intakeFields = [
            'weakAreas', 'preferredTutoringSchedule', 'preferredSessionLength',
            'studyGoals', 'careerGoals', 'targetLawSchools', 'examJurisdiction',
            'examDate', 'preferences'
        ]

        intakeFields.forEach(field => {
            if (req.body[field] !== undefined) {
                user[field] = req.body[field]
            }
        })

        user.intakeCompleted = true
        await user.save()

        res.json({
            success: true,
            message: 'Diagnostic intake completed successfully',
            userData: user.getPublicProfile()
        })

    } catch (error) {
        console.error('Complete intake error:', error)
        res.status(500).json({
            success: false,
            message: 'Failed to complete intake'
        })
    }
}

// @desc    Get user dashboard data
// @route   POST /api/user/dashboard
// @access  Private
export const getUserDashboard = async (req, res) => {
    try {
        const userId = req.user._id

        // Get user's enrolled courses
        const enrollments = await Enrollment.find({ 
            user: userId, 
            status: 'active' 
        })
        .populate('course', 'title thumbnail stage category averageRating')
        .limit(6)

        // Get user's recent sessions
        const recentSessions = await Session.find({ 
            student: userId 
        })
        .populate('instructor', 'name profileImage rating')
        .sort({ scheduledDate: -1 })
        .limit(5)

        // Get user's progress summary
        const progressSummary = await Progress.getUserProgressSummary(userId)

        // Get upcoming sessions
        const upcomingSessions = await Session.getUpcoming(userId, 'student')

        // Get recent payments
        const recentPayments = await Payment.getUserPayments(userId, 5)

        // Calculate overall statistics
        const totalEnrollments = await Enrollment.countDocuments({ 
            user: userId 
        })
        
        const completedCourses = await Enrollment.countDocuments({ 
            user: userId, 
            status: 'completed' 
        })
        
        const totalSessions = await Session.countDocuments({ 
            student: userId 
        })

        res.json({
            success: true,
            dashboard: {
                user: req.user.getPublicProfile(),
                enrollments,
                recentSessions,
                upcomingSessions,
                progressSummary,
                recentPayments,
                statistics: {
                    totalEnrollments,
                    completedCourses,
                    totalSessions,
                    completionRate: totalEnrollments > 0 ? 
                        Math.round((completedCourses / totalEnrollments) * 100) : 0
                }
            }
        })

    } catch (error) {
        console.error('Dashboard error:', error)
        res.status(500).json({
            success: false,
            message: 'Failed to fetch dashboard data'
        })
    }
}

// @desc    Enroll in course
// @route   POST /api/user/enroll
// @access  Private
export const enrollInCourse = async (req, res) => {
    try {
        const { courseId, paymentId } = req.body
        const userId = req.user._id

        // Check if course exists
        const course = await Course.findById(courseId).populate('instructor')
        if (!course) {
            return res.status(404).json({
                success: false,
                message: 'Course not found'
            })
        }

        // Check if already enrolled
        const existingEnrollment = await Enrollment.findOne({
            user: userId,
            course: courseId
        })

        if (existingEnrollment) {
            return res.status(400).json({
                success: false,
                message: 'Already enrolled in this course'
            })
        }

        // Verify payment if required
        let paymentAmount = 0
        if (course.pricing.type === 'paid') {
            const payment = await Payment.findById(paymentId)
            if (!payment || payment.user.toString() !== userId.toString()) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid payment information'
                })
            }
            paymentAmount = payment.amount
        }

        // Create enrollment
        const enrollment = new Enrollment({
            user: userId,
            course: courseId,
            paymentId,
            amountPaid: paymentAmount,
            enrollmentType: course.pricing.type === 'free' ? 'free' : 'paid',
            validFrom: new Date(),
            isLifetime: true // Default to lifetime access
        })

        await enrollment.save()

        // Create progress tracking
        const progress = new Progress({
            user: userId,
            course: courseId,
            enrollment: enrollment._id,
            moduleProgress: course.modules.map((module, moduleIndex) => ({
                moduleId: module._id.toString(),
                moduleTitle: module.title,
                moduleIndex,
                lessonProgress: module.lessons.map((lesson, lessonIndex) => ({
                    lessonId: lesson._id.toString(),
                    lessonTitle: lesson.title,
                    lessonIndex,
                    lessonType: lesson.type
                }))
            }))
        })

        await progress.save()

        // Update course enrollment count
        await Course.findByIdAndUpdate(courseId, {
            $inc: { enrollmentCount: 1 }
        })

        res.json({
            success: true,
            message: 'Successfully enrolled in course',
            enrollment,
            progress
        })

    } catch (error) {
        console.error('Enrollment error:', error)
        res.status(500).json({
            success: false,
            message: 'Enrollment failed'
        })
    }
}

// @desc    Get user's enrolled courses
// @route   GET /api/user/my-courses
// @access  Private
export const getMyCourses = async (req, res) => {
    try {
        const userId = req.user._id
        const { status, stage } = req.query

        // Build query
        let query = { user: userId }
        if (status) query.status = status

        const enrollments = await Enrollment.find(query)
            .populate({
                path: 'course',
                match: stage ? { stage: parseInt(stage) } : {},
                populate: {
                    path: 'instructor',
                    select: 'name profileImage rating'
                }
            })
            .sort({ enrollmentDate: -1 })

        // Filter out null courses (when stage filter doesn't match)
        const validEnrollments = enrollments.filter(enrollment => enrollment.course)

        // Get progress for each course
        const coursesWithProgress = await Promise.all(
            validEnrollments.map(async (enrollment) => {
                const progress = await Progress.findOne({
                    user: userId,
                    course: enrollment.course._id
                })

                return {
                    enrollment,
                    course: enrollment.course,
                    progress: progress ? {
                        overallProgress: progress.overallProgress,
                        totalTimeSpent: progress.totalTimeSpent,
                        completionStatus: progress.status
                    } : null
                }
            })
        )

        res.json({
            success: true,
            courses: coursesWithProgress
        })

    } catch (error) {
        console.error('Get courses error:', error)
        res.status(500).json({
            success: false,
            message: 'Failed to fetch courses'
        })
    }
}

// @desc    Get user's sessions
// @route   GET /api/user/my-sessions
// @access  Private
export const getMySessions = async (req, res) => {
    try {
        const userId = req.user._id
        const { status, upcoming } = req.query

        let sessions
        
        if (upcoming === 'true') {
            sessions = await Session.getUpcoming(userId, 'student')
        } else {
            let query = { student: userId }
            if (status) query.status = status

            sessions = await Session.find(query)
                .populate('instructor', 'name profileImage rating')
                .sort({ scheduledDate: -1 })
                .limit(20)
        }

        res.json({
            success: true,
            sessions
        })

    } catch (error) {
        console.error('Get sessions error:', error)
        res.status(500).json({
            success: false,
            message: 'Failed to fetch sessions'
        })
    }
}

// @desc    Submit course review
// @route   POST /api/user/submit-review
// @access  Private
export const submitReview = async (req, res) => {
    try {
        const userId = req.user._id
        const {
            reviewType,
            courseId,
            instructorId,
            sessionId,
            rating,
            review,
            title,
            wouldRecommend,
            pros,
            cons
        } = req.body

        // Verify user has access to review the item
        let canReview = false
        let reviewTarget = {}

        if (reviewType === 'course' && courseId) {
            const enrollment = await Enrollment.findOne({
                user: userId,
                course: courseId
            })
            if (enrollment) {
                canReview = true
                reviewTarget.course = courseId
            }
        } else if (reviewType === 'instructor' && instructorId) {
            const session = await Session.findOne({
                student: userId,
                instructor: instructorId,
                status: 'completed'
            })
            if (session) {
                canReview = true
                reviewTarget.instructor = instructorId
            }
        } else if (reviewType === 'session' && sessionId) {
            const session = await Session.findOne({
                _id: sessionId,
                student: userId,
                status: 'completed'
            })
            if (session) {
                canReview = true
                reviewTarget.session = sessionId
            }
        }

        if (!canReview) {
            return res.status(403).json({
                success: false,
                message: 'You cannot review this item'
            })
        }

        // Check if already reviewed
        const existingReview = await Review.findOne({
            user: userId,
            reviewType,
            ...reviewTarget
        })

        if (existingReview) {
            return res.status(400).json({
                success: false,
                message: 'You have already reviewed this item'
            })
        }

        // Create new review
        const newReview = new Review({
            user: userId,
            reviewType,
            ...reviewTarget,
            rating,
            review,
            title,
            wouldRecommend,
            pros: pros || [],
            cons: cons || [],
            isVerified: true,
            verifiedPurchase: true
        })

        await newReview.save()

        // Update target item's rating
        if (reviewType === 'course') {
            const stats = await Review.getReviewStats(courseId, 'course')
            if (stats.length > 0) {
                await Course.findByIdAndUpdate(courseId, {
                    averageRating: stats[0].averageRating,
                    totalReviews: stats[0].totalReviews
                })
            }
        } else if (reviewType === 'instructor') {
            const stats = await Review.getReviewStats(instructorId, 'instructor')
            if (stats.length > 0) {
                await Instructor.findByIdAndUpdate(instructorId, {
                    rating: stats[0].averageRating,
                    totalReviews: stats[0].totalReviews
                })
            }
        }

        res.json({
            success: true,
            message: 'Review submitted successfully',
            review: newReview
        })

    } catch (error) {
        console.error('Submit review error:', error)
        res.status(500).json({
            success: false,
            message: 'Failed to submit review'
        })
    }
}

// @desc    Mark lesson as completed
// @route   POST /api/user/mark-lesson-completed
// @access  Private
export const markLessonCompleted = async (req, res) => {
    try {
        const userId = req.user._id
        const { courseId, moduleIndex, lessonIndex, timeSpent } = req.body

        const progress = await Progress.findOne({
            user: userId,
            course: courseId
        })

        if (!progress) {
            return res.status(404).json({
                success: false,
                message: 'Progress record not found'
            })
        }

        await progress.completeLesson(moduleIndex, lessonIndex, timeSpent || 0)

        res.json({
            success: true,
            message: 'Lesson marked as completed',
            progress: {
                overallProgress: progress.overallProgress,
                moduleProgress: progress.moduleProgress[moduleIndex]
            }
        })

    } catch (error) {
        console.error('Mark lesson completed error:', error)
        res.status(500).json({
            success: false,
            message: 'Failed to mark lesson as completed'
        })
    }
}

// @desc    Submit quiz attempt
// @route   POST /api/user/submit-quiz
// @access  Private
export const submitQuizAttempt = async (req, res) => {
    try {
        const userId = req.user._id
        const { courseId, moduleIndex, lessonIndex, answers, score, maxScore, timeSpent } = req.body

        const progress = await Progress.findOne({
            user: userId,
            course: courseId
        })

        if (!progress) {
            return res.status(404).json({
                success: false,
                message: 'Progress record not found'
            })
        }

        await progress.recordQuizAttempt(
            moduleIndex, 
            lessonIndex, 
            score, 
            maxScore, 
            timeSpent || 0, 
            answers
        )

        res.json({
            success: true,
            message: 'Quiz attempt recorded successfully',
            score,
            maxScore,
            percentage: Math.round((score / maxScore) * 100)
        })

    } catch (error) {
        console.error('Submit quiz error:', error)
        res.status(500).json({
            success: false,
            message: 'Failed to submit quiz'
        })
    }
}

// @desc    Change password
// @route   POST /api/user/change-password
// @access  Private
export const changePassword = async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body
        const userId = req.user._id

        const user = await User.findById(userId).select('+password')
        
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            })
        }

        // Verify current password
        const isCurrentPasswordValid = await user.comparePassword(currentPassword)
        if (!isCurrentPasswordValid) {
            return res.status(400).json({
                success: false,
                message: 'Current password is incorrect'
            })
        }

        // Update password
        user.password = newPassword
        await user.save()

        res.json({
            success: true,
            message: 'Password changed successfully'
        })

    } catch (error) {
        console.error('Change password error:', error)
        res.status(500).json({
            success: false,
            message: 'Failed to change password'
        })
    }
}

// @desc    Delete user account
// @route   DELETE /api/user/delete-account
// @access  Private
export const deleteAccount = async (req, res) => {
    try {
        const userId = req.user._id
        const { password } = req.body

        const user = await User.findById(userId).select('+password')
        
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            })
        }

        // Verify password
        const isPasswordValid = await user.comparePassword(password)
        if (!isPasswordValid) {
            return res.status(400).json({
                success: false,
                message: 'Password is incorrect'
            })
        }

        // Delete user data
        await Promise.all([
            Enrollment.deleteMany({ user: userId }),
            Progress.deleteMany({ user: userId }),
            Session.deleteMany({ student: userId }),
            Review.deleteMany({ user: userId })
        ])

        // Delete user
        await User.findByIdAndDelete(userId)

        res.json({
            success: true,
            message: 'Account deleted successfully'
        })

    } catch (error) {
        console.error('Delete account error:', error)
        res.status(500).json({
            success: false,
            message: 'Failed to delete account'
        })
    }
}