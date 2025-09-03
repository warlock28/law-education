import Instructor from '../models/instructorModel.js'
import Course from '../models/courseModel.js'
import Session from '../models/sessionModel.js'
import Payment from '../models/paymentModel.js'
import Review from '../models/reviewModel.js'
import User from '../models/userModel.js'
import { generateToken } from '../utils/generateToken.js'
import { sendEmail } from '../utils/sendEmail.js'
import { uploadToCloudinary, deleteFromCloudinary } from '../config/cloudinary.js'
import bcrypt from 'bcryptjs'
import crypto from 'crypto'

// @desc    Register new instructor
// @route   POST /api/instructor/register
// @access  Public
export const registerInstructor = async (req, res) => {
    try {
        const {
            name,
            email,
            password,
            phone,
            title,
            barNumber,
            barAdmissions,
            lawSchool,
            lawDegree,
            graduationYear,
            undergraduateSchool,
            undergraduateDegree,
            additionalCertifications,
            yearsOfExperience,
            practiceAreas,
            teachingSpecialties,
            teachingExperience,
            currentEmployer,
            position,
            bio,
            teachingPhilosophy,
            hourlyRate,
            packageRates,
            bankDetails,
            paypalEmail
        } = req.body

        // Check if instructor already exists
        const existingInstructor = await Instructor.findOne({ email })
        if (existingInstructor) {
            return res.status(400).json({
                success: false,
                message: 'Instructor already exists with this email'
            })
        }

        // Create new instructor
        const instructor = new Instructor({
            name,
            email,
            password,
            phone,
            title,
            barNumber,
            barAdmissions: barAdmissions || [],
            lawSchool,
            lawDegree,
            graduationYear,
            undergraduateSchool,
            undergraduateDegree,
            additionalCertifications: additionalCertifications || [],
            yearsOfExperience,
            practiceAreas: practiceAreas || [],
            teachingSpecialties: teachingSpecialties || [],
            teachingExperience,
            currentEmployer,
            position,
            bio,
            teachingPhilosophy,
            hourlyRate,
            packageRates,
            bankDetails,
            paypalEmail,
            verificationStatus: 'Pending'
        })

        await instructor.save()

        // Send welcome email
        try {
            await sendEmail({
                email: instructor.email,
                subject: 'Welcome to Law Education Platform - Instructor Application',
                message: `Welcome ${instructor.name}! Your instructor application has been submitted and is under review. We'll notify you once the verification process is complete.`
            })
        } catch (error) {
            console.error('Email sending failed:', error)
        }

        const token = generateToken(instructor._id, 'instructor')

        res.status(201).json({
            success: true,
            message: 'Instructor registration successful. Your application is under review.',
            token,
            instructor: instructor.getPublicProfile()
        })

    } catch (error) {
        console.error('Instructor registration error:', error)
        res.status(500).json({
            success: false,
            message: 'Registration failed',
            error: error.message
        })
    }
}

// @desc    Login instructor
// @route   POST /api/instructor/login
// @access  Public
export const loginInstructor = async (req, res) => {
    try {
        const { email, password } = req.body

        // Find instructor and include password for comparison
        const instructor = await Instructor.findOne({ email }).select('+password')
        
        if (!instructor) {
            return res.status(401).json({
                success: false,
                message: 'Invalid email or password'
            })
        }

        // Check password
        const isPasswordValid = await instructor.comparePassword(password)
        if (!isPasswordValid) {
            return res.status(401).json({
                success: false,
                message: 'Invalid email or password'
            })
        }

        // Check if account is active
        if (!instructor.isActive) {
            return res.status(401).json({
                success: false,
                message: 'Account is deactivated. Please contact support.'
            })
        }

        // Update last login
        instructor.lastLogin = new Date()
        await instructor.save({ validateBeforeSave: false })

        const token = generateToken(instructor._id, 'instructor')

        res.json({
            success: true,
            message: 'Login successful',
            token,
            instructor: instructor.getPublicProfile()
        })

    } catch (error) {
        console.error('Instructor login error:', error)
        res.status(500).json({
            success: false,
            message: 'Login failed',
            error: error.message
        })
    }
}

// @desc    Get instructor profile
// @route   GET /api/instructor/profile
// @access  Private
export const getInstructorProfile = async (req, res) => {
    try {
        const instructor = await Instructor.findById(req.instructor._id)
        
        if (!instructor) {
            return res.status(404).json({
                success: false,
                message: 'Instructor not found'
            })
        }

        res.json({
            success: true,
            instructorData: instructor.getPublicProfile()
        })

    } catch (error) {
        console.error('Get instructor profile error:', error)
        res.status(500).json({
            success: false,
            message: 'Failed to fetch profile'
        })
    }
}

// @desc    Update instructor profile
// @route   PUT /api/instructor/profile
// @access  Private
export const updateInstructorProfile = async (req, res) => {
    try {
        const instructor = await Instructor.findById(req.instructor._id)
        
        if (!instructor) {
            return res.status(404).json({
                success: false,
                message: 'Instructor not found'
            })
        }

        // Handle profile image upload
        if (req.file) {
            try {
                // Delete old image if exists
                if (instructor.profileImage && instructor.profileImage.public_id) {
                    await deleteFromCloudinary(instructor.profileImage.public_id)
                }

                // Upload new image
                const result = await uploadToCloudinary(req.file.path, {
                    folder: 'law-education/instructors',
                    transformation: [
                        { width: 300, height: 300, crop: 'fill' }
                    ]
                })

                instructor.profileImage = {
                    public_id: result.public_id,
                    url: result.secure_url
                }
            } catch (uploadError) {
                console.error('Image upload error:', uploadError)
            }
        }

        // Update instructor fields
        const allowedUpdates = [
            'name', 'phone', 'bio', 'teachingPhilosophy', 'currentEmployer',
            'position', 'hourlyRate', 'packageRates', 'practiceAreas',
            'teachingSpecialties', 'additionalCertifications', 'paypalEmail',
            'availability', 'isAcceptingStudents', 'maxStudentsPerWeek',
            'preferredSessionTypes'
        ]

        allowedUpdates.forEach(field => {
            if (req.body[field] !== undefined) {
                instructor[field] = req.body[field]
            }
        })

        await instructor.save()

        res.json({
            success: true,
            message: 'Profile updated successfully',
            instructorData: instructor.getPublicProfile()
        })

    } catch (error) {
        console.error('Update instructor profile error:', error)
        res.status(500).json({
            success: false,
            message: 'Failed to update profile'
        })
    }
}

// @desc    Upload verification documents
// @route   POST /api/instructor/upload-documents
// @access  Private
export const uploadVerificationDocuments = async (req, res) => {
    try {
        const instructor = await Instructor.findById(req.instructor._id)
        
        if (!instructor) {
            return res.status(404).json({
                success: false,
                message: 'Instructor not found'
            })
        }

        if (!req.files || req.files.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'No files uploaded'
            })
        }

        // Upload documents to Cloudinary
        const uploadedDocs = []
        
        for (const file of req.files) {
            try {
                const result = await uploadToCloudinary(file.path, {
                    folder: 'law-education/documents',
                    resource_type: 'auto'
                })

                uploadedDocs.push({
                    type: req.body.documentType || 'Other',
                    public_id: result.public_id,
                    url: result.secure_url,
                    uploadDate: new Date()
                })
            } catch (uploadError) {
                console.error('Document upload error:', uploadError)
            }
        }

        // Add to instructor's documents
        instructor.verificationDocuments.push(...uploadedDocs)
        
        // Update verification status if documents are uploaded
        if (instructor.verificationStatus === 'Pending' && instructor.verificationDocuments.length > 0) {
            instructor.verificationStatus = 'Under Review'
        }

        await instructor.save()

        res.json({
            success: true,
            message: 'Documents uploaded successfully',
            uploadedDocuments: uploadedDocs
        })

    } catch (error) {
        console.error('Upload documents error:', error)
        res.status(500).json({
            success: false,
            message: 'Failed to upload documents'
        })
    }
}

// @desc    Get instructor dashboard
// @route   GET /api/instructor/dashboard
// @access  Private
export const getInstructorDashboard = async (req, res) => {
    try {
        const instructorId = req.instructor._id

        // Get instructor's courses
        const courses = await Course.find({ 
            instructor: instructorId,
            status: { $in: ['published', 'draft'] }
        }).limit(5)

        // Get instructor's sessions
        const upcomingSessions = await Session.find({
            instructor: instructorId,
            status: { $in: ['scheduled', 'confirmed'] },
            startTime: { $gte: new Date() }
        })
        .populate('student', 'name profileImage')
        .sort({ startTime: 1 })
        .limit(10)

        const recentSessions = await Session.find({
            instructor: instructorId,
            status: 'completed'
        })
        .populate('student', 'name profileImage')
        .sort({ completedAt: -1 })
        .limit(5)

        // Get earnings data
        const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
        const earnings = await Payment.getInstructorEarnings(instructorId, thirtyDaysAgo, new Date())

        // Get reviews
        const reviews = await Review.find({
            instructor: instructorId,
            status: 'approved'
        })
        .populate('user', 'name profileImage')
        .sort({ createdAt: -1 })
        .limit(5)

        // Calculate statistics
        const totalSessions = await Session.countDocuments({
            instructor: instructorId,
            status: 'completed'
        })

        const totalStudents = await Session.distinct('student', {
            instructor: instructorId
        }).length

        const totalEarnings = await Payment.aggregate([
            {
                $match: {
                    instructor: instructorId,
                    status: 'completed'
                }
            },
            {
                $group: {
                    _id: null,
                    total: { $sum: '$amount' }
                }
            }
        ])

        const averageRating = await Review.aggregate([
            {
                $match: {
                    instructor: instructorId,
                    status: 'approved'
                }
            },
            {
                $group: {
                    _id: null,
                    avgRating: { $avg: '$rating.overall' },
                    totalReviews: { $sum: 1 }
                }
            }
        ])

        res.json({
            success: true,
            dashboard: {
                instructor: req.instructor.getPublicProfile(),
                courses,
                upcomingSessions,
                recentSessions,
                reviews,
                earnings: earnings[0] || {},
                statistics: {
                    totalSessions,
                    totalStudents,
                    totalEarnings: totalEarnings[0]?.total || 0,
                    averageRating: averageRating[0]?.avgRating || 0,
                    totalReviews: averageRating[0]?.totalReviews || 0
                }
            }
        })

    } catch (error) {
        console.error('Instructor dashboard error:', error)
        res.status(500).json({
            success: false,
            message: 'Failed to fetch dashboard data'
        })
    }
}

// @desc    Get instructor's students
// @route   GET /api/instructor/students
// @access  Private
export const getInstructorStudents = async (req, res) => {
    try {
        const instructorId = req.instructor._id

        // Get unique students from sessions
        const students = await Session.aggregate([
            {
                $match: {
                    instructor: instructorId,
                    status: { $in: ['scheduled', 'confirmed', 'completed'] }
                }
            },
            {
                $group: {
                    _id: '$student',
                    totalSessions: { $sum: 1 },
                    completedSessions: {
                        $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] }
                    },
                    lastSession: { $max: '$scheduledDate' },
                    totalPaid: { $sum: '$pricing.finalAmount' }
                }
            },
            {
                $lookup: {
                    from: 'users',
                    localField: '_id',
                    foreignField: '_id',
                    as: 'studentInfo'
                }
            },
            {
                $unwind: '$studentInfo'
            },
            {
                $project: {
                    student: {
                        _id: '$studentInfo._id',
                        name: '$studentInfo.name',
                        email: '$studentInfo.email',
                        profileImage: '$studentInfo.profileImage',
                        currentStatus: '$studentInfo.currentStatus'
                    },
                    totalSessions: 1,
                    completedSessions: 1,
                    lastSession: 1,
                    totalPaid: 1
                }
            },
            {
                $sort: { lastSession: -1 }
            }
        ])

        res.json({
            success: true,
            students
        })

    } catch (error) {
        console.error('Get instructor students error:', error)
        res.status(500).json({
            success: false,
            message: 'Failed to fetch students'
        })
    }
}

// @desc    Set instructor availability
// @route   PUT /api/instructor/availability
// @access  Private
export const setAvailability = async (req, res) => {
    try {
        const instructor = await Instructor.findById(req.instructor._id)
        
        if (!instructor) {
            return res.status(404).json({
                success: false,
                message: 'Instructor not found'
            })
        }

        const { timezone, schedule } = req.body

        instructor.availability = {
            timezone: timezone || instructor.availability.timezone,
            schedule: schedule || instructor.availability.schedule
        }

        await instructor.save()

        res.json({
            success: true,
            message: 'Availability updated successfully',
            availability: instructor.availability
        })

    } catch (error) {
        console.error('Set availability error:', error)
        res.status(500).json({
            success: false,
            message: 'Failed to update availability'
        })
    }
}

// @desc    Get instructor earnings
// @route   GET /api/instructor/earnings
// @access  Private
export const getInstructorEarnings = async (req, res) => {
    try {
        const instructorId = req.instructor._id
        const { startDate, endDate, period = 'month' } = req.query

        let start = startDate ? new Date(startDate) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
        let end = endDate ? new Date(endDate) : new Date()

        // Get earnings breakdown
        const earnings = await Payment.getInstructorEarnings(instructorId, start, end)

        // Get payment summary
        const paymentSummary = await Payment.aggregate([
            {
                $match: {
                    instructor: instructorId,
                    status: 'completed',
                    paymentDate: { $gte: start, $lte: end }
                }
            },
            {
                $group: {
                    _id: null,
                    totalEarnings: { $sum: '$amount' },
                    totalSessions: { $sum: 1 },
                    averageSessionAmount: { $avg: '$amount' }
                }
            }
        ])

        // Get pending payments
        const pendingPayments = await Payment.find({
            instructor: instructorId,
            status: 'pending'
        }).populate('session', 'title scheduledDate')

        res.json({
            success: true,
            earnings: {
                breakdown: earnings,
                summary: paymentSummary[0] || {
                    totalEarnings: 0,
                    totalSessions: 0,
                    averageSessionAmount: 0
                },
                pending: pendingPayments
            }
        })

    } catch (error) {
        console.error('Get earnings error:', error)
        res.status(500).json({
            success: false,
            message: 'Failed to fetch earnings'
        })
    }
}

// @desc    Update session status by instructor
// @route   PUT /api/instructor/session/:sessionId
// @access  Private
export const updateSessionStatus = async (req, res) => {
    try {
        const { sessionId } = req.params
        const { status, notes, feedback } = req.body
        const instructorId = req.instructor._id

        const session = await Session.findOne({
            _id: sessionId,
            instructor: instructorId
        })

        if (!session) {
            return res.status(404).json({
                success: false,
                message: 'Session not found'
            })
        }

        // Update session status
        session.status = status

        // Add instructor notes and feedback
        if (notes) {
            session.instructorNotes.afterSession = notes
        }

        if (feedback && status === 'completed') {
            session.instructorNotes = {
                ...session.instructorNotes,
                ...feedback
            }
        }

        // Mark attendance if session is completed
        if (status === 'completed') {
            session.attendance.instructorJoined = true
            session.attendance.actualDuration = session.duration
        }

        await session.save()

        res.json({
            success: true,
            message: 'Session updated successfully',
            session
        })

    } catch (error) {
        console.error('Update session error:', error)
        res.status(500).json({
            success: false,
            message: 'Failed to update session'
        })
    }
}

// @desc    Respond to review
// @route   POST /api/instructor/respond-review/:reviewId
// @access  Private
export const respondToReview = async (req, res) => {
    try {
        const { reviewId } = req.params
        const { response } = req.body
        const instructorId = req.instructor._id

        const review = await Review.findOne({
            _id: reviewId,
            instructor: instructorId
        })

        if (!review) {
            return res.status(404).json({
                success: false,
                message: 'Review not found'
            })
        }

        await review.addInstructorResponse(response, instructorId)

        res.json({
            success: true,
            message: 'Response added successfully'
        })

    } catch (error) {
        console.error('Respond to review error:', error)
        res.status(500).json({
            success: false,
            message: 'Failed to respond to review'
        })
    }
}

// @desc    Get instructor analytics
// @route   GET /api/instructor/analytics
// @access  Private
export const getInstructorAnalytics = async (req, res) => {
    try {
        const instructorId = req.instructor._id
        const { period = '30d' } = req.query

        // Calculate date range
        let startDate = new Date()
        switch (period) {
            case '7d':
                startDate = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
                break
            case '30d':
                startDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
                break
            case '90d':
                startDate = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000)
                break
            case '1y':
                startDate = new Date(Date.now() - 365 * 24 * 60 * 60 * 1000)
                break
        }

        // Session analytics
        const sessionAnalytics = await Session.aggregate([
            {
                $match: {
                    instructor: instructorId,
                    scheduledDate: { $gte: startDate }
                }
            },
            {
                $group: {
                    _id: '$status',
                    count: { $sum: 1 }
                }
            }
        ])

        // Revenue analytics
        const revenueAnalytics = await Payment.aggregate([
            {
                $match: {
                    instructor: instructorId,
                    status: 'completed',
                    paymentDate: { $gte: startDate }
                }
            },
            {
                $group: {
                    _id: {
                        $dateToString: { format: '%Y-%m-%d', date: '$paymentDate' }
                    },
                    revenue: { $sum: '$amount' },
                    sessions: { $sum: 1 }
                }
            },
            {
                $sort: { '_id': 1 }
            }
        ])

        // Student engagement
        const studentEngagement = await Session.aggregate([
            {
                $match: {
                    instructor: instructorId,
                    status: 'completed',
                    scheduledDate: { $gte: startDate }
                }
            },
            {
                $group: {
                    _id: '$student',
                    sessions: { $sum: 1 },
                    totalRating: { $avg: '$studentRating.overall' }
                }
            }
        ])

        res.json({
            success: true,
            analytics: {
                sessions: sessionAnalytics,
                revenue: revenueAnalytics,
                students: {
                    totalActive: studentEngagement.length,
                    engagement: studentEngagement
                }
            }
        })

    } catch (error) {
        console.error('Get analytics error:', error)
        res.status(500).json({
            success: false,
            message: 'Failed to fetch analytics'
        })
    }
}