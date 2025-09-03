import mongoose from 'mongoose'

const progressSchema = new mongoose.Schema({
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
    enrollment: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Enrollment',
        required: [true, 'Enrollment is required']
    },

    // Overall Progress
    overallProgress: {
        type: Number,
        default: 0,
        min: 0,
        max: 100
    },
    status: {
        type: String,
        enum: ['not_started', 'in_progress', 'completed', 'paused'],
        default: 'not_started'
    },

    // Module Progress
    moduleProgress: [{
        moduleId: {
            type: String,
            required: true
        },
        moduleTitle: String,
        moduleIndex: Number,
        progress: {
            type: Number,
            default: 0,
            min: 0,
            max: 100
        },
        status: {
            type: String,
            enum: ['not_started', 'in_progress', 'completed'],
            default: 'not_started'
        },
        startedAt: Date,
        completedAt: Date,
        timeSpent: {
            type: Number,
            default: 0 // in minutes
        },
        
        // Lesson Progress within Module
        lessonProgress: [{
            lessonId: {
                type: String,
                required: true
            },
            lessonTitle: String,
            lessonIndex: Number,
            lessonType: {
                type: String,
                enum: ['video', 'document', 'quiz', 'assignment', 'live_session']
            },
            status: {
                type: String,
                enum: ['not_started', 'in_progress', 'completed', 'skipped'],
                default: 'not_started'
            },
            progress: {
                type: Number,
                default: 0,
                min: 0,
                max: 100
            },
            startedAt: Date,
            completedAt: Date,
            timeSpent: {
                type: Number,
                default: 0 // in minutes
            },
            
            // Video-specific tracking
            videoProgress: {
                watchedDuration: {
                    type: Number,
                    default: 0 // in seconds
                },
                totalDuration: Number,
                watchedPercentage: {
                    type: Number,
                    default: 0,
                    min: 0,
                    max: 100
                },
                lastWatchedPosition: {
                    type: Number,
                    default: 0 // in seconds
                },
                playbackSessions: [{
                    startTime: Date,
                    endTime: Date,
                    startPosition: Number,
                    endPosition: Number,
                    duration: Number
                }]
            },
            
            // Quiz-specific tracking
            quizProgress: {
                attempts: [{
                    attemptNumber: Number,
                    startedAt: Date,
                    completedAt: Date,
                    score: Number,
                    maxScore: Number,
                    percentage: Number,
                    timeSpent: Number, // in minutes
                    answers: [{
                        questionId: String,
                        selectedAnswer: mongoose.Schema.Types.Mixed,
                        isCorrect: Boolean,
                        points: Number
                    }]
                }],
                bestScore: {
                    type: Number,
                    default: 0
                },
                totalAttempts: {
                    type: Number,
                    default: 0
                },
                averageScore: {
                    type: Number,
                    default: 0
                }
            },
            
            // Assignment-specific tracking
            assignmentProgress: {
                submitted: {
                    type: Boolean,
                    default: false
                },
                submittedAt: Date,
                submissionUrl: String,
                feedback: String,
                grade: Number,
                maxGrade: Number,
                gradePercentage: Number,
                gradedAt: Date,
                gradedBy: {
                    type: mongoose.Schema.Types.ObjectId,
                    ref: 'Instructor'
                }
            }
        }]
    }],

    // Current Position
    currentPosition: {
        moduleIndex: {
            type: Number,
            default: 0
        },
        lessonIndex: {
            type: Number,
            default: 0
        },
        lastAccessedAt: Date
    },

    // Time Tracking
    totalTimeSpent: {
        type: Number,
        default: 0 // in minutes
    },
    averageSessionDuration: {
        type: Number,
        default: 0 // in minutes
    },
    totalSessions: {
        type: Number,
        default: 0
    },
    learningStreak: {
        current: {
            type: Number,
            default: 0
        },
        longest: {
            type: Number,
            default: 0
        },
        lastStudyDate: Date
    },

    // Performance Metrics
    performance: {
        averageQuizScore: {
            type: Number,
            default: 0
        },
        totalQuizzesTaken: {
            type: Number,
            default: 0
        },
        totalQuizzesPassed: {
            type: Number,
            default: 0
        },
        passRate: {
            type: Number,
            default: 0
        },
        averageTimePerLesson: {
            type: Number,
            default: 0 // in minutes
        },
        completionVelocity: {
            type: Number,
            default: 0 // lessons per week
        }
    },

    // Learning Behavior
    studyPattern: {
        preferredTimeOfDay: {
            type: String,
            enum: ['morning', 'afternoon', 'evening', 'night']
        },
        preferredDaysOfWeek: [{
            type: String,
            enum: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']
        }],
        averageSessionLength: Number, // in minutes
        studyFrequency: {
            type: String,
            enum: ['daily', 'every_other_day', 'weekly', 'irregular']
        }
    },

    // Milestones and Achievements
    milestones: [{
        type: {
            type: String,
            enum: [
                'first_lesson',
                'first_module',
                'halfway_point',
                'first_quiz_passed',
                'streak_milestone',
                'time_milestone',
                'completion'
            ]
        },
        achieved: {
            type: Boolean,
            default: false
        },
        achievedAt: Date,
        value: mongoose.Schema.Types.Mixed // milestone-specific value
    }],

    // Difficulty Analysis
    difficultyAnalysis: {
        strugglingAreas: [{
            moduleId: String,
            lessonId: String,
            topic: String,
            difficultyScore: Number,
            attempts: Number,
            timeSpent: Number
        }],
        strongAreas: [{
            moduleId: String,
            lessonId: String,
            topic: String,
            performanceScore: Number,
            completionTime: Number
        }]
    },

    // Predictions and Recommendations
    predictions: {
        estimatedCompletionDate: Date,
        estimatedTimeToCompletion: Number, // in hours
        riskOfDropout: {
            type: Number,
            min: 0,
            max: 100,
            default: 0
        },
        recommendedStudySchedule: {
            sessionsPerWeek: Number,
            minutesPerSession: Number,
            preferredDays: [String]
        }
    },

    // Notes and Bookmarks
    notes: [{
        moduleId: String,
        lessonId: String,
        content: String,
        timestamp: Number, // for video notes
        createdAt: {
            type: Date,
            default: Date.now
        },
        tags: [String]
    }],
    bookmarks: [{
        moduleId: String,
        lessonId: String,
        title: String,
        timestamp: Number, // for video bookmarks
        createdAt: {
            type: Date,
            default: Date.now
        }
    }],

    // Certificates and Completion
    completion: {
        completed: {
            type: Boolean,
            default: false
        },
        completedAt: Date,
        finalScore: Number,
        certificateEligible: {
            type: Boolean,
            default: false
        },
        certificateIssued: {
            type: Boolean,
            default: false
        },
        certificateId: String,
        certificateUrl: String
    }
}, {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
})

// Virtual for completion percentage
progressSchema.virtual('completionPercentage').get(function() {
    return this.overallProgress
})

// Virtual for estimated time remaining
progressSchema.virtual('estimatedTimeRemaining').get(function() {
    if (this.overallProgress === 0) return null
    
    const timePerPercent = this.totalTimeSpent / this.overallProgress
    const remainingPercent = 100 - this.overallProgress
    return Math.round(timePerPercent * remainingPercent)
})

// Virtual for learning efficiency score
progressSchema.virtual('learningEfficiencyScore').get(function() {
    if (this.totalTimeSpent === 0) return 0
    
    // Efficiency based on progress vs time spent
    const idealTime = 120 // 2 hours per module (assumed)
    const modulesCompleted = this.moduleProgress.filter(m => m.status === 'completed').length
    const idealTotalTime = modulesCompleted * idealTime
    
    if (idealTotalTime === 0) return 0
    return Math.min(100, (idealTotalTime / this.totalTimeSpent) * 100)
})

// Indexes for better query performance
progressSchema.index({ user: 1, course: 1 }, { unique: true })
progressSchema.index({ user: 1 })
progressSchema.index({ course: 1 })
progressSchema.index({ overallProgress: 1 })
progressSchema.index({ status: 1 })
progressSchema.index({ 'currentPosition.lastAccessedAt': -1 })

// Pre-save middleware to update overall progress
progressSchema.pre('save', function(next) {
    if (this.isModified('moduleProgress')) {
        // Calculate overall progress from module progress
        if (this.moduleProgress.length > 0) {
            const totalProgress = this.moduleProgress.reduce((sum, module) => sum + module.progress, 0)
            this.overallProgress = Math.round(totalProgress / this.moduleProgress.length)
        }
        
        // Update status based on progress
        if (this.overallProgress === 0) {
            this.status = 'not_started'
        } else if (this.overallProgress === 100) {
            this.status = 'completed'
            if (!this.completion.completed) {
                this.completion.completed = true
                this.completion.completedAt = new Date()
            }
        } else {
            this.status = 'in_progress'
        }
        
        // Update performance metrics
        this.updatePerformanceMetrics()
    }
    
    next()
})

// Method to update performance metrics
progressSchema.methods.updatePerformanceMetrics = function() {
    let totalQuizzes = 0
    let totalQuizScore = 0
    let quizzesPassed = 0
    
    this.moduleProgress.forEach(module => {
        module.lessonProgress.forEach(lesson => {
            if (lesson.lessonType === 'quiz' && lesson.quizProgress.totalAttempts > 0) {
                totalQuizzes++
                totalQuizScore += lesson.quizProgress.bestScore
                if (lesson.quizProgress.bestScore >= 70) { // Assuming 70% is passing
                    quizzesPassed++
                }
            }
        })
    })
    
    this.performance.totalQuizzesTaken = totalQuizzes
    this.performance.totalQuizzesPassed = quizzesPassed
    this.performance.averageQuizScore = totalQuizzes > 0 ? totalQuizScore / totalQuizzes : 0
    this.performance.passRate = totalQuizzes > 0 ? (quizzesPassed / totalQuizzes) * 100 : 0
    
    // Calculate completion velocity (lessons per week)
    if (this.createdAt) {
        const weeksSinceStart = (new Date() - this.createdAt) / (1000 * 60 * 60 * 24 * 7)
        const completedLessons = this.moduleProgress.reduce((total, module) => 
            total + module.lessonProgress.filter(lesson => lesson.status === 'completed').length, 0)
        
        this.performance.completionVelocity = weeksSinceStart > 0 ? completedLessons / weeksSinceStart : 0
    }
}

// Method to start a lesson
progressSchema.methods.startLesson = function(moduleIndex, lessonIndex) {
    const module = this.moduleProgress[moduleIndex]
    if (!module) throw new Error('Module not found')
    
    const lesson = module.lessonProgress[lessonIndex]
    if (!lesson) throw new Error('Lesson not found')
    
    if (lesson.status === 'not_started') {
        lesson.status = 'in_progress'
        lesson.startedAt = new Date()
    }
    
    // Update current position
    this.currentPosition.moduleIndex = moduleIndex
    this.currentPosition.lessonIndex = lessonIndex
    this.currentPosition.lastAccessedAt = new Date()
    
    return this.save()
}

// Method to complete a lesson
progressSchema.methods.completeLesson = function(moduleIndex, lessonIndex, timeSpent = 0) {
    const module = this.moduleProgress[moduleIndex]
    if (!module) throw new Error('Module not found')
    
    const lesson = module.lessonProgress[lessonIndex]
    if (!lesson) throw new Error('Lesson not found')
    
    lesson.status = 'completed'
    lesson.completedAt = new Date()
    lesson.progress = 100
    lesson.timeSpent += timeSpent
    
    // Update module progress
    const completedLessons = module.lessonProgress.filter(l => l.status === 'completed').length
    module.progress = Math.round((completedLessons / module.lessonProgress.length) * 100)
    
    if (module.progress === 100) {
        module.status = 'completed'
        module.completedAt = new Date()
    }
    
    // Update total time spent
    this.totalTimeSpent += timeSpent
    
    return this.save()
}

// Method to update video progress
progressSchema.methods.updateVideoProgress = function(moduleIndex, lessonIndex, watchedDuration, totalDuration, position) {
    const lesson = this.moduleProgress[moduleIndex].lessonProgress[lessonIndex]
    
    if (lesson.lessonType === 'video') {
        lesson.videoProgress.watchedDuration = Math.max(lesson.videoProgress.watchedDuration, watchedDuration)
        lesson.videoProgress.totalDuration = totalDuration
        lesson.videoProgress.lastWatchedPosition = position
        lesson.videoProgress.watchedPercentage = Math.round((watchedDuration / totalDuration) * 100)
        
        // Update lesson progress based on video progress
        lesson.progress = lesson.videoProgress.watchedPercentage
        
        // Mark as completed if watched more than 90%
        if (lesson.videoProgress.watchedPercentage >= 90) {
            lesson.status = 'completed'
            lesson.completedAt = new Date()
        }
    }
    
    return this.save()
}

// Method to record quiz attempt
progressSchema.methods.recordQuizAttempt = function(moduleIndex, lessonIndex, score, maxScore, timeSpent, answers) {
    const lesson = this.moduleProgress[moduleIndex].lessonProgress[lessonIndex]
    
    if (lesson.lessonType === 'quiz') {
        const attemptNumber = lesson.quizProgress.totalAttempts + 1
        const percentage = Math.round((score / maxScore) * 100)
        
        lesson.quizProgress.attempts.push({
            attemptNumber,
            startedAt: new Date(Date.now() - timeSpent * 60 * 1000),
            completedAt: new Date(),
            score,
            maxScore,
            percentage,
            timeSpent,
            answers
        })
        
        lesson.quizProgress.totalAttempts++
        lesson.quizProgress.bestScore = Math.max(lesson.quizProgress.bestScore, percentage)
        
        // Calculate average score
        const totalScore = lesson.quizProgress.attempts.reduce((sum, attempt) => sum + attempt.percentage, 0)
        lesson.quizProgress.averageScore = totalScore / lesson.quizProgress.attempts.length
        
        // Update lesson progress and status
        lesson.progress = lesson.quizProgress.bestScore
        if (percentage >= 70) { // Assuming 70% is passing
            lesson.status = 'completed'
            lesson.completedAt = new Date()
        }
        
        lesson.timeSpent += timeSpent
    }
    
    return this.save()
}

// Static method to get user progress summary
progressSchema.statics.getUserProgressSummary = function(userId) {
    return this.find({ user: userId })
        .populate('course', 'title thumbnail stage category')
        .select('overallProgress status totalTimeSpent performance currentPosition completion')
        .sort({ 'currentPosition.lastAccessedAt': -1 })
}

// Static method to get course progress analytics
progressSchema.statics.getCourseProgressAnalytics = function(courseId) {
    return this.aggregate([
        { $match: { course: mongoose.Types.ObjectId(courseId) } },
        {
            $group: {
                _id: null,
                totalStudents: { $sum: 1 },
                completedStudents: { 
                    $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } 
                },
                averageProgress: { $avg: '$overallProgress' },
                averageTimeSpent: { $avg: '$totalTimeSpent' },
                averageQuizScore: { $avg: '$performance.averageQuizScore' }
            }
        }
    ])
}

const Progress = mongoose.model('Progress', progressSchema)

export default Progress