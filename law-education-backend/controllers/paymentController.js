import Payment from '../models/paymentModel.js'
import User from '../models/userModel.js'
import Course from '../models/courseModel.js'
import Session from '../models/sessionModel.js'
import Instructor from '../models/instructorModel.js'
import Enrollment from '../models/enrollmentModel.js'
import Stripe from 'stripe'
import Razorpay from 'razorpay'
import { sendEmail } from '../utils/sendEmail.js'

// Initialize payment gateways
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY)

const razorpay = new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET
})

// @desc    Create payment intent
// @route   POST /api/payment/create-intent
// @access  Private
export const createPaymentIntent = async (req, res) => {
    try {
        const userId = req.user._id
        const {
            amount,
            currency = 'USD',
            paymentMethod = 'stripe',
            paymentType,
            courseId,
            sessionId,
            description
        } = req.body

        // Validate amount
        if (!amount || amount <= 0) {
            return res.status(400).json({
                success: false,
                message: 'Invalid amount'
            })
        }

        // Create payment record
        const payment = new Payment({
            user: userId,
            amount,
            currency: currency.toUpperCase(),
            paymentMethod,
            paymentType,
            course: courseId || null,
            session: sessionId || null,
            status: 'pending',
            pricing: {
                subtotal: amount,
                tax: 0,
                discount: 0,
                total: amount
            },
            metadata: {
                userAgent: req.get('User-Agent'),
                ipAddress: req.ip,
                source: 'web'
            }
        })

        await payment.save()

        let paymentResponse = {}

        if (paymentMethod === 'stripe') {
            // Create Stripe payment intent
            const paymentIntent = await stripe.paymentIntents.create({
                amount: Math.round(amount * 100), // Convert to cents
                currency: currency.toLowerCase(),
                metadata: {
                    paymentId: payment._id.toString(),
                    userId: userId.toString(),
                    paymentType
                },
                description: description || `Payment for ${paymentType.replace('_', ' ')}`
            })

            payment.gateway = {
                provider: 'stripe',
                paymentIntentId: paymentIntent.id
            }

            paymentResponse = {
                clientSecret: paymentIntent.client_secret,
                paymentIntentId: paymentIntent.id
            }
        } else if (paymentMethod === 'razorpay') {
            // Create Razorpay order
            const razorpayOrder = await razorpay.orders.create({
                amount: Math.round(amount * 100), // Convert to paise
                currency: currency.toUpperCase(),
                receipt: `payment_${payment._id}`,
                notes: {
                    paymentId: payment._id.toString(),
                    userId: userId.toString(),
                    paymentType
                }
            })

            payment.gateway = {
                provider: 'razorpay',
                orderId: razorpayOrder.id
            }

            paymentResponse = {
                orderId: razorpayOrder.id,
                key: process.env.RAZORPAY_KEY_ID,
                amount: razorpayOrder.amount,
                currency: razorpayOrder.currency
            }
        }

        await payment.save()

        res.json({
            success: true,
            payment: {
                id: payment._id,
                amount: payment.amount,
                currency: payment.currency,
                status: payment.status
            },
            gateway: paymentResponse
        })

    } catch (error) {
        console.error('Create payment intent error:', error)
        res.status(500).json({
            success: false,
            message: 'Failed to create payment intent',
            error: error.message
        })
    }
}

// @desc    Confirm payment
// @route   POST /api/payment/confirm
// @access  Private
export const confirmPayment = async (req, res) => {
    try {
        const {
            paymentId,
            paymentIntentId,
            orderId,
            paymentMethod,
            razorpayPaymentId,
            razorpaySignature
        } = req.body

        const payment = await Payment.findById(paymentId)
            .populate('user', 'name email')
            .populate('course', 'title')
            .populate('session', 'title startTime')

        if (!payment) {
            return res.status(404).json({
                success: false,
                message: 'Payment not found'
            })
        }

        if (payment.status === 'completed') {
            return res.status(400).json({
                success: false,
                message: 'Payment already completed'
            })
        }

        let verified = false

        if (paymentMethod === 'stripe' && paymentIntentId) {
            try {
                const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId)
                if (paymentIntent.status === 'succeeded') {
                    verified = true
                    payment.gateway.chargeId = paymentIntent.charges.data[0]?.id
                    payment.transactionId = paymentIntent.charges.data[0]?.id
                }
            } catch (stripeError) {
                console.error('Stripe verification error:', stripeError)
            }
        } else if (paymentMethod === 'razorpay' && razorpayPaymentId) {
            try {
                // Verify Razorpay signature
                const crypto = await import('crypto')
                const expectedSignature = crypto
                    .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
                    .update(orderId + '|' + razorpayPaymentId)
                    .digest('hex')

                if (expectedSignature === razorpaySignature) {
                    verified = true
                    payment.transactionId = razorpayPaymentId
                }
            } catch (razorpayError) {
                console.error('Razorpay verification error:', razorpayError)
            }
        }

        if (!verified) {
            payment.status = 'failed'
            payment.failureReason = 'Payment verification failed'
            await payment.save()

            return res.status(400).json({
                success: false,
                message: 'Payment verification failed'
            })
        }

        // Mark payment as completed
        await payment.markAsCompleted({
            transactionId: payment.transactionId
        })

        // Process enrollment or session booking
        if (payment.paymentType === 'course_enrollment' && payment.course) {
            await processEnrollment(payment)
        } else if (payment.paymentType === 'session_booking' && payment.session) {
            await processSessionBooking(payment)
        }

        // Send confirmation email
        try {
            await sendEmail({
                email: payment.user.email,
                subject: 'Payment Confirmation',
                message: `Your payment of ${payment.currency} ${payment.amount} has been successfully processed. Invoice #${payment.invoice.invoiceNumber}`
            })
        } catch (emailError) {
            console.error('Failed to send payment confirmation:', emailError)
        }

        res.json({
            success: true,
            message: 'Payment confirmed successfully',
            payment: {
                id: payment._id,
                status: payment.status,
                amount: payment.amount,
                currency: payment.currency,
                invoiceNumber: payment.invoice.invoiceNumber
            }
        })

    } catch (error) {
        console.error('Confirm payment error:', error)
        res.status(500).json({
            success: false,
            message: 'Failed to confirm payment',
            error: error.message
        })
    }
}

// Helper function to process course enrollment after payment
const processEnrollment = async (payment) => {
    try {
        // Check if enrollment already exists
        const existingEnrollment = await Enrollment.findOne({
            user: payment.user._id,
            course: payment.course._id
        })

        if (existingEnrollment) {
            // Update existing enrollment
            existingEnrollment.status = 'active'
            existingEnrollment.paymentId = payment._id
            existingEnrollment.amountPaid = payment.amount
            await existingEnrollment.save()
        } else {
            // Create new enrollment
            const enrollment = new Enrollment({
                user: payment.user._id,
                course: payment.course._id,
                paymentId: payment._id,
                amountPaid: payment.amount,
                enrollmentType: 'paid',
                status: 'active',
                validFrom: new Date(),
                isLifetime: true
            })

            await enrollment.save()

            // Create progress tracking
            const Progress = (await import('../models/progressModel.js')).default
            const course = await Course.findById(payment.course._id)
            
            if (course) {
                const progress = new Progress({
                    user: payment.user._id,
                    course: payment.course._id,
                    enrollment: enrollment._id,
                    moduleProgress: course.modules.map((module, moduleIndex) => ({
                        moduleId: module._id.toString(),
                        moduleTitle: module.title,
                        moduleIndex,
                        lessonProgress: module.lessons.map((lesson, lessonIndex) => ({
                            lessonId: lesson._id.toString(),
                            lessonTitle: lesson.title,
                            lessonIndex,
                            lessonType: lesson.type
                        }))
                    }))
                })

                await progress.save()
            }
        }

        // Update course enrollment count
        await Course.findByIdAndUpdate(payment.course._id, {
            $inc: { enrollmentCount: 1 }
        })

    } catch (error) {
        console.error('Process enrollment error:', error)
    }
}

// Helper function to process session booking after payment
const processSessionBooking = async (payment) => {
    try {
        const session = await Session.findById(payment.session._id)
        if (session) {
            session.paymentStatus = 'paid'
            session.paymentId = payment._id
            session.status = 'confirmed'
            await session.save()

            // Update instructor earnings
            await Instructor.findByIdAndUpdate(session.instructor, {
                $inc: { 
                    totalEarnings: payment.amount,
                    pendingPayments: payment.amount
                }
            })
        }
    } catch (error) {
        console.error('Process session booking error:', error)
    }
}

// @desc    Get payment history
// @route   GET /api/payment/history
// @access  Private
export const getPaymentHistory = async (req, res) => {
    try {
        const userId = req.user._id
        const { page = 1, limit = 20, status, paymentType } = req.query

        // Build query
        let query = { user: userId }
        if (status) query.status = status
        if (paymentType) query.paymentType = paymentType

        const payments = await Payment.find(query)
            .populate('course', 'title thumbnail')
            .populate('session', 'title startTime')
            .sort({ paymentDate: -1 })
            .limit(limit * 1)
            .skip((page - 1) * limit)

        const totalPayments = await Payment.countDocuments(query)

        res.json({
            success: true,
            payments,
            pagination: {
                currentPage: parseInt(page),
                totalPages: Math.ceil(totalPayments / limit),
                totalPayments,
                hasMore: page < Math.ceil(totalPayments / limit)
            }
        })

    } catch (error) {
        console.error('Get payment history error:', error)
        res.status(500).json({
            success: false,
            message: 'Failed to fetch payment history'
        })
    }
}

// @desc    Get payment details
// @route   GET /api/payment/:id
// @access  Private
export const getPaymentDetails = async (req, res) => {
    try {
        const { id } = req.params
        const userId = req.user._id

        const payment = await Payment.findOne({
            _id: id,
            user: userId
        })
        .populate('course', 'title thumbnail')
        .populate('session', 'title startTime instructor')
        .populate('instructor', 'name')

        if (!payment) {
            return res.status(404).json({
                success: false,
                message: 'Payment not found'
            })
        }

        res.json({
            success: true,
            payment
        })

    } catch (error) {
        console.error('Get payment details error:', error)
        res.status(500).json({
            success: false,
            message: 'Failed to fetch payment details'
        })
    }
}

// @desc    Request refund
// @route   POST /api/payment/:id/request-refund
// @access  Private
export const requestRefund = async (req, res) => {
    try {
        const { id } = req.params
        const userId = req.user._id
        const { reason } = req.body

        const payment = await Payment.findOne({
            _id: id,
            user: userId
        }).populate('user', 'name email')

        if (!payment) {
            return res.status(404).json({
                success: false,
                message: 'Payment not found'
            })
        }

        if (!payment.canBeRefunded()) {
            return res.status(400).json({
                success: false,
                message: 'This payment is not eligible for refund'
            })
        }

        // Update refund request
        payment.refund.requested = true
        payment.refund.requestedAt = new Date()
        payment.refund.reason = reason
        payment.refund.status = 'pending'

        await payment.save()

        // Send notification to admin
        try {
            await sendEmail({
                email: process.env.ADMIN_EMAIL,
                subject: 'Refund Request Received',
                message: `Refund request received from ${payment.user.name} (${payment.user.email}) for payment ${payment.paymentId}. Amount: ${payment.currency} ${payment.amount}. Reason: ${reason}`
            })
        } catch (emailError) {
            console.error('Failed to send refund notification:', emailError)
        }

        res.json({
            success: true,
            message: 'Refund request submitted successfully. You will be notified once processed.'
        })

    } catch (error) {
        console.error('Request refund error:', error)
        res.status(500).json({
            success: false,
            message: 'Failed to request refund'
        })
    }
}

// @desc    Process refund (Admin only)
// @route   POST /api/payment/:id/process-refund
// @access  Private (Admin)
export const processRefund = async (req, res) => {
    try {
        const { id } = req.params
        const { amount, reason } = req.body

        const payment = await Payment.findById(id)
            .populate('user', 'name email')

        if (!payment) {
            return res.status(404).json({
                success: false,
                message: 'Payment not found'
            })
        }

        if (!payment.canBeRefunded()) {
            return res.status(400).json({
                success: false,
                message: 'Payment cannot be refunded'
            })
        }

        let refundProcessed = false

        // Process refund through payment gateway
        if (payment.paymentMethod === 'stripe' && payment.gateway.chargeId) {
            try {
                const refund = await stripe.refunds.create({
                    charge: payment.gateway.chargeId,
                    amount: Math.round(amount * 100) // Convert to cents
                })

                if (refund.status === 'succeeded') {
                    refundProcessed = true
                    payment.refund.refundTransactionId = refund.id
                }
            } catch (stripeError) {
                console.error('Stripe refund error:', stripeError)
            }
        } else if (payment.paymentMethod === 'razorpay' && payment.transactionId) {
            try {
                const refund = await razorpay.payments.refund(payment.transactionId, {
                    amount: Math.round(amount * 100) // Convert to paise
                })

                if (refund.status === 'processed') {
                    refundProcessed = true
                    payment.refund.refundTransactionId = refund.id
                }
            } catch (razorpayError) {
                console.error('Razorpay refund error:', razorpayError)
            }
        }

        if (refundProcessed) {
            await payment.processRefund(amount, reason, req.admin._id)

            // Send refund confirmation
            try {
                await sendEmail({
                    email: payment.user.email,
                    subject: 'Refund Processed',
                    message: `Your refund of ${payment.currency} ${amount} has been processed successfully. Reason: ${reason}. Please allow 5-10 business days for the amount to reflect in your account.`
                })
            } catch (emailError) {
                console.error('Failed to send refund confirmation:', emailError)
            }

            res.json({
                success: true,
                message: 'Refund processed successfully',
                payment
            })
        } else {
            res.status(500).json({
                success: false,
                message: 'Failed to process refund through payment gateway'
            })
        }

    } catch (error) {
        console.error('Process refund error:', error)
        res.status(500).json({
            success: false,
            message: 'Failed to process refund'
        })
    }
}

// @desc    Get payment statistics
// @route   GET /api/payment/stats
// @access  Private
export const getPaymentStats = async (req, res) => {
    try {
        const userId = req.user._id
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
            case '1y':
                startDate = new Date(Date.now() - 365 * 24 * 60 * 60 * 1000)
                break
        }

        const stats = await Payment.getPaymentStats(startDate, new Date())

        // Get user's payment summary
        const userStats = await Payment.aggregate([
            {
                $match: {
                    user: userId,
                    paymentDate: { $gte: startDate }
                }
            },
            {
                $group: {
                    _id: '$status',
                    count: { $sum: 1 },
                    totalAmount: { $sum: '$amount' }
                }
            }
        ])

        res.json({
            success: true,
            stats: {
                user: userStats,
                period,
                startDate,
                endDate: new Date()
            }
        })

    } catch (error) {
        console.error('Get payment stats error:', error)
        res.status(500).json({
            success: false,
            message: 'Failed to fetch payment statistics'
        })
    }
}

// @desc    Webhook handler for Stripe
// @route   POST /api/payment/webhook/stripe
// @access  Public (Webhook)
export const handleStripeWebhook = async (req, res) => {
    try {
        const sig = req.headers['stripe-signature']
        
        let event
        try {
            event = stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET)
        } catch (err) {
            console.error('Webhook signature verification failed:', err.message)
            return res.status(400).send(`Webhook Error: ${err.message}`)
        }

        // Handle the event
        switch (event.type) {
            case 'payment_intent.succeeded':
                const paymentIntent = event.data.object
                await handleSuccessfulPayment(paymentIntent.metadata.paymentId, paymentIntent.id)
                break
            
            case 'payment_intent.payment_failed':
                const failedPayment = event.data.object
                await handleFailedPayment(failedPayment.metadata.paymentId, failedPayment.last_payment_error)
                break
                
            default:
                console.log(`Unhandled event type ${event.type}`)
        }

        res.json({ received: true })

    } catch (error) {
        console.error('Stripe webhook error:', error)
        res.status(500).json({
            success: false,
            message: 'Webhook processing failed'
        })
    }
}

// Helper functions for webhook processing
const handleSuccessfulPayment = async (paymentId, transactionId) => {
    try {
        const payment = await Payment.findById(paymentId)
        if (payment && payment.status === 'pending') {
            await payment.markAsCompleted({ transactionId })
            
            // Process related actions
            if (payment.paymentType === 'course_enrollment') {
                await processEnrollment(payment)
            } else if (payment.paymentType === 'session_booking') {
                await processSessionBooking(payment)
            }
        }
    } catch (error) {
        console.error('Handle successful payment error:', error)
    }
}

const handleFailedPayment = async (paymentId, error) => {
    try {
        const payment = await Payment.findById(paymentId)
        if (payment) {
            await payment.markAsFailed(error.message, error.code)
        }
    } catch (err) {
        console.error('Handle failed payment error:', err)
    }
}