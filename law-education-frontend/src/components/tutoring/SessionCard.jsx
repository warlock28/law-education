import React from 'react'

const SessionCard = ({ session, onCancel }) => {
  const { title, scheduledDate, startTime, status, instructor } = session

  return (
    <div className="bg-white shadow rounded-lg p-4 mb-4">
      <h3 className="font-semibold text-lg mb-2">{title}</h3>
      <p><strong>Date:</strong> {new Date(scheduledDate).toLocaleDateString()}</p>
      <p><strong>Time:</strong> {startTime}</p>
      <p><strong>Instructor:</strong> {instructor.name}</p>
      <p><strong>Status:</strong> {status}</p>
      {status === 'scheduled' && (
        <button
          onClick={() => onCancel(session._id)}
          className="mt-3 bg-red-500 text-white px-3 py-1 rounded hover:bg-red-600 transition"
        >
          Cancel
        </button>
      )}
    </div>
  )
}

export default SessionCard
