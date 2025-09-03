import React from 'react'

const InstructorCard = ({ instructor, selected, onSelect }) => {
  return (
    <div
      onClick={onSelect}
      className={`cursor-pointer border rounded-lg p-4 flex items-center gap-4 shadow-sm transition ${
        selected ? 'border-primary-600 bg-primary-50 shadow-md' : 'border-gray-300 hover:shadow-md'
      }`}
    >
      <img
        src={instructor.profileImage?.url || '/logo192.png'}
        alt={instructor.name}
        className="w-16 h-16 rounded-full object-cover"
      />
      <div>
        <h3 className="text-lg font-semibold text-gray-800">{instructor.name}</h3>
        <p className="text-yellow-500">★ {instructor.rating?.toFixed(1) || 'N/A'}</p>
        <p className="text-gray-600 text-sm">{instructor.teachingSpecialties.join(', ')}</p>
      </div>
    </div>
  )
}

export default InstructorCard
