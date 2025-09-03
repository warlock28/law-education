import React, { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { getCourseDetails } from '../../services/courses'
import Loading from '../common/Loading'
import CoursePlayer from './CoursePlayer'

const CourseDetails = () => {
  const { id } = useParams()
  const [course, setCourse] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getCourseDetails(id)
      .then(data => setCourse(data.course))
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [id])

  if (loading) return <Loading />

  const stages = ['LSAT Prep', 'Law School', 'Bar Exam']

  return (
    <div className="max-w-4xl mx-auto p-6">
      <h1 className="text-3xl font-semibold text-gray-800">{course.title}</h1>
      <div className="flex flex-col md:flex-row mt-6 gap-6">
        <img
          src={course.thumbnail?.url || '/logo192.png'}
          alt={course.title}
          className="w-full md:w-1/3 h-60 object-cover rounded-lg shadow"
        />
        <div className="flex-1">
          <p className="text-gray-700">{course.description}</p>
          <p className="mt-4"><strong>Instructor:</strong> {course.instructor.name}</p>
          <p><strong>Stage:</strong> {stages[course.stage - 1]}</p>
          <p>
            <strong>Price:</strong>{' '}
            {course.pricing.type === 'free'
              ? 'Free'
              : `$${course.pricing.amount.toFixed(2)}`}
          </p>
        </div>
      </div>
      <div className="mt-8">
        <CoursePlayer modules={course.modules} courseId={course._id} />
      </div>
    </div>
)
}
export default CourseDetails
