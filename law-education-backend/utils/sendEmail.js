import nodemailer from 'nodemailer'

// Create email transporter
const createTransporter = () => {
    return nodemailer.createTransporter({
        host: process.env.EMAIL_HOST,
        port: process.env.EMAIL_PORT,
        secure: false, // true for 465, false for other ports
        auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_PASS
        },
        tls: {
            rejectUnauthorized: false
        }
    })
}

// Send email function
export const sendEmail = async (options) => {
    try {
        const transporter = createTransporter()

        const message = {
            from: `Law Education Platform <${process.env.EMAIL_USER}>`,
            to: options.email,
            subject: options.subject,
            text: options.message,
            html: options.html || generateEmailHTML(options.subject, options.message)
        }

        const info = await transporter.sendMail(message)
        console.log('Email sent successfully:', info.messageId)
        return info

    } catch (error) {
        console.error('Email sending failed:', error)
        throw new Error('Email could not be sent')
    }
}

// Send welcome email
export const sendWelcomeEmail = async (user) => {
    const subject = 'Welcome to Law Education Platform!'
    const message = `
        Hi ${user.name},
        
        Welcome to Law Education Platform! We're excited to help you on your journey to becoming a successful legal professional.
        
        Your account has been created successfully. You can now:
        • Browse our comprehensive course catalog
        • Book 1:1 tutoring sessions with expert instructors
        • Track your learning progress
        • Access resources for LSAT, Law School, and Bar Exam preparation
        
        Get started by completing your diagnostic intake to receive personalized recommendations.
        
        If you have any questions, don't hesitate to reach out to our support team.
        
        Best regards,
        The Law Education Team
    `

    await sendEmail({
        email: user.email,
        subject,
        message
    })
}

// Send password reset email
export const sendPasswordResetEmail = async (user, resetToken) => {
    const resetUrl = `${process.env.BASE_URL}/reset-password/${resetToken}`
    
    const subject = 'Password Reset Request'
    const message = `
        Hi ${user.name},
        
        You requested a password reset for your Law Education Platform account.
        
        Please click the link below to reset your password:
        ${resetUrl}
        
        This link will expire in 1 hour.
        
        If you didn't request this password reset, please ignore this email.
        
        Best regards,
        The Law Education Team
    `

    await sendEmail({
        email: user.email,
        subject,
        message
    })
}

// Send session confirmation email
export const sendSessionConfirmationEmail = async (session, user, instructor) => {
    const subject = `Session Confirmation - ${session.title}`
    const message = `
        Hi ${user.name},
        
        Your tutoring session has been confirmed!
        
        Session Details:
        • Title: ${session.title}
        • Date: ${new Date(session.scheduledDate).toLocaleDateString()}
        • Time: ${new Date(session.startTime).toLocaleTimeString()} - ${new Date(session.endTime).toLocaleTimeString()}
        • Duration: ${session.duration} minutes
        • Subject: ${session.subject}
        • Instructor: ${instructor.name}
        
        Meeting Details:
        • Platform: ${session.meetingDetails.platform}
        • Join URL: ${session.meetingDetails.joinUrl}
        • Meeting ID: ${session.meetingDetails.meetingId}
        • Password: ${session.meetingDetails.meetingPassword}
        
        Please join the session 5 minutes early. You'll receive a reminder 24 hours and 1 hour before the session.
        
        Best regards,
        The Law Education Team
    `

    await sendEmail({
        email: user.email,
        subject,
        message
    })
}

// Send session reminder email
export const sendSessionReminderEmail = async (session, user, instructor, hoursBeforeSession) => {
    const subject = `Session Reminder - ${session.title} (${hoursBeforeSession} hour${hoursBeforeSession > 1 ? 's' : ''} to go)`
    const message = `
        Hi ${user.name},
        
        This is a reminder that you have a tutoring session coming up in ${hoursBeforeSession} hour${hoursBeforeSession > 1 ? 's' : ''}!
        
        Session Details:
        • Title: ${session.title}
        • Date: ${new Date(session.scheduledDate).toLocaleDateString()}
        • Time: ${new Date(session.startTime).toLocaleTimeString()}
        • Instructor: ${instructor.name}
        
        Join the session here: ${session.meetingDetails.joinUrl}
        
        Make sure you have:
        • A stable internet connection
        • Any materials you want to discuss
        • A quiet environment for learning
        
        Best regards,
        The Law Education Team
    `

    await sendEmail({
        email: user.email,
        subject,
        message
    })
}

// Send course enrollment confirmation
export const sendEnrollmentConfirmationEmail = async (user, course, enrollment) => {
    const subject = `Enrollment Confirmation - ${course.title}`
    const message = `
        Hi ${user.name},
        
        Congratulations! You've successfully enrolled in "${course.title}".
        
        Course Details:
        • Stage: ${course.stageName}
        • Category: ${course.category}
        • Level: ${course.level}
        • Instructor: ${course.instructor.name}
        
        You now have ${enrollment.isLifetime ? 'lifetime' : 'limited'} access to:
        • ${course.totalLessons} lessons across ${course.modules.length} modules
        • Downloadable resources
        • Progress tracking
        • Certificate upon completion
        
        Start learning by visiting your dashboard and accessing the course materials.
        
        Best regards,
        The Law Education Team
    `

    await sendEmail({
        email: user.email,
        subject,
        message
    })
}

// Send instructor verification email
export const sendInstructorVerificationEmail = async (instructor, approved = true) => {
    const subject = approved ? 'Instructor Application Approved!' : 'Instructor Application Status Update'
    
    let message
    if (approved) {
        message = `
            Hi ${instructor.name},
            
            Great news! Your instructor application has been approved.
            
            You can now:
            • Create and publish courses
            • Accept tutoring session bookings
            • Set your availability and rates
            • Start earning from your expertise
            
            Get started by completing your instructor profile and creating your first course.
            
            Welcome to the Law Education Platform instructor community!
            
            Best regards,
            The Law Education Team
        `
    } else {
        message = `
            Hi ${instructor.name},
            
            Thank you for your interest in becoming an instructor on Law Education Platform.
            
            After careful review, we're unable to approve your application at this time. This decision is based on our current instructor requirements and platform needs.
            
            We encourage you to continue developing your teaching credentials and consider reapplying in the future.
            
            Thank you for your understanding.
            
            Best regards,
            The Law Education Team
        `
    }

    await sendEmail({
        email: instructor.email,
        subject,
        message
    })
}

// Send payment confirmation email
export const sendPaymentConfirmationEmail = async (user, payment) => {
    const subject = `Payment Confirmation - Invoice #${payment.invoice.invoiceNumber}`
    const message = `
        Hi ${user.name},
        
        Your payment has been successfully processed!
        
        Payment Details:
        • Invoice #: ${payment.invoice.invoiceNumber}
        • Amount: ${payment.currency} ${payment.amount}
        • Payment Method: ${payment.paymentMethod}
        • Date: ${new Date(payment.paymentDate).toLocaleDateString()}
        • Status: ${payment.status}
        
        ${payment.paymentType === 'course_enrollment' ? 'You now have access to your enrolled course.' : ''}
        ${payment.paymentType === 'session_booking' ? 'Your session has been confirmed.' : ''}
        
        If you have any questions about this payment, please contact our support team.
        
        Best regards,
        The Law Education Team
    `

    await sendEmail({
        email: user.email,
        subject,
        message
    })
}

// Generate HTML email template
const generateEmailHTML = (subject, message) => {
    return `
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>${subject}</title>
            <style>
                body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
                .container { max-width: 600px; margin: 0 auto; padding: 20px; }
                .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; }
                .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 8px 8px; }
                .footer { text-align: center; margin-top: 20px; color: #666; font-size: 14px; }
                .button { display: inline-block; padding: 12px 24px; background: #667eea; color: white; text-decoration: none; border-radius: 5px; margin: 10px 0; }
            </style>
        </head>
        <body>
            <div class="container">
                <div class="header">
                    <h1>Law Education Platform</h1>
                </div>
                <div class="content">
                    ${message.replace(/\n/g, '<br>')}
                </div>
                <div class="footer">
                    <p>© ${new Date().getFullYear()} Law Education Platform. All rights reserved.</p>
                    <p>Questions? Contact us at support@laweducation.com</p>
                </div>
            </div>
        </body>
        </html>
    `
}

// Bulk email function
export const sendBulkEmail = async (recipients, subject, message) => {
    try {
        const transporter = createTransporter()
        const emailPromises = []

        recipients.forEach(recipient => {
            const mailOptions = {
                from: `Law Education Platform <${process.env.EMAIL_USER}>`,
                to: recipient.email,
                subject: subject,
                text: message.replace(/{{name}}/g, recipient.name),
                html: generateEmailHTML(subject, message.replace(/{{name}}/g, recipient.name))
            }

            emailPromises.push(transporter.sendMail(mailOptions))
        })

        const results = await Promise.allSettled(emailPromises)
        const successful = results.filter(result => result.status === 'fulfilled').length
        const failed = results.filter(result => result.status === 'rejected').length

        console.log(`Bulk email sent: ${successful} successful, ${failed} failed`)
        return { successful, failed, total: recipients.length }

    } catch (error) {
        console.error('Bulk email sending failed:', error)
        throw new Error('Bulk email could not be sent')
    }
}

export default {
    sendEmail,
    sendWelcomeEmail,
    sendPasswordResetEmail,
    sendSessionConfirmationEmail,
    sendSessionReminderEmail,
    sendEnrollmentConfirmationEmail,
    sendInstructorVerificationEmail,
    sendPaymentConfirmationEmail,
    sendBulkEmail
}