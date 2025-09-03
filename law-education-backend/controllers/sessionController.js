import Session from '../models/sessionModel.js'
import Instructor from '../models/instructorModel.js'
import User from '../models/userModel.js'
import Payment from '../models/paymentModel.js'
import { sendEmail } from '../utils/sendEmail.js'
import { sendSMS } from '../utils/sendSMS.js'

// @desc    Book a tutoring session
// @route   POST /api/session/book
// @access  Private (Student)
export const bookSession = async (req, res) => {
    try {
        const studentId = req.user._id
        const {
            title,
            description,
            instructor,
            sessionType,
            subject,
            stage,
            scheduledDate,
            startTime,
            duration,
            agenda,
            pricing
        } = req.body

        // Check if instructor exists and is available
        const instructorDoc = await Instructor.findById(instructor)
        if (!instructorDoc) {
            return res.status(404).json({
                success: false,
                message: 'Instructor not found'
            })
        }

        if (!instructorDoc.canTakeNewStudents()) {
            return res.status(400).json({
                success: false,
                message: 'Instructor is not currently accepting students'
            })
        }

        // Check for scheduling conflicts
        const startDateTime = new Date(startTime)
        const endDateTime = new Date(startDateTime.getTime() + (duration * 60000))

        const conflictingSession = await Session.findOne({
            instructor: instructor,
            status: { $in: ['scheduled', 'confirmed'] },
            $or: [
                {
                    startTime: { $lt: endDateTime },
                    endTime: { $gt: startDateTime }
                }
            ]
        })

        if (conflictingSession) {
            return res.status(400).json({
                success: false,
                message: 'Time slot is not available. Please choose a different time.'
            })
        }

        // Create new session
        const session = new Session({
            title,
            description,
            student: studentId,
            instructor,
            sessionType,
            subject,
            stage,
            scheduledDate: new Date(scheduledDate),
            startTime: startDateTime,
            endTime: endDateTime,
            duration,
            agenda,
            pricing: {
                baseCost: pricing.baseCost || instructorDoc.hourlyRate * (duration / 60),
                discountApplied: pricing.discountApplied || 0,
                finalAmount: pricing.finalAmount || (pricing.baseCost - (pricing.discountApplied || 0))
            },
            paymentStatus: 'pending'
        })

        await session.save()

        // Generate meeting details (you would integrate with Zoom/Google Meet API here)
        session.meetingDetails = {
            platform: 'Zoom',
            meetingId: `SESSION_${session._id}`,
            joinUrl: `https://zoom.us/j/SESSION_${session._id}`,
            meetingPassword: Math.random().toString(36).substring(2, 10)
        }

        await session.save()

        // Send confirmation emails
        try {
            // Email to student
            await sendEmail({
                email: req.user.email,
                subject: 'Session Booking Confirmation',
                message: `Your tutoring session "${title}" has been booked for ${startDateTime.toLocaleString()}. Meeting details will be sent once payment is confirmed.`
            })

            // Email to instructor
            await sendEmail({
                email: instructorDoc.email,
                subject: 'New Session Booking',
                message: `You have a new session booking from ${req.user.name} for "${title}" on ${startDateTime.toLocaleString()}.`
            })
        } catch (emailError) {
            console.error('Failed to send confirmation emails:', emailError)
        }

        // Populate session data for response
        await session.populate('instructor', 'name email profileImage rating')
        await session.populate('student', 'name email profileImage')

        res.status(201).json({
            success: true,
            message: 'Session booked successfully',
            session
        })

    } catch (error) {
        console.error('Book session error:', error)
        res.status(500).json({
            success: false,
            message: 'Failed to book session',
            error: error.message
        })
    }
}

// @desc    Get user's sessions
// @route   GET /api/session/my-sessions
// @access  Private
export const getMySessions = async (req, res) => {
    try {
        const userId = req.user._id
        const userType = req.user.constructor.modelName.toLowerCase() // 'user' or 'instructor'
        const { status, upcoming, page = 1, limit = 20 } = req.query

        let query = {}
        
        // Set user field based on user type
        if (userType === 'user') {
            query.student = userId
        } else if (userType === 'instructor') {
            query.instructor = userId
        }

        // Filter by status
        if (status) {
            query.status = status
        }

        // Filter for upcoming sessions
        if (upcoming === 'true') {
            query.startTime = { $gte: new Date() }
            query.status = { $in: ['scheduled', 'confirmed'] }
        }

        const sessions = await Session.find(query)
            .populate('student', 'name email profileImage currentStatus')
            .populate('instructor', 'name email profileImage rating')
            .sort({ scheduledDate: upcoming === 'true' ? 1 : -1 })
            .limit(limit * 1)
            .skip((page - 1) * limit)

        const totalSessions = await Session.countDocuments(query)

        res.json({
            success: true,
            sessions,
            pagination: {
                currentPage: parseInt(page),
                totalPages: Math.ceil(totalSessions / limit),
                totalSessions,
                hasMore: page < Math.ceil(totalSessions / limit)
            }
        })

    } catch (error) {
        console.error('Get my sessions error:', error)
        res.status(500).json({
            success: false,
            message: 'Failed to fetch sessions'
        })
    }
}

// @desc    Get session details
// @route   GET /api/session/:id
// @access  Private
export const getSessionDetails = async (req, res) => {
    try {
        const { id } = req.params
        const userId = req.user._id

        const session = await Session.findById(id)
            .populate('student', 'name email profileImage currentStatus examType')
            .populate('instructor', 'name email profileImage rating bio teachingSpecialties')

        if (!session) {
            return res.status(404).json({
                success: false,
                message: 'Session not found'
            })
        }

        // Check if user has access to this session
        const hasAccess = session.student._id.toString() === userId.toString() || 
                         session.instructor._id.toString() === userId.toString()

        if (!hasAccess) {
            return res.status(403).json({
                success: false,
                message: 'Access denied'
            })
        }

        res.json({
            success: true,
            session
        })

    } catch (error) {
        console.error('Get session details error:', error)
        res.status(500).json({
            success: false,
            message: 'Failed to fetch session details'
        })
    }
}

// @desc    Update session
// @route   PUT /api/session/:id
// @access  Private
export const updateSession = async (req, res) => {
    try {
        const { id } = req.params
        const userId = req.user._id
        const {
            title,
            description,
            agenda,
            startTime,
            duration,
            status,
            notes,
            feedback
        } = req.body

        const session = await Session.findById(id)
            .populate('student', 'name email')
            .populate('instructor', 'name email')

        if (!session) {
            return res.status(404).json({
                success: false,
                message: 'Session not found'
            })
        }

        // Check if user has permission to update this session
        const isStudent = session.student._id.toString() === userId.toString()
        const isInstructor = session.instructor._id.toString() === userId.toString()

        if (!isStudent && !isInstructor) {
            return res.status(403).json({
                success: false,
                message: 'Access denied'
            })
        }

        // Update allowed fields
        if (title) session.title = title
        if (description) session.description = description
        if (agenda) session.agenda = agenda

        // Only allow rescheduling if session can be rescheduled
        if (startTime && duration) {
            if (!session.canBeRescheduled()) {
                return res.status(400).json({
                    success: false,
                    message: 'Session cannot be rescheduled at this time'
                })
            }

            const newStartTime = new Date(startTime)
            const newEndTime = new Date(newStartTime.getTime() + (duration * 60000))

            // Add to reschedule history
            session.rescheduleHistory.push({
                originalDate: session.scheduledDate,
                originalStartTime: session.startTime,
                originalEndTime: session.endTime,
                newDate: newStartTime,
                newStartTime: newStartTime,
                newEndTime: newEndTime,
                requestedBy: isStudent ? 'student' : 'instructor',
                requestedAt: new Date(),
                approved: true,
                approvedAt: new Date()
            })

            session.scheduledDate = newStartTime
            session.startTime = newStartTime
            session.endTime = newEndTime
            session.duration = duration
        }

        // Status updates
        if (status) {
            session.status = status
            
            if (status === 'completed') {
                session.attendance.actualDuration = session.duration
                
                // Add instructor notes if provided
                if (isInstructor && notes) {
                    session.instructorNotes.afterSession = notes
                }
            }
        }

        // Add feedback if provided
        if (feedback) {
            if (isStudent) {
                session.studentNotes.afterSession = feedback.notes
                if (feedback.rating) {
                    session.studentRating = {
                        ...feedback.rating,
                        submittedAt: new Date()
                    }
                }
            } else if (isInstructor) {
                session.instructorNotes = {
                    ...session.instructorNotes,
                    ...feedback
                }
            }
        }

        await session.save()

        // Send notification about session update
        try {
            const otherParty = isStudent ? session.instructor : session.student
            await sendEmail({
                email: otherParty.email,
                subject: `Session Update - ${session.title}`,
                message: `The session "${session.title}" has been updated. Please check your dashboard for details.`
            })
        } catch (emailError) {
            console.error('Failed to send update notification:', emailError)
        }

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

// @desc    Cancel session
// @route   POST /api/session/:id/cancel
// @access  Private
export const cancelSession = async (req, res) => {
    try {
        const { id } = req.params
        const userId = req.user._id
        const { reason } = req.body

        const session = await Session.findById(id)
            .populate('student', 'name email')
            .populate('instructor', 'name email')

        if (!session) {
            return res.status(404).json({
                success: false,
                message: 'Session not found'
            })
        }

        // Check if user has permission to cancel this session
        const isStudent = session.student._id.toString() === userId.toString()
        const isInstructor = session.instructor._id.toString() === userId.toString()

        if (!isStudent && !isInstructor) {
            return res.status(403).json({
                success: false,
                message: 'Access denied'
            })
        }

        // Check if session can be cancelled
        if (!session.canBeCancelled()) {
            return res.status(400).json({
                success: false,
                message: 'Session cannot be cancelled. Cancellations must be made at least 24 hours in advance.'
            })
        }

        // Update session status
        session.status = 'cancelled'
        session.cancellation = {
            cancelled: true,
            cancelledBy: isStudent ? 'student' : 'instructor',
            reason: reason || 'No reason provided',
            cancelledAt: new Date()
        }

        await session.save()

        // Handle refund if payment was made
        if (session.paymentStatus === 'paid' && session.paymentId) {
            try {
                const payment = await Payment.findById(session.paymentId)
                if (payment && payment.canBeRefunded()) {
                    await payment.processRefund(
                        payment.amount,
                        'Session cancelled',
                        null
                    )
                    
                    session.cancellation.refundIssued = true
                    session.cancellation.refundAmount = payment.amount
                    await session.save()
                }
            } catch (refundError) {
                console.error('Refund processing error:', refundError)
            }
        }

        // Send cancellation notifications
        try {
            const cancelledBy = isStudent ? session.student.name : session.instructor.name
            const otherParty = isStudent ? session.instructor : session.student
            
            await sendEmail({
                email: otherParty.email,
                subject: `Session Cancelled - ${session.title}`,
                message: `The session "${session.title}" scheduled for ${session.startTime.toLocaleString()} has been cancelled by ${cancelledBy}. Reason: ${reason || 'No reason provided'}`
            })

            // Send SMS notification if urgent
            const hoursUntilSession = (session.startTime - new Date()) / (1000 * 60 * 60)
            if (hoursUntilSession < 24) {
                await sendSMS({
                    to: otherParty.phone,
                    message: `Session "${session.title}" cancelled for ${session.startTime.toLocaleString()}. Check email for details.`
                })
            }
        } catch (notificationError) {
            console.error('Failed to send cancellation notification:', notificationError)
        }

        res.json({
            success: true,
            message: 'Session cancelled successfully',
            session
        })

    } catch (error) {
        console.error('Cancel session error:', error)
        res.status(500).json({
            success: false,
            message: 'Failed to cancel session'
        })
    }
}

// @desc    Join session (start session)
// @route   POST /api/session/:id/join
// @access  Private
export const joinSession = async (req, res) => {
    try {
        const { id } = req.params
        const userId = req.user._id

        const session = await Session.findById(id)

        if (!session) {
            return res.status(404).json({
                success: false,
                message: 'Session not found'
            })
        }

        // Check if user has access to this session
        const isStudent = session.student.toString() === userId.toString()
        const isInstructor = session.instructor.toString() === userId.toString()

        if (!isStudent && !isInstructor) {
            return res.status(403).json({
                success: false,
                message: 'Access denied'
            })
        }

        // Check if session is scheduled for now or within 15 minutes
        const now = new Date()
        const sessionStart = new Date(session.startTime)
        const timeDiff = Math.abs(sessionStart - now) / (1000 * 60) // minutes

        if (timeDiff > 15 && sessionStart > now) {
            return res.status(400).json({
                success: false,
                message: 'Session cannot be joined yet. Please wait until the scheduled time.'
            })
        }

        // Update attendance
        if (isStudent) {
            session.attendance.studentJoined = true
            session.attendance.studentJoinTime = now
        } else {
            session.attendance.instructorJoined = true
            session.attendance.instructorJoinTime = now
        }

        // Update session status
        if (session.attendance.studentJoined && session.attendance.instructorJoined) {
            session.status = 'in_progress'
        }

        await session.save()

        res.json({
            success: true,
            message: 'Joined session successfully',
            meetingDetails: session.meetingDetails,
            session: {
                id: session._id,
                title: session.title,
                status: session.status,
                joinUrl: session.meetingDetails.joinUrl
            }
        })

    } catch (error) {
        console.error('Join session error:', error)
        res.status(500).json({
            success: false,
            message: 'Failed to join session'
        })
    }
}

// @desc    End session
// @route   POST /api/session/:id/end
// @access  Private
export const endSession = async (req, res) => {
    try {
        const { id } = req.params
        const userId = req.user._id
        const { notes, rating, feedback } = req.body

        const session = await Session.findById(id)

        if (!session) {
            return res.status(404).json({
                success: false,
                message: 'Session not found'
            })
        }

        // Check if user has access to this session
        const isStudent = session.student.toString() === userId.toString()
        const isInstructor = session.instructor.toString() === userId.toString()

        if (!isStudent && !isInstructor) {
            return res.status(403).json({
                success: false,
                message: 'Access denied'
            })
        }

        const now = new Date()

        // Update attendance
        if (isStudent && session.attendance.studentJoined) {
            session.attendance.studentLeaveTime = now
        } else if (isInstructor && session.attendance.instructorJoined) {
            session.attendance.instructorLeaveTime = now
        }

        // Calculate actual duration
        const joinTime = isStudent ? session.attendance.studentJoinTime : session.attendance.instructorJoinTime
        if (joinTime) {
            session.attendance.actualDuration = Math.round((now - joinTime) / (1000 * 60)) // minutes
        }

        // Mark session as completed if both have left
        const bothLeft = (session.attendance.studentLeaveTime && session.attendance.instructorLeaveTime) ||
                        (isInstructor && session.attendance.instructorLeaveTime)

        if (bothLeft) {
            session.status = 'completed'
        }

        // Add notes and feedback
        if (notes) {
            if (isStudent) {
                session.studentNotes.afterSession = notes
            } else {
                session.instructorNotes.afterSession = notes
            }
        }

        if (rating && isStudent) {
            session.studentRating = {
                ...rating,
                submittedAt: now
            }
        }

        if (feedback && isInstructor) {
            session.instructorNotes = {
                ...session.instructorNotes,
                ...feedback
            }
        }

        await session.save()

        // Update instructor statistics
        if (session.status === 'completed') {
            await Instructor.findByIdAndUpdate(session.instructor, {
                $inc: { totalSessions: 1 }
            })
        }

        res.json({
            success: true,
            message: 'Session ended successfully',
            session
        })

    } catch (error) {
        console.error('End session error:', error)
        res.status(500).json({
            success: false,
            message: 'Failed to end session'
        })
    }
}

// @desc    Get instructor availability
// @route   GET /api/session/instructor/:instructorId/availability
// @access  Public
export const getInstructorAvailability = async (req, res) => {
    try {
        const { instructorId } = req.params
        const { date, week } = req.query

        const instructor = await Instructor.findById(instructorId)
            .select('availability isAcceptingStudents')

        if (!instructor) {
            return res.status(404).json({
                success: false,
                message: 'Instructor not found'
            })
        }

        if (!instructor.isAcceptingStudents) {
            return res.json({
                success: true,
                availability: [],
                message: 'Instructor is not currently accepting students'
            })
        }

        // Get booked sessions for the specified period
        let startDate, endDate

        if (date) {
            startDate = new Date(date)
            endDate = new Date(startDate)
            endDate.setDate(endDate.getDate() + 1)
        } else if (week) {
            startDate = new Date(week)
            endDate = new Date(startDate)
            endDate.setDate(endDate.getDate() + 7)
        } else {
            // Default to current week
            startDate = new Date()
            startDate.setDate(startDate.getDate() - startDate.getDay()) // Start of week
            endDate = new Date(startDate)
            endDate.setDate(endDate.getDate() + 7)
        }

        const bookedSessions = await Session.find({
            instructor: instructorId,
            status: { $in: ['scheduled', 'confirmed', 'in_progress'] },
            startTime: { $gte: startDate, $lt: endDate }
        }).select('startTime endTime duration')

        // Calculate available slots based on instructor's schedule
        const availableSlots = calculateAvailableSlots(
            instructor.availability,
            bookedSessions,
            startDate,
            endDate
        )

        res.json({
            success: true,
            availability: availableSlots,
            timezone: instructor.availability.timezone
        })

    } catch (error) {
        console.error('Get availability error:', error)
        res.status(500).json({
            success: false,
            message: 'Failed to fetch availability'
        })
    }
}

// Helper function to calculate available slots
const calculateAvailableSlots = (availability, bookedSessions, startDate, endDate) => {
    const slots = []
    const days = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday']
    
    for (let d = new Date(startDate); d < endDate; d.setDate(d.getDate() + 1)) {
        const dayName = days[d.getDay()]
        const daySchedule = availability.schedule[dayName]
        
        if (!daySchedule || !daySchedule.available) continue
        
        daySchedule.slots.forEach(slot => {
            const [startHour, startMinute] = slot.start.split(':').map(Number)
            const [endHour, endMinute] = slot.end.split(':').map(Number)
            
            // Generate 1-hour slots within the available time
            for (let hour = startHour; hour < endHour; hour++) {
                const slotStart = new Date(d)
                slotStart.setHours(hour, startMinute || 0, 0, 0)
                
                const slotEnd = new Date(slotStart)
                slotEnd.setHours(hour + 1, startMinute || 0, 0, 0)
                
                // Check if slot conflicts with booked sessions
                const hasConflict = bookedSessions.some(session => {
                    const sessionStart = new Date(session.startTime)
                    const sessionEnd = new Date(session.endTime)
                    
                    return (slotStart < sessionEnd && slotEnd > sessionStart)
                })
                
                if (!hasConflict && slotStart > new Date()) {
                    slots.push({
                        start: slotStart.toISOString(),
                        end: slotEnd.toISOString(),
                        duration: 60 // minutes
                    })
                }
            }
        })
    }
    
    return slots.sort((a, b) => new Date(a.start) - new Date(b.start))
}

// @desc    Get session statistics
// @route   GET /api/session/stats
// @access  Private
export const getSessionStats = async (req, res) => {
    try {
        const userId = req.user._id
        const userType = req.user.constructor.modelName.toLowerCase()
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
        }

        let matchQuery = {
            createdAt: { $gte: startDate }
        }

        if (userType === 'user') {
            matchQuery.student = userId
        } else if (userType === 'instructor') {
            matchQuery.instructor = userId
        }

        const stats = await Session.aggregate([
            { $match: matchQuery },
            {
                $group: {
                    _id: '$status',
                    count: { $sum: 1 },
                    totalDuration: { $sum: '$duration' },
                    avgDuration: { $avg: '$duration' }
                }
            }
        ])

        const totalSessions = await Session.countDocuments(matchQuery)
        const completedSessions = await Session.countDocuments({
            ...matchQuery,
            status: 'completed'
        })

        res.json({
            success: true,
            stats: {
                total: totalSessions,
                completed: completedSessions,
                completionRate: totalSessions > 0 ? (completedSessions / totalSessions) * 100 : 0,
                byStatus: stats
            }
        })

    } catch (error) {
        console.error('Get session stats error:', error)
        res.status(500).json({
            success: false,
            message: 'Failed to fetch session statistics'
        })
    }
}