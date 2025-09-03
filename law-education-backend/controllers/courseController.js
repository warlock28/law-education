import Course from '../models/courseModel.js'
import Instructor from '../models/instructorModel.js'
import User from '../models/userModel.js'
import Enrollment from '../models/enrollmentModel.js'
import Progress from '../models/progressModel.js'
import Review from '../models/reviewModel.js'
import { uploadToCloudinary, deleteFromCloudinary } from '../config/cloudinary.js'

// @desc    Get all courses with filters
// @route   GET /api/course/all
// @access  Public
export const getAllCourses = async (req, res) => {
    try {
        const {
            page = 1,
            limit = 12,
            search,
            stage,
            category,
            level,
            minPrice,
            maxPrice,
            instructor,
            sortBy = 'createdAt',
            sortOrder = 'desc',
            featured
        } = req.query

        // Build query
        let query = {
            status: 'published',
            isActive: true
        }

        if (search) {
            query.$or = [
                { title: { $regex: search, $options: 'i' } },
                { description: { $regex: search, $options: 'i' } },
                { tags: { $in: [new RegExp(search, 'i')] } }
            ]
        }

        if (stage) {
            query.stage = parseInt(stage)
        }

        if (category) {
            query.category = category
        }

        if (level) {
            query.level = level
        }

        if (instructor) {
            query.instructor = instructor
        }

        if (featured === 'true') {
            query.isFeatured = true
        }

        // Price filtering
        if (minPrice || maxPrice) {
            query['pricing.amount'] = {}
            if (minPrice) query['pricing.amount'].$gte = parseFloat(minPrice)
            if (maxPrice) query['pricing.amount'].$lte = parseFloat(maxPrice)
        }

        // Build sort object
        const sort = {}
        sort[sortBy] = sortOrder === 'desc' ? -1 : 1

        // Execute query with pagination
        const courses = await Course.find(query)
            .populate('instructor', 'name profileImage rating totalReviews')
            .sort(sort)
            .limit(limit * 1)
            .skip((page - 1) * limit)

        const totalCourses = await Course.countDocuments(query)

        res.json({
            success: true,
            courses,
            pagination: {
                currentPage: parseInt(page),
                totalPages: Math.ceil(totalCourses / limit),
                totalCourses,
                hasMore: page < Math.ceil(totalCourses / limit)
            }
        })

    } catch (error) {
        console.error('Get all courses error:', error)
        res.status(500).json({
            success: false,
            message: 'Failed to fetch courses'
        })
    }
}

// @desc    Get courses by stage
// @route   GET /api/course/stage/:stage
// @access  Public
export const getCoursesByStage = async (req, res) => {
    try {
        const { stage } = req.params
        const { limit = 12, featured } = req.query

        let query = {
            stage: parseInt(stage),
            status: 'published',
            isActive: true
        }

        if (featured === 'true') {
            query.isFeatured = true
        }

        const courses = await Course.find(query)
            .populate('instructor', 'name profileImage rating')
            .sort({ isFeatured: -1, averageRating: -1, enrollmentCount: -1 })
            .limit(parseInt(limit))

        res.json({
            success: true,
            courses,
            stage: {
                1: 'LSAT Preparation',
                2: 'Law School Support',
                3: 'Bar Exam Preparation'
            }[parseInt(stage)]
        })

    } catch (error) {
        console.error('Get courses by stage error:', error)
        res.status(500).json({
            success: false,
            message: 'Failed to fetch courses'
        })
    }
}

// @desc    Get featured courses
// @route   GET /api/course/featured
// @access  Public
export const getFeaturedCourses = async (req, res) => {
    try {
        const { limit = 6 } = req.query

        const courses = await Course.getFeatured(parseInt(limit))

        res.json({
            success: true,
            courses
        })

    } catch (error) {
        console.error('Get featured courses error:', error)
        res.status(500).json({
            success: false,
            message: 'Failed to fetch featured courses'
        })
    }
}

// @desc    Get single course details
// @route   GET /api/course/:id
// @access  Public
export const getCourseDetails = async (req, res) => {
    try {
        const { id } = req.params
        const userId = req.user ? req.user._id : null

        const course = await Course.findById(id)
            .populate('instructor', 'name profileImage rating totalReviews bio teachingExperience')
            .populate('coInstructors', 'name profileImage rating')

        if (!course) {
            return res.status(404).json({
                success: false,
                message: 'Course not found'
            })
        }

        // Check if user is enrolled
        let isEnrolled = false
        let userProgress = null
        
        if (userId) {
            const enrollment = await Enrollment.findOne({
                user: userId,
                course: id,
                status: 'active'
            })
            
            if (enrollment) {
                isEnrolled = true
                userProgress = await Progress.findOne({
                    user: userId,
                    course: id
                })
            }
        }

        // Get course reviews
        const reviews = await Review.getRecentReviews(id, 'course', 10)

        // Get course statistics
        const stats = await Review.getReviewStats(id, 'course')

        // Get related courses
        const relatedCourses = await Course.find({
            _id: { $ne: id },
            stage: course.stage,
            category: course.category,
            status: 'published',
            isActive: true
        })
        .populate('instructor', 'name profileImage rating')
        .limit(4)

        res.json({
            success: true,
            course,
            isEnrolled,
            userProgress: userProgress ? {
                overallProgress: userProgress.overallProgress,
                currentPosition: userProgress.currentPosition,
                totalTimeSpent: userProgress.totalTimeSpent
            } : null,
            reviews,
            stats: stats[0] || { totalReviews: 0, averageRating: 0 },
            relatedCourses
        })

    } catch (error) {
        console.error('Get course details error:', error)
        res.status(500).json({
            success: false,
            message: 'Failed to fetch course details'
        })
    }
}

// @desc    Create new course (Instructor only)
// @route   POST /api/course/create
// @access  Private (Instructor)
export const createCourse = async (req, res) => {
    try {
        const instructorId = req.instructor._id
        const {
            title,
            description,
            shortDescription,
            stage,
            category,
            subcategory,
            tags,
            level,
            pricing,
            requirements,
            outcomes,
            targetAudience,
            features,
            seoTitle,
            seoDescription,
            seoKeywords
        } = req.body

        // Create new course
        const course = new Course({
            title,
            description,
            shortDescription,
            stage,
            category,
            subcategory,
            tags: tags || [],
            instructor: instructorId,
            level,
            pricing: {
                type: pricing.type || 'paid',
                amount: pricing.amount || 0,
                currency: pricing.currency || 'USD',
                discountPrice: pricing.discountPrice
            },
            requirements: requirements || [],
            outcomes: outcomes || [],
            targetAudience: targetAudience || [],
            features: features || [],
            seoTitle,
            seoDescription,
            seoKeywords: seoKeywords || [],
            status: 'draft'
        })

        await course.save()

        // Handle file uploads if present
        if (req.files) {
            if (req.files.thumbnail && req.files.thumbnail[0]) {
                try {
                    const result = await uploadToCloudinary(req.files.thumbnail[0].path, {
                        folder: 'law-education/courses/thumbnails',
                        transformation: [
                            { width: 800, height: 450, crop: 'fill' }
                        ]
                    })

                    course.thumbnail = {
                        public_id: result.public_id,
                        url: result.secure_url
                    }
                } catch (uploadError) {
                    console.error('Thumbnail upload error:', uploadError)
                }
            }

            if (req.files.previewVideo && req.files.previewVideo[0]) {
                try {
                    const result = await uploadToCloudinary(req.files.previewVideo[0].path, {
                        folder: 'law-education/courses/previews',
                        resource_type: 'video'
                    })

                    course.previewVideo = {
                        public_id: result.public_id,
                        url: result.secure_url,
                        duration: result.duration
                    }
                } catch (uploadError) {
                    console.error('Preview video upload error:', uploadError)
                }
            }

            await course.save()
        }

        res.status(201).json({
            success: true,
            message: 'Course created successfully',
            course
        })

    } catch (error) {
        console.error('Create course error:', error)
        res.status(500).json({
            success: false,
            message: 'Failed to create course'
        })
    }
}

// @desc    Update course (Instructor only)
// @route   PUT /api/course/:id
// @access  Private (Instructor)
export const updateCourse = async (req, res) => {
    try {
        const { id } = req.params
        const instructorId = req.instructor._id

        const course = await Course.findOne({
            _id: id,
            instructor: instructorId
        })

        if (!course) {
            return res.status(404).json({
                success: false,
                message: 'Course not found or access denied'
            })
        }

        // Update basic course information
        const allowedUpdates = [
            'title', 'description', 'shortDescription', 'category', 'subcategory',
            'tags', 'level', 'pricing', 'requirements', 'outcomes', 'targetAudience',
            'features', 'seoTitle', 'seoDescription', 'seoKeywords'
        ]

        allowedUpdates.forEach(field => {
            if (req.body[field] !== undefined) {
                course[field] = req.body[field]
            }
        })

        // Handle file uploads
        if (req.files) {
            if (req.files.thumbnail && req.files.thumbnail[0]) {
                try {
                    // Delete old thumbnail
                    if (course.thumbnail && course.thumbnail.public_id) {
                        await deleteFromCloudinary(course.thumbnail.public_id)
                    }

                    // Upload new thumbnail
                    const result = await uploadToCloudinary(req.files.thumbnail[0].path, {
                        folder: 'law-education/courses/thumbnails',
                        transformation: [
                            { width: 800, height: 450, crop: 'fill' }
                        ]
                    })

                    course.thumbnail = {
                        public_id: result.public_id,
                        url: result.secure_url
                    }
                } catch (uploadError) {
                    console.error('Thumbnail upload error:', uploadError)
                }
            }
        }

        await course.save()

        res.json({
            success: true,
            message: 'Course updated successfully',
            course
        })

    } catch (error) {
        console.error('Update course error:', error)
        res.status(500).json({
            success: false,
            message: 'Failed to update course'
        })
    }
}

// @desc    Add module to course
// @route   POST /api/course/:id/module
// @access  Private (Instructor)
export const addModule = async (req, res) => {
    try {
        const { id } = req.params
        const instructorId = req.instructor._id
        const { title, description, order } = req.body

        const course = await Course.findOne({
            _id: id,
            instructor: instructorId
        })

        if (!course) {
            return res.status(404).json({
                success: false,
                message: 'Course not found or access denied'
            })
        }

        const newModule = {
            title,
            description,
            order: order || course.modules.length + 1,
            lessons: []
        }

        course.modules.push(newModule)
        await course.save()

        res.json({
            success: true,
            message: 'Module added successfully',
            module: course.modules[course.modules.length - 1]
        })

    } catch (error) {
        console.error('Add module error:', error)
        res.status(500).json({
            success: false,
            message: 'Failed to add module'
        })
    }
}

// @desc    Add lesson to module
// @route   POST /api/course/:id/module/:moduleId/lesson
// @access  Private (Instructor)
export const addLesson = async (req, res) => {
    try {
        const { id, moduleId } = req.params
        const instructorId = req.instructor._id
        const {
            title,
            description,
            type,
            content,
            resources,
            isPreview,
            estimatedTime
        } = req.body

        const course = await Course.findOne({
            _id: id,
            instructor: instructorId
        })

        if (!course) {
            return res.status(404).json({
                success: false,
                message: 'Course not found or access denied'
            })
        }

        const module = course.modules.id(moduleId)
        if (!module) {
            return res.status(404).json({
                success: false,
                message: 'Module not found'
            })
        }

        const newLesson = {
            title,
            description,
            order: module.lessons.length + 1,
            type,
            content: content || {},
            resources: resources || [],
            isPreview: isPreview || false,
            estimatedTime: estimatedTime || 0
        }

        // Handle video upload for video lessons
        if (type === 'video' && req.files && req.files.lessonVideo) {
            try {
                const result = await uploadToCloudinary(req.files.lessonVideo[0].path, {
                    folder: 'law-education/courses/lessons',
                    resource_type: 'video'
                })

                newLesson.content.videoUrl = result.secure_url
                newLesson.content.videoDuration = result.duration
                newLesson.content.videoThumbnail = result.secure_url.replace('/video/upload/', '/video/upload/so_0/')
            } catch (uploadError) {
                console.error('Video upload error:', uploadError)
            }
        }

        module.lessons.push(newLesson)
        await course.save()

        res.json({
            success: true,
            message: 'Lesson added successfully',
            lesson: module.lessons[module.lessons.length - 1]
        })

    } catch (error) {
        console.error('Add lesson error:', error)
        res.status(500).json({
            success: false,
            message: 'Failed to add lesson'
        })
    }
}

// @desc    Publish course
// @route   POST /api/course/:id/publish
// @access  Private (Instructor)
export const publishCourse = async (req, res) => {
    try {
        const { id } = req.params
        const instructorId = req.instructor._id

        const course = await Course.findOne({
            _id: id,
            instructor: instructorId
        })

        if (!course) {
            return res.status(404).json({
                success: false,
                message: 'Course not found or access denied'
            })
        }

        // Validate course before publishing
        if (!course.title || !course.description || course.modules.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Course must have title, description, and at least one module to be published'
            })
        }

        // Check if modules have lessons
        const hasLessons = course.modules.some(module => module.lessons.length > 0)
        if (!hasLessons) {
            return res.status(400).json({
                success: false,
                message: 'Course must have at least one lesson to be published'
            })
        }

        course.status = 'under_review'
        await course.save()

        res.json({
            success: true,
            message: 'Course submitted for review. You will be notified once it is approved.',
            course
        })

    } catch (error) {
        console.error('Publish course error:', error)
        res.status(500).json({
            success: false,
            message: 'Failed to publish course'
        })
    }
}

// @desc    Get instructor's courses
// @route   GET /api/course/instructor/my-courses
// @access  Private (Instructor)
export const getInstructorCourses = async (req, res) => {
    try {
        const instructorId = req.instructor._id
        const { status, page = 1, limit = 10 } = req.query

        let query = { instructor: instructorId }
        if (status) query.status = status

        const courses = await Course.find(query)
            .sort({ createdAt: -1 })
            .limit(limit * 1)
            .skip((page - 1) * limit)

        const totalCourses = await Course.countDocuments(query)

        // Get enrollment statistics for each course
        const coursesWithStats = await Promise.all(
            courses.map(async (course) => {
                const enrollmentCount = await Enrollment.countDocuments({
                    course: course._id,
                    status: 'active'
                })

                const completionRate = await Progress.aggregate([
                    { $match: { course: course._id } },
                    {
                        $group: {
                            _id: null,
                            avgProgress: { $avg: '$overallProgress' }
                        }
                    }
                ])

                return {
                    ...course.toJSON(),
                    enrollmentCount,
                    completionRate: completionRate.length > 0 ? completionRate[0].avgProgress : 0
                }
            })
        )

        res.json({
            success: true,
            courses: coursesWithStats,
            pagination: {
                currentPage: parseInt(page),
                totalPages: Math.ceil(totalCourses / limit),
                totalCourses,
                hasMore: page < Math.ceil(totalCourses / limit)
            }
        })

    } catch (error) {
        console.error('Get instructor courses error:', error)
        res.status(500).json({
            success: false,
            message: 'Failed to fetch courses'
        })
    }
}

// @desc    Delete course
// @route   DELETE /api/course/:id
// @access  Private (Instructor)
export const deleteCourse = async (req, res) => {
    try {
        const { id } = req.params
        const instructorId = req.instructor._id

        const course = await Course.findOne({
            _id: id,
            instructor: instructorId
        })

        if (!course) {
            return res.status(404).json({
                success: false,
                message: 'Course not found or access denied'
            })
        }

        // Check if course has active enrollments
        const activeEnrollments = await Enrollment.countDocuments({
            course: id,
            status: 'active'
        })

        if (activeEnrollments > 0) {
            return res.status(400).json({
                success: false,
                message: 'Cannot delete course with active enrollments'
            })
        }

        // Delete course media from Cloudinary
        if (course.thumbnail && course.thumbnail.public_id) {
            await deleteFromCloudinary(course.thumbnail.public_id)
        }

        if (course.previewVideo && course.previewVideo.public_id) {
            await deleteFromCloudinary(course.previewVideo.public_id)
        }

        // Delete course and related data
        await Promise.all([
            Course.findByIdAndDelete(id),
            Enrollment.deleteMany({ course: id }),
            Progress.deleteMany({ course: id }),
            Review.deleteMany({ course: id })
        ])

        res.json({
            success: true,
            message: 'Course deleted successfully'
        })

    } catch (error) {
        console.error('Delete course error:', error)
        res.status(500).json({
            success: false,
            message: 'Failed to delete course'
        })
    }
}

// @desc    Search courses
// @route   GET /api/course/search
// @access  Public
export const searchCourses = async (req, res) => {
    try {
        const { q, stage, category, limit = 10 } = req.query

        if (!q) {
            return res.status(400).json({
                success: false,
                message: 'Search query is required'
            })
        }

        // Build filters
        let filters = {
            status: 'published',
            isActive: true
        }

        if (stage) filters.stage = parseInt(stage)
        if (category) filters.category = category

        const courses = await Course.searchCourses(q, filters)
            .limit(parseInt(limit))

        res.json({
            success: true,
            courses,
            query: q,
            resultsCount: courses.length
        })

    } catch (error) {
        console.error('Search courses error:', error)
        res.status(500).json({
            success: false,
            message: 'Search failed'
        })
    }
}

// @desc    Get course categories
// @route   GET /api/course/categories
// @access  Public
export const getCourseCategories = async (req, res) => {
    try {
        const { stage } = req.query

        let query = {
            status: 'published',
            isActive: true
        }

        if (stage) query.stage = parseInt(stage)

        const categories = await Course.aggregate([
            { $match: query },
            {
                $group: {
                    _id: {
                        stage: '$stage',
                        category: '$category'
                    },
                    count: { $sum: 1 }
                }
            },
            {
                $group: {
                    _id: '$_id.stage',
                    categories: {
                        $push: {
                            name: '$_id.category',
                            count: '$count'
                        }
                    }
                }
            },
            { $sort: { _id: 1 } }
        ])

        res.json({
            success: true,
            categories
        })

    } catch (error) {
        console.error('Get categories error:', error)
        res.status(500).json({
            success: false,
            message: 'Failed to fetch categories'
        })
    }
}