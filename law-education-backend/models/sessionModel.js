import mongoose from 'mongoose'

const sessionSchema = new mongoose.Schema({
    // Basic Information
    title: {
        type: String,
        required: [true, 'Session title is required'],
        trim: true
    },
    description: {
        type: String,
        maxLength: [500, 'Description cannot exceed 500 characters']
    },

    // Participants
    student: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: [true, 'Student is required']
    },
    instructor: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Instructor',
        required: [true, 'Instructor is required']
    },

    // Session Details
    sessionType: {
        type: String,
        enum: ['One-on-One', 'Group', 'Intensive', 'Mock Exam'],
        default: 'One-on-One'
    },
    subject: {
        type: String,
        required: [true, 'Subject is required'],
        enum: [
            // Stage 1 - LSAT
            'Logical Reasoning',
            'Logic Games',
            'Reading Comprehension',
            'LSAT Writing',
            'Full LSAT Review',
            // Stage 2 - Law School
            'Constitutional Law',
            'Contracts',
            'Torts',
            'Criminal Law',
            'Civil Procedure',
            'Property Law',
            'Legal Writing',
            'Evidence',
            'Business Associations',
            'Family Law',
            'Moot Court',
            'Legal Research',
            // Stage 3 - Bar Exam
            'MBE Questions',
            'Essay Writing',
            'MPT Tasks',
            'State Specific Law',
            'Bar Review',
            // General
            'Study Strategy',
            'Exam Technique',
            'General Consultation'
        ]
    },
    stage: {
        type: Number,
        enum: [1, 2, 3], // 1: LSAT, 2: Law School, 3: Bar Exam
        required: [true, 'Study stage is required']
    },

    // Scheduling
    scheduledDate: {
        type: Date,
        required: [true, 'Scheduled date is required']
    },
    startTime: {
        type: Date,
        required: [true, 'Start time is required']
    },
    endTime: {
        type: Date,
        required: [true, 'End time is required']
    },
    timezone: {
        type: String,
        default: 'America/New_York'
    },
    duration: {
        type: Number, // in minutes
        required: [true, 'Duration is required'],
        min: [30, 'Minimum session duration is 30 minutes'],
        max: [180, 'Maximum session duration is 180 minutes']
    },

    // Session Status
    status: {
        type: String,
        enum: [
            'scheduled',
            'confirmed',
            'in_progress',
            'completed',
            'cancelled',
            'no_show',
            'rescheduled'
        ],
        default: 'scheduled'
    },
    
    // Meeting Details
    meetingDetails: {
        platform: {
            type: String,
            enum: ['Zoom', 'Google Meet', 'Microsoft Teams', 'Skype', 'Other'],
            default: 'Zoom'
        },
        meetingId: String,
        meetingPassword: String,
        joinUrl: String,
        hostKey: String
    },

    // Session Content & Materials
    agenda: {
        type: String,
        maxLength: [1000, 'Agenda cannot exceed 1000 characters']
    },
    materials: [{
        name: String,
        type: {
            type: String,
            enum: ['document', 'video', 'audio', 'link', 'image']
        },
        url: String,
        uploadedBy: {
            type: String,
            enum: ['student', 'instructor']
        }
    }],
    homework: {
        assigned: {
            type: Boolean,
            default: false
        },
        description: String,
        dueDate: Date,
        completed: {
            type: Boolean,
            default: false
        }
    },

    // Pricing & Payment
    pricing: {
        baseCost: {
            type: Number,
            required: [true, 'Base cost is required']
        },
        discountApplied: {
            type: Number,
            default: 0
        },
        finalAmount: {
            type: Number,
            required: [true, 'Final amount is required']
        },
        currency: {
            type: String,
            default: 'USD'
        }
    },
    paymentStatus: {
        type: String,
        enum: ['pending', 'paid', 'failed', 'refunded', 'partial_refund'],
        default: 'pending'
    },
    paymentId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Payment'
    },

    // Session Notes & Feedback
    instructorNotes: {
        beforeSession: String,
        duringSession: String,
        afterSession: String,
        studentStrengths: [String],
        areasForImprovement: [String],
        recommendedNextSteps: String
    },
    studentNotes: {
        beforeSession: String,
        afterSession: String,
        questionsAsked: [String],
        keyTakeaways: [String]
    },

    // Ratings & Reviews
    studentRating: {
        overall: {
            type: Number,
            min: [1, 'Rating must be at least 1'],
            max: [5, 'Rating cannot exceed 5']
        },
        teaching: Number,
        preparation: Number,
        communication: Number,
        helpfulness: Number,
        review: {
            type: String,
            maxLength: [500, 'Review cannot exceed 500 characters']
        },
        wouldRecommend: Boolean,
        submittedAt: Date
    },
    instructorRating: {
        studentEngagement: {
            type: Number,
            min: [1, 'Rating must be at least 1'],
            max: [5, 'Rating cannot exceed 5']
        },
        preparation: Number,
        punctuality: Number,
        notes: String,
        submittedAt: Date
    },

    // Attendance & Participation
    attendance: {
        studentJoined: {
            type: Boolean,
            default: false
        },
        instructorJoined: {
            type: Boolean,
            default: false
        },
        studentJoinTime: Date,
        instructorJoinTime: Date,
        studentLeaveTime: Date,
        instructorLeaveTime: Date,
        actualDuration: Number // in minutes
    },

    // Recording & Resources
    recording: {
        available: {
            type: Boolean,
            default: false
        },
        url: String,
        duration: Number,
        uploadedAt: Date,
        viewCount: {
            type: Number,
            default: 0
        }
    },

    // Rescheduling History
    rescheduleHistory: [{
        originalDate: Date,
        originalStartTime: Date,
        originalEndTime: Date,
        newDate: Date,
        newStartTime: Date,
        newEndTime: Date,
        reason: String,
        requestedBy: {
            type: String,
            enum: ['student', 'instructor', 'admin']
        },
        requestedAt: Date,
        approved: Boolean,
        approvedAt: Date
    }],

    // Cancellation Details
    cancellation: {
        cancelled: {
            type: Boolean,
            default: false
        },
        cancelledBy: {
            type: String,
            enum: ['student', 'instructor', 'admin', 'system']
        },
        reason: String,
        cancelledAt: Date,
        refundIssued: {
            type: Boolean,
            default: false
        },
        refundAmount: Number
    },

    // Follow-up Actions
    followUp: {
        nextSessionScheduled: {
            type: Boolean,
            default: false
        },
        nextSessionId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Session'
        },
        additionalResourcesSent: {
            type: Boolean,
            default: false
        },
        studentContactedAt: Date
    },

    // Admin Notes
    adminNotes: {
        type: String,
        maxLength: [1000, 'Admin notes cannot exceed 1000 characters']
    },

    // Notification Settings
    notifications: {
        reminderSent: {
            type: Boolean,
            default: false
        },
        confirmationSent: {
            type: Boolean,
            default: false
        },
        feedbackRequested: {
            type: Boolean,
            default: false
        }
    }
}, {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
})

// Virtual for session duration in hours
sessionSchema.virtual('durationHours').get(function() {
    return this.duration / 60
})

// Virtual for total cost including any fees
sessionSchema.virtual('totalCostWithFees').get(function() {
    const fees = this.pricing.finalAmount * 0.03 // 3% processing fee
    return this.pricing.finalAmount + fees
})

// Virtual for session status display
sessionSchema.virtual('statusDisplay').get(function() {
    const statusMap = {
        'scheduled': 'Scheduled',
        'confirmed': 'Confirmed',
        'in_progress': 'In Progress',
        'completed': 'Completed',
        'cancelled': 'Cancelled',
        'no_show': 'No Show',
        'rescheduled': 'Rescheduled'
    }
    return statusMap[this.status] || this.status
})

// Virtual for days until session
sessionSchema.virtual('daysUntilSession').get(function() {
    const now = new Date()
    const sessionDate = new Date(this.scheduledDate)
    const timeDiff = sessionDate.getTime() - now.getTime()
    return Math.ceil(timeDiff / (1000 * 3600 * 24))
})

// Indexes
sessionSchema.index({ student: 1, scheduledDate: -1 })
sessionSchema.index({ instructor: 1, scheduledDate: -1 })
sessionSchema.index({ status: 1 })
sessionSchema.index({ scheduledDate: 1 })
sessionSchema.index({ startTime: 1, endTime: 1 })
sessionSchema.index({ subject: 1, stage: 1 })
sessionSchema.index({ paymentStatus: 1 })
sessionSchema.index({ createdAt: -1 })

// Pre-save middleware to calculate final amount
sessionSchema.pre('save', function(next) {
    if (this.pricing && this.pricing.baseCost) {
        this.pricing.finalAmount = this.pricing.baseCost - (this.pricing.discountApplied || 0)
    }
    next()
})

// Pre-save middleware to set end time if not provided
sessionSchema.pre('save', function(next) {
    if (this.startTime && this.duration && !this.endTime) {
        this.endTime = new Date(this.startTime.getTime() + (this.duration * 60000))
    }
    next()
})

// Method to check if session can be cancelled
sessionSchema.methods.canBeCancelled = function() {
    const now = new Date()
    const sessionStart = new Date(this.startTime)
    const timeDiff = sessionStart.getTime() - now.getTime()
    const hoursUntilSession = timeDiff / (1000 * 3600)
    
    return hoursUntilSession > 24 && ['scheduled', 'confirmed'].includes(this.status)
}

// Method to check if session can be rescheduled
sessionSchema.methods.canBeRescheduled = function() {
    const now = new Date()
    const sessionStart = new Date(this.startTime)
    const timeDiff = sessionStart.getTime() - now.getTime()
    const hoursUntilSession = timeDiff / (1000 * 3600)
    
    return hoursUntilSession > 12 && ['scheduled', 'confirmed'].includes(this.status)
}

// Method to mark session as completed
sessionSchema.methods.markAsCompleted = function() {
    this.status = 'completed'
    this.attendance.actualDuration = this.duration
    return this.save()
}

// Static method to get upcoming sessions
sessionSchema.statics.getUpcoming = function(userId, role = 'student') {
    const query = {
        status: { $in: ['scheduled', 'confirmed'] },
        startTime: { $gte: new Date() }
    }
    
    if (role === 'student') {
        query.student = userId
    } else if (role === 'instructor') {
        query.instructor = userId
    }
    
    return this.find(query)
        .populate('student', 'name email profileImage')
        .populate('instructor', 'name email profileImage rating')
        .sort({ startTime: 1 })
}

// Static method to get session history
sessionSchema.statics.getHistory = function(userId, role = 'student', limit = 20) {
    const query = {
        status: { $in: ['completed', 'cancelled', 'no_show'] }
    }
    
    if (role === 'student') {
        query.student = userId
    } else if (role === 'instructor') {
        query.instructor = userId
    }
    
    return this.find(query)
        .populate('student', 'name email profileImage')
        .populate('instructor', 'name email profileImage rating')
        .sort({ startTime: -1 })
        .limit(limit)
}

const Session = mongoose.model('Session', sessionSchema)

export default Session