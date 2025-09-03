import React, { useEffect, useState, useContext } from 'react'
import { AuthContext } from '../../context/AuthContext'
import { getRecentActivity } from '../../services/courses'
import Loading from '../common/Loading'

const RecentActivity = () => {
  const { token } = useContext(AuthContext)
  const [activities, setActivities] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getRecentActivity(token)
      .then(data => setActivities(data.activities))
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [token])

  if (loading) return <Loading />

  return (
    <div className="bg-white shadow rounded-lg p-6">
      <h2 className="text-xl font-semibold text-gray-800 mb-4">Recent Activity</h2>
      {activities.length === 0 ? (
        <p className="text-gray-600">No recent activity.</p>
      ) : (
        <ul className="space-y-3">
          {activities.map((act, i) => (
            <li key={i} className="flex justify-between">
              <span className="text-gray-500">{new Date(act.createdAt).toLocaleString()}</span>
              <span className="text-gray-700">{act.message}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
)
}
export default RecentActivity
