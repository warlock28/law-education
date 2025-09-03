import React from 'react'
import { Link } from 'react-router-dom'

const CourseCard = ({ course }) => {
  const { _id, title, shortDescription, thumbnail, instructor, pricing, averageRating } = course

  return (
    <div className="bg-white shadow-md rounded-lg overflow-hidden hover:shadow-lg transition-shadow">
      <Link to={`/courses/${_id}`}>
        <img
          src={thumbnail?.url || '/logo192.png'}
          alt={title}
          className="w-full h-48 object-cover"
        />
      </Link>
      <div className="p-4">
        <h3 className="text-lg font-semibold text-gray-800 hover:text-primary-600 transition">
          <Link to={`/courses/${_id}`}>{title}</Link>
        </h3>
        <p className="text-gray-600 mt-2 text-sm">{shortDescription}</p>
        <div className="flex items-center justify-between mt-4">
          <span className="text-gray-700 font-medium">{instructor.name}</span>
          <span className="text-yellow-500 font-semibold">
            ★ {averageRating?.toFixed(1) || '0.0'}
          </span>
        </div>
        <div className="flex items-center justify-between mt-4">
          <span className="text-primary-600 font-bold">
            {pricing.type === 'free' ? 'Free' : `$${pricing.amount.toFixed(2)}`}
          </span>
          <Link
            to={`/courses/${_id}`}
            className="bg-primary-600 text-white px-3 py-1 rounded hover:bg-primary-700 transition"
          >
            View
          </Link>
        </div>
      </div>
    </div>

)
}

export default CourseCard
