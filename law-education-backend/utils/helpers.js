import crypto from 'crypto'
import moment from 'moment'

// Generate random string
export const generateRandomString = (length = 10) => {
    return crypto.randomBytes(length).toString('hex').slice(0, length)
}

// Generate random number
export const generateRandomNumber = (min = 1000, max = 9999) => {
    return Math.floor(Math.random() * (max - min + 1)) + min
}

// Generate verification code
export const generateVerificationCode = () => {
    return generateRandomNumber(100000, 999999).toString()
}

// Generate password reset token
export const generatePasswordResetToken = () => {
    return crypto.randomBytes(32).toString('hex')
}

// Hash string using SHA256
export const hashString = (str) => {
    return crypto.createHash('sha256').update(str).digest('hex')
}

// Format currency
export const formatCurrency = (amount, currency = 'USD') => {
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: currency
    }).format(amount)
}

// Format date
export const formatDate = (date, format = 'YYYY-MM-DD') => {
    return moment(date).format(format)
}

// Calculate age from date of birth
export const calculateAge = (dateOfBirth) => {
    return moment().diff(moment(dateOfBirth), 'years')
}

// Calculate time difference in minutes
export const calculateTimeDifference = (startTime, endTime) => {
    return moment(endTime).diff(moment(startTime), 'minutes')
}

// Validate email format
export const isValidEmail = (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    return emailRegex.test(email)
}

// Validate phone number format
export const isValidPhoneNumber = (phone) => {
    const phoneRegex = /^\+?[\d\s-()]+$/
    return phoneRegex.test(phone) && phone.replace(/\D/g, '').length >= 10
}

// Sanitize string (remove special characters)
export const sanitizeString = (str) => {
    return str.replace(/[^\w\s-]/gi, '').trim()
}

// Generate slug from string
export const generateSlug = (str) => {
    return str
        .toLowerCase()
        .replace(/[^\w\s-]/g, '')
        .replace(/\s+/g, '-')
        .replace(/-+/g, '-')
        .trim('-')
}

// Paginate results
export const paginate = (page = 1, limit = 10) => {
    const pageNum = parseInt(page)
    const limitNum = parseInt(limit)
    
    return {
        skip: (pageNum - 1) * limitNum,
        limit: limitNum,
        page: pageNum
    }
}

// Calculate pagination info
export const calculatePaginationInfo = (totalCount, currentPage, limit) => {
    const totalPages = Math.ceil(totalCount / limit)
    
    return {
        currentPage: parseInt(currentPage),
        totalPages,
        totalCount,
        hasNextPage: currentPage < totalPages,
        hasPrevPage: currentPage > 1,
        nextPage: currentPage < totalPages ? currentPage + 1 : null,
        prevPage: currentPage > 1 ? currentPage - 1 : null
    }
}

// Convert minutes to hours and minutes
export const minutesToHoursAndMinutes = (minutes) => {
    const hours = Math.floor(minutes / 60)
    const remainingMinutes = minutes % 60
    
    if (hours === 0) {
        return `${remainingMinutes}m`
    } else if (remainingMinutes === 0) {
        return `${hours}h`
    } else {
        return `${hours}h ${remainingMinutes}m`
    }
}

// Get time zone offset
export const getTimezoneOffset = (timezone = 'America/New_York') => {
    try {
        const now = new Date()
        const utc = new Date(now.getTime() + (now.getTimezoneOffset() * 60000))
        const targetTime = new Date(utc.toLocaleString('en-US', { timeZone: timezone }))
        return (targetTime.getTime() - utc.getTime()) / (1000 * 60 * 60)
    } catch (error) {
        console.error('Timezone calculation error:', error)
        return 0
    }
}

// Convert UTC to timezone
export const convertUTCToTimezone = (utcDate, timezone = 'America/New_York') => {
    try {
        return new Date(utcDate.toLocaleString('en-US', { timeZone: timezone }))
    } catch (error) {
        console.error('Timezone conversion error:', error)
        return utcDate
    }
}

// Check if date is in past
export const isPastDate = (date) => {
    return moment(date).isBefore(moment())
}

// Check if date is in future
export const isFutureDate = (date) => {
    return moment(date).isAfter(moment())
}

// Get start and end of day
export const getStartAndEndOfDay = (date) => {
    return {
        startOfDay: moment(date).startOf('day').toDate(),
        endOfDay: moment(date).endOf('day').toDate()
    }
}

// Get start and end of week
export const getStartAndEndOfWeek = (date) => {
    return {
        startOfWeek: moment(date).startOf('week').toDate(),
        endOfWeek: moment(date).endOf('week').toDate()
    }
}

// Get start and end of month
export const getStartAndEndOfMonth = (date) => {
    return {
        startOfMonth: moment(date).startOf('month').toDate(),
        endOfMonth: moment(date).endOf('month').toDate()
    }
}

// Capitalize first letter
export const capitalizeFirstLetter = (str) => {
    return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase()
}

// Convert camelCase to Title Case
export const camelCaseToTitleCase = (str) => {
    return str
        .replace(/([A-Z])/g, ' $1')
        .replace(/^./, (char) => char.toUpperCase())
        .trim()
}

// Deep clone object
export const deepClone = (obj) => {
    return JSON.parse(JSON.stringify(obj))
}

// Remove duplicates from array
export const removeDuplicates = (array, key = null) => {
    if (key) {
        return array.filter((item, index, self) => 
            index === self.findIndex(t => t[key] === item[key])
        )
    }
    return [...new Set(array)]
}

// Group array by key
export const groupBy = (array, key) => {
    return array.reduce((groups, item) => {
        const group = item[key]
        groups[group] = groups[group] || []
        groups[group].push(item)
        return groups
    }, {})
}

// Calculate percentage
export const calculatePercentage = (value, total) => {
    if (total === 0) return 0
    return Math.round((value / total) * 100)
}

// Calculate average
export const calculateAverage = (numbers) => {
    if (numbers.length === 0) return 0
    const sum = numbers.reduce((acc, num) => acc + num, 0)
    return sum / numbers.length
}

// Generate random color
export const generateRandomColor = () => {
    const colors = [
        '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7',
        '#DDA0DD', '#98D8C8', '#F7DC6F', '#BB8FCE', '#85C1E9'
    ]
    return colors[Math.floor(Math.random() * colors.length)]
}

// Validate password strength
export const validatePasswordStrength = (password) => {
    const checks = {
        length: password.length >= 8,
        uppercase: /[A-Z]/.test(password),
        lowercase: /[a-z]/.test(password),
        numbers: /\d/.test(password),
        special: /[!@#$%^&*(),.?":{}|<>]/.test(password)
    }
    
    const score = Object.values(checks).filter(Boolean).length
    
    return {
        score,
        strength: score < 3 ? 'weak' : score < 5 ? 'medium' : 'strong',
        checks
    }
}

// Convert bytes to human readable format
export const formatBytes = (bytes, decimals = 2) => {
    if (bytes === 0) return '0 Bytes'
    
    const k = 1024
    const dm = decimals < 0 ? 0 : decimals
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB']
    
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i]
}

// Escape HTML special characters
export const escapeHtml = (text) => {
    const map = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    }
    
    return text.replace(/[&<>"']/g, (m) => map[m])
}

// Generate UUID
export const generateUUID = () => {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
        const r = Math.random() * 16 | 0
        const v = c === 'x' ? r : (r & 0x3 | 0x8)
        return v.toString(16)
    })
}

// Check if object is empty
export const isEmpty = (obj) => {
    return Object.keys(obj).length === 0 && obj.constructor === Object
}

// Retry async function with exponential backoff
export const retryWithBackoff = async (fn, maxRetries = 3, baseDelay = 1000) => {
    for (let i = 0; i < maxRetries; i++) {
        try {
            return await fn()
        } catch (error) {
            if (i === maxRetries - 1) throw error
            
            const delay = baseDelay * Math.pow(2, i)
            await new Promise(resolve => setTimeout(resolve, delay))
        }
    }
}

export default {
    generateRandomString,
    generateRandomNumber,
    generateVerificationCode,
    generatePasswordResetToken,
    hashString,
    formatCurrency,
    formatDate,
    calculateAge,
    calculateTimeDifference,
    isValidEmail,
    isValidPhoneNumber,
    sanitizeString,
    generateSlug,
    paginate,
    calculatePaginationInfo,
    minutesToHoursAndMinutes,
    getTimezoneOffset,
    convertUTCToTimezone,
    isPastDate,
    isFutureDate,
    getStartAndEndOfDay,
    getStartAndEndOfWeek,
    getStartAndEndOfMonth,
    capitalizeFirstLetter,
    camelCaseToTitleCase,
    deepClone,
    removeDuplicates,
    groupBy,
    calculatePercentage,
    calculateAverage,
    generateRandomColor,
    validatePasswordStrength,
    formatBytes,
    escapeHtml,
    generateUUID,
    isEmpty,
    retryWithBackoff
}