import React, { useEffect, useState, useContext } from 'react'
import CourseCard from '../components/courses/CourseCard'
import Loading from '../components/common/Loading'
import { AuthContext } from '../context/AuthContext'
import { getMyCourses } from '../services/courses'

const MyCourses = () => {
  const { token } = useContext(AuthContext)
  const [courses, setCourses] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getMyCourses(token)
      .then(data => setCourses(data.courses.map(c => c.course)))
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [token])

  if (loading) return <Loading />
  if (courses.length === 0) return <p className="text-center mt-6">No enrolled courses.</p>

  return (
    <div className="max-w-7xl mx-auto p-6">
      <h1 className="text-3xl font-semibold mb-6">My Courses</h1>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {courses.map(course => (
          <CourseCard key={course._id} course={course} />
        ))}
      </div>
    </div>
  )
}

export default MyCourses
