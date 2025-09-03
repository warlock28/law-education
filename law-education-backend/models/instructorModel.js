import mongoose from 'mongoose'
import bcrypt from 'bcryptjs'
import validator from 'validator'

const instructorSchema = new mongoose.Schema({
    // Basic Information
    name: {
        type: String,
        required: [true, 'Name is required'],
        trim: true,
        maxLength: [50, 'Name cannot exceed 50 characters']
    },
    email: {
        type: String,
        required: [true, 'Email is required'],
        unique: true,
        lowercase: true,
        validate: [validator.isEmail, 'Please provide a valid email']
    },
    password: {
        type: String,
        required: [true, 'Password is required'],
        minLength: [6, 'Password must be at least 6 characters'],
        select: false
    },
    phone: {
        type: String,
        required: [true, 'Phone number is required'],
        validate: [validator.isMobilePhone, 'Please provide a valid phone number']
    },
    profileImage: {
        public_id: String,
        url: String
    },

    // Professional Information
    title: {
        type: String,
        required: [true, 'Professional title is required'],
        enum: ['Attorney', 'Law Professor', 'Former Law Professor', 'Legal Consultant', 'Retired Judge', 'Other']
    },
    barNumber: String,
    barAdmissions: [{
        state: {
            type: String,
            required: true
        },
        year: {
            type: Number,
            required: true
        },
        status: {
            type: String,
            enum: ['Active', 'Inactive', 'Retired'],
            default: 'Active'
        }
    }],
    
    // Educational Background
    lawSchool: {
        type: String,
        required: [true, 'Law school is required']
    },
    lawDegree: {
        type: String,
        enum: ['JD', 'LLM', 'SJD', 'Other'],
        default: 'JD'
    },
    graduationYear: {
        type: Number,
        required: [true, 'Graduation year is required'],
        min: [1950, 'Invalid graduation year'],
        max: [new Date().getFullYear(), 'Graduation year cannot be in the future']
    },
    undergraduateSchool: String,
    undergraduateDegree: String,
    additionalCertifications: [String],

    // Experience & Specialization
    yearsOfExperience: {
        type: Number,
        required: [true, 'Years of experience is required'],
        min: [0, 'Experience cannot be negative']
    },
    practiceAreas: [{
        type: String,
        enum: [
            'Constitutional Law',
            'Criminal Law',
            'Civil Procedure',
            'Contracts',
            'Torts',
            'Property Law',
            'Evidence',
            'Business Law',
            'Family Law',
            'Immigration Law',
            'Tax Law',
            'Environmental Law',
            'Intellectual Property',
            'Labor Law',
            'Securities Law',
            'Real Estate Law',
            'Estate Planning',
            'Civil Rights',
            'Administrative Law',
            'International Law'
        ]
    }],
    teachingSpecialties: [{
        type: String,
        enum: [
            'LSAT Preparation',
            'Logic Games',
            'Logical Reasoning',
            'Reading Comprehension',
            'LSAT Writing',
            'Law School Courses',
            'Bar Exam Preparation',
            'MBE Questions',
            'Essay Writing',
            'MPT Tasks',
            'Legal Writing',
            'Moot Court',
            'Mock Trials'
        ]
    }],

    // Teaching Information
    teachingExperience: {
        type: Number,
        default: 0,
        min: [0, 'Teaching experience cannot be negative']
    },
    currentEmployer: String,
    position: String,
    bio: {
        type: String,
        maxLength: [1000, 'Bio cannot exceed 1000 characters']
    },
    teachingPhilosophy: {
        type: String,
        maxLength: [500, 'Teaching philosophy cannot exceed 500 characters']
    },

    // Verification & Documents
    isVerified: {
        type: Boolean,
        default: false
    },
    verificationStatus: {
        type: String,
        enum: ['Pending', 'Approved', 'Rejected', 'Under Review'],
        default: 'Pending'
    },
    verificationDocuments: [{
        type: {
            type: String,
            enum: ['Bar Certificate', 'Law Degree', 'Resume', 'ID', 'Other'],
            required: true
        },
        public_id: String,
        url: String,
        uploadDate: {
            type: Date,
            default: Date.now
        }
    }],
    verificationNotes: String,
    verifiedAt: Date,
    verifiedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Admin'
    },

    // Availability & Scheduling
    availability: {
        timezone: {
            type: String,
            default: 'America/New_York'
        },
        schedule: {
            monday: {
                available: { type: Boolean, default: false },
                slots: [{ start: String, end: String }]
            },
            tuesday: {
                available: { type: Boolean, default: false },
                slots: [{ start: String, end: String }]
            },
            wednesday: {
                available: { type: Boolean, default: false },
                slots: [{ start: String, end: String }]
            },
            thursday: {
                available: { type: Boolean, default: false },
                slots: [{ start: String, end: String }]
            },
            friday: {
                available: { type: Boolean, default: false },
                slots: [{ start: String, end: String }]
            },
            saturday: {
                available: { type: Boolean, default: false },
                slots: [{ start: String, end: String }]
            },
            sunday: {
                available: { type: Boolean, default: false },
                slots: [{ start: String, end: String }]
            }
        }
    },

    // Pricing
    hourlyRate: {
        type: Number,
        required: [true, 'Hourly rate is required'],
        min: [25, 'Hourly rate must be at least $25']
    },
    packageRates: {
        package5Hours: Number,
        package10Hours: Number,
        package20Hours: Number
    },

    // Performance Metrics
    rating: {
        type: Number,
        default: 0,
        min: [0, 'Rating cannot be negative'],
        max: [5, 'Rating cannot exceed 5']
    },
    totalReviews: {
        type: Number,
        default: 0
    },
    totalSessions: {
        type: Number,
        default: 0
    },
    totalStudents: {
        type: Number,
        default: 0
    },
    averageResponseTime: {
        type: Number,
        default: 24 // in hours
    },

    // Financial Information
    bankDetails: {
        accountNumber: {
            type: String,
            select: false
        },
        routingNumber: {
            type: String,
            select: false
        },
        bankName: String,
        accountHolderName: String
    },
    paypalEmail: String,
    totalEarnings: {
        type: Number,
        default: 0
    },
    pendingPayments: {
        type: Number,
        default: 0
    },

    // Account Status
    isActive: {
        type: Boolean,
        default: true
    },
    isAcceptingStudents: {
        type: Boolean,
        default: true
    },
    
    // Preferences
    maxStudentsPerWeek: {
        type: Number,
        default: 20
    },
    preferredSessionTypes: [{
        type: String,
        enum: ['One-on-One', 'Group', 'Intensive', 'Regular']
    }],
    
    // Timestamps
    lastLogin: Date,
    lastActivity: Date
}, {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
})

// Virtual for completion percentage
instructorSchema.virtual('profileCompleteness').get(function() {
    let completeness = 0
    const totalFields = 12
    
    if (this.name) completeness += 1
    if (this.email) completeness += 1
    if (this.phone) completeness += 1
    if (this.title) completeness += 1
    if (this.lawSchool) completeness += 1
    if (this.graduationYear) completeness += 1
    if (this.yearsOfExperience >= 0) completeness += 1
    if (this.practiceAreas && this.practiceAreas.length > 0) completeness += 1
    if (this.teachingSpecialties && this.teachingSpecialties.length > 0) completeness += 1
    if (this.bio) completeness += 1
    if (this.hourlyRate) completeness += 1
    if (this.verificationDocuments && this.verificationDocuments.length > 0) completeness += 1
    
    return Math.round((completeness / totalFields) * 100)
})

// Virtual for years since graduation
instructorSchema.virtual('yearsSinceGraduation').get(function() {
    if (!this.graduationYear) return null
    return new Date().getFullYear() - this.graduationYear
})

// Indexes
instructorSchema.index({ email: 1 })
instructorSchema.index({ isVerified: 1 })
instructorSchema.index({ verificationStatus: 1 })
instructorSchema.index({ isActive: 1 })
instructorSchema.index({ rating: -1 })
instructorSchema.index({ teachingSpecialties: 1 })
instructorSchema.index({ practiceAreas: 1 })
instructorSchema.index({ createdAt: -1 })

// Pre-save middleware to hash password
instructorSchema.pre('save', async function(next) {
    if (!this.isModified('password')) return next()
    
    this.password = await bcrypt.hash(this.password, 12)
    next()
})

// Method to check if password is correct
instructorSchema.methods.comparePassword = async function(candidatePassword) {
    return await bcrypt.compare(candidatePassword, this.password)
}

// Method to get public profile
instructorSchema.methods.getPublicProfile = function() {
    const instructor = this.toObject()
    delete instructor.password
    delete instructor.bankDetails
    delete instructor.paypalEmail
    delete instructor.totalEarnings
    delete instructor.pendingPayments
    return instructor
}

// Method to check if instructor can take new students
instructorSchema.methods.canTakeNewStudents = function() {
    return this.isActive && this.isVerified && this.isAcceptingStudents
}

// Static method to find by email
instructorSchema.statics.findByEmail = function(email) {
    return this.findOne({ email: email.toLowerCase() })
}

// Static method to find verified instructors
instructorSchema.statics.findVerified = function() {
    return this.find({ isVerified: true, isActive: true })
}

const Instructor = mongoose.model('Instructor', instructorSchema)

export default Instructor