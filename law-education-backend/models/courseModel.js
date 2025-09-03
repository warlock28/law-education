import mongoose from 'mongoose'

const courseSchema = new mongoose.Schema({
    // Basic Information
    title: {
        type: String,
        required: [true, 'Course title is required'],
        trim: true,
        maxLength: [100, 'Title cannot exceed 100 characters']
    },
    slug: {
        type: String,
        unique: true,
        lowercase: true
    },
    description: {
        type: String,
        required: [true, 'Course description is required'],
        maxLength: [1000, 'Description cannot exceed 1000 characters']
    },
    shortDescription: {
        type: String,
        maxLength: [200, 'Short description cannot exceed 200 characters']
    },

    // Course Categorization
    stage: {
        type: Number,
        required: [true, 'Course stage is required'],
        enum: [1, 2, 3], // 1: LSAT Prep, 2: Law School, 3: Bar Exam
        index: true
    },
    category: {
        type: String,
        required: [true, 'Course category is required'],
        enum: [
            // Stage 1 - LSAT Preparation
            'Logical Reasoning',
            'Logic Games',
            'Reading Comprehension',
            'LSAT Writing',
            'Full LSAT Prep',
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
            // Stage 3 - Bar Exam
            'MBE Preparation',
            'Essay Writing',
            'MPT Tasks',
            'State Specific',
            'Full Bar Prep'
        ]
    },
    subcategory: String,
    tags: [String],

    // Instructor Information
    instructor: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Instructor',
        required: [true, 'Instructor is required']
    },
    coInstructors: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Instructor'
    }],

    // Course Content Structure
    modules: [{
        title: {
            type: String,
            required: true
        },
        description: String,
        order: {
            type: Number,
            required: true
        },
        lessons: [{
            title: {
                type: String,
                required: true
            },
            description: String,
            order: {
                type: Number,
                required: true
            },
            type: {
                type: String,
                enum: ['video', 'document', 'quiz', 'assignment', 'live_session'],
                required: true
            },
            content: {
                // For videos
                videoUrl: String,
                videoDuration: Number, // in seconds
                videoThumbnail: String,
                // For documents
                documentUrl: String,
                documentType: String,
                // For quizzes
                questions: [{
                    question: String,
                    options: [String],
                    correctAnswer: Number,
                    explanation: String,
                    points: {
                        type: Number,
                        default: 1
                    }
                }],
                // For assignments
                instructions: String,
                submissionFormat: String,
                maxScore: Number
            },
            resources: [{
                name: String,
                type: String,
                url: String
            }],
            isPreview: {
                type: Boolean,
                default: false
            },
            estimatedTime: Number // in minutes
        }]
    }],

    // Course Media
    thumbnail: {
        public_id: String,
        url: String
    },
    previewVideo: {
        public_id: String,
        url: String,
        duration: Number
    },
    courseImages: [{
        public_id: String,
        url: String,
        caption: String
    }],

    // Pricing & Access
    pricing: {
        type: {
            type: String,
            enum: ['free', 'paid', 'subscription'],
            default: 'paid'
        },
        amount: {
            type: Number,
            default: 0
        },
        currency: {
            type: String,
            default: 'USD'
        },
        discountPrice: Number,
        subscriptionDuration: Number // in days
    },

    // Course Details
    level: {
        type: String,
        enum: ['Beginner', 'Intermediate', 'Advanced', 'All Levels'],
        default: 'All Levels'
    },
    duration: {
        totalHours: Number,
        totalMinutes: Number,
        estimatedWeeks: Number
    },
    language: {
        type: String,
        default: 'English'
    },
    requirements: [String],
    outcomes: [String],
    targetAudience: [String],

    // Course Status & Visibility
    status: {
        type: String,
        enum: ['draft', 'published', 'archived', 'under_review'],
        default: 'draft'
    },
    isActive: {
        type: Boolean,
        default: true
    },
    isFeatured: {
        type: Boolean,
        default: false
    },
    publishedAt: Date,

    // Enrollment & Performance
    enrollmentCount: {
        type: Number,
        default: 0
    },
    maxEnrollments: Number,
    completionRate: {
        type: Number,
        default: 0,
        min: 0,
        max: 100
    },
    averageRating: {
        type: Number,
        default: 0,
        min: 0,
        max: 5
    },
    totalReviews: {
        type: Number,
        default: 0
    },

    // SEO & Marketing
    seoTitle: String,
    seoDescription: String,
    seoKeywords: [String],
    marketingText: String,

    // Additional Features
    features: [{
        type: String,
        enum: [
            'Certificate of Completion',
            'Downloadable Resources',
            'Mobile Access',
            'Lifetime Access',
            'Live Q&A Sessions',
            'Practice Tests',
            'Personalized Feedback',
            '1:1 Support',
            'Study Groups',
            'Progress Tracking'
        ]
    }],
    
    // Course Settings
    settings: {
        allowComments: {
            type: Boolean,
            default: true
        },
        allowDownloads: {
            type: Boolean,
            default: false
        },
        enableCertificate: {
            type: Boolean,
            default: true
        },
        autoEnroll: {
            type: Boolean,
            default: false
        },
        discussionEnabled: {
            type: Boolean,
            default: true
        }
    }
}, {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
})

// Virtual for total lessons count
courseSchema.virtual('totalLessons').get(function() {
    return this.modules.reduce((total, module) => total + module.lessons.length, 0)
})

// Virtual for total duration in minutes
courseSchema.virtual('totalDurationMinutes').get(function() {
    return this.modules.reduce((total, module) => {
        return total + module.lessons.reduce((moduleTotal, lesson) => {
            return moduleTotal + (lesson.estimatedTime || 0)
        }, 0)
    }, 0)
})

// Virtual for stage name
courseSchema.virtual('stageName').get(function() {
    const stageNames = {
        1: 'LSAT Preparation',
        2: 'Law School Support', 
        3: 'Bar Exam Preparation'
    }
    return stageNames[this.stage]
})

// Virtual for difficulty level
courseSchema.virtual('difficultyScore').get(function() {
    const levelScores = {
        'Beginner': 1,
        'Intermediate': 2,
        'Advanced': 3,
        'All Levels': 2
    }
    return levelScores[this.level] || 2
})

// Indexes
courseSchema.index({ stage: 1, category: 1 })
courseSchema.index({ status: 1, isActive: 1 })
courseSchema.index({ isFeatured: 1 })
courseSchema.index({ instructor: 1 })
courseSchema.index({ averageRating: -1 })
courseSchema.index({ enrollmentCount: -1 })
courseSchema.index({ createdAt: -1 })
courseSchema.index({ publishedAt: -1 })
courseSchema.index({ slug: 1 })
courseSchema.index({ title: 'text', description: 'text', tags: 'text' })

// Pre-save middleware to generate slug
courseSchema.pre('save', function(next) {
    if (this.isModified('title')) {
        this.slug = this.title
            .toLowerCase()
            .replace(/[^\w\s-]/g, '')
            .replace(/\s+/g, '-')
            .trim('-')
    }
    next()
})

// Pre-save middleware to calculate total duration
courseSchema.pre('save', function(next) {
    let totalMinutes = 0
    this.modules.forEach(module => {
        module.lessons.forEach(lesson => {
            if (lesson.type === 'video' && lesson.content.videoDuration) {
                totalMinutes += Math.ceil(lesson.content.videoDuration / 60)
            } else if (lesson.estimatedTime) {
                totalMinutes += lesson.estimatedTime
            }
        })
    })
    
    this.duration = {
        totalMinutes,
        totalHours: Math.ceil(totalMinutes / 60),
        estimatedWeeks: Math.ceil(totalMinutes / (60 * 4)) // Assuming 4 hours per week
    }
    next()
})

// Method to check if user can access course
courseSchema.methods.canUserAccess = function(userId, userSubscription = 'free') {
    if (this.pricing.type === 'free') return true
    if (userSubscription === 'premium') return true
    // Additional access logic can be added here
    return false
}

// Method to get course progress for a user
courseSchema.methods.getProgressForUser = async function(userId) {
    const Progress = mongoose.model('Progress')
    return await Progress.findOne({
        user: userId,
        course: this._id
    })
}

// Static method to get courses by stage
courseSchema.statics.getByStage = function(stage, options = {}) {
    return this.find({
        stage,
        status: 'published',
        isActive: true,
        ...options
    }).populate('instructor', 'name profileImage rating')
}

// Static method to get featured courses
courseSchema.statics.getFeatured = function(limit = 6) {
    return this.find({
        isFeatured: true,
        status: 'published',
        isActive: true
    })
    .populate('instructor', 'name profileImage rating')
    .sort({ averageRating: -1, enrollmentCount: -1 })
    .limit(limit)
}

// Static method to search courses
courseSchema.statics.searchCourses = function(searchTerm, filters = {}) {
    const searchQuery = {
        $text: { $search: searchTerm },
        status: 'published',
        isActive: true,
        ...filters
    }
    
    return this.find(searchQuery, { score: { $meta: 'textScore' } })
        .sort({ score: { $meta: 'textScore' } })
        .populate('instructor', 'name profileImage rating')
}

const Course = mongoose.model('Course', courseSchema)

export default Course