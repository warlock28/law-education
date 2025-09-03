import mongoose from 'mongoose'

const paymentSchema = new mongoose.Schema({
    // Payment Identification
    paymentId: {
        type: String,
        required: [true, 'Payment ID is required'],
        unique: true
    },
    transactionId: String, // Gateway transaction ID
    orderId: String, // Internal order ID
    
    // Payer Information
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: [true, 'User is required']
    },
    
    // Payment Details
    amount: {
        type: Number,
        required: [true, 'Amount is required'],
        min: [0, 'Amount cannot be negative']
    },
    currency: {
        type: String,
        required: [true, 'Currency is required'],
        default: 'USD',
        enum: ['USD', 'EUR', 'GBP', 'INR', 'CAD', 'AUD']
    },
    
    // Payment Method
    paymentMethod: {
        type: String,
        required: [true, 'Payment method is required'],
        enum: ['stripe', 'razorpay', 'paypal', 'bank_transfer', 'cash', 'check']
    },
    paymentDetails: {
        // Card payments
        cardLast4: String,
        cardBrand: String,
        cardExpiry: String,
        // Bank transfer
        bankName: String,
        accountLast4: String,
        // Digital wallet
        walletType: String
    },
    
    // Payment Purpose
    paymentType: {
        type: String,
        required: [true, 'Payment type is required'],
        enum: ['course_enrollment', 'session_booking', 'subscription', 'package', 'refund', 'adjustment']
    },
    
    // Related Items
    relatedItems: [{
        itemType: {
            type: String,
            enum: ['course', 'session', 'subscription', 'package'],
            required: true
        },
        itemId: {
            type: mongoose.Schema.Types.ObjectId,
            required: true
        },
        itemName: String,
        itemAmount: Number
    }],
    
    // For Course Enrollments
    course: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Course'
    },
    enrollment: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Enrollment'
    },
    
    // For Session Bookings
    session: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Session'
    },
    instructor: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Instructor'
    },
    
    // Payment Status
    status: {
        type: String,
        required: [true, 'Payment status is required'],
        enum: [
            'pending',
            'processing',
            'completed',
            'failed',
            'cancelled',
            'refunded',
            'partially_refunded',
            'disputed',
            'expired'
        ],
        default: 'pending'
    },
    
    // Payment Timing
    paymentDate: {
        type: Date,
        default: Date.now
    },
    completedAt: Date,
    failedAt: Date,
    cancelledAt: Date,
    
    // Gateway Information
    gateway: {
        provider: String, // stripe, razorpay, etc.
        paymentIntentId: String,
        chargeId: String,
        customerId: String,
        sessionId: String // for Stripe Checkout
    },
    
    // Pricing Breakdown
    pricing: {
        subtotal: {
            type: Number,
            required: [true, 'Subtotal is required']
        },
        tax: {
            type: Number,
            default: 0
        },
        taxRate: {
            type: Number,
            default: 0
        },
        discount: {
            type: Number,
            default: 0
        },
        discountCode: String,
        processingFee: {
            type: Number,
            default: 0
        },
        total: {
            type: Number,
            required: [true, 'Total amount is required']
        }
    },
    
    // Billing Information
    billingAddress: {
        name: String,
        email: String,
        phone: String,
        address: {
            line1: String,
            line2: String,
            city: String,
            state: String,
            country: String,
            postalCode: String
        }
    },
    
    // Invoice Details
    invoice: {
        invoiceNumber: String,
        invoiceDate: Date,
        dueDate: Date,
        notes: String,
        pdfUrl: String
    },
    
    // Refund Information
    refund: {
        refundable: {
            type: Boolean,
            default: true
        },
        refundAmount: {
            type: Number,
            default: 0
        },
        refundReason: String,
        refundDate: Date,
        refundTransactionId: String,
        refundedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User' // Admin who processed refund
        }
    },
    
    // Failure Information
    failureReason: String,
    failureCode: String,
    gatewayError: String,
    
    // Notifications
    notifications: {
        confirmationSent: {
            type: Boolean,
            default: false
        },
        confirmationSentAt: Date,
        receiptSent: {
            type: Boolean,
            default: false
        },
        receiptSentAt: Date,
        failureNotificationSent: {
            type: Boolean,
            default: false
        }
    },
    
    // Subscription Details (if applicable)
    subscription: {
        planId: String,
        planName: String,
        billingCycle: {
            type: String,
            enum: ['monthly', 'quarterly', 'annually']
        },
        startDate: Date,
        endDate: Date,
        autoRenew: {
            type: Boolean,
            default: true
        }
    },
    
    // Risk and Fraud
    riskScore: Number,
    fraudCheck: {
        checked: {
            type: Boolean,
            default: false
        },
        score: Number,
        result: {
            type: String,
            enum: ['approved', 'review', 'declined']
        },
        checkedAt: Date
    },
    
    // Metadata
    metadata: {
        userAgent: String,
        ipAddress: String,
        source: String, // web, mobile, api
        campaignSource: String,
        referrer: String
    },
    
    // Admin Notes
    adminNotes: String,
    
    // Dispute Information
    dispute: {
        disputed: {
            type: Boolean,
            default: false
        },
        disputeDate: Date,
        disputeReason: String,
        disputeAmount: Number,
        disputeStatus: {
            type: String,
            enum: ['pending', 'under_review', 'won', 'lost', 'accepted']
        },
        resolution: String,
        resolvedAt: Date
    }
}, {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
})

// Virtual for payment age in days
paymentSchema.virtual('paymentAgeInDays').get(function() {
    const now = new Date()
    const payment = new Date(this.paymentDate)
    const timeDiff = now.getTime() - payment.getTime()
    return Math.floor(timeDiff / (1000 * 3600 * 24))
})

// Virtual for net amount (after fees and refunds)
paymentSchema.virtual('netAmount').get(function() {
    return this.amount - this.refund.refundAmount - this.pricing.processingFee
})

// Virtual for payment summary
paymentSchema.virtual('paymentSummary').get(function() {
    return {
        id: this.paymentId,
        amount: this.amount,
        currency: this.currency,
        status: this.status,
        method: this.paymentMethod,
        date: this.paymentDate
    }
})

// Indexes for better query performance
paymentSchema.index({ paymentId: 1 }, { unique: true })
paymentSchema.index({ user: 1, paymentDate: -1 })
paymentSchema.index({ status: 1 })
paymentSchema.index({ paymentMethod: 1 })
paymentSchema.index({ paymentType: 1 })
paymentSchema.index({ course: 1 })
paymentSchema.index({ session: 1 })
paymentSchema.index({ instructor: 1 })
paymentSchema.index({ 'gateway.paymentIntentId': 1 })
paymentSchema.index({ createdAt: -1 })
paymentSchema.index({ completedAt: -1 })

// Pre-save middleware to generate payment ID
paymentSchema.pre('save', function(next) {
    if (!this.paymentId) {
        this.paymentId = `PAY_${Date.now()}_${Math.random().toString(36).substr(2, 9).toUpperCase()}`
    }
    
    // Generate invoice number
    if (!this.invoice.invoiceNumber && this.status === 'completed') {
        const date = new Date()
        const year = date.getFullYear()
        const month = String(date.getMonth() + 1).padStart(2, '0')
        const day = String(date.getDate()).padStart(2, '0')
        const random = Math.random().toString(36).substr(2, 4).toUpperCase()
        this.invoice.invoiceNumber = `INV-${year}${month}${day}-${random}`
        this.invoice.invoiceDate = date
    }
    
    next()
})

// Pre-save middleware to update timestamps
paymentSchema.pre('save', function(next) {
    if (this.isModified('status')) {
        const now = new Date()
        
        switch (this.status) {
            case 'completed':
                if (!this.completedAt) this.completedAt = now
                break
            case 'failed':
                if (!this.failedAt) this.failedAt = now
                break
            case 'cancelled':
                if (!this.cancelledAt) this.cancelledAt = now
                break
        }
    }
    next()
})

// Method to mark payment as completed
paymentSchema.methods.markAsCompleted = function(transactionDetails = {}) {
    this.status = 'completed'
    this.completedAt = new Date()
    
    // Update gateway information
    if (transactionDetails.transactionId) {
        this.transactionId = transactionDetails.transactionId
    }
    if (transactionDetails.chargeId) {
        this.gateway.chargeId = transactionDetails.chargeId
    }
    
    return this.save()
}

// Method to mark payment as failed
paymentSchema.methods.markAsFailed = function(reason, errorCode) {
    this.status = 'failed'
    this.failedAt = new Date()
    this.failureReason = reason
    this.failureCode = errorCode
    
    return this.save()
}

// Method to process refund
paymentSchema.methods.processRefund = function(refundAmount, reason, refundedBy) {
    this.refund.refundAmount += refundAmount
    this.refund.refundReason = reason
    this.refund.refundDate = new Date()
    this.refund.refundedBy = refundedBy
    
    // Update status based on refund amount
    if (this.refund.refundAmount >= this.amount) {
        this.status = 'refunded'
    } else if (this.refund.refundAmount > 0) {
        this.status = 'partially_refunded'
    }
    
    return this.save()
}

// Method to check if payment can be refunded
paymentSchema.methods.canBeRefunded = function() {
    const refundWindow = 30 * 24 * 60 * 60 * 1000 // 30 days
    const now = new Date()
    const paymentAge = now.getTime() - this.paymentDate.getTime()
    
    return this.status === 'completed' && 
           this.refund.refundable && 
           paymentAge <= refundWindow &&
           this.refund.refundAmount < this.amount
}

// Static method to get payment statistics
paymentSchema.statics.getPaymentStats = function(startDate, endDate) {
    const matchStage = {
        paymentDate: {
            $gte: new Date(startDate),
            $lte: new Date(endDate)
        }
    }
    
    return this.aggregate([
        { $match: matchStage },
        {
            $group: {
                _id: '$status',
                count: { $sum: 1 },
                totalAmount: { $sum: '$amount' },
                avgAmount: { $avg: '$amount' }
            }
        },
        {
            $group: {
                _id: null,
                statsByStatus: {
                    $push: {
                        status: '$_id',
                        count: '$count',
                        totalAmount: '$totalAmount',
                        avgAmount: '$avgAmount'
                    }
                },
                totalPayments: { $sum: '$count' },
                totalRevenue: { $sum: '$totalAmount' }
            }
        }
    ])
}

// Static method to get user's payment history
paymentSchema.statics.getUserPayments = function(userId, limit = 20) {
    return this.find({ user: userId })
        .populate('course', 'title thumbnail')
        .populate('session', 'title scheduledDate')
        .populate('instructor', 'name')
        .sort({ paymentDate: -1 })
        .limit(limit)
}

// Static method to get instructor earnings
paymentSchema.statics.getInstructorEarnings = function(instructorId, startDate, endDate) {
    const matchStage = {
        instructor: mongoose.Types.ObjectId(instructorId),
        status: 'completed',
        paymentDate: {
            $gte: new Date(startDate),
            $lte: new Date(endDate)
        }
    }
    
    return this.aggregate([
        { $match: matchStage },
        {
            $group: {
                _id: {
                    year: { $year: '$paymentDate' },
                    month: { $month: '$paymentDate' }
                },
                totalEarnings: { $sum: '$amount' },
                sessionCount: { $sum: 1 },
                avgSessionAmount: { $avg: '$amount' }
            }
        },
        { $sort: { '_id.year': -1, '_id.month': -1 } }
    ])
}

const Payment = mongoose.model('Payment', paymentSchema)

export default Payment