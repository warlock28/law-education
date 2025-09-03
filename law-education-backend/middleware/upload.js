import multer from 'multer'
import path from 'path'
import fs from 'fs'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

// Create uploads directory if it doesn't exist
const uploadsDir = path.join(__dirname, '..', 'uploads')
if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true })
}

// Create subdirectories for different file types
const createSubDirectories = () => {
    const dirs = ['profiles', 'courses', 'documents', 'videos', 'temp']
    dirs.forEach(dir => {
        const dirPath = path.join(uploadsDir, dir)
        if (!fs.existsSync(dirPath)) {
            fs.mkdirSync(dirPath, { recursive: true })
        }
    })
}
createSubDirectories()

// Storage configuration
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        let uploadPath = uploadsDir
        
        // Determine upload directory based on file type and route
        if (req.route && req.route.path) {
            const route = req.route.path
            
            if (route.includes('profile') || file.fieldname === 'profileImage') {
                uploadPath = path.join(uploadsDir, 'profiles')
            } else if (route.includes('course') || file.fieldname === 'courseVideo' || file.fieldname === 'courseThumbnail') {
                uploadPath = path.join(uploadsDir, 'courses')
            } else if (file.fieldname === 'documents' || file.mimetype.includes('pdf')) {
                uploadPath = path.join(uploadsDir, 'documents')
            } else if (file.mimetype.includes('video')) {
                uploadPath = path.join(uploadsDir, 'videos')
            } else {
                uploadPath = path.join(uploadsDir, 'temp')
            }
        }
        
        cb(null, uploadPath)
    },
    filename: (req, file, cb) => {
        // Create unique filename
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9)
        const ext = path.extname(file.originalname)
        const name = file.fieldname + '-' + uniqueSuffix + ext
        cb(null, name)
    }
})

// File filter function
const fileFilter = (req, file, cb) => {
    try {
        // Define allowed file types
        const allowedImageTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp']
        const allowedDocumentTypes = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document']
        const allowedVideoTypes = ['video/mp4', 'video/mpeg', 'video/quicktime', 'video/x-msvideo']
        const allowedAudioTypes = ['audio/mpeg', 'audio/wav', 'audio/ogg']
        
        const allAllowedTypes = [
            ...allowedImageTypes,
            ...allowedDocumentTypes,
            ...allowedVideoTypes,
            ...allowedAudioTypes
        ]
        
        // Check file type
        if (allAllowedTypes.includes(file.mimetype)) {
            cb(null, true)
        } else {
            cb(new Error(`Invalid file type: ${file.mimetype}. Allowed types: ${allAllowedTypes.join(', ')}`), false)
        }
    } catch (error) {
        cb(error, false)
    }
}

// Multer configuration
const upload = multer({
    storage: storage,
    fileFilter: fileFilter,
    limits: {
        fileSize: parseInt(process.env.MAX_FILE_SIZE) || 50 * 1024 * 1024, // 50MB default
        files: parseInt(process.env.MAX_FILES) || 10 // 10 files default
    }
})

// Different upload configurations for different scenarios
export const uploadSingle = (fieldName) => upload.single(fieldName)
export const uploadMultiple = (fieldName, maxCount = 5) => upload.array(fieldName, maxCount)
export const uploadFields = (fields) => upload.fields(fields)

// Profile image upload
export const uploadProfileImage = uploadSingle('profileImage')

// Course-related uploads
export const uploadCourseFiles = uploadFields([
    { name: 'thumbnail', maxCount: 1 },
    { name: 'previewVideo', maxCount: 1 },
    { name: 'courseImages', maxCount: 5 },
    { name: 'lessonVideo', maxCount: 1 },
    { name: 'resources', maxCount: 10 }
])

// Document uploads (for instructor verification)
export const uploadDocuments = uploadMultiple('documents', 5)

// Generic file upload
export const uploadAny = upload.any()

// Middleware to handle upload errors
export const handleUploadError = (error, req, res, next) => {
    if (error instanceof multer.MulterError) {
        let message = 'File upload error'
        
        switch (error.code) {
            case 'LIMIT_FILE_SIZE':
                message = `File size too large. Maximum size allowed is ${(parseInt(process.env.MAX_FILE_SIZE) || 50 * 1024 * 1024) / 1024 / 1024}MB`
                break
            case 'LIMIT_FILE_COUNT':
                message = `Too many files. Maximum ${error.field} files allowed`
                break
            case 'LIMIT_FIELD_KEY':
                message = 'Field name too long'
                break
            case 'LIMIT_FIELD_VALUE':
                message = 'Field value too long'
                break
            case 'LIMIT_FIELD_COUNT':
                message = 'Too many fields'
                break
            case 'LIMIT_UNEXPECTED_FILE':
                message = `Unexpected field: ${error.field}`
                break
            default:
                message = error.message
        }
        
        return res.status(400).json({
            success: false,
            message: message
        })
    } else if (error) {
        return res.status(400).json({
            success: false,
            message: error.message || 'File upload failed'
        })
    }
    
    next()
}

// Utility function to delete uploaded files
export const deleteUploadedFiles = (files) => {
    if (!files) return
    
    const filesToDelete = Array.isArray(files) ? files : [files]
    
    filesToDelete.forEach(file => {
        if (file && file.path) {
            fs.unlink(file.path, (err) => {
                if (err) {
                    console.error('Error deleting file:', err)
                }
            })
        }
    })
}

// Utility function to get file URL
export const getFileUrl = (filename, folder = '') => {
    const baseUrl = process.env.BASE_URL || 'http://localhost:4000'
    const filePath = folder ? `${folder}/${filename}` : filename
    return `${baseUrl}/uploads/${filePath}`
}

// Middleware to process uploaded files and add URLs
export const processUploadedFiles = (req, res, next) => {
    try {
        if (req.files || req.file) {
            const baseUrl = process.env.BASE_URL || 'http://localhost:4000'
            
            // Process single file
            if (req.file) {
                req.file.url = `${baseUrl}/uploads/${path.relative(uploadsDir, req.file.path)}`
            }
            
            // Process multiple files
            if (req.files) {
                if (Array.isArray(req.files)) {
                    req.files.forEach(file => {
                        file.url = `${baseUrl}/uploads/${path.relative(uploadsDir, file.path)}`
                    })
                } else {
                    // Handle fields object
                    Object.keys(req.files).forEach(fieldName => {
                        req.files[fieldName].forEach(file => {
                            file.url = `${baseUrl}/uploads/${path.relative(uploadsDir, file.path)}`
                        })
                    })
                }
            }
        }
        next()
    } catch (error) {
        console.error('Process uploaded files error:', error)
        next()
    }
}

export default upload