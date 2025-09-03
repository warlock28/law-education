import React, { createContext, useState } from 'react'

export const CourseContext = createContext()

export const CourseProvider = ({ children }) => {
  const [selectedCourse, setSelectedCourse] = useState(null)
  const [enrollments, setEnrollments] = useState([])

  const selectCourse = course => setSelectedCourse(course)
  const updateEnrollments = list => setEnrollments(list)

  return (
    <CourseContext.Provider value={{
      selectedCourse, selectCourse,
      enrollments, updateEnrollments
    }}>
      {children}
    </CourseContext.Provider>
  )
}
