import mongoose from 'mongoose'

const enrollmentSchema = new mongoose.Schema({
    // Basic Information
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: [true, 'User is required']
    },
    course: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Course',
        required: [true, 'Course is required']
    },

    // Enrollment Details
    enrollmentDate: {
        type: Date,
        default: Date.now
    },
    enrollmentType: {
        type: String,
        enum: ['free', 'paid', 'gifted', 'scholarship'],
        default: 'paid'
    },
    
    // Payment Information
    paymentId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Payment'
    },
    amountPaid: {
        type: Number,
        default: 0
    },
    currency: {
        type: String,
        default: 'USD'
    },
    
    // Access Control
    status: {
        type: String,
        enum: ['active', 'completed', 'suspended', 'cancelled', 'expired'],
        default: 'active'
    },
    accessLevel: {
        type: String,
        enum: ['full', 'preview', 'limited'],
        default: 'full'
    },
    
    // Validity Period
    validFrom: {
        type: Date,
        default: Date.now
    },
    validUntil: Date,
    isLifetime: {
        type: Boolean,
        default: false
    },
    
    // Progress Tracking
    progressPercentage: {
        type: Number,
        default: 0,
        min: 0,
        max: 100
    },
    completedLessons: [{
        lessonId: String,
        moduleId: String,
        completedAt: Date,
        timeSpent: Number, // in minutes
        score: Number // if applicable (for quizzes)
    }],
    currentLesson: {
        moduleIndex: {
            type: Number,
            default: 0
        },
        lessonIndex: {
            type: Number,
            default: 0
        }
    },
    
    // Time Tracking
    totalTimeSpent: {
        type: Number,
        default: 0 // in minutes
    },
    lastAccessDate: Date,
    completionDate: Date,
    
    // Certificates
    certificateIssued: {
        type: Boolean,
        default: false
    },
    certificateId: String,
    certificateIssuedAt: Date,
    
    // Performance Metrics
    quizScores: [{
        lessonId: String,
        score: Number,
        maxScore: Number,
        attemptedAt: Date,
        attempts: Number
    }],
    averageQuizScore: {
        type: Number,
        default: 0
    },
    
    // Engagement Metrics
    loginCount: {
        type: Number,
        default: 0
    },
    totalSessions: {
        type: Number,
        default: 0
    },
    avgSessionDuration: {
        type: Number,
        default: 0 // in minutes
    },
    
    // Notes and Bookmarks
    notes: [{
        lessonId: String,
        moduleId: String,
        content: String,
        timestamp: Number, // for video notes
        createdAt: {
            type: Date,
            default: Date.now
        }
    }],
    bookmarks: [{
        lessonId: String,
        moduleId: String,
        timestamp: Number, // for video bookmarks
        title: String,
        createdAt: {
            type: Date,
            default: Date.now
        }
    }],
    
    // Feedback and Rating
    courseRating: {
        overall: {
            type: Number,
            min: 1,
            max: 5
        },
        content: Number,
        instructor: Number,
        difficulty: Number,
        value: Number,
        review: String,
        ratedAt: Date,
        wouldRecommend: Boolean
    },
    
    // Completion Requirements
    completionRequirements: {
        lessonsRequired: {
            type: Number,
            default: 0
        },
        lessonsCompleted: {
            type: Number,
            default: 0
        },
        quizzesRequired: {
            type: Number,
            default: 0
        },
        quizzesCompleted: {
            type: Number,
            default: 0
        },
        minimumScore: {
            type: Number,
            default: 70
        }
    },
    
    // Reminders and Notifications
    reminderSettings: {
        enabled: {
            type: Boolean,
            default: true
        },
        frequency: {
            type: String,
            enum: ['daily', 'weekly', 'biweekly'],
            default: 'weekly'
        },
        lastReminderSent: Date
    },
    
    // Device and Platform Info
    enrollmentSource: {
        type: String,
        enum: ['web', 'mobile_app', 'tablet', 'desktop_app'],
        default: 'web'
    },
    
    // Refund Information
    refund: {
        requested: {
            type: Boolean,
            default: false
        },
        requestedAt: Date,
        reason: String,
        status: {
            type: String,
            enum: ['pending', 'approved', 'rejected', 'processed']
        },
        amount: Number,
        processedAt: Date
    }
}, {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
})

// Compound indexes for better query performance
enrollmentSchema.index({ user: 1, course: 1 }, { unique: true })
enrollmentSchema.index({ user: 1, status: 1 })
enrollmentSchema.index({ course: 1, status: 1 })
enrollmentSchema.index({ enrollmentDate: -1 })
enrollmentSchema.index({ progressPercentage: 1 })
enrollmentSchema.index({ completionDate: 1 })

// Virtual for days since enrollment
enrollmentSchema.virtual('daysSinceEnrollment').get(function() {
    const now = new Date()
    const enrollment = new Date(this.enrollmentDate)
    const timeDiff = now.getTime() - enrollment.getTime()
    return Math.floor(timeDiff / (1000 * 3600 * 24))
})

// Virtual for completion status
enrollmentSchema.virtual('isCompleted').get(function() {
    return this.status === 'completed' || this.progressPercentage >= 100
})

// Virtual for days until expiry
enrollmentSchema.virtual('daysUntilExpiry').get(function() {
    if (this.isLifetime || !this.validUntil) return null
    
    const now = new Date()
    const expiry = new Date(this.validUntil)
    const timeDiff = expiry.getTime() - now.getTime()
    return Math.floor(timeDiff / (1000 * 3600 * 24))
})

// Virtual for access status
enrollmentSchema.virtual('hasAccess').get(function() {
    if (this.status !== 'active') return false
    if (this.isLifetime) return true
    if (!this.validUntil) return true
    
    return new Date() <= new Date(this.validUntil)
})

// Pre-save middleware to update progress percentage
enrollmentSchema.pre('save', async function(next) {
    if (this.isModified('completedLessons')) {
        try {
            // Get the course to calculate total lessons
            const Course = mongoose.model('Course')
            const course = await Course.findById(this.course)
            
            if (course) {
                const totalLessons = course.totalLessons || 0
                const completedLessonsCount = this.completedLessons.length
                
                if (totalLessons > 0) {
                    this.progressPercentage = Math.round((completedLessonsCount / totalLessons) * 100)
                    
                    // Update completion requirements
                    this.completionRequirements.lessonsCompleted = completedLessonsCount
                    this.completionRequirements.lessonsRequired = totalLessons
                    
                    // Mark as completed if 100% progress
                    if (this.progressPercentage >= 100 && this.status === 'active') {
                        this.status = 'completed'
                        this.completionDate = new Date()
                    }
                }
            }
        } catch (error) {
            console.error('Error calculating progress:', error)
        }
    }
    
    // Update average quiz score
    if (this.isModified('quizScores')) {
        const validScores = this.quizScores.filter(quiz => quiz.score !== undefined)
        if (validScores.length > 0) {
            const totalScore = validScores.reduce((sum, quiz) => sum + quiz.score, 0)
            this.averageQuizScore = Math.round(totalScore / validScores.length)
        }
    }
    
    next()
})

// Method to add completed lesson
enrollmentSchema.methods.addCompletedLesson = function(lessonData) {
    // Check if lesson already completed
    const existingLesson = this.completedLessons.find(
        lesson => lesson.lessonId === lessonData.lessonId
    )
    
    if (!existingLesson) {
        this.completedLessons.push({
            ...lessonData,
            completedAt: new Date()
        })
        
        // Update total time spent
        if (lessonData.timeSpent) {
            this.totalTimeSpent += lessonData.timeSpent
        }
    }
    
    return this.save()
}

// Method to add quiz score
enrollmentSchema.methods.addQuizScore = function(quizData) {
    this.quizScores.push({
        ...quizData,
        attemptedAt: new Date()
    })
    
    return this.save()
}

// Method to add note
enrollmentSchema.methods.addNote = function(noteData) {
    this.notes.push({
        ...noteData,
        createdAt: new Date()
    })
    
    return this.save()
}

// Method to add bookmark
enrollmentSchema.methods.addBookmark = function(bookmarkData) {
    this.bookmarks.push({
        ...bookmarkData,
        createdAt: new Date()
    })
    
    return this.save()
}

// Method to check if certificate can be issued
enrollmentSchema.methods.canIssueCertificate = function() {
    const meetRequirements = 
        this.progressPercentage >= 80 &&
        this.averageQuizScore >= this.completionRequirements.minimumScore &&
        this.status === 'completed'
    
    return meetRequirements && !this.certificateIssued
}

// Method to issue certificate
enrollmentSchema.methods.issueCertificate = function() {
    if (this.canIssueCertificate()) {
        this.certificateIssued = true
        this.certificateId = `CERT_${this._id}_${Date.now()}`
        this.certificateIssuedAt = new Date()
        return this.save()
    }
    throw new Error('Certificate requirements not met')
}

// Static method to get user's enrollments
enrollmentSchema.statics.getUserEnrollments = function(userId, status = null) {
    const query = { user: userId }
    if (status) {
        query.status = status
    }
    
    return this.find(query)
        .populate('course', 'title thumbnail stage category instructor')
        .sort({ enrollmentDate: -1 })
}

// Static method to get course enrollments
enrollmentSchema.statics.getCourseEnrollments = function(courseId, status = null) {
    const query = { course: courseId }
    if (status) {
        query.status = status
    }
    
    return this.find(query)
        .populate('user', 'name email profileImage')
        .sort({ enrollmentDate: -1 })
}

// Static method to get enrollment statistics
enrollmentSchema.statics.getEnrollmentStats = function(courseId) {
    return this.aggregate([
        { $match: { course: mongoose.Types.ObjectId(courseId) } },
        {
            $group: {
                _id: '$status',
                count: { $sum: 1 },
                avgProgress: { $avg: '$progressPercentage' },
                totalRevenue: { $sum: '$amountPaid' }
            }
        }
    ])
}

const Enrollment = mongoose.model('Enrollment', enrollmentSchema)

export default Enrollment