import React from 'react'

const StageSelector = ({ current, onSelect }) => {
  const options = [
    { label: 'LSAT Prep', value: 1 },
    { label: 'Law School', value: 2 },
    { label: 'Bar Exam', value: 3 },
  ]

  return (
    <div className="flex space-x-4 mb-4">
      {options.map(opt => (
        <button
          key={opt.value}
          onClick={() => onSelect(opt.value)}
          className={`px-4 py-2 rounded-md font-medium transition ${
            opt.value === current
              ? 'bg-primary-600 text-white'
              : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
          }`}
        >
          {opt.label}
        </button>
      ))}
    </div>
)
}
export default StageSelector
