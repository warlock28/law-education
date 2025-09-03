import mongoose from 'mongoose'

const reviewSchema = new mongoose.Schema({
    // Basic Information
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: [true, 'User is required']
    },
    
    // Review Target (Course or Instructor)
    reviewType: {
        type: String,
        enum: ['course', 'instructor', 'session'],
        required: [true, 'Review type is required']
    },
    
    // For Course Reviews
    course: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Course',
        required: function() {
            return this.reviewType === 'course'
        }
    },
    
    // For Instructor Reviews
    instructor: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Instructor',
        required: function() {
            return this.reviewType === 'instructor'
        }
    },
    
    // For Session Reviews
    session: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Session',
        required: function() {
            return this.reviewType === 'session'
        }
    },
    
    // Rating System
    rating: {
        overall: {
            type: Number,
            required: [true, 'Overall rating is required'],
            min: [1, 'Rating must be at least 1'],
            max: [5, 'Rating cannot exceed 5']
        },
        
        // Course-specific ratings
        content: {
            type: Number,
            min: 1,
            max: 5
        },
        difficulty: {
            type: Number,
            min: 1,
            max: 5
        },
        value: {
            type: Number,
            min: 1,
            max: 5
        },
        
        // Instructor-specific ratings
        teaching: {
            type: Number,
            min: 1,
            max: 5
        },
        communication: {
            type: Number,
            min: 1,
            max: 5
        },
        preparation: {
            type: Number,
            min: 1,
            max: 5
        },
        helpfulness: {
            type: Number,
            min: 1,
            max: 5
        },
        
        // Session-specific ratings
        sessionQuality: {
            type: Number,
            min: 1,
            max: 5
        },
        punctuality: {
            type: Number,
            min: 1,
            max: 5
        }
    },
    
    // Review Content
    title: {
        type: String,
        trim: true,
        maxLength: [100, 'Review title cannot exceed 100 characters']
    },
    review: {
        type: String,
        required: [true, 'Review text is required'],
        trim: true,
        minLength: [10, 'Review must be at least 10 characters'],
        maxLength: [1000, 'Review cannot exceed 1000 characters']
    },
    
    // Additional Feedback
    pros: [{
        type: String,
        trim: true,
        maxLength: [200, 'Pro cannot exceed 200 characters']
    }],
    cons: [{
        type: String,
        trim: true,
        maxLength: [200, 'Con cannot exceed 200 characters']
    }],
    
    // Recommendation
    wouldRecommend: {
        type: Boolean,
        required: [true, 'Recommendation is required']
    },
    
    // Verification Status
    isVerified: {
        type: Boolean,
        default: false
    },
    verifiedPurchase: {
        type: Boolean,
        default: false
    },
    enrollment: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Enrollment'
    },
    
    // Review Status
    status: {
        type: String,
        enum: ['pending', 'approved', 'rejected', 'flagged'],
        default: 'pending'
    },
    moderationNotes: String,
    moderatedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Admin'
    },
    moderatedAt: Date,
    
    // Helpfulness Tracking
    helpful: {
        count: {
            type: Number,
            default: 0
        },
        users: [{
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        }]
    },
    unhelpful: {
        count: {
            type: Number,
            default: 0
        },
        users: [{
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        }]
    },
    
    // Engagement Metrics
    views: {
        type: Number,
        default: 0
    },
    responses: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'ReviewResponse'
    }],
    
    // Review Context
    reviewContext: {
        completionPercentage: Number, // How much of course was completed
        timeSpent: Number, // Total time spent in minutes
        sessionCount: Number, // For instructor reviews
        purchaseDate: Date,
        completionDate: Date
    },
    
    // User Information (at time of review)
    reviewerInfo: {
        stage: {
            type: Number,
            enum: [1, 2, 3] // LSAT, Law School, Bar Exam
        },
        experienceLevel: {
            type: String,
            enum: ['Beginner', 'Intermediate', 'Advanced']
        },
        goals: [String]
    },
    
    // Media Attachments
    attachments: [{
        type: {
            type: String,
            enum: ['image', 'document', 'video'],
            required: true
        },
        url: String,
        public_id: String,
        caption: String
    }],
    
    // Review Updates
    lastUpdated: Date,
    updateHistory: [{
        updatedAt: Date,
        changes: String,
        reason: String
    }],
    
    // Flags and Reports
    flags: [{
        flaggedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        reason: {
            type: String,
            enum: [
                'inappropriate_content',
                'spam',
                'fake_review',
                'offensive_language',
                'irrelevant',
                'other'
            ]
        },
        description: String,
        flaggedAt: {
            type: Date,
            default: Date.now
        },
        resolved: {
            type: Boolean,
            default: false
        },
        resolution: String,
        resolvedAt: Date
    }],
    
    // Instructor Response
    instructorResponse: {
        response: String,
        respondedAt: Date,
        respondedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Instructor'
        }
    },
    
    // Analytics
    analytics: {
        sentimentScore: Number, // -1 to 1 (negative to positive)
        keywords: [String],
        topics: [String],
        readingTime: Number // estimated reading time in seconds
    }
}, {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
})

// Virtual for helpfulness ratio
reviewSchema.virtual('helpfulnessRatio').get(function() {
    const total = this.helpful.count + this.unhelpful.count
    if (total === 0) return 0
    return (this.helpful.count / total) * 100
})

// Virtual for review age
reviewSchema.virtual('reviewAge').get(function() {
    const now = new Date()
    const reviewDate = new Date(this.createdAt)
    const diffTime = Math.abs(now - reviewDate)
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
    
    if (diffDays === 1) return '1 day ago'
    if (diffDays < 30) return `${diffDays} days ago`
    if (diffDays < 365) {
        const months = Math.floor(diffDays / 30)
        return `${months} month${months > 1 ? 's' : ''} ago`
    }
    const years = Math.floor(diffDays / 365)
    return `${years} year${years > 1 ? 's' : ''} ago`
})

// Virtual for star rating display
reviewSchema.virtual('starRating').get(function() {
    return '★'.repeat(Math.floor(this.rating.overall)) + 
           '☆'.repeat(5 - Math.floor(this.rating.overall))
})

// Indexes for better query performance
reviewSchema.index({ course: 1, status: 1, createdAt: -1 })
reviewSchema.index({ instructor: 1, status: 1, createdAt: -1 })
reviewSchema.index({ session: 1, createdAt: -1 })
reviewSchema.index({ user: 1, createdAt: -1 })
reviewSchema.index({ 'rating.overall': -1 })
reviewSchema.index({ reviewType: 1 })
reviewSchema.index({ status: 1 })
reviewSchema.index({ isVerified: 1 })
reviewSchema.index({ wouldRecommend: 1 })

// Compound indexes
reviewSchema.index({ course: 1, user: 1 }, { unique: true, sparse: true })
reviewSchema.index({ instructor: 1, user: 1, session: 1 }, { unique: true, sparse: true })

// Pre-save middleware to calculate analytics
reviewSchema.pre('save', function(next) {
    if (this.isModified('review')) {
        // Calculate estimated reading time (average 200 words per minute)
        const wordCount = this.review.split(/\s+/).length
        this.analytics.readingTime = Math.ceil((wordCount / 200) * 60) // in seconds
        
        // Extract keywords (simple implementation)
        const words = this.review.toLowerCase()
            .replace(/[^\w\s]/g, '')
            .split(/\s+/)
            .filter(word => word.length > 3)
        
        // Get most common words (excluding common stop words)
        const stopWords = ['this', 'that', 'with', 'have', 'will', 'been', 'from', 'they', 'know', 'want', 'been', 'good', 'much', 'some', 'time', 'very', 'when', 'come', 'here', 'just', 'like', 'long', 'make', 'many', 'over', 'such', 'take', 'than', 'them', 'well', 'were']
        const wordFreq = {}
        
        words.forEach(word => {
            if (!stopWords.includes(word)) {
                wordFreq[word] = (wordFreq[word] || 0) + 1
            }
        })
        
        this.analytics.keywords = Object.keys(wordFreq)
            .sort((a, b) => wordFreq[b] - wordFreq[a])
            .slice(0, 10)
    }
    
    // Update lastUpdated timestamp if any fields are modified
    if (this.isModified() && !this.isNew) {
        this.lastUpdated = new Date()
    }
    
    next()
})

// Method to mark as helpful
reviewSchema.methods.markAsHelpful = function(userId) {
    // Remove from unhelpful if exists
    this.unhelpful.users.pull(userId)
    if (this.unhelpful.count > 0) {
        this.unhelpful.count--
    }
    
    // Add to helpful if not already there
    if (!this.helpful.users.includes(userId)) {
        this.helpful.users.push(userId)
        this.helpful.count++
    }
    
    return this.save()
}

// Method to mark as unhelpful
reviewSchema.methods.markAsUnhelpful = function(userId) {
    // Remove from helpful if exists
    this.helpful.users.pull(userId)
    if (this.helpful.count > 0) {
        this.helpful.count--
    }
    
    // Add to unhelpful if not already there
    if (!this.unhelpful.users.includes(userId)) {
        this.unhelpful.users.push(userId)
        this.unhelpful.count++
    }
    
    return this.save()
}

// Method to add instructor response
reviewSchema.methods.addInstructorResponse = function(response, instructorId) {
    this.instructorResponse = {
        response,
        respondedAt: new Date(),
        respondedBy: instructorId
    }
    
    return this.save()
}

// Method to flag review
reviewSchema.methods.flagReview = function(flagData) {
    this.flags.push({
        ...flagData,
        flaggedAt: new Date()
    })
    
    // Auto-moderate if multiple flags
    if (this.flags.length >= 3) {
        this.status = 'flagged'
    }
    
    return this.save()
}

// Method to update view count
reviewSchema.methods.incrementViews = function() {
    this.views++
    return this.save()
}

// Static method to get review statistics
reviewSchema.statics.getReviewStats = function(targetId, reviewType) {
    const matchQuery = { status: 'approved' }
    matchQuery[reviewType] = targetId
    
    return this.aggregate([
        { $match: matchQuery },
        {
            $group: {
                _id: null,
                totalReviews: { $sum: 1 },
                averageRating: { $avg: '$rating.overall' },
                ratingDistribution: {
                    $push: '$rating.overall'
                },
                wouldRecommendCount: {
                    $sum: { $cond: ['$wouldRecommend', 1, 0] }
                }
            }
        },
        {
            $addFields: {
                recommendationRate: {
                    $multiply: [
                        { $divide: ['$wouldRecommendCount', '$totalReviews'] },
                        100
                    ]
                }
            }
        }
    ])
}

// Static method to get recent reviews
reviewSchema.statics.getRecentReviews = function(targetId, reviewType, limit = 10) {
    const matchQuery = { status: 'approved' }
    matchQuery[reviewType] = targetId
    
    return this.find(matchQuery)
        .populate('user', 'name profileImage')
        .sort({ createdAt: -1 })
        .limit(limit)
        .select('-flags -analytics')
}

// Static method to get top-rated reviews
reviewSchema.statics.getTopRatedReviews = function(targetId, reviewType, limit = 5) {
    const matchQuery = { status: 'approved' }
    matchQuery[reviewType] = targetId
    
    return this.find(matchQuery)
        .populate('user', 'name profileImage')
        .sort({ 'rating.overall': -1, 'helpful.count': -1 })
        .limit(limit)
        .select('-flags -analytics')
}

// Static method to get verified reviews only
reviewSchema.statics.getVerifiedReviews = function(targetId, reviewType) {
    const matchQuery = { 
        status: 'approved',
        isVerified: true,
        verifiedPurchase: true
    }
    matchQuery[reviewType] = targetId
    
    return this.find(matchQuery)
        .populate('user', 'name profileImage')
        .populate('enrollment', 'enrollmentDate completionDate')
        .sort({ createdAt: -1 })
}

const Review = mongoose.model('Review', reviewSchema)

export default Review