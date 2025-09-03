import React, { useEffect, useState, useContext } from 'react'
import { AuthContext } from '../../context/AuthContext'
import { getUpcomingSessions } from '../../services/sessions'
import Loading from '../common/Loading'

const UpcomingSessions = () => {
  const { token } = useContext(AuthContext)
  const [sessions, setSessions] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getUpcomingSessions(token)
      .then(data => setSessions(data.sessions))
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [token])

  if (loading) return <Loading />

  return (
    <div className="bg-white shadow rounded-lg p-6">
      <h2 className="text-xl font-semibold text-gray-800 mb-4">Upcoming Sessions</h2>
      {sessions.length === 0 ? (
        <p className="text-gray-600">No upcoming sessions.</p>
      ) : (
        <ul className="space-y-3">
          {sessions.map(s => (
            <li key={s._id} className="flex justify-between">
              <span className="font-medium text-gray-800">
                {new Date(s.scheduledDate).toLocaleDateString()}
              </span>
              <span className="text-gray-700">{s.title} with {s.instructor.name}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
)
}
export default UpcomingSessions
