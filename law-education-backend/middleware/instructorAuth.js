import jwt from 'jsonwebtoken'
import Instructor from '../models/instructorModel.js'

const instructorAuth = async (req, res, next) => {
    try {
        // Get token from header
        const token = req.header('token') || req.header('Authorization')?.replace('Bearer ', '')
        
        if (!token) {
            return res.status(401).json({
                success: false,
                message: 'Access denied. No token provided.'
            })
        }

        // Verify token
        const decoded = jwt.verify(token, process.env.JWT_SECRET)
        
        // Check if this is an instructor token
        if (decoded.type !== 'instructor') {
            return res.status(403).json({
                success: false,
                message: 'Access denied. Instructor authentication required.'
            })
        }

        // Find instructor by id
        const instructor = await Instructor.findById(decoded.userId).select('-password')
        
        if (!instructor) {
            return res.status(401).json({
                success: false,
                message: 'Invalid token. Instructor not found.'
            })
        }

        if (!instructor.isActive) {
            return res.status(401).json({
                success: false,
                message: 'Instructor account is deactivated.'
            })
        }

        // Update last activity
        instructor.lastActivity = new Date()
        await instructor.save({ validateBeforeSave: false })

        // Add instructor to request object
        req.instructor = instructor
        next()

    } catch (error) {
        console.error('Instructor auth middleware error:', error)
        
        if (error.name === 'JsonWebTokenError') {
            return res.status(401).json({
                success: false,
                message: 'Invalid token.'
            })
        }
        
        if (error.name === 'TokenExpiredError') {
            return res.status(401).json({
                success: false,
                message: 'Token expired.'
            })
        }

        return res.status(500).json({
            success: false,
            message: 'Instructor authentication failed.'
        })
    }
}

// Middleware to check if instructor is verified
export const requireInstructorVerification = (req, res, next) => {
    if (!req.instructor.isVerified) {
        return res.status(403).json({
            success: false,
            message: 'Account verification pending. Please wait for admin approval.'
        })
    }
    next()
}

// Middleware to check if instructor can accept new students
export const requireActiveStatus = (req, res, next) => {
    if (!req.instructor.isAcceptingStudents) {
        return res.status(403).json({
            success: false,
            message: 'You are not currently accepting new students.'
        })
    }
    next()
}

// Middleware to check instructor's teaching specialties
export const requireSpecialty = (specialty) => {
    return (req, res, next) => {
        if (!req.instructor.teachingSpecialties.includes(specialty)) {
            return res.status(403).json({
                success: false,
                message: `This action requires ${specialty} specialty.`
            })
        }
        next()
    }
}

// Middleware to check minimum experience requirement
export const requireExperience = (minYears) => {
    return (req, res, next) => {
        if (req.instructor.yearsOfExperience < minYears) {
            return res.status(403).json({
                success: false,
                message: `This action requires at least ${minYears} years of experience.`
            })
        }
        next()
    }
}

export default instructorAuth