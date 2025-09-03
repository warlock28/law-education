import User from '../models/userModel.js'
import Instructor from '../models/instructorModel.js'
import Course from '../models/courseModel.js'
import Session from '../models/sessionModel.js'
import Payment from '../models/paymentModel.js'
import Enrollment from '../models/enrollmentModel.js'
import Progress from '../models/progressModel.js'
import Review from '../models/reviewModel.js'

// @desc    Get dashboard analytics
// @route   GET /api/dashboard/analytics
// @access  Private
export const getDashboardAnalytics = async (req, res) => {
    try {
        const { timeRange = '30d', userType } = req.query
        const userId = req.user._id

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

        let analytics = {}

        if (userType === 'admin') {
            analytics = await getAdminAnalytics(startDate, now)
        } else if (userType === 'instructor') {
            analytics = await getInstructorAnalytics(userId, startDate, now)
        } else {
            analytics = await getUserAnalytics(userId, startDate, now)
        }

        res.json({
            success: true,
            analytics,
            timeRange,
            startDate,
            endDate: now
        })

    } catch (error) {
        console.error('Dashboard analytics error:', error)
        res.status(500).json({
            success: false,
            message: 'Failed to fetch analytics data'
        })
    }
}

// Admin Analytics
const getAdminAnalytics = async (startDate, endDate) => {
    try {
        // User growth analytics
        const userGrowth = await User.aggregate([
            {
                $match: {
                    createdAt: { $gte: startDate, $lte: endDate }
                }
            },
            {
                $group: {
                    _id: {
                        $dateToString: { format: '%Y-%m-%d', date: '$createdAt' }
                    },
                    count: { $sum: 1 }
                }
            },
            { $sort: { '_id': 1 } }
        ])

        // Revenue analytics
        const revenueData = await Payment.aggregate([
            {
                $match: {
                    status: 'completed',
                    paymentDate: { $gte: startDate, $lte: endDate }
                }
            },
            {
                $group: {
                    _id: {
                        date: { $dateToString: { format: '%Y-%m-%d', date: '$paymentDate' } },
                        paymentType: '$paymentType'
                    },
                    revenue: { $sum: '$amount' },
                    count: { $sum: 1 }
                }
            },
            { $sort: { '_id.date': 1 } }
        ])

        // Course performance
        const coursePerformance = await Course.aggregate([
            {
                $match: {
                    status: 'published',
                    createdAt: { $gte: startDate }
                }
            },
            {
                $lookup: {
                    from: 'enrollments',
                    localField: '_id',
                    foreignField: 'course',
                    as: 'enrollments'
                }
            },
            {
                $addFields: {
                    enrollmentCount: { $size: '$enrollments' }
                }
            },
            {
                $group: {
                    _id: '$stage',
                    totalCourses: { $sum: 1 },
                    totalEnrollments: { $sum: '$enrollmentCount' },
                    avgRating: { $avg: '$averageRating' }
                }
            }
        ])

        // Instructor performance
        const instructorStats = await Instructor.aggregate([
            {
                $match: {
                    isVerified: true,
                    createdAt: { $gte: startDate }
                }
            },
            {
                $group: {
                    _id: null,
                    totalInstructors: { $sum: 1 },
                    avgRating: { $avg: '$rating' },
                    totalEarnings: { $sum: '$totalEarnings' }
                }
            }
        ])

        // Session analytics
        const sessionAnalytics = await Session.aggregate([
            {
                $match: {
                    createdAt: { $gte: startDate, $lte: endDate }
                }
            },
            {
                $group: {
                    _id: {
                        status: '$status',
                        stage: '$stage'
                    },
                    count: { $sum: 1 },
                    totalRevenue: { $sum: '$pricing.finalAmount' }
                }
            }
        ])

        // Top performing courses
        const topCourses = await Course.find({
            status: 'published'
        })
        .sort({ enrollmentCount: -1, averageRating: -1 })
        .limit(10)
        .populate('instructor', 'name')
        .select('title enrollmentCount averageRating pricing stage')

        return {
            userGrowth,
            revenue: revenueData,
            coursePerformance,
            instructorStats: instructorStats[0] || {},
            sessionAnalytics,
            topCourses
        }

    } catch (error) {
        console.error('Admin analytics error:', error)
        return {}
    }
}

// Instructor Analytics
const getInstructorAnalytics = async (instructorId, startDate, endDate) => {
    try {
        // Session analytics
        const sessionAnalytics = await Session.aggregate([
            {
                $match: {
                    instructor: instructorId,
                    createdAt: { $gte: startDate, $lte: endDate }
                }
            },
            {
                $group: {
                    _id: {
                        $dateToString: { format: '%Y-%m-%d', date: '$scheduledDate' }
                    },
                    sessionsCount: { $sum: 1 },
                    revenue: { $sum: '$pricing.finalAmount' },
                    avgDuration: { $avg: '$duration' }
                }
            },
            { $sort: { '_id': 1 } }
        ])

        // Student engagement
        const studentEngagement = await Session.aggregate([
            {
                $match: {
                    instructor: instructorId,
                    status: 'completed',
                    scheduledDate: { $gte: startDate, $lte: endDate }
                }
            },
            {
                $group: {
                    _id: '$student',
                    sessionsCount: { $sum: 1 },
                    totalSpent: { $sum: '$pricing.finalAmount' },
                    avgRating: { $avg: '$studentRating.overall' }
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
            { $unwind: '$studentInfo' },
            {
                $project: {
                    student: {
                        name: '$studentInfo.name',
                        email: '$studentInfo.email'
                    },
                    sessionsCount: 1,
                    totalSpent: 1,
                    avgRating: 1
                }
            },
            { $sort: { sessionsCount: -1 } },
            { $limit: 20 }
        ])

        // Course performance (if instructor has courses)
        const coursePerformance = await Course.aggregate([
            {
                $match: {
                    instructor: instructorId,
                    status: 'published'
                }
            },
            {
                $lookup: {
                    from: 'enrollments',
                    localField: '_id',
                    foreignField: 'course',
                    as: 'enrollments'
                }
            },
            {
                $addFields: {
                    enrollmentCount: { $size: '$enrollments' },
                    activeEnrollments: {
                        $size: {
                            $filter: {
                                input: '$enrollments',
                                cond: { $eq: ['$$this.status', 'active'] }
                            }
                        }
                    }
                }
            },
            {
                $project: {
                    title: 1,
                    stage: 1,
                    category: 1,
                    enrollmentCount: 1,
                    activeEnrollments: 1,
                    averageRating: 1,
                    pricing: 1
                }
            }
        ])

        // Revenue breakdown
        const revenueBreakdown = await Payment.aggregate([
            {
                $match: {
                    instructor: instructorId,
                    status: 'completed',
                    paymentDate: { $gte: startDate, $lte: endDate }
                }
            },
            {
                $group: {
                    _id: '$paymentType',
                    totalRevenue: { $sum: '$amount' },
                    count: { $sum: 1 },
                    avgAmount: { $avg: '$amount' }
                }
            }
        ])

        // Rating trends
        const ratingTrends = await Session.aggregate([
            {
                $match: {
                    instructor: instructorId,
                    status: 'completed',
                    'studentRating.overall': { $exists: true },
                    scheduledDate: { $gte: startDate, $lte: endDate }
                }
            },
            {
                $group: {
                    _id: {
                        $dateToString: { format: '%Y-%m', date: '$scheduledDate' }
                    },
                    avgRating: { $avg: '$studentRating.overall' },
                    ratingCount: { $sum: 1 }
                }
            },
            { $sort: { '_id': 1 } }
        ])

        return {
            sessions: sessionAnalytics,
            students: studentEngagement,
            courses: coursePerformance,
            revenue: revenueBreakdown,
            ratings: ratingTrends
        }

    } catch (error) {
        console.error('Instructor analytics error:', error)
        return {}
    }
}

// User Analytics
const getUserAnalytics = async (userId, startDate, endDate) => {
    try {
        // Learning progress
        const progressData = await Progress.find({
            user: userId
        })
        .populate('course', 'title stage category')
        .select('overallProgress totalTimeSpent performance completion')

        // Session history
        const sessionHistory = await Session.aggregate([
            {
                $match: {
                    student: userId,
                    scheduledDate: { $gte: startDate, $lte: endDate }
                }
            },
            {
                $group: {
                    _id: {
                        $dateToString: { format: '%Y-%m-%d', date: '$scheduledDate' }
                    },
                    sessionsCount: { $sum: 1 },
                    totalSpent: { $sum: '$pricing.finalAmount' },
                    avgDuration: { $avg: '$duration' }
                }
            },
            { $sort: { '_id': 1 } }
        ])

        // Subject performance
        const subjectPerformance = await Session.aggregate([
            {
                $match: {
                    student: userId,
                    status: 'completed',
                    scheduledDate: { $gte: startDate, $lte: endDate }
                }
            },
            {
                $group: {
                    _id: {
                        subject: '$subject',
                        stage: '$stage'
                    },
                    sessionsCount: { $sum: 1 },
                    avgRating: { $avg: '$instructorRating.studentEngagement' },
                    totalTime: { $sum: '$duration' }
                }
            }
        ])

        // Course completion rates
        const courseProgress = await Enrollment.aggregate([
            {
                $match: {
                    user: userId,
                    enrollmentDate: { $gte: startDate, $lte: endDate }
                }
            },
            {
                $lookup: {
                    from: 'progresses',
                    localField: '_id',
                    foreignField: 'enrollment',
                    as: 'progress'
                }
            },
            { $unwind: { path: '$progress', preserveNullAndEmptyArrays: true } },
            {
                $lookup: {
                    from: 'courses',
                    localField: 'course',
                    foreignField: '_id',
                    as: 'courseInfo'
                }
            },
            { $unwind: '$courseInfo' },
            {
                $project: {
                    course: {
                        title: '$courseInfo.title',
                        stage: '$courseInfo.stage',
                        category: '$courseInfo.category'
                    },
                    enrollmentDate: 1,
                    progress: {
                        overall: '$progress.overallProgress',
                        timeSpent: '$progress.totalTimeSpent',
                        status: '$progress.status'
                    }
                }
            }
        ])

        // Learning streak calculation
        const learningStreak = await calculateLearningStreak(userId, startDate, endDate)

        // Study time analytics
        const studyTimeAnalytics = await Progress.aggregate([
            {
                $match: {
                    user: userId
                }
            },
            {
                $group: {
                    _id: null,
                    totalTimeSpent: { $sum: '$totalTimeSpent' },
                    avgSessionDuration: { $avg: '$averageSessionDuration' },
                    totalSessions: { $sum: '$totalSessions' }
                }
            }
        ])

        // Payment history
        const paymentAnalytics = await Payment.aggregate([
            {
                $match: {
                    user: userId,
                    status: 'completed',
                    paymentDate: { $gte: startDate, $lte: endDate }
                }
            },
            {
                $group: {
                    _id: '$paymentType',
                    totalSpent: { $sum: '$amount' },
                    count: { $sum: 1 }
                }
            }
        ])

        return {
            progress: progressData,
            sessions: sessionHistory,
            subjects: subjectPerformance,
            courses: courseProgress,
            learningStreak,
            studyTime: studyTimeAnalytics[0] || {},
            payments: paymentAnalytics
        }

    } catch (error) {
        console.error('User analytics error:', error)
        return {}
    }
}

// Helper function to calculate learning streak
const calculateLearningStreak = async (userId, startDate, endDate) => {
    try {
        // Get all progress records for the user
        const progressRecords = await Progress.find({
            user: userId
        }).select('currentPosition.lastAccessedAt').sort({ 'currentPosition.lastAccessedAt': -1 })

        if (progressRecords.length === 0) {
            return { current: 0, longest: 0, lastStudyDate: null }
        }

        let currentStreak = 0
        let longestStreak = 0
        let tempStreak = 0
        let lastDate = null
        const today = new Date()

        // Group activities by date
        const studyDates = progressRecords
            .filter(record => record.currentPosition.lastAccessedAt)
            .map(record => {
                const date = new Date(record.currentPosition.lastAccessedAt)
                return date.toDateString()
            })

        const uniqueDates = [...new Set(studyDates)].sort((a, b) => new Date(b) - new Date(a))

        // Calculate streaks
        for (let i = 0; i < uniqueDates.length; i++) {
            const currentDate = new Date(uniqueDates[i])
            
            if (i === 0) {
                tempStreak = 1
                lastDate = currentDate
                
                // Check if last study was today or yesterday
                const diffDays = Math.floor((today - currentDate) / (1000 * 60 * 60 * 24))
                if (diffDays <= 1) {
                    currentStreak = 1
                }
            } else {
                const prevDate = new Date(uniqueDates[i - 1])
                const diffDays = Math.floor((prevDate - currentDate) / (1000 * 60 * 60 * 24))
                
                if (diffDays === 1) {
                    tempStreak++
                    if (i === 1 && currentStreak > 0) {
                        currentStreak = tempStreak
                    }
                } else {
                    longestStreak = Math.max(longestStreak, tempStreak)
                    tempStreak = 1
                }
            }
        }

        longestStreak = Math.max(longestStreak, tempStreak)
        
        return {
            current: currentStreak,
            longest: longestStreak,
            lastStudyDate: lastDate
        }

    } catch (error) {
        console.error('Calculate learning streak error:', error)
        return { current: 0, longest: 0, lastStudyDate: null }
    }
}

// @desc    Get performance metrics
// @route   GET /api/dashboard/performance
// @access  Private
export const getPerformanceMetrics = async (req, res) => {
    try {
        const userId = req.user._id
        const { type, period = '30d' } = req.query

        const now = new Date()
        let startDate = new Date()
        
        switch (period) {
            case '7d':
                startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
                break
            case '30d':
                startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
                break
            case '90d':
                startDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000)
                break
        }

        let metrics = {}

        if (type === 'learning') {
            // Learning performance metrics
            const progressData = await Progress.find({ user: userId })
                .populate('course', 'title stage')

            const sessionData = await Session.find({
                student: userId,
                status: 'completed',
                scheduledDate: { $gte: startDate }
            })

            metrics = {
                coursesInProgress: progressData.filter(p => p.status === 'in_progress').length,
                coursesCompleted: progressData.filter(p => p.status === 'completed').length,
                averageProgress: progressData.reduce((sum, p) => sum + p.overallProgress, 0) / progressData.length || 0,
                totalStudyTime: progressData.reduce((sum, p) => sum + p.totalTimeSpent, 0),
                sessionsAttended: sessionData.length,
                averageSessionRating: sessionData.reduce((sum, s) => sum + (s.instructorRating?.studentEngagement || 0), 0) / sessionData.length || 0
            }

        } else if (type === 'financial') {
            // Financial metrics
            const payments = await Payment.find({
                user: userId,
                status: 'completed',
                paymentDate: { $gte: startDate }
            })

            metrics = {
                totalSpent: payments.reduce((sum, p) => sum + p.amount, 0),
                totalTransactions: payments.length,
                averageTransaction: payments.length > 0 ? payments.reduce((sum, p) => sum + p.amount, 0) / payments.length : 0,
                coursesPurchased: payments.filter(p => p.paymentType === 'course_enrollment').length,
                sessionsBooked: payments.filter(p => p.paymentType === 'session_booking').length
            }
        }

        res.json({
            success: true,
            metrics,
            type,
            period,
            startDate,
            endDate: now
        })

    } catch (error) {
        console.error('Performance metrics error:', error)
        res.status(500).json({
            success: false,
            message: 'Failed to fetch performance metrics'
        })
    }
}

// @desc    Get trending data
// @route   GET /api/dashboard/trending
// @access  Private
export const getTrendingData = async (req, res) => {
    try {
        const { category = 'courses', limit = 10 } = req.query

        let trendingData = []

        if (category === 'courses') {
            // Trending courses based on recent enrollments and ratings
            trendingData = await Course.aggregate([
                {
                    $match: {
                        status: 'published',
                        isActive: true
                    }
                },
                {
                    $lookup: {
                        from: 'enrollments',
                        localField: '_id',
                        foreignField: 'course',
                        as: 'recentEnrollments',
                        pipeline: [
                            {
                                $match: {
                                    enrollmentDate: {
                                        $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
                                    }
                                }
                            }
                        ]
                    }
                },
                {
                    $addFields: {
                        recentEnrollmentCount: { $size: '$recentEnrollments' },
                        trendingScore: {
                            $add: [
                                { $multiply: ['$averageRating', 2] },
                                { $size: '$recentEnrollments' },
                                { $divide: ['$enrollmentCount', 10] }
                            ]
                        }
                    }
                },
                { $sort: { trendingScore: -1 } },
                { $limit: parseInt(limit) },
                {
                    $lookup: {
                        from: 'instructors',
                        localField: 'instructor',
                        foreignField: '_id',
                        as: 'instructorInfo'
                    }
                },
                { $unwind: '$instructorInfo' },
                {
                    $project: {
                        title: 1,
                        stage: 1,
                        category: 1,
                        averageRating: 1,
                        enrollmentCount: 1,
                        recentEnrollmentCount: 1,
                        trendingScore: 1,
                        instructor: {
                            name: '$instructorInfo.name',
                            profileImage: '$instructorInfo.profileImage'
                        },
                        thumbnail: 1,
                        pricing: 1
                    }
                }
            ])

        } else if (category === 'instructors') {
            // Trending instructors based on recent bookings and ratings
            trendingData = await Instructor.aggregate([
                {
                    $match: {
                        isVerified: true,
                        isActive: true
                    }
                },
                {
                    $lookup: {
                        from: 'sessions',
                        localField: '_id',
                        foreignField: 'instructor',
                        as: 'recentSessions',
                        pipeline: [
                            {
                                $match: {
                                    createdAt: {
                                        $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
                                    },
                                    status: { $in: ['scheduled', 'confirmed', 'completed'] }
                                }
                            }
                        ]
                    }
                },
                {
                    $addFields: {
                        recentSessionCount: { $size: '$recentSessions' },
                        trendingScore: {
                            $add: [
                                { $multiply: ['$rating', 3] },
                                { $size: '$recentSessions' },
                                { $divide: ['$totalSessions', 5] }
                            ]
                        }
                    }
                },
                { $sort: { trendingScore: -1 } },
                { $limit: parseInt(limit) },
                {
                    $project: {
                        name: 1,
                        profileImage: 1,
                        rating: 1,
                        totalReviews: 1,
                        teachingSpecialties: 1,
                        yearsOfExperience: 1,
                        hourlyRate: 1,
                        recentSessionCount: 1,
                        trendingScore: 1
                    }
                }
            ])
        }

        res.json({
            success: true,
            trending: trendingData,
            category,
            generatedAt: new Date()
        })

    } catch (error) {
        console.error('Trending data error:', error)
        res.status(500).json({
            success: false,
            message: 'Failed to fetch trending data'
        })
    }
}

// utils/generateToken.js
import jwt from 'jsonwebtoken';

export function generateToken(userId, userType = 'user') {
  return jwt.sign(
    { userId, type: userType },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRE || '7d' }
  );
}
// (keep any other exports as named exports)
