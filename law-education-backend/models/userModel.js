import mongoose from 'mongoose'
import bcrypt from 'bcryptjs'
import validator from 'validator'

const userSchema = new mongoose.Schema({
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
        validate: {
            validator: function(v) {
                return !v || validator.isMobilePhone(v)
            },
            message: 'Please provide a valid phone number'
        }
    },
    profileImage: {
        public_id: String,
        url: String
    },

    // Address Information
    address: {
        street: String,
        city: String,
        state: String,
        country: String,
        zipCode: String
    },

    // Educational Background
    currentStatus: {
        type: String,
        enum: ['Pre-Law Student', 'Current Law Student', 'Law Graduate', 'Bar Exam Candidate', 'Attorney'],
        required: [true, 'Current status is required']
    },
    undergraduateSchool: String,
    undergraduateMajor: String,
    undergraduateGPA: {
        type: Number,
        min: [0, 'GPA cannot be negative'],
        max: [4, 'GPA cannot exceed 4.0']
    },
    lawSchool: String,
    lawSchoolYear: {
        type: String,
        enum: ['1L', '2L', '3L', 'Graduate']
    },
    graduationDate: Date,

    // Exam Information
    examType: {
        type: String,
        enum: ['LSAT', 'Bar Exam', 'Both'],
        required: [true, 'Exam type is required']
    },
    examJurisdiction: String,
    examDate: Date,
    previousLSATScore: {
        type: Number,
        min: [120, 'LSAT score cannot be less than 120'],
        max: [180, 'LSAT score cannot exceed 180']
    },
    targetLSATScore: {
        type: Number,
        min: [120, 'LSAT score cannot be less than 120'],
        max: [180, 'LSAT score cannot exceed 180']
    },

    // Learning Preferences
    weakAreas: [{
        type: String,
        enum: [
            'Logical Reasoning',
            'Logic Games',
            'Reading Comprehension',
            'LSAT Writing',
            'Constitutional Law',
            'Contracts',
            'Torts',
            'Criminal Law',
            'Civil Procedure',
            'Property Law',
            'Evidence',
            'Business Associations',
            'Family Law',
            'MBE Questions',
            'Essay Writing',
            'MPT Tasks'
        ]
    }],
    preferredTutoringSchedule: {
        type: String,
        enum: ['Morning', 'Afternoon', 'Evening', 'Flexible']
    },
    preferredSessionLength: {
        type: Number,
        enum: [60, 90, 120],
        default: 90
    },
    studyGoals: {
        type: String,
        maxLength: [500, 'Study goals cannot exceed 500 characters']
    },

    // Career Goals
    careerGoals: [{
        type: String,
        enum: [
            'Corporate Law',
            'Criminal Law',
            'Family Law',
            'Immigration Law',
            'Personal Injury',
            'Real Estate Law',
            'Tax Law',
            'Environmental Law',
            'Intellectual Property',
            'Civil Rights',
            'Public Interest',
            'Academic/Teaching',
            'Government',
            'In-House Counsel',
            'Other'
        ]
    }],
    targetLawSchools: [String],
    preferredPracticeLocation: String,

    // Platform Usage
    intakeCompleted: {
        type: Boolean,
        default: false
    },
    profileCompleteness: {
        type: Number,
        default: 0,
        min: 0,
        max: 100
    },
    preferences: {
        type: String,
        enum: ['Full Package', '1:1 Sessions Only', 'Self-Study Materials Only'],
        default: 'Full Package'
    },
    subscriptionType: {
        type: String,
        enum: ['Free', 'Basic', 'Premium', 'Enterprise'],
        default: 'Free'
    },
    
    // Account Status
    isActive: {
        type: Boolean,
        default: true
    },
    isVerified: {
        type: Boolean,
        default: false
    },
    verificationToken: String,
    resetPasswordToken: String,
    resetPasswordExpire: Date,
    
    // Timestamps
    lastLogin: Date,
    lastActivity: Date
}, {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
})

// Virtual for user's age
userSchema.virtual('age').get(function() {
    if (!this.dateOfBirth) return null
    return Math.floor((new Date() - this.dateOfBirth) / (365.25 * 24 * 60 * 60 * 1000))
})

// Virtual for full address
userSchema.virtual('fullAddress').get(function() {
    if (!this.address) return null
    const { street, city, state, zipCode, country } = this.address
    return [street, city, state, zipCode, country].filter(Boolean).join(', ')
})

// Virtual for study stage
userSchema.virtual('studyStage').get(function() {
    switch (this.currentStatus) {
        case 'Pre-Law Student':
            return 1 // LSAT Preparation
        case 'Current Law Student':
            return 2 // Law School Support
        case 'Law Graduate':
        case 'Bar Exam Candidate':
            return 3 // Bar Exam Preparation
        default:
            return 1
    }
})

// Indexes
userSchema.index({ email: 1 })
userSchema.index({ currentStatus: 1 })
userSchema.index({ examType: 1 })
userSchema.index({ isActive: 1 })
userSchema.index({ createdAt: -1 })

// Pre-save middleware to hash password
userSchema.pre('save', async function(next) {
    if (!this.isModified('password')) return next()
    
    this.password = await bcrypt.hash(this.password, 12)
    next()
})

// Pre-save middleware to calculate profile completeness
userSchema.pre('save', function(next) {
    let completeness = 0
    const totalFields = 15
    
    // Basic information (3 fields)
    if (this.name) completeness += 1
    if (this.email) completeness += 1
    if (this.phone) completeness += 1
    
    // Educational background (4 fields)
    if (this.currentStatus) completeness += 1
    if (this.undergraduateSchool) completeness += 1
    if (this.lawSchool) completeness += 1
    if (this.graduationDate) completeness += 1
    
    // Exam information (3 fields)
    if (this.examType) completeness += 1
    if (this.examJurisdiction) completeness += 1
    if (this.examDate) completeness += 1
    
    // Learning preferences (3 fields)
    if (this.weakAreas && this.weakAreas.length > 0) completeness += 1
    if (this.preferredTutoringSchedule) completeness += 1
    if (this.studyGoals) completeness += 1
    
    // Career goals (2 fields)
    if (this.careerGoals && this.careerGoals.length > 0) completeness += 1
    if (this.targetLawSchools && this.targetLawSchools.length > 0) completeness += 1
    
    this.profileCompleteness = Math.round((completeness / totalFields) * 100)
    next()
})

// Method to check if password is correct
userSchema.methods.comparePassword = async function(candidatePassword) {
    return await bcrypt.compare(candidatePassword, this.password)
}

// Method to get public profile
userSchema.methods.getPublicProfile = function() {
    const user = this.toObject()
    delete user.password
    delete user.resetPasswordToken
    delete user.resetPasswordExpire
    delete user.verificationToken
    return user
}

// Static method to find by email
userSchema.statics.findByEmail = function(email) {
    return this.findOne({ email: email.toLowerCase() })
}

const User = mongoose.model('User', userSchema)

export default User