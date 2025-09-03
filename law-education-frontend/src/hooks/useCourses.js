import { useState, useEffect } from 'react'
import api from './useApi'

export const useCourses = (filters = {}) => {
  const [courses, setCourses] = useState([])
  const [loading, setLoading] = useState(true)
  const { stage, category, minPrice, maxPrice, featured } = filters

  useEffect(() => {
    const fetchCourses = async () => {
      setLoading(true)
      try {
        const params = {}
        if (stage) params.stage = stage
        if (category) params.category = category
        if (minPrice) params.minPrice = minPrice
        if (maxPrice) params.maxPrice = maxPrice
        if (featured) params.featured = true
        const { data } = await api.get('/course/all', { params })
        setCourses(data.courses)
      } catch (err) {
        console.error(err)
      } finally {
        setLoading(false)
      }
    }
    fetchCourses()
  }, [stage, category, minPrice, maxPrice, featured])

  return { courses, loading }
}

export default useCourses
