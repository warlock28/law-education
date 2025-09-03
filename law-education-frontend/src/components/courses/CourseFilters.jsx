import React, { useState, useEffect } from 'react'
import { stages, categories } from '../../utils/constants'

const CourseFilters = ({ onFilter }) => {
  const [stage, setStage] = useState('')
  const [category, setCategory] = useState('')
  const [minPrice, setMinPrice] = useState('')
  const [maxPrice, setMaxPrice] = useState('')

  useEffect(() => {
    onFilter({ stage, category, minPrice, maxPrice })
  }, [stage, category, minPrice, maxPrice, onFilter])

  return (
    <div className="flex flex-wrap gap-4 mb-6">
      <select
        value={stage}
        onChange={e => setStage(e.target.value)}
        className="px-4 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-primary-500"
      >
        <option value="">All Stages</option>
        {stages.map(s => (
          <option key={s.value} value={s.value}>{s.label}</option>
        ))}
      </select>
      <select
        value={category}
        onChange={e => setCategory(e.target.value)}
        className="px-4 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-primary-500"
      >
        <option value="">All Categories</option>
        {categories.map(c => (
          <option key={c} value={c}>{c}</option>
        ))}
      </select>
      <input
        type="number"
        placeholder="Min Price"
        value={minPrice}
        onChange={e => setMinPrice(e.target.value)}
        className="px-4 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-primary-500 w-32"
      />
      <input
        type="number"
        placeholder="Max Price"
        value={maxPrice}
        onChange={e => setMaxPrice(e.target.value)}
        className="px-4 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-primary-500 w-32"
      />
    </div>
)
}
export default CourseFilters
