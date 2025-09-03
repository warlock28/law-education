import React from 'react'

const Loading = () => (
  <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
    <div className="text-center">
      <div className="animate-spin rounded-full h-16 w-16 border-4 border-primary-200 border-t-primary-600 mx-auto"></div>
      <p className="text-white text-lg font-medium mt-4">Loading...</p>
    </div>
  </div>
)

export default Loading
