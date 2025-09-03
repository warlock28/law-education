import { v2 as cloudinary } from 'cloudinary'
import dotenv from 'dotenv'

dotenv.config()

cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true
})

// Test cloudinary connection
const testCloudinaryConnection = async () => {
    try {
        const result = await cloudinary.api.ping()
        console.log('☁️ Cloudinary connected successfully')
        return result
    } catch (error) {
        console.error('❌ Cloudinary connection failed:', error.message)
        return null
    }
}

// Upload image to cloudinary
export const uploadToCloudinary = async (filePath, options = {}) => {
    try {
        const result = await cloudinary.uploader.upload(filePath, {
            resource_type: 'auto',
            quality: 'auto:good',
            fetch_format: 'auto',
            ...options
        })
        return result
    } catch (error) {
        console.error('Cloudinary upload error:', error)
        throw new Error('Failed to upload to Cloudinary')
    }
}

// Delete image from cloudinary
export const deleteFromCloudinary = async (publicId, resourceType = 'image') => {
    try {
        const result = await cloudinary.uploader.destroy(publicId, {
            resource_type: resourceType
        })
        return result
    } catch (error) {
        console.error('Cloudinary delete error:', error)
        throw new Error('Failed to delete from Cloudinary')
    }
}

// Initialize cloudinary connection test
testCloudinaryConnection()

export default cloudinary