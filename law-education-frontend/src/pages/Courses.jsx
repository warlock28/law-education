import React, { useState } from 'react'
import CourseCard from '../components/courses/CourseCard'
import CourseFilters from '../components/courses/CourseFilters'
import { useCourses } from '../hooks/useCourses'
import Loading from '../components/common/Loading'

const Courses = () => {
  const [filters, setFilters] = useState({})
  const { courses, loading } = useCourses(filters)

  const handleFilter = (filterData) => setFilters(filterData)

  if (loading) return <Loading />

  return (
    <div className="max-w-7xl mx-auto p-6">
      <h1 className="text-3xl font-semibold mb-6">All Courses</h1>
      <CourseFilters onFilter={handleFilter} />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mt-4">
        {courses.map((course) => (
          <CourseCard key={course._id} course={course} />
        ))}
      </div>
    </div>
  )
}

export default Courses
