import jwt from 'jsonwebtoken'

// Admin roles and permissions
const ADMIN_ROLES = {
    super_admin: [
        'all' // Super admin has all permissions
    ],
    admin: [
        'dashboard',
        'manage_users',
        'manage_instructors', 
        'manage_courses',
        'manage_sessions',
        'manage_payments',
        'view_analytics',
        'manage_content'
    ],
    moderator: [
        'dashboard',
        'manage_users',
        'manage_instructors',
        'manage_content',
        'view_analytics'
    ],
    analyst: [
        'dashboard',
        'view_analytics'
    ]
}

const adminAuth = async (req, res, next) => {
    try {
        // Get token from header
        const token = req.header('token') || req.header('Authorization')?.replace('Bearer ', '')
        
        if (!token) {
            return res.status(401).json({
                success: false,
                message: 'Access denied. Admin authentication required.'
            })
        }

        // Verify token
        const decoded = jwt.verify(token, process.env.JWT_SECRET)
        
        // Check if this is an admin token
        if (decoded.type !== 'admin') {
            return res.status(403).json({
                success: false,
                message: 'Access denied. Admin privileges required.'
            })
        }

        // For now, we'll create a simple admin object
        // In a real system, you'd have an Admin model
        const admin = {
            _id: decoded.userId,
            email: decoded.email,
            role: decoded.role || 'admin',
            permissions: ADMIN_ROLES[decoded.role] || ADMIN_ROLES.admin,
            name: decoded.name || 'Admin',
            lastActivity: new Date()
        }

        // Add admin to request object
        req.admin = admin
        next()

    } catch (error) {
        console.error('Admin auth middleware error:', error)
        
        if (error.name === 'JsonWebTokenError') {
            return res.status(401).json({
                success: false,
                message: 'Invalid admin token.'
            })
        }
        
        if (error.name === 'TokenExpiredError') {
            return res.status(401).json({
                success: false,
                message: 'Admin token expired.'
            })
        }

        return res.status(500).json({
            success: false,
            message: 'Admin authentication failed.'
        })
    }
}

// Middleware to check specific admin permissions
export const requirePermission = (permission) => {
    return (req, res, next) => {
        if (!req.admin) {
            return res.status(401).json({
                success: false,
                message: 'Admin authentication required.'
            })
        }

        const hasPermission = req.admin.permissions.includes(permission) || 
                             req.admin.permissions.includes('all') ||
                             req.admin.role === 'super_admin'

        if (!hasPermission) {
            return res.status(403).json({
                success: false,
                message: `Access denied. ${permission} permission required.`
            })
        }

        next()
    }
}

// Middleware to check if admin is super admin
export const requireSuperAdmin = (req, res, next) => {
    if (!req.admin) {
        return res.status(401).json({
            success: false,
            message: 'Admin authentication required.'
        })
    }

    if (req.admin.role !== 'super_admin') {
        return res.status(403).json({
            success: false,
            message: 'Access denied. Super admin privileges required.'
        })
    }

    next()
}

// Function to generate admin JWT token
export const generateAdminToken = (adminData) => {
    return jwt.sign(
        {
            userId: adminData._id || adminData.id,
            email: adminData.email,
            name: adminData.name,
            role: adminData.role,
            type: 'admin'
        },
        process.env.JWT_SECRET,
        {
            expiresIn: process.env.JWT_EXPIRE || '7d'
        }
    )
}

// Default admin credentials for development
export const DEFAULT_ADMIN = {
    email: process.env.ADMIN_EMAIL || 'admin@laweducation.com',
    password: process.env.ADMIN_PASSWORD || 'Admin@123456',
    name: 'System Administrator',
    role: 'super_admin'
}

export default adminAuth