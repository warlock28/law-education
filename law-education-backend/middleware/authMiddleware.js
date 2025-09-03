import jwt from 'jsonwebtoken'
import User from '../models/userModel.js'

const authMiddleware = async (req, res, next) => {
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
        
        // Find user by id
        const user = await User.findById(decoded.userId).select('-password')
        
        if (!user) {
            return res.status(401).json({
                success: false,
                message: 'Invalid token. User not found.'
            })
        }

        if (!user.isActive) {
            return res.status(401).json({
                success: false,
                message: 'Account is deactivated.'
            })
        }

        // Update last activity
        user.lastActivity = new Date()
        await user.save({ validateBeforeSave: false })

        // Add user to request object
        req.user = user
        next()

    } catch (error) {
        console.error('Auth middleware error:', error)
        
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
            message: 'Authentication failed.'
        })
    }
}

// Middleware to check if user is verified
export const requireVerification = (req, res, next) => {
    if (!req.user.isVerified) {
        return res.status(403).json({
            success: false,
            message: 'Please verify your email to access this resource.'
        })
    }
    next()
}

// Middleware to check user stage access
export const checkStageAccess = (requiredStage) => {
    return (req, res, next) => {
        const userStage = req.user.studyStage
        
        if (userStage < requiredStage) {
            return res.status(403).json({
                success: false,
                message: `Access denied. This resource requires Stage ${requiredStage} access.`
            })
        }
        next()
    }
}

// Middleware to check subscription access
export const checkSubscription = (requiredLevel = 'basic') => {
    return (req, res, next) => {
        const userSubscription = req.user.subscriptionType.toLowerCase()
        const subscriptionHierarchy = ['free', 'basic', 'premium', 'enterprise']
        
        const userLevel = subscriptionHierarchy.indexOf(userSubscription)
        const requiredLevelIndex = subscriptionHierarchy.indexOf(requiredLevel.toLowerCase())
        
        if (userLevel < requiredLevelIndex) {
            return res.status(403).json({
                success: false,
                message: `This feature requires ${requiredLevel} subscription or higher.`
            })
        }
        next()
    }
}

export default authMiddleware