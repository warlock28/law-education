import React from 'react'
import { Link } from 'react-router-dom'
import CourseCard from '../components/courses/CourseCard'
import { useCourses } from '../hooks/useCourses'
import Loading from '../components/common/Loading'

const Home = () => {
  const { courses, loading } = useCourses({ featured: true })

  if (loading) return <Loading />

  return (
    <div className="max-w-7xl mx-auto p-6">
      <section className="text-center py-12">
        <h1 className="text-4xl font-extrabold text-primary-600 mb-4">Master Your Legal Journey</h1>
        <p className="text-lg text-gray-600 mb-6">
          Find expert-led courses and tutoring for LSAT, Law School, and Bar Exam success.
        </p>
        <Link
          to="/courses"
          className="inline-block bg-primary-600 text-white py-3 px-8 rounded font-semibold hover:bg-primary-700 transition"
        >
          Browse Courses
        </Link>
      </section>
      <section>
        <h2 className="text-3xl font-semibold mb-6">Featured Courses</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {courses.map((course) => (
            <CourseCard key={course._id} course={course} />
          ))}
        </div>
      </section>
    </div>
  )
}

export default Home
