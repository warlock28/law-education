import React, { useEffect, useState, useContext } from 'react'
import { AuthContext } from '../../context/AuthContext'
import { getDashboardSummary } from '../../services/courses'
import Loading from '../common/Loading'
import ProgressCard from './ProgressCard'
import UpcomingSessions from './UpcomingSessions'
import RecentActivity from './RecentActivity'

const StudentDashboard = () => {
  const { token } = useContext(AuthContext)
  const [summary, setSummary] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getDashboardSummary(token)
      .then(data => setSummary(data.summary))
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [token])

  if (loading) return <Loading />

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      <h1 className="text-3xl font-semibold text-gray-800">Dashboard</h1>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white shadow rounded-lg p-5 text-center">
          <p className="text-2xl font-bold">{summary.enrolledCourses}</p>
          <p className="text-gray-600">Enrolled Courses</p>
        </div>
        <div className="bg-white shadow rounded-lg p-5 text-center">
          <p className="text-2xl font-bold">{summary.upcomingSessions}</p>
          <p className="text-gray-600">Upcoming Sessions</p>
        </div>
        <div className="bg-white shadow rounded-lg p-5 text-center">
          <p className="text-2xl font-bold">{summary.completedSessions}</p>
          <p className="text-gray-600">Completed Sessions</p>
        </div>
        <div className="bg-white shadow rounded-lg p-5 text-center">
          <p className="text-2xl font-bold">${summary.totalSpent.toFixed(2)}</p>
          <p className="text-gray-600">Total Spent</p>
        </div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <ProgressCard />
        <UpcomingSessions />
        <RecentActivity />
      </div>
    </div>
)
}
export default StudentDashboard
