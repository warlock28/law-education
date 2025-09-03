import twilio from 'twilio'

// Initialize Twilio client
const client = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN)

// Send SMS function
export const sendSMS = async (options) => {
    try {
        if (!process.env.ENABLE_SMS_NOTIFICATIONS || process.env.ENABLE_SMS_NOTIFICATIONS === 'false') {
            console.log('SMS notifications are disabled')
            return { success: false, message: 'SMS notifications disabled' }
        }

        const message = await client.messages.create({
            body: options.message,
            from: process.env.TWILIO_PHONE_NUMBER,
            to: options.to
        })

        console.log('SMS sent successfully:', message.sid)
        return { success: true, sid: message.sid }

    } catch (error) {
        console.error('SMS sending failed:', error)
        throw new Error('SMS could not be sent')
    }
}

// Send session reminder SMS
export const sendSessionReminderSMS = async (phone, sessionTitle, startTime) => {
    const message = `Reminder: Your tutoring session "${sessionTitle}" starts at ${new Date(startTime).toLocaleTimeString()} today. Join on time! - Law Education Platform`
    
    return await sendSMS({
        to: phone,
        message
    })
}

// Send session confirmation SMS
export const sendSessionConfirmationSMS = async (phone, sessionTitle, startTime) => {
    const message = `Your session "${sessionTitle}" is confirmed for ${new Date(startTime).toLocaleDateString()} at ${new Date(startTime).toLocaleTimeString()}. Check email for meeting details. - Law Education Platform`
    
    return await sendSMS({
        to: phone,
        message
    })
}

// Send session cancellation SMS
export const sendSessionCancellationSMS = async (phone, sessionTitle, reason) => {
    const message = `Your session "${sessionTitle}" has been cancelled. Reason: ${reason}. Check email for refund details if applicable. - Law Education Platform`
    
    return await sendSMS({
        to: phone,
        message
    })
}

// Send payment confirmation SMS
export const sendPaymentConfirmationSMS = async (phone, amount, currency, invoiceNumber) => {
    const message = `Payment confirmed! ${currency} ${amount} - Invoice #${invoiceNumber}. Check email for details. - Law Education Platform`
    
    return await sendSMS({
        to: phone,
        message
    })
}

// Send verification code SMS
export const sendVerificationCodeSMS = async (phone, code) => {
    const message = `Your Law Education Platform verification code is: ${code}. This code expires in 10 minutes.`
    
    return await sendSMS({
        to: phone,
        message
    })
}

// Send bulk SMS
export const sendBulkSMS = async (recipients, message) => {
    try {
        const smsPromises = recipients.map(recipient => 
            sendSMS({
                to: recipient.phone,
                message: message.replace(/{{name}}/g, recipient.name)
            })
        )

        const results = await Promise.allSettled(smsPromises)
        const successful = results.filter(result => result.status === 'fulfilled').length
        const failed = results.filter(result => result.status === 'rejected').length

        console.log(`Bulk SMS sent: ${successful} successful, ${failed} failed`)
        return { successful, failed, total: recipients.length }

    } catch (error) {
        console.error('Bulk SMS sending failed:', error)
        throw new Error('Bulk SMS could not be sent')
    }
}

export default {
    sendSMS,
    sendSessionReminderSMS,
    sendSessionConfirmationSMS,
    sendSessionCancellationSMS,
    sendPaymentConfirmationSMS,
    sendVerificationCodeSMS,
    sendBulkSMS
}