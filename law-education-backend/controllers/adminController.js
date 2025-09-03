import User from '../models/userModel.js'
import Instructor from '../models/instructorModel.js'
import Course from '../models/courseModel.js'
import Session from '../models/sessionModel.js'
import Payment from '../models/paymentModel.js'
import Review from '../models/reviewModel.js'
import Enrollment from '../models/enrollmentModel.js'
import Progress from '../models/progressModel.js'
import { generateAdminToken, DEFAULT_ADMIN } from '../middleware/adminAuth.js'
import { sendEmail } from '../utils/sendEmail.js'
import bcrypt from 'bcryptjs'

// @desc    Admin login
// @route   POST /api/admin/login
// @access  Public
export const adminLogin = async (req, res) => {
    try {
        const { email, password } = req.body

        // For development, use default admin credentials
        if (email === DEFAULT_ADMIN.email && password === DEFAULT_ADMIN.password) {
            const adminData = {
                _id: 'admin_default',
                email: DEFAULT_ADMIN.email,
                name: DEFAULT_ADMIN.name,
                role: DEFAULT_ADMIN.role
            }

            const token = generateAdminToken(adminData)

            return res.json({
                success: true,
                message: 'Admin login successful',
                token,
                admin: adminData
            })
        }

        // In production, you would check against an Admin model
        return res.status(401).json({
            success: false,
            message: 'Invalid admin credentials'
        })

    } catch (error) {
        console.error('Admin login error:', error)
        res.status(500).json({
            success: false,
            message: 'Login failed',
            error: error.message
        })
    }
}

// @desc    Verify admin token
// @route   POST /api/admin/verify
// @access  Private (Admin)
export const verifyAdminToken = async (req, res) => {
    try {
        res.json({
            success: true,
            message: 'Token is valid',
            admin: req.admin
        })
    } catch (error) {
        console.error('Token verification error:', error)
        res.status(500).json({
            success: false,
            message: 'Token verification failed'
        })
    }
}

// @desc    Get admin dashboard statistics
// @route   GET /api/admin/dashboard/stats
// @access  Private (Admin)
export const getDashboardStats = async (req, res) => {
    try {
        const { timeRange = '30d' } = req.query

        // Calculate date ranges
        const now = new Date()
        let startDate = new Date()
        
        switch (timeRange) {
            case '7d':
                startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
                break
            case '30d':
                startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
                break
            case '90d':
                startDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000)
                break
            case '1y':
                startDate = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000)
                break
        }

        // Get total counts
        const totalUsers = await User.countDocuments({ isActive: true })
        const totalInstructors = await Instructor.countDocuments({ isActive: true })
        const activeInstructors = await Instructor.countDocuments({ 
            isActive: true, 
            isVerified: true,
            isAcceptingStudents: true 
        })
        const publishedCourses = await Course.countDocuments({ 
            status: 'published', 
            isActive: true 
        })
        const pendingInstructors = await Instructor.countDocuments({ 
            verificationStatus: 'Pending' 
        })

        // Get growth statistics
        const newUsersThisPeriod = await User.countDocuments({
            createdAt: { $gte: startDate },
            isActive: true
        })
        
        const newInstructorsThisPeriod = await Instructor.countDocuments({
            createdAt: { $gte: startDate },
            isActive: true
        })

        const newCoursesThisPeriod = await Course.countDocuments({
            createdAt: { $gte: startDate },
            status: 'published'
        })

        // Calculate growth percentages (comparing to previous period)
        const previousPeriodStart = new Date(startDate.getTime() - (now.getTime() - startDate.getTime()))
        
        const previousUsers = await User.countDocuments({
            createdAt: { $gte: previousPeriodStart, $lt: startDate },
            isActive: true
        })
        
        const previousInstructors = await Instructor.countDocuments({
            createdAt: { $gte: previousPeriodStart, $lt: startDate },
            isActive: true
        })

        const previousCourses = await Course.countDocuments({
            createdAt: { $gte: previousPeriodStart, $lt: startDate },
            status: 'published'
        })

        // Calculate percentage growth
        const userGrowth = previousUsers > 0 ? 
            Math.round(((newUsersThisPeriod - previousUsers) / previousUsers) * 100) : 100
        const instructorGrowth = previousInstructors > 0 ? 
            Math.round(((newInstructorsThisPeriod - previousInstructors) / previousInstructors) * 100) : 100
        const courseGrowth = previousCourses > 0 ? 
            Math.round(((newCoursesThisPeriod - previousCourses) / previousCourses) * 100) : 100

        // Get revenue data
        const revenueData = await Payment.aggregate([
            {
                $match: {
                    status: 'completed',
                    paymentDate: { $gte: startDate }
                }
            },
            {
                $group: {
                    _id: null,
                    totalRevenue: { $sum: '$amount' },
                    totalTransactions: { $sum: 1 },
                    averageTransaction: { $avg: '$amount' }
                }
            }
        ])

        const monthlyRevenue = revenueData.length > 0 ? revenueData[0].totalRevenue : 0

        // Get previous period revenue for comparison
        const previousRevenueData = await Payment.aggregate([
            {
                $match: {
                    status: 'completed',
                    paymentDate: { $gte: previousPeriodStart, $lt: startDate }
                }
            },
            {
                $group: {
                    _id: null,
                    totalRevenue: { $sum: '$amount' }
                }
            }
        ])

        const previousRevenue = previousRevenueData.length > 0 ? previousRevenueData[0].totalRevenue : 0
        const revenueGrowth = previousRevenue > 0 ? 
            Math.round(((monthlyRevenue - previousRevenue) / previousRevenue) * 100) : 100

        // Get session statistics
        const activeSessions = await Session.countDocuments({
            status: { $in: ['scheduled', 'confirmed', 'in_progress'] },
            startTime: { $gte: now }
        })

        const completedSessions = await Session.countDocuments({
            status: 'completed',
            completedAt: { $gte: startDate }
        })

        const previousSessions = await Session.countDocuments({
            status: 'completed',
            completedAt: { $gte: previousPeriodStart, $lt: startDate }
        })

        const sessionGrowth = previousSessions > 0 ? 
            Math.round(((completedSessions - previousSessions) / previousSessions) * 100) : 100

        // Get recent activities
        const recentActivities = await getRecentActivities(10)

        // Get pending payments
        const pendingPayments = await Payment.countDocuments({
            status: 'pending'
        })

        res.json({
            success: true,
            stats: {
                totalUsers,
                activeInstructors,
                publishedCourses,
                monthlyRevenue,
                activeSessions,
                pendingInstructors,
                pendingPayments,
                userGrowth,
                instructorGrowth,
                courseGrowth,
                revenueGrowth,
                sessionGrowth,
                recentActivities
            }
        })

    } catch (error) {
        console.error('Dashboard stats error:', error)
        res.status(500).json({
            success: false,
            message: 'Failed to fetch dashboard statistics'
        })
    }
}

// @desc    Get recent activities
// @route   GET /api/admin/dashboard/activity
// @access  Private (Admin)
export const getRecentActivity = async (req, res) => {
    try {
        const { limit = 20 } = req.query
        const activities = await getRecentActivities(parseInt(limit))

        res.json({
            success: true,
            activities
        })

    } catch (error) {
        console.error('Recent activity error:', error)
        res.status(500).json({
            success: false,
            message: 'Failed to fetch recent activities'
        })
    }
}

// Helper function to get recent activities
const getRecentActivities = async (limit = 10) => {
    try {
        const activities = []

        // Recent user registrations
        const newUsers = await User.find({ isActive: true })
            .sort({ createdAt: -1 })
            .limit(5)
            .select('name email createdAt')

        newUsers.forEach(user => {
            activities.push({
                type: 'user_registration',
                title: 'New Student Registration',
                message: `${user.name} joined the platform`,
                createdAt: user.createdAt,
                read: false
            })
        })

        // Recent instructor applications
        const newInstructors = await Instructor.find({ verificationStatus: 'Pending' })
            .sort({ createdAt: -1 })
            .limit(3)
            .select('name email createdAt')

        newInstructors.forEach(instructor => {
            activities.push({
                type: 'instructor_application',
                title: 'New Instructor Application',
                message: `${instructor.name} applied to become an instructor`,
                createdAt: instructor.createdAt,
                read: false
            })
        })

        // Recent course creations
        const newCourses = await Course.find({ status: { $in: ['draft', 'under_review'] } })
            .sort({ createdAt: -1 })
            .limit(3)
            .populate('instructor', 'name')
            .select('title instructor createdAt')

        newCourses.forEach(course => {
            activities.push({
                type: 'course_creation',
                title: 'New Course Created',
                message: `${course.instructor.name} created "${course.title}"`,
                createdAt: course.createdAt,
                read: false
            })
        })

        // Recent payments
        const recentPayments = await Payment.find({ status: 'completed' })
            .sort({ paymentDate: -1 })
            .limit(5)
            .populate('user', 'name')
            .select('amount user paymentDate paymentType')

        recentPayments.forEach(payment => {
            activities.push({
                type: 'payment_completed',
                title: 'Payment Completed',
                message: `${payment.user.name} paid $${payment.amount} for ${payment.paymentType.replace('_', ' ')}`,
                createdAt: payment.paymentDate,
                read: false
            })
        })

        // Sort all activities by date and limit
        return activities
            .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
            .slice(0, limit)

    } catch (error) {
        console.error('Get recent activities error:', error)
        return []
    }
}

// @desc    Get all users for admin management
// @route   GET /api/admin/users
// @access  Private (Admin)
export const getUsers = async (req, res) => {
    try {
        const { 
            page = 1, 
            limit = 25, 
            search, 
            status, 
            stage,
            subscriptionType,
            sortBy = 'createdAt',
            sortOrder = 'desc' 
        } = req.query

        // Build query
        let query = {}
        
        if (search) {
            query.$or = [
                { name: { $regex: search, $options: 'i' } },
                { email: { $regex: search, $options: 'i' } }
            ]
        }
        
        if (status) {
            query.isActive = status === 'active'
        }
        
        if (stage) {
            query.currentStatus = stage
        }
        
        if (subscriptionType) {
            query.subscriptionType = subscriptionType
        }

        // Build sort object
        const sort = {}
        sort[sortBy] = sortOrder === 'desc' ? -1 : 1

        // Execute query with pagination
        const users = await User.find(query)
            .sort(sort)
            .limit(limit * 1)
            .skip((page - 1) * limit)
            .select('-password')

        const totalUsers = await User.countDocuments(query)

        res.json({
            success: true,
            users,
            pagination: {
                currentPage: page,
                totalPages: Math.ceil(totalUsers / limit),
                totalUsers,
                hasMore: page < Math.ceil(totalUsers / limit)
            }
        })

    } catch (error) {
        console.error('Get users error:', error)
        res.status(500).json({
            success: false,
            message: 'Failed to fetch users'
        })
    }
}

// @desc    Get user details
// @route   GET /api/admin/users/:userId
// @access  Private (Admin)
export const getUserDetails = async (req, res) => {
    try {
        const { userId } = req.params

        const user = await User.findById(userId).select('-password')
        
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            })
        }

        // Get user's enrollments
        const enrollments = await Enrollment.find({ user: userId })
            .populate('course', 'title stage category')
            .sort({ enrollmentDate: -1 })

        // Get user's sessions
        const sessions = await Session.find({ student: userId })
            .populate('instructor', 'name')
            .sort({ scheduledDate: -1 })
            .limit(10)

        // Get user's payments
        const payments = await Payment.find({ user: userId })
            .sort({ paymentDate: -1 })
            .limit(10)

        // Get user's progress summary
        const progressSummary = await Progress.getUserProgressSummary(userId)

        res.json({
            success: true,
            userDetails: {
                user,
                enrollments,
                sessions,
                payments,
                progressSummary
            }
        })

    } catch (error) {
        console.error('Get user details error:', error)
        res.status(500).json({
            success: false,
            message: 'Failed to fetch user details'
        })
    }
}

// @desc    Update user status
// @route   PUT /api/admin/users/:userId
// @access  Private (Admin)
export const updateUser = async (req, res) => {
    try {
        const { userId } = req.params
        const { isActive, subscriptionType, notes } = req.body

        const user = await User.findById(userId)
        
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            })
        }

        // Update user fields
        if (isActive !== undefined) user.isActive = isActive
        if (subscriptionType) user.subscriptionType = subscriptionType

        await user.save()

        // Send notification if account status changed
        if (isActive !== undefined) {
            try {
                const statusMessage = isActive ? 'activated' : 'deactivated'
                await sendEmail({
                    email: user.email,
                    subject: `Account ${statusMessage}`,
                    message: `Your Law Education Platform account has been ${statusMessage}.`
                })
            } catch (emailError) {
                console.error('Failed to send status notification:', emailError)
            }
        }

        res.json({
            success: true,
            message: 'User updated successfully',
            user: user.getPublicProfile()
        })

    } catch (error) {
        console.error('Update user error:', error)
        res.status(500).json({
            success: false,
            message: 'Failed to update user'
        })
    }
}

// @desc    Suspend user account
// @route   POST /api/admin/users/:userId/suspend
// @access  Private (Admin)
export const suspendUser = async (req, res) => {
    try {
        const { userId } = req.params
        const { reason } = req.body

        const user = await User.findById(userId)
        
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            })
        }

        user.isActive = false
        await user.save()

        // Send suspension notification
        try {
            await sendEmail({
                email: user.email,
                subject: 'Account Suspended',
                message: `Your account has been suspended. Reason: ${reason || 'Terms of service violation'}. Please contact support for more information.`
            })
        } catch (emailError) {
            console.error('Failed to send suspension notification:', emailError)
        }

        res.json({
            success: true,
            message: 'User suspended successfully'
        })

    } catch (error) {
        console.error('Suspend user error:', error)
        res.status(500).json({
            success: false,
            message: 'Failed to suspend user'
        })
    }
}

// @desc    Delete user account
// @route   DELETE /api/admin/users/:userId
// @access  Private (Admin)
export const deleteUser = async (req, res) => {
    try {
        const { userId } = req.params

        const user = await User.findById(userId)
        
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            })
        }

        // Delete related data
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
            message: 'User deleted successfully'
        })

    } catch (error) {
        console.error('Delete user error:', error)
        res.status(500).json({
            success: false,
            message: 'Failed to delete user'
        })
    }
}

// @desc    Get all instructors for admin management
// @route   GET /api/admin/instructors
// @access  Private (Admin)
export const getInstructors = async (req, res) => {
    try {
        const { 
            page = 1, 
            limit = 25, 
            search, 
            status, 
            verificationStatus,
            sortBy = 'createdAt',
            sortOrder = 'desc' 
        } = req.query

        // Build query
        let query = {}
        
        if (search) {
            query.$or = [
                { name: { $regex: search, $options: 'i' } },
                { email: { $regex: search, $options: 'i' } }
            ]
        }
        
        if (status) {
            query.isActive = status === 'active'
        }
        
        if (verificationStatus) {
            query.verificationStatus = verificationStatus
        }

        // Build sort object
        const sort = {}
        sort[sortBy] = sortOrder === 'desc' ? -1 : 1

        // Execute query with pagination
        const instructors = await Instructor.find(query)
            .sort(sort)
            .limit(limit * 1)
            .skip((page - 1) * limit)
            .select('-password -bankDetails')

        const totalInstructors = await Instructor.countDocuments(query)

        res.json({
            success: true,
            instructors,
            pagination: {
                currentPage: page,
                totalPages: Math.ceil(totalInstructors / limit),
                totalInstructors,
                hasMore: page < Math.ceil(totalInstructors / limit)
            }
        })

    } catch (error) {
        console.error('Get instructors error:', error)
        res.status(500).json({
            success: false,
            message: 'Failed to fetch instructors'
        })
    }
}

// @desc    Verify instructor
// @route   POST /api/admin/instructors/:instructorId/verify
// @access  Private (Admin)
export const verifyInstructor = async (req, res) => {
    try {
        const { instructorId } = req.params
        const { notes } = req.body

        const instructor = await Instructor.findById(instructorId)
        
        if (!instructor) {
            return res.status(404).json({
                success: false,
                message: 'Instructor not found'
            })
        }

        instructor.isVerified = true
        instructor.verificationStatus = 'Approved'
        instructor.verifiedAt = new Date()
        instructor.verifiedBy = req.admin._id
        instructor.verificationNotes = notes

        await instructor.save()

        // Send approval notification
        try {
            await sendEmail({
                email: instructor.email,
                subject: 'Instructor Application Approved',
                message: `Congratulations ${instructor.name}! Your instructor application has been approved. You can now start creating courses and accepting students.`
            })
        } catch (emailError) {
            console.error('Failed to send approval notification:', emailError)
        }

        res.json({
            success: true,
            message: 'Instructor verified successfully',
            instructor: instructor.getPublicProfile()
        })

    } catch (error) {
        console.error('Verify instructor error:', error)
        res.status(500).json({
            success: false,
            message: 'Failed to verify instructor'
        })
    }
}

// @desc    Reject instructor application
// @route   POST /api/admin/instructors/:instructorId/reject
// @access  Private (Admin)
export const rejectInstructor = async (req, res) => {
    try {
        const { instructorId } = req.params
        const { reason } = req.body

        const instructor = await Instructor.findById(instructorId)
        
        if (!instructor) {
            return res.status(404).json({
                success: false,
                message: 'Instructor not found'
            })
        }

        instructor.verificationStatus = 'Rejected'
        instructor.verificationNotes = reason

        await instructor.save()

        // Send rejection notification
        try {
            await sendEmail({
                email: instructor.email,
                subject: 'Instructor Application Update',
                message: `Thank you for your interest in becoming an instructor. Unfortunately, we cannot approve your application at this time. Reason: ${reason}`
            })
        } catch (emailError) {
            console.error('Failed to send rejection notification:', emailError)
        }

        res.json({
            success: true,
            message: 'Instructor application rejected'
        })

    } catch (error) {
        console.error('Reject instructor error:', error)
        res.status(500).json({
            success: false,
            message: 'Failed to reject instructor'
        })
    }
}

// @desc    Get all courses for admin management
// @route   GET /api/admin/courses
// @access  Private (Admin)
export const getCourses = async (req, res) => {
    try {
        const { 
            page = 1, 
            limit = 25, 
            search, 
            status, 
            stage,
            sortBy = 'createdAt',
            sortOrder = 'desc' 
        } = req.query

        // Build query
        let query = {}
        
        if (search) {
            query.$or = [
                { title: { $regex: search, $options: 'i' } },
                { description: { $regex: search, $options: 'i' } }
            ]
        }
        
        if (status) {
            query.status = status
        }
        
        if (stage) {
            query.stage = parseInt(stage)
        }

        // Build sort object
        const sort = {}
        sort[sortBy] = sortOrder === 'desc' ? -1 : 1

        // Execute query with pagination
        const courses = await Course.find(query)
            .populate('instructor', 'name email')
            .sort(sort)
            .limit(limit * 1)
            .skip((page - 1) * limit)

        const totalCourses = await Course.countDocuments(query)

        res.json({
            success: true,
            courses,
            pagination: {
                currentPage: page,
                totalPages: Math.ceil(totalCourses / limit),
                totalCourses,
                hasMore: page < Math.ceil(totalCourses / limit)
            }
        })

    } catch (error) {
        console.error('Get courses error:', error)
        res.status(500).json({
            success: false,
            message: 'Failed to fetch courses'
        })
    }
}

// @desc    Update course status
// @route   PUT /api/admin/courses/:courseId
// @access  Private (Admin)
export const updateCourse = async (req, res) => {
    try {
        const { courseId } = req.params
        const { status, isFeatured, notes } = req.body

        const course = await Course.findById(courseId).populate('instructor')
        
        if (!course) {
            return res.status(404).json({
                success: false,
                message: 'Course not found'
            })
        }

        // Update course fields
        if (status) {
            course.status = status
            if (status === 'published') {
                course.publishedAt = new Date()
            }
        }
        
        if (isFeatured !== undefined) {
            course.isFeatured = isFeatured
        }

        await course.save()

        // Send notification to instructor
        if (status) {
            try {
                const statusMessage = status === 'published' ? 'approved and published' : status
                await sendEmail({
                    email: course.instructor.email,
                    subject: `Course Status Update - ${course.title}`,
                    message: `Your course "${course.title}" has been ${statusMessage}.${notes ? ' Notes: ' + notes : ''}`
                })
            } catch (emailError) {
                console.error('Failed to send course status notification:', emailError)
            }
        }

        res.json({
            success: true,
            message: 'Course updated successfully',
            course
        })

    } catch (error) {
        console.error('Update course error:', error)
        res.status(500).json({
            success: false,
            message: 'Failed to update course'
        })
    }
}

// @desc    Get all sessions for admin management
// @route   GET /api/admin/sessions
// @access  Private (Admin)
export const getSessions = async (req, res) => {
    try {
        const { 
            page = 1, 
            limit = 25, 
            status, 
            stage,
            sortBy = 'scheduledDate',
            sortOrder = 'desc' 
        } = req.query

        // Build query
        let query = {}
        
        if (status) {
            query.status = status
        }
        
        if (stage) {
            query.stage = parseInt(stage)
        }

        // Build sort object
        const sort = {}
        sort[sortBy] = sortOrder === 'desc' ? -1 : 1

        // Execute query with pagination
        const sessions = await Session.find(query)
            .populate('student', 'name email')
            .populate('instructor', 'name email')
            .sort(sort)
            .limit(limit * 1)
            .skip((page - 1) * limit)

        const totalSessions = await Session.countDocuments(query)

        res.json({
            success: true,
            sessions,
            pagination: {
                currentPage: page,
                totalPages: Math.ceil(totalSessions / limit),
                totalSessions,
                hasMore: page < Math.ceil(totalSessions / limit)
            }
        })

    } catch (error) {
        console.error('Get sessions error:', error)
        res.status(500).json({
            success: false,
            message: 'Failed to fetch sessions'
        })
    }
}

// @desc    Get all payments for admin management
// @route   GET /api/admin/payments
// @access  Private (Admin)
export const getPayments = async (req, res) => {
    try {
        const { 
            page = 1, 
            limit = 25, 
            status, 
            paymentMethod,
            paymentType,
            sortBy = 'paymentDate',
            sortOrder = 'desc' 
        } = req.query

        // Build query
        let query = {}
        
        if (status) {
            query.status = status
        }
        
        if (paymentMethod) {
            query.paymentMethod = paymentMethod
        }
        
        if (paymentType) {
            query.paymentType = paymentType
        }

        // Build sort object
        const sort = {}
        sort[sortBy] = sortOrder === 'desc' ? -1 : 1

        // Execute query with pagination
        const payments = await Payment.find(query)
            .populate('user', 'name email')
            .populate('course', 'title')
            .populate('instructor', 'name')
            .sort(sort)
            .limit(limit * 1)
            .skip((page - 1) * limit)

        const totalPayments = await Payment.countDocuments(query)

        res.json({
            success: true,
            payments,
            pagination: {
                currentPage: page,
                totalPages: Math.ceil(totalPayments / limit),
                totalPayments,
                hasMore: page < Math.ceil(totalPayments / limit)
            }
        })

    } catch (error) {
        console.error('Get payments error:', error)
        res.status(500).json({
            success: false,
            message: 'Failed to fetch payments'
        })
    }
}

// @desc    Process refund
// @route   POST /api/admin/payments/:paymentId/refund
// @access  Private (Admin)
export const processRefund = async (req, res) => {
    try {
        const { paymentId } = req.params
        const { amount, reason } = req.body

        const payment = await Payment.findById(paymentId).populate('user')
        
        if (!payment) {
            return res.status(404).json({
                success: false,
                message: 'Payment not found'
            })
        }

        if (!payment.canBeRefunded()) {
            return res.status(400).json({
                success: false,
                message: 'This payment cannot be refunded'
            })
        }

        await payment.processRefund(amount, reason, req.admin._id)

        // Send refund notification
        try {
            await sendEmail({
                email: payment.user.email,
                subject: 'Refund Processed',
                message: `Your refund of $${amount} has been processed. Reason: ${reason}. Please allow 5-10 business days for the refund to appear in your account.`
            })
        } catch (emailError) {
            console.error('Failed to send refund notification:', emailError)
        }

        res.json({
            success: true,
            message: 'Refund processed successfully',
            payment
        })

    } catch (error) {
        console.error('Process refund error:', error)
        res.status(500).json({
            success: false,
            message: 'Failed to process refund'
        })
    }
}